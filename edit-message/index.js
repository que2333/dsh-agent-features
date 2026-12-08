import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, open, readdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'

const ROUTE = '/edit-message/rewrite'
const REVERT_ROUTE = '/edit-message/revert'
const REVERT_PREVIEW_ROUTE = '/edit-message/revert-preview'
const ID_PATTERN = /^[A-Za-z0-9._-]{1,160}$/
const SESSION_FILE = /^session(\..+)?\.jsonl(\.zstd)?$/
const EFFECT_META = Symbol.for('cordis.effect')
const MAX_BODY_BYTES = 2 * 1024 * 1024
const MAX_CHECKPOINT_FILE_BYTES = 10 * 1024 * 1024
const GIT_TIMEOUT_MS = 15000
const MESSAGE_TIMEOUT_MS = 10000

class RewriteFailure extends Error {
  constructor(code, message, options) {
    super(message, options)
    this.code = code
  }
}

/**
 * Host half: rewind one user message in the same durable Session.
 *
 * DSH exposes no truncate/revert command. This plugin therefore performs the
 * same logical operation at the persistence boundary: stop the live Agent,
 * back up the JSONL directory, rebuild the exact prefix before the target
 * turn, resume the same session id, and enqueue the edited message with its
 * original durable attachments. A failure restores the backup before the
 * request returns.
 */
export const inject = ['webServer', 'sessions', 'sessionController', 'remoteAccess']

