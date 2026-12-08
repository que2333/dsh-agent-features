import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'

import { apply } from '../index.js'

const SESSION_ID = 'session-edit-message-test'
const PROJECT_DIR = '--test-project--'
const INITIAL_EVENTS = [
  { type: 'turn/start', seq: 0, time: 1, data: { turn: 1 } },
  {
    type: 'user/message',
    seq: 1,
    time: 2,
    data: {
      id: 'old-1',
      role: 'user',
      content: [{ type: 'text', text: 'first' }],
      source: { kind: 'user', rpcId: 'rpc-1' },
    },
    surfaceOp: 'append',
  },
  { type: 'turn/end', seq: 2, time: 3, data: { turn: 1 } },
  { type: 'turn/start', seq: 3, time: 4, data: { turn: 2 } },
  {
    type: 'user/message',
    seq: 4,
    time: 5,
    data: {
      id: 'old-2',
      role: 'user',
      content: [
        { type: 'text', text: 'second' },
        { type: 'image', attachment: { attachmentId: 'attachment-1' } },
      ],
      source: { kind: 'user', rpcId: 'rpc-2' },
    },
    surfaceOp: 'append',
  },
  { type: 'turn/end', seq: 5, time: 6, data: { turn: 2 } },
]

const QUEUED_EVENTS = [
  { type: 'turn/start', seq: 0, time: 1, data: { turn: 1 } },
  {
    type: 'user/message',
    seq: 1,
    time: 2,
    data: {
      id: 'queued-1',
      role: 'user',
      content: [{ type: 'text', text: 'first' }],
      source: { kind: 'user', rpcId: 'rpc-queued-1' },
    },
    surfaceOp: 'append',
  },
  { type: 'turn/end', seq: 2, time: 3, data: { turn: 1 } },
  {
    type: 'agent/inbox/spliced',
    seq: 3,
    time: 4,
    data: {
      target: 'next-turn',
      start: 0,
      inserted: [
        {
          id: 'queued-2',
          role: 'user',
          content: [{ type: 'text', text: 'queued original' }],
          source: { kind: 'user', rpcId: 'rpc-queued-2' },
        },
      ],
    },
  },
  { type: 'turn/start', seq: 4, time: 5, data: { turn: 2 } },
  {
    type: 'agent/inbox/spliced',
    seq: 5,
    time: 6,
    data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] },
  },
  { type: 'step/start', seq: 6, time: 7, data: { turn: 2, step: 1 } },
  {
    type: 'user/message',
    seq: 7,
    time: 8,
    data: {
      id: 'queued-2',
      role: 'user',
      content: [{ type: 'text', text: 'queued original' }],
      source: { kind: 'user', rpcId: 'rpc-queued-2' },
    },
    surfaceOp: 'append',
  },
  { type: 'turn/end', seq: 8, time: 9, data: { turn: 2 } },
]

async function makeHarness({
  followupFails = false,
  followupSync = false,
  events = INITIAL_EVENTS,
  legacyInspect = false,
  sessionQueryAvailable = true,
  sessionQueryError = null,
  sessionQueryMode = 'observe',
} = {}) {
  const prevDshHome = process.env.DSH_HOME
  const home = await mkdtemp(path.join(tmpdir(), 'edit-message-test-'))
  process.env.DSH_HOME = home
  const projectDir = path.join(home, 'project')
  await mkdir(projectDir, { recursive: true })
  const sessionsRoot = path.join(home, 'sessions')
  const sessionDir = path.join(sessionsRoot, PROJECT_DIR, SESSION_ID)
  const logPath = path.join(sessionDir, 'session.v4.jsonl.zstd')
  await mkdir(sessionDir, { recursive: true })
  await writeFile(logPath, 'original-log')

  const listenersByEvent = new Map()
  const agents = new Map()
  let createdHeader
  let followed
  let appendedEvents
  const routes = new Map()
  let cacheDeletes = 0
  let sessionReads = 0

  const persistence = {
    root: sessionsRoot,
    async create(header) {
      createdHeader = header
      await mkdir(sessionDir, { recursive: true })
      await writeFile(logPath, 'rewritten-log')
      return {
        async append(events) {
          appendedEvents = events
        },
        async flush() {},
        async close() {},
      }
    },
    async flush() {},
  }

  const meta = {
    type: 'session',
    version: 4,
    id: SESSION_ID,
    createdAt: 1,
    cwd: projectDir,
    isSeeded: false,
  }
  const session = { id: SESSION_ID, header: meta }
  const inspect = async () => ({
    meta,
    inheritedEventCount: 0,
    events,
  })
  const sessionQuery = sessionQueryAvailable
    ? {
        ...(sessionQueryMode === 'observe'
          ? {
              async observeSession(sessionId, options) {
                sessionReads += 1
                assert.equal(sessionId, SESSION_ID)
                assert.deepEqual(options, { projectionMode: 'none' })
                if (sessionQueryError !== null) throw sessionQueryError
                const inspection = await inspect()
                return {
                  header: inspection.meta,
                  inheritedEventCount: inspection.inheritedEventCount,
                  events: inspection.events,
                  [Symbol.dispose]() {},
                }
              },
            }
          : {}),
        ...(sessionQueryMode === 'observe' || sessionQueryMode === 'read'
          ? {
              async readSession(sessionId) {
                sessionReads += 1
                assert.equal(sessionId, SESSION_ID)
                if (sessionQueryError !== null) throw sessionQueryError
                return {
                  session: meta,
                  inheritedEventCount: 0,
                  events,
                }
              },
            }
          : {}),
      }
    : undefined
  const sessionController = {
    async resolveAgent() {
      const agent = {
        id: SESSION_ID,
        followup(message) {
          followed = message
          if (followupFails) throw new Error('followup failed')
          const emit = () => {
            for (const listener of listenersByEvent.get('session/event') ?? []) {
              listener(session, {
                ...(followupSync
                  ? {
                      type: 'agent/inbox/spliced',
                      data: { target: 'next-turn', start: 0, inserted: [message] },
                    }
                  : {
                      type: 'user/message',
                      data: {
                        ...message,
                        source: { ...message.source, rpcId: message.source.rpcId },
                      },
                    }),
              })
            }
          }
          if (followupSync) emit()
          else queueMicrotask(emit)
        },
      }
      agents.set(SESSION_ID, agent)
      return { agent }
    },
  }
  if (legacyInspect) {
    sessionController.inspect = async () => ({
      meta,
      inheritedEventCount: 0,
      events,
    })
  }

  const ctx = {
    registry: new Map(),
    remoteAccess: { allows: () => true },
    logger: { warn() {} },
    sessions: { get: () => undefined },
    sessionController,
    webServer: {
      getOrigin: () => 'http://127.0.0.1:59939',
      register(definition) {
        routes.set(definition.path, definition)
        return () => {
          routes.delete(definition.path)
        }
      },
    },
    effect(effect) {
      effect()
      return () => {}
    },
    get(name) {
      if (name === 'sessionPersistence') return persistence
      if (name === 'agents') return agents
      if (name === 'sessionQuery') return sessionQueryAvailable ? sessionQuery : undefined
      if (name === 'fs') {
        return { processPath: (target) => (typeof target === 'string' ? target : target?.path) }
      }
      if (name === 'sessionProjectionCache') {
        return {
          table: {
            async delete() {
              cacheDeletes += 1
              return true
            },
          },
        }
      }
      return undefined
    },
    on(name, listener) {
      let bucket = listenersByEvent.get(name)
      if (!bucket) {
        bucket = new Set()
        listenersByEvent.set(name, bucket)
      }
      bucket.add(listener)
      return () => bucket.delete(listener)
    },
  }

  apply(ctx)

  async function emit(name, ...args) {
    for (const listener of listenersByEvent.get(name) ?? []) {
      await listener(...args)
    }
  }

  async function runToolHook(exec, fn) {
    const pre = [...(listenersByEvent.get('tools/pre-execute') ?? [])]
    let index = 0
    const next = async () => {
      if (index < pre.length) {
        const hook = pre[index++]
        return hook(exec, next)
      }
      return fn()
    }
    return next()
  }

  async function runFsIntent(kind, target, actor) {
    const hooks = [...(listenersByEvent.get(kind) ?? [])]
    let index = 0
    const next = async () => {
      if (index < hooks.length) {
        const hook = hooks[index++]
        return hook(target, actor, next)
      }
      return { ok: true }
    }
    return next()
  }

  async function request(body, headers = {}, routePath = '/edit-message/rewrite') {
    const req = Readable.from([Buffer.from(JSON.stringify(body))])
    req.method = 'POST'
    req.headers = {
      'content-type': 'application/json',
      'x-dsh-edit-message': '1',
      origin: 'http://127.0.0.1:59939',
      ...headers,
    }
    let status = 0
    let responseBody
    const res = {
      writeHead(nextStatus) {
        status = nextStatus
      },
      end(value) {
        responseBody = JSON.parse(value)
      },
    }
    const targetRoute = routes.get(routePath)
    assert.ok(targetRoute, `missing registered route ${routePath}`)
    await targetRoute.handler(req, res)
    return { status, body: responseBody }
  }

  function revert(body, headers = {}) {
    return request(body, headers, '/edit-message/revert')
  }

  function previewRevert(body, headers = {}) {
    return request(body, headers, '/edit-message/revert-preview')
  }

  return {
    request,
    revert,
    previewRevert,
    emit,
    runToolHook,
    runFsIntent,
    session,
    home,
    projectDir,
    sessionDir,
    logPath,
    get createdHeader() {
      return createdHeader
    },
    get followed() {
      return followed
    },
    get appendedEvents() {
      return appendedEvents
    },
    get cacheDeletes() {
      return cacheDeletes
    },
    get sessionReads() {
      return sessionReads
    },
    async cleanup() {
      if (prevDshHome === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = prevDshHome
      await rm(home, { recursive: true, force: true })
    },
  }
}

test('rewinds the containing turn and resends with the original attachment', async () => {
  const harness = await makeHarness()
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'edited second',
      clientTimeZone: 'Asia/Shanghai',
    })

    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { ok: true, sessionId: SESSION_ID })
    assert.equal(harness.createdHeader.createdAt, 1)
    assert.deepEqual(harness.appendedEvents, INITIAL_EVENTS.slice(0, 3))
    assert.equal(harness.followed.content[0].text, 'edited second')
    assert.deepEqual(harness.followed.content[1], {
      type: 'image',
      attachment: { attachmentId: 'attachment-1' },
    })
    assert.equal(harness.followed.source.kind, 'user')
    assert.equal(await readFile(harness.logPath, 'utf8'), 'rewritten-log')
    assert.ok(harness.sessionReads >= 2)
    assert.ok(harness.cacheDeletes >= 1)
  } finally {
    await harness.cleanup()
  }
})