export function apply(ctx) {
  const dshHome = process.env.DSH_HOME ?? path.join(homedir(), '.dsh')
  const persistence = ctx.get('sessionPersistence')
  const sessionQuery = ctx.get('sessionQuery')
  const sessionsRoot =
    persistence !== undefined && typeof persistence.root === 'string'
      ? persistence.root
      : path.join(dshHome, 'sessions')
  const cacheRoot = path.join(dshHome, 'storages', 'session_projcache', 'sessions')
  const checkpointsRoot = path.join(dshHome, 'storages', 'edit-message-checkpoints')
  const rewrites = new Map()
  const turnRecorders = new Map()
  const toolMutations = new WeakMap()

  function toPosix(filePath) {
    return filePath.split(path.sep).join('/')
  }

  function isInsideDir(rootDir, targetPath) {
    const rel = path.relative(rootDir, targetPath)
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
  }

  function normPathKey(absPath) {
    const resolved = path.resolve(absPath)
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved
  }

  function formatDisplayPath(absPath, baseCwd) {
    const resolved = path.resolve(absPath)
    if (typeof baseCwd === 'string' && baseCwd.length > 0) {
      const base = path.resolve(baseCwd)
      if (isInsideDir(base, resolved)) {
        return toPosix(path.relative(base, resolved)) || path.basename(resolved)
      }
    }
    return toPosix(resolved)
  }

  async function canonicalizePath(targetPath) {
    const missing = []
    let head = path.resolve(targetPath)
    while (true) {
      try {
        return path.join(await realpath(head), ...missing)
      } catch {
        const parent = path.dirname(head)
        if (parent === head || path.dirname(parent) === parent) return path.resolve(targetPath)
        missing.unshift(path.basename(head))
        head = parent
      }
    }
  }

  let cachedTempRoots
  async function getTempRoots() {
    if (cachedTempRoots !== undefined) return cachedTempRoots
    const roots = new Set([path.resolve(tmpdir())])
    roots.add(await canonicalizePath(tmpdir()))
    if (process.platform !== 'win32') {
      roots.add('/tmp')
      roots.add(await canonicalizePath('/tmp'))
    }
    cachedTempRoots = [...roots]
    return cachedTempRoots
  }

  function runGit(args, { cwd, env, maxBuffer = 16 * 1024 * 1024 } = {}) {
    return new Promise((resolvePromise, rejectPromise) => {
      execFile(
        'git',
        args,
        {
          cwd,
          encoding: 'buffer',
          maxBuffer,
          timeout: GIT_TIMEOUT_MS,
          windowsHide: true,
          env: {
            ...process.env,
            GIT_CONFIG_COUNT: '0',
            GIT_TERMINAL_PROMPT: '0',
            GIT_OPTIONAL_LOCKS: '0',
            LC_ALL: 'C',
            ...env,
          },
        },
        (error, stdout, stderr) => {
          const outBuf = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout ?? '')
          const errText = Buffer.isBuffer(stderr) ? stderr.toString('utf8') : String(stderr ?? '')
          if (error) {
            if (error.code === 'ENOENT') {
              resolvePromise({ exitCode: -1, stdout: outBuf, stderr: errText, missing: true })
              return
            }
            const exitCode = typeof error.code === 'number' ? error.code : 1
            resolvePromise({ exitCode, stdout: outBuf, stderr: errText || error.message })
            return
          }
          resolvePromise({ exitCode: 0, stdout: outBuf, stderr: errText })
        },
      )
    })
  }

  function checkpointDirFor(sessionId) {
    if (typeof sessionId !== 'string' || !ID_PATTERN.test(sessionId) || sessionId === '.' || sessionId === '..') {
      return null
    }
    return path.join(checkpointsRoot, sessionId)
  }

  async function readCheckpointStore(sessionId) {
    const dir = checkpointDirFor(sessionId)
    if (dir === null) return null
    try {
      const raw = await readFile(path.join(dir, 'turns.json'), 'utf8')
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.turns)) return parsed
    } catch {}
    return null
  }

  async function writeCheckpointStore(sessionId, store) {
    const dir = checkpointDirFor(sessionId)
    if (dir === null) return
    await mkdir(dir, { recursive: true })
    const file = path.join(dir, 'turns.json')
    const tmp = `${file}.${randomUUID()}.tmp`
    await writeFile(tmp, JSON.stringify(store), 'utf8')
    await rename(tmp, file)
  }

  async function locateGitRepo(cwd, sessionDir) {
    const res = await runGit(['rev-parse', '--show-toplevel', '--absolute-git-dir', '--git-path', 'objects'], { cwd })
    if (res.exitCode !== 0) return null
    const lines = res.stdout.toString('utf8').replace(/\r/g, '').trim().split('\n')
    if (lines.length < 3) return null
    const root = path.resolve(cwd, lines[0])
    const gitDir = path.resolve(cwd, lines[1])
    const repoObjects = path.resolve(cwd, lines[2])
    const objectsDir = path.join(sessionDir, 'git-objects')
    await mkdir(objectsDir, { recursive: true })
    const excludes = isInsideDir(root, sessionDir) ? [toPosix(path.relative(root, sessionDir))] : []
    return { root, gitDir, repoObjects, objectsDir, excludes }
  }

  async function snapshotGitTree(gitInfo) {
    if (!gitInfo) return null
    const scratch = await mkdtemp(path.join(tmpdir(), 'dsh-em-git-'))
    try {
      const indexFile = path.join(scratch, 'index')
      await copyFile(path.join(gitInfo.gitDir, 'index'), indexFile).catch((error) => {
        if (error?.code !== 'ENOENT') throw error
      })
      const env = {
        GIT_INDEX_FILE: indexFile,
        GIT_OBJECT_DIRECTORY: gitInfo.objectsDir,
        GIT_ALTERNATE_OBJECT_DIRECTORIES: gitInfo.repoObjects,
      }
      const pathspec =
        Array.isArray(gitInfo.excludes) && gitInfo.excludes.length > 0
          ? ['--', '.', ...gitInfo.excludes.map((entry) => `:(exclude)${entry}`)]
          : []
      const added = await runGit(['add', '--all', '--ignore-errors', ...pathspec], { cwd: gitInfo.root, env })
      if (added.exitCode !== 0 && added.exitCode !== 1) return null
      const tree = await runGit(['write-tree'], { cwd: gitInfo.root, env })
      if (tree.exitCode !== 0) return null
      const oid = tree.stdout.toString('utf8').trim()
      return /^[0-9a-f]{40}$/i.test(oid) ? oid : null
    } catch {
      return null
    } finally {
      await rm(scratch, { recursive: true, force: true }).catch(() => {})
    }
  }

  async function diffGitTrees(gitInfo, beforeTree, afterTree) {
    if (!gitInfo || !beforeTree || !afterTree || beforeTree === afterTree) return []
    const env = {
      GIT_OBJECT_DIRECTORY: gitInfo.objectsDir,
      GIT_ALTERNATE_OBJECT_DIRECTORIES: gitInfo.repoObjects,
    }
    const res = await runGit(['diff-tree', '-r', '--no-renames', '-z', '--name-status', beforeTree, afterTree], {
      cwd: gitInfo.root,
      env,
    })
    if (res.exitCode !== 0) return []
    const parts = res.stdout.toString('utf8').split('\0')
    if (parts.at(-1) === '') parts.pop()
    const changes = []
    for (let i = 0; i + 1 < parts.length; i += 2) {
      const status = parts[i]
      const relPath = parts[i + 1]
      if (!status || !relPath) continue
      changes.push({ status: status[0], relPath })
    }
    return changes
  }

  async function inspectGitBlob(gitInfo, tree, relPosixPath) {
    const env = {
      GIT_OBJECT_DIRECTORY: gitInfo.objectsDir,
      GIT_ALTERNATE_OBJECT_DIRECTORIES: gitInfo.repoObjects,
      GIT_LITERAL_PATHSPECS: '1',
    }
    const res = await runGit(['ls-tree', '-z', '-l', tree, '--', relPosixPath], { cwd: gitInfo.root, env })
    if (res.exitCode !== 0) return null
    const entry = res.stdout.toString('utf8').split('\0')[0] ?? ''
    const match = /^\d+ (\S+) ([0-9a-f]+) +(\d+)\t/i.exec(entry)
    if (match === null || match[1] !== 'blob') return null
    return { oid: match[2], size: Number(match[3]) }
  }

  async function readGitBlobBytes(gitInfo, oid) {
    const env = {
      GIT_OBJECT_DIRECTORY: gitInfo.objectsDir,
      GIT_ALTERNATE_OBJECT_DIRECTORIES: gitInfo.repoObjects,
    }
    const res = await runGit(['cat-file', 'blob', oid], {
      cwd: gitInfo.root,
      env,
      maxBuffer: MAX_CHECKPOINT_FILE_BYTES + 1024 * 1024,
    })
    if (res.exitCode !== 0) throw new Error(`git cat-file failed for ${oid}`)
    return res.stdout
  }

  async function readFileBounded(absPath, maxBytes = MAX_CHECKPOINT_FILE_BYTES) {
    let handle
    try {
      handle = await open(absPath, 'r')
    } catch (error) {
      if (error?.code === 'ENOENT') return { kind: 'absent' }
      throw error
    }
    try {
      const info = await handle.stat()
      if (!info.isFile()) return { kind: 'skip' }
      if (info.size > maxBytes) return { kind: 'oversized', size: info.size }
      const probe = Buffer.allocUnsafe(maxBytes + 1)
      let length = 0
      while (length < probe.length) {
        const { bytesRead } = await handle.read(probe, length, probe.length - length, length)
        if (bytesRead === 0) break
        length += bytesRead
      }
      if (length > maxBytes) return { kind: 'oversized', size: length }
      return { kind: 'bytes', bytes: probe.subarray(0, length) }
    } finally {
      await handle.close()
    }
  }

  async function storeCheckpointBlob(sessionDir, bytes) {
    const hash = createHash('sha256').update(bytes).digest('hex')
    const blobsDir = path.join(sessionDir, 'blobs')
    await mkdir(blobsDir, { recursive: true })
    const blobPath = path.join(blobsDir, hash)
    await writeFile(blobPath, bytes, { flag: 'wx' }).catch((error) => {
      if (error?.code !== 'EEXIST') throw error
    })
    return { kind: 'blob', hash, size: bytes.length }
  }

  function createTurnRecorder(sessionId, cwd) {
    const sessionDir = checkpointDirFor(sessionId)
    let chain = Promise.resolve()
    let storePromise = null
    let gitResolved = false
    let gitInfo = null
    let activeTurn = null

    async function ensureStore() {
      if (storePromise === null) {
        storePromise = (async () => {
          const existing = await readCheckpointStore(sessionId)
          if (existing) {
            if (existing.cwd === undefined && cwd) existing.cwd = cwd
            if (existing.git && !gitResolved) {
              gitInfo = existing.git
              gitResolved = true
            }
            return existing
          }
          return { version: 1, sessionId, cwd, git: null, turns: [] }
        })()
      }
      return storePromise
    }

    function enqueue(fn) {
      const next = chain.then(async () => {
        try {
          await fn()
        } catch (error) {
          ctx.logger.warn(
            new Error(`edit-message: checkpoint task failed for "${sessionId}"`, {
              cause: error instanceof Error ? error : new Error(String(error)),
            }),
          )
        }
      })
      chain = next
      return next
    }

    return {
      startTurn(turnNumber, turnStartSeq) {
        if (sessionDir === null) return
        enqueue(async () => {
          const store = await ensureStore()
          if (cwd) store.cwd = cwd
          if (!gitResolved && cwd) {
            gitResolved = true
            gitInfo = await locateGitRepo(cwd, sessionDir)
            if (gitInfo) store.git = gitInfo
          }
          const gitTree = gitInfo ? await snapshotGitTree(gitInfo) : null
          const record = {
            turn: turnNumber,
            turnStartSeq,
            cwd: cwd || store.cwd || '',
            createdAt: Date.now(),
            gitTree,
            files: {},
          }
          const existingIdx = store.turns.findIndex((item) => item.turnStartSeq === turnStartSeq)
          if (existingIdx >= 0) store.turns[existingIdx] = record
          else store.turns.push(record)
          store.turns.sort((a, b) => a.turnStartSeq - b.turnStartSeq)
          activeTurn = record
          await writeCheckpointStore(sessionId, store)
        })
      },

      captureFileBefore(absPath) {
        if (sessionDir === null || typeof absPath !== 'string' || absPath.trim() === '') return Promise.resolve()
        return enqueue(async () => {
          const store = await ensureStore()
          if (activeTurn === null) {
            activeTurn = store.turns.at(-1) ?? null
          }
          if (activeTurn === null) return
          const resolved = await canonicalizePath(absPath)
          const activeCwd = activeTurn.cwd || store.cwd || cwd
          const canonicalCwd = activeCwd ? await canonicalizePath(activeCwd) : ''
          const inWorkspace = canonicalCwd !== '' && isInsideDir(canonicalCwd, resolved)
          if (!inWorkspace) {
            const tempRoots = await getTempRoots()
            if (tempRoots.some((root) => isInsideDir(root, resolved))) return
          }
          const key = normPathKey(resolved)
          const existingKeys = Object.keys(activeTurn.files)
          if (existingKeys.some((entryPath) => normPathKey(entryPath) === key)) return

          const readRes = await readFileBounded(resolved)
          if (readRes.kind === 'skip') return
          let before
          if (readRes.kind === 'absent') {
            before = { kind: 'absent' }
          } else if (readRes.kind === 'oversized') {
            before = { kind: 'oversized', size: readRes.size }
          } else {
            before = await storeCheckpointBlob(sessionDir, readRes.bytes)
          }
          activeTurn.files[resolved] = {
            display: formatDisplayPath(resolved, activeTurn.cwd || store.cwd || cwd),
            before,
          }
          await writeCheckpointStore(sessionId, store)
        })
      },

      settled() {
        return chain
      },
    }
  }

  function eligibleCheckpointCwd(session) {
    const header = session?.header
    if (!header || typeof header.cwd !== 'string' || header.cwd.trim() === '') return undefined
    if (header.origin === 'subagent' || (header.delegationDepth ?? 0) > 0) return undefined
    return header.cwd
  }

  function getOrCreateRecorder(session) {
    const cwd = eligibleCheckpointCwd(session)
    if (cwd === undefined) return undefined
    let recorder = turnRecorders.get(session.id)
    if (recorder === undefined) {
      recorder = createTurnRecorder(session.id, cwd)
      turnRecorders.set(session.id, recorder)
    }
    return recorder
  }

  async function pruneCheckpointsFrom(sessionId, cutSeq) {
    const recorder = turnRecorders.get(sessionId)
    if (recorder) await recorder.settled()
    const store = await readCheckpointStore(sessionId)
    if (!store) return
    const kept = store.turns.filter((item) => typeof item.turnStartSeq === 'number' && item.turnStartSeq < cutSeq)
    if (kept.length === store.turns.length) return
    store.turns = kept
    await writeCheckpointStore(sessionId, store)
    turnRecorders.delete(sessionId)
  }

  async function planFileRestoration(sessionId, cutSeq, sessionCwd) {
    const recorder = turnRecorders.get(sessionId)
    if (recorder) await recorder.settled()
    const store = await readCheckpointStore(sessionId)
    if (!store || !Array.isArray(store.turns)) {
      return { hasCheckpoint: false, items: [] }
    }
    const matchingTurns = store.turns
      .filter((item) => typeof item.turnStartSeq === 'number' && item.turnStartSeq >= cutSeq)
      .sort((a, b) => a.turnStartSeq - b.turnStartSeq)
    if (matchingTurns.length === 0) {
      return { hasCheckpoint: false, items: [] }
    }

    const baseCwd = sessionCwd || store.cwd || ''
    const planned = new Map()

    // 1. Direct file-tool captures (covers non-git workspaces and gitignored files)
    for (const turn of matchingTurns) {
      const files = turn.files && typeof turn.files === 'object' ? turn.files : {}
      for (const [absPath, entry] of Object.entries(files)) {
        const key = normPathKey(absPath)
        if (planned.has(key)) continue
        const before = entry?.before
        if (!before || typeof before.kind !== 'string') continue
        const display = entry.display || formatDisplayPath(absPath, baseCwd)
        if (before.kind === 'absent') {
          const currentStat = await stat(absPath).catch(() => null)
          if (currentStat !== null && currentStat.isFile()) {
            planned.set(key, { absPath, display, action: 'delete', oversized: false, source: { kind: 'absent' } })
          }
          continue
        }
        if (before.kind === 'oversized') {
          planned.set(key, { absPath, display, action: 'restore', oversized: true, source: { kind: 'oversized' } })
          continue
        }
        if (before.kind === 'blob' && typeof before.hash === 'string') {
          const current = await readFileBounded(absPath)
          if (current.kind === 'absent') {
            planned.set(key, { absPath, display, action: 'recreate', oversized: false, source: before })
          } else if (current.kind === 'oversized') {
            planned.set(key, { absPath, display, action: 'restore', oversized: false, source: before })
          } else if (current.kind === 'bytes') {
            const currentHash = createHash('sha256').update(current.bytes).digest('hex')
            if (currentHash !== before.hash) {
              planned.set(key, { absPath, display, action: 'restore', oversized: false, source: before })
            }
          }
        }
      }
    }

    // 2. Git working-tree snapshot diff (catches bash/pwsh/script mutations in git repos)
    const gitBaselineTurn = matchingTurns.find((turn) => typeof turn.gitTree === 'string' && turn.gitTree.length === 40)
    if (gitBaselineTurn && store.git) {
      const currentTree = await snapshotGitTree(store.git)
      if (currentTree && currentTree !== gitBaselineTurn.gitTree) {
        const gitDiffs = await diffGitTrees(store.git, gitBaselineTurn.gitTree, currentTree)
        for (const { status, relPath } of gitDiffs) {
          const absPath = path.resolve(store.git.root, relPath)
          const key = normPathKey(absPath)
          if (planned.has(key)) continue
          const display = formatDisplayPath(absPath, baseCwd || store.git.root)
          if (status === 'A') {
            const currentStat = await stat(absPath).catch(() => null)
            if (currentStat !== null && currentStat.isFile()) {
              planned.set(key, { absPath, display, action: 'delete', oversized: false, source: { kind: 'absent' } })
            }
            continue
          }
          const blob = await inspectGitBlob(store.git, gitBaselineTurn.gitTree, relPath)
          if (blob === null) continue
          const action = status === 'D' ? 'recreate' : 'restore'
          if (blob.size > MAX_CHECKPOINT_FILE_BYTES) {
            planned.set(key, { absPath, display, action, oversized: true, source: { kind: 'oversized' } })
          } else {
            planned.set(key, {
              absPath,
              display,
              action,
              oversized: false,
              source: { kind: 'git', oid: blob.oid, git: store.git },
            })
          }
        }
      }
    }

    const items = [...planned.values()].sort((a, b) => (a.display < b.display ? -1 : a.display > b.display ? 1 : 0))
    return { hasCheckpoint: true, items }
  }

  async function applyFileRestoration(sessionId, filePlan) {
    const sessionDir = checkpointDirFor(sessionId)
    const restored = []
    const skipped = []
    if (sessionDir === null || !filePlan || !Array.isArray(filePlan.items)) {
      return { restored, skipped }
    }
    for (const item of filePlan.items) {
      if (item.oversized || item.source?.kind === 'oversized') {
        skipped.push(item.display)
        continue
      }
      try {
        if (item.source.kind === 'absent') {
          await rm(item.absPath, { force: true })
          restored.push(item.display)
        } else if (item.source.kind === 'blob') {
          const bytes = await readFile(path.join(sessionDir, 'blobs', item.source.hash))
          await mkdir(path.dirname(item.absPath), { recursive: true })
          await writeFile(item.absPath, bytes)
          restored.push(item.display)
        } else if (item.source.kind === 'git') {
          const bytes = await readGitBlobBytes(item.source.git, item.source.oid)
          await mkdir(path.dirname(item.absPath), { recursive: true })
          await writeFile(item.absPath, bytes)
          restored.push(item.display)
        }
      } catch (error) {
        skipped.push(item.display)
        ctx.logger.warn(
          new Error(`edit-message: could not restore "${item.absPath}"`, {
            cause: error instanceof Error ? error : new Error(String(error)),
          }),
        )
      }
    }
    return { restored, skipped }
  }

  if (typeof ctx.on === 'function') {
    ctx.on(
      'session/event',
      (session, event) => {
        if (!session?.id || !event?.type) return
        if (event.type === 'turn/start') {
          getOrCreateRecorder(session)?.startTurn(event.data?.turn, event.seq)
        }
      },
      { global: true },
    )
    ctx.on(
      'session/disposed',
      (session) => {
        if (session?.id) turnRecorders.delete(session.id)
      },
      { global: true },
    )
    ctx.on(
      'tools/pre-execute',
      async (exec, next) => {
        const session = exec?.agent?.session
        const recorder = session ? turnRecorders.get(session.id) : undefined
        if (recorder !== undefined) {
          toolMutations.set(exec, recorder)
          await recorder.settled()
        }
        return next()
      },
      { global: true },
    )
    const onFsMutationIntent = async (target, actor, next) => {
      const intent = await next()
      const recorder = actor === undefined ? undefined : toolMutations.get(actor)
      if (recorder !== undefined) {
        const fsSvc = typeof ctx.get === 'function' ? ctx.get('fs') : undefined
        const absPath =
          typeof fsSvc?.processPath === 'function'
            ? fsSvc.processPath(target)
            : typeof target === 'string'
              ? target
              : undefined
        if (absPath) await recorder.captureFileBefore(absPath)
      }
      return intent
    }
    ctx.on('fs/write-intent', onFsMutationIntent, { global: true, prepend: true })
    ctx.on('fs/edit-intent', onFsMutationIntent, { global: true, prepend: true })
    ctx.on('fs/delete-intent', onFsMutationIntent, { global: true, prepend: true })
  }

  function isSessionNotFound(error) {
    return (
      (error instanceof RewriteFailure && error.code === 'NOT_FOUND') ||
      error?.code === 'SESSION_QUERY_SESSION_NOT_FOUND' ||
      error?.name === 'SessionPersistenceNotFoundError'
    )
  }

  /**
   * DSH 0.2.1 exposed sessionController.inspect(). DSH 0.2.2 moved the same
   * behavior to an owned sessionQuery observation, so support both hosts.
   */
  async function inspectSession(id) {
    const query = ctx.get('sessionQuery') ?? sessionQuery
    if (typeof query?.observeSession === 'function') {
      const observation = await query.observeSession(id, { projectionMode: 'none' })
      try {
        if (observation?.header?.cwd === undefined) {
          throw new RewriteFailure('NOT_FOUND', `session "${id}" was not found`)
        }
        return {
          meta: observation.header,
          inheritedEventCount: observation.inheritedEventCount,
          events: [...observation.events],
        }
      } finally {
        const dispose = observation?.[Symbol.dispose]
        if (typeof dispose === 'function') dispose.call(observation)
      }
    }
    if (typeof ctx.sessionController?.inspect === 'function') {
      return ctx.sessionController.inspect(id)
    }
    if (typeof query?.readSession === 'function') {
      const loaded = await query.readSession(id)
      if (loaded?.session?.cwd === undefined) {
        throw new RewriteFailure('NOT_FOUND', `session "${id}" was not found`)
      }
      return {
        meta: loaded.session,
        inheritedEventCount: loaded.inheritedEventCount,
        events: loaded.events,
      }
    }
    throw new RewriteFailure('UNAVAILABLE', 'session query is unavailable')
  }

  async function inspectSessionOrNotFound(id) {
    try {
      return await inspectSession(id)
    } catch (error) {
      if (error instanceof RewriteFailure) throw error
      if (!isSessionNotFound(error)) throw error
      throw new RewriteFailure('NOT_FOUND', `session "${id}" was not found`, { cause: error })
    }
  }

  async function findSessionDirs(id) {
    let projects
    try {
      projects = await readdir(sessionsRoot, { withFileTypes: true })
    } catch {
      return []
    }
    const dirs = []
    for (const project of projects) {
      if (!project.isDirectory()) continue
      const candidate = path.join(sessionsRoot, project.name, id)
      const info = await stat(candidate).catch(() => null)
      if (info === null || !info.isDirectory()) continue
      const files = await readdir(candidate).catch(() => [])
      if (files.some((name) => SESSION_FILE.test(name))) dirs.push(candidate)
    }
    return dirs
  }

  /**
   * Find the lifecycle effect AgentLoop created for one agent. Invoking it uses
   * DSH's own teardown order: cancel, wait for idle, dispose the Agent scope,
   * close the persistence handle, then detach Agent and Session.
   */
  function findLifecycleDisposer(id) {
    const label = `agentLoop.lifecycle(${id})`
    for (const runtime of ctx.registry.values()) {
      for (const fiber of runtime.fibers ?? []) {
        for (const dispose of fiber?._disposables ?? []) {
          if (typeof dispose !== 'function') continue
          if (dispose[EFFECT_META]?.label === label) return dispose
        }
      }
    }
    return undefined
  }

  async function waitForReleased(id, agents) {
    const released = () => agents?.get(id) === undefined && ctx.sessions.get(id) === undefined
    if (released()) return true
    for (let attempt = 0; attempt < 80; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      if (released()) return true
    }
    return false
  }

  async function releaseLiveSession(id) {
    const agents = ctx.get('agents')
    const agent = agents?.get(id)
    const session = ctx.sessions.get(id)
    if (agent === undefined && session === undefined) return true

    const dispose = findLifecycleDisposer(id)
    if (dispose === undefined) {
      ctx.logger.warn(
        new Error(`edit-message: cannot close loaded session "${id}": agent loop lifecycle was not found`),
      )
      return false
    }

    try {
      await dispose()
    } catch (error) {
      ctx.logger.warn(
        new Error(`edit-message: closing session "${id}" failed`, {
          cause: error instanceof Error ? error : new Error(String(error)),
        }),
      )
    }
    return waitForReleased(id, agents)
  }

  async function resumeQuietly(id) {
    try {
      const found = await ctx.sessionController.resolveAgent(id)
      if (found?.error !== undefined) {
        ctx.logger.warn(new Error(`edit-message: could not resume session "${id}": ${found.error.message}`))
      }
    } catch (error) {
      ctx.logger.warn(
        new Error(`edit-message: could not resume session "${id}"`, {
          cause: error instanceof Error ? error : new Error(String(error)),
        }),
      )
    }
  }

  async function clearProjectionCache(id) {
    const cache = ctx.get('sessionProjectionCache')
    if (cache?.table?.delete !== undefined) {
      try {
        await cache.table.delete(id)
      } catch (error) {
        ctx.logger.warn(
          new Error(`edit-message: clearing projection cache for "${id}" failed`, {
            cause: error instanceof Error ? error : new Error(String(error)),
          }),
        )
      }
    }
    await rm(path.join(cacheRoot, `${id}.json`), { force: true }).catch(() => {})
  }

  async function removeSessionDirs(id) {
    const dirs = await findSessionDirs(id)
    for (const dir of dirs) await rm(dir, { recursive: true, force: true })
  }

  async function restoreBackups(backups) {
    const failures = []
    for (const { original, backup } of backups) {
      try {
        await rm(original, { recursive: true, force: true })
        await rename(backup, original)
      } catch (error) {
        failures.push(error instanceof Error ? error : new Error(String(error)))
      }
    }
    if (failures.length === 1) throw failures[0]
    if (failures.length > 1) throw new AggregateError(failures, 'edit-message: restoring session backup failed')
  }

  async function backupSessionDirs(id) {
    const dirs = await findSessionDirs(id)
    if (dirs.length === 0) throw new RewriteFailure('NO_LOG', `session "${id}" has no persisted log`)

    const token = randomUUID()
    const backups = []
    try {
      for (const [index, original] of dirs.entries()) {
        const backup = `${original}.edit-message-backup-${token}-${index}`
        await rename(original, backup)
        backups.push({ original, backup })
      }
      return backups
    } catch (error) {
      await restoreBackups(backups).catch((restoreError) => {
        ctx.logger.warn(
          new Error(`edit-message: partial backup restore failed for "${id}"`, {
            cause: restoreError instanceof Error ? restoreError : new Error(String(restoreError)),
          }),
        )
      })
      throw error
    }
  }

  function planRewrite(events, userSeq, expected) {
    const targetIndex = events.findIndex((event) => event.seq === userSeq)
    if (targetIndex < 0) throw new RewriteFailure('STALE', `message seq ${userSeq} was not found`)
    const target = events[targetIndex]
    if (
      target.type !== 'user/message' ||
      target.surfaceOp !== 'append' ||
      target.data?.source?.kind !== 'user'
    ) {
      throw new RewriteFailure('STALE', `event ${userSeq} is not an editable user message`)
    }
    if (expected.messageId !== undefined && target.data?.id !== expected.messageId) {
      throw new RewriteFailure('STALE', `message seq ${userSeq} identity changed`)
    }
    if (expected.messageRpcId !== undefined && target.data?.source?.rpcId !== expected.messageRpcId) {
      throw new RewriteFailure('STALE', `message seq ${userSeq} request identity changed`)
    }

    let turnStartIndex
    for (let index = 0; index <= targetIndex; index += 1) {
      const event = events[index]
      if (event.type === 'turn/end') turnStartIndex = undefined
      else if (event.type === 'turn/start') turnStartIndex = index
    }
    if (turnStartIndex === undefined) {
      throw new RewriteFailure('STALE', `user message ${userSeq} has no containing turn`)
    }

    return {
      cutSeq: events[turnStartIndex].seq,
      prefix: events.slice(0, turnStartIndex),
      message: target.data,
    }
  }

  function inboxLaneLength(events, target) {
    let length = 0
    for (const event of events) {
      if (event.type !== 'agent/inbox/spliced' || event.data?.target !== target) continue
      const data = event.data
      const start = Math.min(Math.max(Number.isSafeInteger(data.start) ? data.start : 0, 0), length)
      const removed = Math.min(
        Math.max(Number.isSafeInteger(data.removedCount) ? data.removedCount : 0, 0),
        length - start,
      )
      const inserted = Array.isArray(data.inserted) ? data.inserted.length : 0
      length = length - removed + inserted
    }
    return length
  }

  function clearPendingInbox(prefix) {
    const nextStep = inboxLaneLength(prefix, 'next-step')
    const nextTurn = inboxLaneLength(prefix, 'next-turn')
    if (nextStep === 0 && nextTurn === 0) return prefix

    const events = [...prefix]
    let seq = (events.at(-1)?.seq ?? -1) + 1
    const time = Date.now()
    if (nextStep > 0) {
      events.push({
        type: 'agent/inbox/spliced',
        seq,
        time,
        data: { target: 'next-step', start: 0, removedCount: nextStep, inserted: [] },
      })
      seq += 1
    }
    if (nextTurn > 0) {
      events.push({
        type: 'agent/inbox/spliced',
        seq,
        time,
        data: { target: 'next-turn', start: 0, removedCount: nextTurn, inserted: [] },
      })
    }
    return events
  }

  function replaceMessageText(content, text) {
    if (!Array.isArray(content)) return [{ type: 'text', text }]
    const next = []
    let replaced = false
    for (const block of content) {
      if (block !== null && typeof block === 'object' && block.type === 'text') {
        if (!replaced) {
          next.push({ ...block, text })
          replaced = true
        }
        continue
      }
      next.push(block)
    }
    if (!replaced) next.unshift({ type: 'text', text })
    return next
  }

  /** Preserve the Session's current routing intent across a history rewind. */
  function preserveModelSelection(prefix, sourceEvents) {
    let pending
    let lastHeader
    for (const event of sourceEvents) {
      if (event.type === 'model/selection') {
        pending = event.data
      } else if (event.type === 'request/header') {
        lastHeader = event.data.header
        const used = lastHeader.config
        // A late request on the old route must not consume a newer choice.
        if (pending?.provider === used.provider && pending.model === used.model &&
            pending.reasoningEffort === used.reasoningEffort) pending = undefined
      }
    }
    const selected = pending ?? lastHeader?.config
    if (selected === undefined) return prefix
    const data = {
      provider: selected.provider,
      model: selected.model,
      ...(selected.reasoningEffort === undefined ||
          (pending === undefined && lastHeader?.adapterDefaults?.reasoningEffort === true)
        ? {}
        : { reasoningEffort: selected.reasoningEffort }),
    }
    // Reapply only routing intent, never the discarded prompt/tool history.
    // Logging it before Agent resume also updates the UI's durable projection.
    return [...prefix, {
      type: 'model/selection',
      seq: (prefix.at(-1)?.seq ?? -1) + 1,
      time: Date.now(),
      data,
    }]
  }

  function optionalIdentity(value) {
    if (value === undefined) return undefined
    if (typeof value !== 'string' || value.length === 0 || value.length > 200) return null
    return value
  }

  function canonicalTimeZone(value) {
    if (value === undefined) return undefined
    if (typeof value !== 'string' || value.length === 0 || value.length > 100) return null
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: value }).format(0)
      return value
    } catch {
      return null
    }
  }

  async function writeRewoundLog(meta, inheritedEventCount, prefix) {
    let handle
    try {
      handle = await persistence.create(
        meta,
        { inheritedEventCount: Math.min(inheritedEventCount, prefix.length) },
      )
      if (prefix.length > 0) await handle.append(prefix)
      await handle.flush()
    } finally {
      await handle?.close()
    }
  }

  function waitForMessageAcceptance(id, rpcId) {
    let cancelWait
    const promise = new Promise((resolve, reject) => {
      let settled = false
      let dispose
      let timer

      const finish = (callback, value) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (typeof dispose === 'function') dispose()
        else dispose?.dispose?.()
        callback(value)
      }

      dispose = ctx.on(
        'session/event',
        (session, event) => {
          if (session.id !== id) return
          if (event.type === 'agent/inbox/spliced') {
            if (event.data?.target !== 'next-turn') return
            const inserted = Array.isArray(event.data.inserted) ? event.data.inserted : []
            if (inserted.some((message) => message?.source?.kind === 'user' && message.source.rpcId === rpcId)) {
              finish(resolve, event)
            }
            return
          }
          if (event.type === 'user/message') {
            const source = event.data?.source
            if (source?.kind === 'user' && source.rpcId === rpcId) finish(resolve, event)
          }
        },
        { global: true },
      )
      timer = setTimeout(() => {
        finish(reject, new RewriteFailure('ACCEPT_TIMEOUT', `edited message was not logged for "${id}"`))
      }, MESSAGE_TIMEOUT_MS)
      cancelWait = () => finish(() => {}, undefined)
    })
    return {
      promise,
      cancel() {
        cancelWait?.()
      },
    }
  }

  async function rollbackRewrite(id, backups) {
    await releaseLiveSession(id)
    await clearProjectionCache(id)
    await removeSessionDirs(id)
    await restoreBackups(backups)
    await clearProjectionCache(id)
    await resumeQuietly(id)
  }

  async function previewRevert(body) {
    const id = body?.sessionId
    const userSeq = body?.userSeq
    const messageId = optionalIdentity(body?.messageId)
    const messageRpcId = optionalIdentity(body?.messageRpcId)
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new RewriteFailure('BAD_ID', 'invalid session id')
    if (!Number.isSafeInteger(userSeq) || userSeq < 0) {
      throw new RewriteFailure('BAD_SEQ', 'invalid message sequence')
    }
    if (messageId === null || messageRpcId === null) {
      throw new RewriteFailure('BAD_ID', 'invalid message identity')
    }
    if (ctx.remoteAccess !== undefined && !ctx.remoteAccess.allows({ kind: 'session', id })) {
      throw new RewriteFailure('FORBIDDEN', 'session access denied')
    }
    const inspected = await inspectSessionOrNotFound(id)
    const plan = planRewrite(inspected.events, userSeq, { messageId, messageRpcId })
    const filePlan = await planFileRestoration(id, plan.cutSeq, inspected.meta?.cwd)
    return {
      ok: true,
      sessionId: id,
      hasCheckpoint: filePlan.hasCheckpoint,
      changes: filePlan.items.map(({ display, action, oversized }) => ({
        display,
        action,
        ...(oversized ? { oversized: true } : {}),
      })),
    }
  }

  async function rewriteUnlocked(body, mode = 'rewrite') {
    const isRevert = mode === 'revert'
    const restoreFiles = isRevert && body?.restoreFiles === true
    const id = body.sessionId
    const userSeq = body.userSeq
    const text = body.text
    const clientTimeZone = isRevert ? undefined : canonicalTimeZone(body.clientTimeZone)
    const messageId = optionalIdentity(body.messageId)
    const messageRpcId = optionalIdentity(body.messageRpcId)
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new RewriteFailure('BAD_ID', 'invalid session id')
    if (!Number.isSafeInteger(userSeq) || userSeq < 0) {
      throw new RewriteFailure('BAD_SEQ', 'invalid message sequence')
    }
    if (!isRevert && (typeof text !== 'string' || text.trim() === '' || text.length > MAX_BODY_BYTES)) {
      throw new RewriteFailure('BAD_TEXT', 'edited text is empty or too large')
    }
    if (!isRevert && clientTimeZone === null) throw new RewriteFailure('BAD_TIME_ZONE', 'invalid client time zone')
    if (messageId === null || messageRpcId === null) {
      throw new RewriteFailure('BAD_ID', 'invalid message identity')
    }
    if (persistence === undefined) throw new RewriteFailure('UNAVAILABLE', 'session persistence is unavailable')
    if (ctx.remoteAccess !== undefined && !ctx.remoteAccess.allows({ kind: 'session', id })) {
      throw new RewriteFailure('FORBIDDEN', 'session access denied')
    }

    const inspected = await inspectSessionOrNotFound(id)
    planRewrite(inspected.events, userSeq, { messageId, messageRpcId })

    if (!(await releaseLiveSession(id))) throw new RewriteFailure('BUSY', `session "${id}" is busy`)

    let backups = null
    try {
      const current = await inspectSession(id)
      const plan = planRewrite(current.events, userSeq, { messageId, messageRpcId })
      const filePlan = restoreFiles ? await planFileRestoration(id, plan.cutSeq, current.meta?.cwd) : null
      backups = await backupSessionDirs(id)
      await clearProjectionCache(id)
      const prefix = preserveModelSelection(clearPendingInbox(plan.prefix), current.events)
      await writeRewoundLog(current.meta, current.inheritedEventCount, prefix)

      const found = await ctx.sessionController.resolveAgent(id)
      if (found?.error !== undefined) {
        throw new RewriteFailure('RESUME_FAILED', `session "${id}" could not resume`, {
          cause: found.error,
        })
      }

      if (!isRevert) {
        const oldSource = plan.message.source
        const rpcId = randomUUID()
        const message = {
          id: randomUUID(),
          role: 'user',
          content: replaceMessageText(plan.message.content, text),
          source: {
            kind: 'user',
            rpcId,
            ...(clientTimeZone === undefined ? {} : { clientTimeZone }),
            ...(oldSource?.principal === undefined ? {} : { principal: oldSource.principal }),
          },
        }
        const accepted = waitForMessageAcceptance(id, rpcId)
        try {
          found.agent.followup(message)
          await accepted.promise
        } catch (error) {
          accepted.cancel()
          throw error
        }
      }
      await persistence.flush()

      let restoredFiles = []
      let skippedFiles = []
      if (restoreFiles && filePlan) {
        const applied = await applyFileRestoration(id, filePlan)
        restoredFiles = applied.restored
        skippedFiles = applied.skipped
      }
      await pruneCheckpointsFrom(id, plan.cutSeq).catch((error) => {
        ctx.logger.warn(
          new Error(`edit-message: could not prune checkpoints for "${id}"`, {
            cause: error instanceof Error ? error : new Error(String(error)),
          }),
        )
      })

      for (const { backup } of backups) {
        await rm(backup, { recursive: true, force: true }).catch((error) => {
          ctx.logger.warn(
            new Error(`edit-message: could not remove backup "${backup}"`, {
              cause: error instanceof Error ? error : new Error(String(error)),
            }),
          )
        })
      }
      return isRevert
        ? {
            ok: true,
            sessionId: id,
            reverted: true,
            restoredCount: restoredFiles.length,
            restoredFiles,
            ...(skippedFiles.length > 0 ? { skippedFiles } : {}),
          }
        : { ok: true, sessionId: id }
    } catch (error) {
      if (backups !== null) {
        try {
          await rollbackRewrite(id, backups)
        } catch (rollbackError) {
          ctx.logger.warn(
            new Error(`edit-message: rollback failed for "${id}"; backup retained`, {
              cause: rollbackError instanceof Error ? rollbackError : new Error(String(rollbackError)),
            }),
          )
          throw new RewriteFailure('RECOVERY', `session "${id}" rollback failed`, {
            cause: rollbackError,
          })
        }
      } else {
        await resumeQuietly(id)
      }
      throw error
    }
  }

  function rewrite(body, mode = 'rewrite') {
    const id = body?.sessionId
    if (typeof id === 'string' && rewrites.has(id)) {
      return Promise.reject(new RewriteFailure('BUSY', `session "${id}" is already being edited`))
    }
    const task = rewriteUnlocked(body, mode).finally(() => {
      if (rewrites.get(id) === task) rewrites.delete(id)
    })
    if (typeof id === 'string') rewrites.set(id, task)
    return task
  }

  async function readJson(req) {
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > MAX_BODY_BYTES) throw new Error('edit-message: request body too large')
      chunks.push(chunk)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }

  function send(res, status, body) {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    })
    res.end(JSON.stringify(body))
  }

  function originAllowed(origin, req) {
    if (origin === undefined) return true
    let url
    try {
      url = new URL(origin)
    } catch {
      return false
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false

    // Direct local use is reached through the webServer origin. Reverse-proxied
    // deployments instead carry the public host in Host/X-Forwarded-Host.
    const forwardedHost = String(req.headers['x-forwarded-host'] ?? '')
      .split(',')[0]
      .trim()
    for (const host of [req.headers.host, forwardedHost]) {
      if (typeof host !== 'string' || host.length === 0) continue
      try {
        if (new URL(`${url.protocol}//${host}`).host === url.host) return true
      } catch {}
    }

    const loopback =
      url.hostname === '127.0.0.1' ||
      url.hostname === 'localhost' ||
      url.hostname === '[::1]' ||
      url.hostname === '::1'
    if (!loopback) return false
    let server
    try {
      server = new URL(ctx.webServer.getOrigin())
    } catch {
      return false
    }
    return url.port === server.port
  }

  function failureStatus(code) {
    if (code === 'NOT_FOUND' || code === 'NO_LOG') return 404
    if (code === 'FORBIDDEN') return 403
    if (code === 'BUSY') return 409
    if (
      code === 'STALE' ||
      code === 'BAD_ID' ||
      code === 'BAD_SEQ' ||
      code === 'BAD_TEXT' ||
      code === 'BAD_TIME_ZONE'
    ) {
      return 400
    }
    if (code === 'UNAVAILABLE') return 503
    return 500
  }

  function createHandler(mode) {
    return async function handler(req, res) {
      if (req.method !== 'POST') return send(res, 405, { ok: false, code: 'METHOD' })
      if (req.headers['x-dsh-edit-message'] !== '1') {
        return send(res, 403, { ok: false, code: 'FORBIDDEN' })
      }
      if (!originAllowed(req.headers.origin, req)) return send(res, 403, { ok: false, code: 'ORIGIN' })
      if (!String(req.headers['content-type'] ?? '').includes('application/json')) {
        return send(res, 415, { ok: false, code: 'CONTENT_TYPE' })
      }

      let body
      try {
        body = await readJson(req)
      } catch {
        return send(res, 400, { ok: false, code: 'BODY' })
      }

      try {
        const result = mode === 'revert-preview' ? await previewRevert(body) : await rewrite(body, mode)
        return send(res, 200, result)
      } catch (error) {
        if (error instanceof RewriteFailure) {
          return send(res, failureStatus(error.code), {
            ok: false,
            code: error.code,
          })
        }
        ctx.logger.warn(error instanceof Error ? error : new Error(String(error)))
        return send(res, 500, {
          ok: false,
          code: 'INTERNAL',
        })
      }
    }
  }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: ROUTE,
        handler: createHandler('rewrite'),
      }),
    'edit-message: rewrite route',
  )
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: REVERT_ROUTE,
        handler: createHandler('revert'),
      }),
    'edit-message: revert route',
  )
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: REVERT_PREVIEW_ROUTE,
        handler: createHandler('revert-preview'),
      }),
    'edit-message: revert preview route',
  )
}