test('uses the DSH 0.2.2 session query when inspect is removed', async () => {
  const harness = await makeHarness()
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'edited with session query',
    })

    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { ok: true, sessionId: SESSION_ID })
    assert.equal(harness.followed.content[0].text, 'edited with session query')
    assert.equal(await readFile(harness.logPath, 'utf8'), 'rewritten-log')
    assert.ok(harness.sessionReads >= 2)
  } finally {
    await harness.cleanup()
  }
})

test('uses the legacy sessionController inspector when sessionQuery is unavailable', async () => {
  const harness = await makeHarness({ legacyInspect: true, sessionQueryAvailable: false })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'edited through legacy inspection',
    })

    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { ok: true, sessionId: SESSION_ID })
    assert.equal(harness.sessionReads, 0)
    assert.equal(harness.followed.content[0].text, 'edited through legacy inspection')
  } finally {
    await harness.cleanup()
  }
})

test('falls back to readSession when observeSession is unavailable', async () => {
  const harness = await makeHarness({ sessionQueryMode: 'read' })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'edited through readSession',
    })

    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { ok: true, sessionId: SESSION_ID })
    assert.ok(harness.sessionReads >= 2)
    assert.equal(harness.followed.content[0].text, 'edited through readSession')
  } finally {
    await harness.cleanup()
  }
})

test('does not report an unexpected session-read failure as a missing session', async () => {
  const harness = await makeHarness({
    sessionQueryError: new Error('session query failed'),
  })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'must not be applied',
    })

    assert.equal(response.status, 500)
    assert.deepEqual(response.body, { ok: false, code: 'INTERNAL' })
    assert.equal(harness.followed, undefined)
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')
  } finally {
    await harness.cleanup()
  }
})

test('maps the typed session-not-found error to a missing session', async () => {
  const harness = await makeHarness({
    sessionQueryError: Object.assign(new Error('session not found'), {
      code: 'SESSION_QUERY_SESSION_NOT_FOUND',
    }),
  })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'must not be applied',
    })

    assert.equal(response.status, 404)
    assert.deepEqual(response.body, { ok: false, code: 'NOT_FOUND' })
    assert.equal(harness.followed, undefined)
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')
  } finally {
    await harness.cleanup()
  }
})

test('restores the original log when resend fails', async () => {
  const harness = await makeHarness({ followupFails: true })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'edited second',
    })

    assert.equal(response.status, 500)
    assert.deepEqual(response.body, { ok: false, code: 'INTERNAL' })
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')
  } finally {
    await harness.cleanup()
  }
})

test('accepts a message that is durably queued synchronously', async () => {
  const harness = await makeHarness({ followupSync: true })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      text: 'edited second',
    })

    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { ok: true, sessionId: SESSION_ID })
    assert.equal(harness.followed.content[0].text, 'edited second')
  } finally {
    await harness.cleanup()
  }
})

test('removes the old queued inbox message before turn/start', async () => {
  const harness = await makeHarness({ events: QUEUED_EVENTS, followupSync: true })
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 7,
      messageId: 'queued-2',
      messageRpcId: 'rpc-queued-2',
      text: 'edited queued message',
    })

    assert.equal(response.status, 200)
    assert.deepEqual(harness.appendedEvents.slice(0, 4), QUEUED_EVENTS.slice(0, 4))
    assert.deepEqual(harness.appendedEvents.at(-1).data, {
      target: 'next-turn',
      start: 0,
      removedCount: 1,
      inserted: [],
    })
    assert.equal(harness.followed.content[0].text, 'edited queued message')
  } finally {
    await harness.cleanup()
  }
})

test('rejects a stale message identity before changing the session', async () => {
  const harness = await makeHarness()
  try {
    const response = await harness.request({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'different-message',
      messageRpcId: 'rpc-2',
      text: 'edited second',
    })

    assert.equal(response.status, 400)
    assert.deepEqual(response.body, { ok: false, code: 'STALE' })
    assert.equal(harness.followed, undefined)
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')
  } finally {
    await harness.cleanup()
  }
})

const OLD_SELECTION = { provider: 'old-provider', model: 'old-model', reasoningEffort: 'high' }
const NEW_SELECTION = { provider: 'new-provider', model: 'new-model', reasoningEffort: 'low' }
const header = (config, adapterDefaults) => ({
  type: 'request/header', data: { header: { config, ...(adapterDefaults ? { adapterDefaults } : {}) } },
})
const select = (data) => ({ type: 'model/selection', data })

for (const scenario of [
  { name: 'keeps the newly selected provider, model and effort', tail: [select(NEW_SELECTION)], expected: NEW_SELECTION },
  { name: 'keeps the latest used model when its selection was consumed', tail: [select(NEW_SELECTION), header(NEW_SELECTION)], expected: NEW_SELECTION },
  { name: 'does not let a late old-model request consume a pending new selection', tail: [select(NEW_SELECTION), header(OLD_SELECTION)], expected: NEW_SELECTION },
  { name: 'uses the latest of multiple model changes', tail: [select(NEW_SELECTION), select({ provider: 'third', model: 'third-model' })], expected: { provider: 'third', model: 'third-model' } },
  { name: 'clears the old explicit reasoning effort when the new selection omits it', tail: [select({ provider: 'new-provider', model: 'new-model' })], expected: { provider: 'new-provider', model: 'new-model' } },
  { name: 'keeps an effort-only change on the same route', tail: [select({ ...OLD_SELECTION, reasoningEffort: 'low' })], expected: { ...OLD_SELECTION, reasoningEffort: 'low' } },
  { name: 'keeps adapter-default effort implicit when using the last header', tail: [header(NEW_SELECTION, { reasoningEffort: true })], expected: { provider: 'new-provider', model: 'new-model' } },
  { name: 'does not reset an unchanged route to the deployment default', tail: [], expected: OLD_SELECTION },
]) {
  test(scenario.name, async () => {
    const events = [header(OLD_SELECTION), ...INITIAL_EVENTS, ...scenario.tail]
      .map((event, seq) => ({ ...event, seq, time: seq + 1 }))
    const harness = await makeHarness({ events, followupSync: true })
    try {
      const response = await harness.request({
        sessionId: SESSION_ID, userSeq: 5, messageId: 'old-2', messageRpcId: 'rpc-2', text: 'edited using current model',
      })
      assert.equal(response.status, 200)
      assert.deepEqual(harness.appendedEvents.slice(0, 4), events.slice(0, 4), 'earlier history is preserved')
      const selected = harness.appendedEvents.at(-1)
      assert.equal(selected.type, 'model/selection', 'the resumed agent must receive current model intent before followup')
      assert.deepEqual(selected.data, scenario.expected)
      assert.equal(selected.seq, 4)
      assert.deepEqual(harness.followed.content[1], INITIAL_EVENTS[4].data.content[1], 'attachments survive')
    } finally {
      await harness.cleanup()
    }
  })
}

test('editing the first message retains a model change made after that message', async () => {
  const events = [...INITIAL_EVENTS, select(NEW_SELECTION)].map((event, seq) => ({ ...event, seq, time: seq + 1 }))
  const harness = await makeHarness({ events, followupSync: true })
  try {
    const response = await harness.request({ sessionId: SESSION_ID, userSeq: 1, messageId: 'old-1', text: 'edited first' })
    assert.equal(response.status, 200)
    assert.equal(harness.appendedEvents.length, 1)
    assert.equal(harness.appendedEvents[0].seq, 0)
    assert.deepEqual(harness.appendedEvents[0].data, NEW_SELECTION)
  } finally {
    await harness.cleanup()
  }
})

test('a failed resend restores the original log including the new model selection', async () => {
  const events = [...INITIAL_EVENTS, select(NEW_SELECTION)].map((event, seq) => ({ ...event, seq, time: seq + 1 }))
  const harness = await makeHarness({ events, followupFails: true })
  try {
    const response = await harness.request({ sessionId: SESSION_ID, userSeq: 4, text: 'edited second' })
    assert.equal(response.status, 500)
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')
  } finally {
    await harness.cleanup()
  }
})

test('accepts the public HTTPS origin supplied by a reverse proxy', async () => {
  const harness = await makeHarness()
  try {
    const response = await harness.request({ sessionId: SESSION_ID, userSeq: 4, text: 'edited via proxy' }, {
      host: '127.0.0.1:59939',
      'x-forwarded-host': 'dsh.example.com',
      origin: 'https://dsh.example.com',
    })
    assert.equal(response.status, 200)
    assert.equal(harness.followed.content[0].text, 'edited via proxy')
  } finally {
    await harness.cleanup()
  }
})

test('rejects an unrelated origin without changing the log', async () => {
  const harness = await makeHarness()
  try {
    const response = await harness.request({ sessionId: SESSION_ID, userSeq: 4, text: 'edited' }, {
      host: 'dsh.example.com',
      'x-forwarded-host': 'dsh.example.com',
      origin: 'https://unrelated.example',
    })
    assert.equal(response.status, 403)
    assert.equal(response.body.code, 'ORIGIN')
    assert.equal(harness.followed, undefined)
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')
  } finally {
    await harness.cleanup()
  }
})

test('revert rewinds turn 2 without resending a followup and preserves latest model selection', async () => {
  const events = [...INITIAL_EVENTS, select(NEW_SELECTION)].map((event, seq) => ({ ...event, seq, time: seq + 1 }))
  const harness = await makeHarness({ events })
  try {
    const response = await harness.revert({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
    })
    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { ok: true, sessionId: SESSION_ID, reverted: true, restoredCount: 0, restoredFiles: [] })
    assert.equal(harness.followed, undefined, 'revert must not enqueue a followup message')
    assert.equal(harness.appendedEvents.length, 4)
    assert.deepEqual(harness.appendedEvents.slice(0, 3), events.slice(0, 3))
    assert.equal(harness.appendedEvents[3].type, 'model/selection')
    assert.deepEqual(harness.appendedEvents[3].data, NEW_SELECTION)
    assert.equal(await readFile(harness.logPath, 'utf8'), 'rewritten-log')
  } finally {
    await harness.cleanup()
  }
})

test('revert on turn 1 clears prior turns cleanly and rejects stale message identity', async () => {
  const harness = await makeHarness()
  try {
    const stale = await harness.revert({ sessionId: SESSION_ID, userSeq: 1, messageId: 'wrong-id' })
    assert.equal(stale.status, 400)
    assert.equal(stale.body.code, 'STALE')
    assert.equal(await readFile(harness.logPath, 'utf8'), 'original-log')

    const ok = await harness.revert({ sessionId: SESSION_ID, userSeq: 1, messageId: 'old-1', messageRpcId: 'rpc-1' })
    assert.equal(ok.status, 200)
    assert.deepEqual(ok.body, { ok: true, sessionId: SESSION_ID, reverted: true, restoredCount: 0, restoredFiles: [] })
    assert.equal(harness.followed, undefined)
    assert.equal(harness.appendedEvents, undefined, 'empty prefix writes zero appended events')
  } finally {
    await harness.cleanup()
  }
})

test('revert-preview and revert restore modified, created, and deleted files captured via fs intents', async () => {
  const harness = await makeHarness()
  try {
    const editedFile = path.join(harness.projectDir, 'notes.txt')
    const createdFile = path.join(harness.projectDir, 'created.txt')
    const deletedFile = path.join(harness.projectDir, 'removed.txt')
    await writeFile(editedFile, 'original-v0', 'utf8')
    await writeFile(deletedFile, 'to-be-deleted', 'utf8')

    // Turn 1 (seq 0) modifies notes.txt v0 -> v1
    await harness.emit('session/event', harness.session, { type: 'turn/start', seq: 0, data: { turn: 1 } })
    const exec1 = { agent: { session: harness.session } }
    await harness.runToolHook(exec1, async () => {
      await harness.runFsIntent('fs/edit-intent', editedFile, exec1)
      await writeFile(editedFile, 'turn1-v1', 'utf8')
    })

    // Turn 2 (seq 3) modifies notes.txt again v1 -> v2, creates created.txt, deletes removed.txt
    await harness.emit('session/event', harness.session, { type: 'turn/start', seq: 3, data: { turn: 2 } })
    const exec2 = { agent: { session: harness.session } }
    await harness.runToolHook(exec2, async () => {
      await harness.runFsIntent('fs/edit-intent', editedFile, exec2)
      await writeFile(editedFile, 'turn2-v2', 'utf8')
      await harness.runFsIntent('fs/write-intent', createdFile, exec2)
      await writeFile(createdFile, 'brand-new', 'utf8')
      await harness.runFsIntent('fs/delete-intent', deletedFile, exec2)
      await rm(deletedFile)
    })

    const preview = await harness.previewRevert({ sessionId: SESSION_ID, userSeq: 1, messageId: 'old-1', messageRpcId: 'rpc-1' })
    assert.equal(preview.status, 200)
    assert.equal(preview.body.ok, true)
    assert.equal(preview.body.hasCheckpoint, true)
    assert.deepEqual(preview.body.changes, [
      { display: 'created.txt', action: 'delete' },
      { display: 'notes.txt', action: 'restore' },
      { display: 'removed.txt', action: 'recreate' },
    ])

    const res = await harness.revert({
      sessionId: SESSION_ID,
      userSeq: 1,
      messageId: 'old-1',
      messageRpcId: 'rpc-1',
      restoreFiles: true,
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.ok, true)
    assert.equal(res.body.reverted, true)
    assert.equal(res.body.restoredCount, 3)
    assert.equal(await readFile(editedFile, 'utf8'), 'original-v0')
    assert.equal(await stat(createdFile).catch(() => null), null, 'created file is deleted on restore')
    assert.equal(await readFile(deletedFile, 'utf8'), 'to-be-deleted', 'deleted file is recreated on restore')
  } finally {
    await harness.cleanup()
  }
})

test('revert restores shell-created and modified files in a git workspace without touching git index', async () => {
  const harness = await makeHarness()
  try {
    const trackedFile = path.join(harness.projectDir, 'app.js')
    const untrackedNew = path.join(harness.projectDir, 'shell-new.txt')
    await writeFile(trackedFile, 'console.log("v0")\n', 'utf8')
    execFileSync('git', ['init'], { cwd: harness.projectDir, windowsHide: true })
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: harness.projectDir, windowsHide: true })
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd: harness.projectDir, windowsHide: true })
    execFileSync('git', ['add', 'app.js'], { cwd: harness.projectDir, windowsHide: true })
    execFileSync('git', ['commit', '-m', 'init'], { cwd: harness.projectDir, windowsHide: true })

    await harness.emit('session/event', harness.session, { type: 'turn/start', seq: 3, data: { turn: 2 } })
    const execShell = { agent: { session: harness.session } }
    await harness.runToolHook(execShell, async () => {
      await writeFile(trackedFile, 'console.log("mutated-by-shell")\n', 'utf8')
      await writeFile(untrackedNew, 'generated by shell\n', 'utf8')
    })

    const preview = await harness.previewRevert({ sessionId: SESSION_ID, userSeq: 4, messageId: 'old-2', messageRpcId: 'rpc-2' })
    assert.equal(preview.status, 200)
    assert.equal(preview.body.hasCheckpoint, true)
    assert.deepEqual(preview.body.changes, [
      { display: 'app.js', action: 'restore' },
      { display: 'shell-new.txt', action: 'delete' },
    ])

    const res = await harness.revert({
      sessionId: SESSION_ID,
      userSeq: 4,
      messageId: 'old-2',
      messageRpcId: 'rpc-2',
      restoreFiles: true,
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.restoredCount, 2)
    assert.equal(await readFile(trackedFile, 'utf8'), 'console.log("v0")\n')
    assert.equal(await stat(untrackedNew).catch(() => null), null)
  } finally {
    await harness.cleanup()
  }
})
