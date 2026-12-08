import { readdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

const ROUTE = '/powertools/telemetry'
const CACHE_TTL_MS = 3000

export const inject = ['webServer']

function toNum(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function summarizeRecord(id, data, mtimeMs) {
  const record = data?.record
  const rows = record?.rows
  if (!rows || typeof rows !== 'object') return null
  const identity = record?.identity ?? {}
  const stats = rows.sessionStats?.val ?? {}
  const totals = rows.tokenUsage?.val?.totals ?? {}
  const modelSel = rows.modelSelection?.val ?? {}
  const chosen = modelSel.lastUsed ?? modelSel.pending ?? null
  const meta = rows.sessionListMetadata?.val ?? {}
  const pressure = rows.contextPressure?.val ?? {}
  const hasError = Boolean(rows.promptError?.val || rows.lastError?.val)

  const uncachedInputTokens = toNum(totals.uncachedInputTokens)
  const cacheReadTokens = toNum(totals.cacheReadTokens)
  const cacheWriteTokens = toNum(totals.cacheWriteTokens)
  const outputTokens = toNum(totals.outputTokens)
  const inputTokens = uncachedInputTokens + cacheReadTokens + cacheWriteTokens

  return {
    id,
    title: typeof rows.title?.val === 'string' ? rows.title.val : '',
    cwd: typeof identity.cwd === 'string' ? identity.cwd : '',
    createdAt: toNum(identity.createdAt),
    lastPromptAt: toNum(meta.lastPromptAt),
    updatedAt: Math.max(toNum(meta.lastPromptAt), toNum(mtimeMs), toNum(identity.createdAt)),
    blank: Boolean(meta.blank),
    model: typeof chosen?.model === 'string' ? chosen.model : '',
    provider: typeof chosen?.provider === 'string' ? chosen.provider : '',
    reasoningEffort: typeof chosen?.reasoningEffort === 'string' ? chosen.reasoningEffort : '',
    turns: toNum(stats.turns),
    steps: toNum(stats.steps),
    llmMs: toNum(stats.llmMs),
    toolMs: toNum(stats.toolMs),
    ttftMs: toNum(stats.ttftMs),
    ttftSteps: toNum(stats.ttftSteps),
    decodeMs: toNum(stats.decodeMs),
    decodeTokens: toNum(stats.decodeTokens),
    uncachedInputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    contextUsed: toNum(pressure.pressureTokens ?? pressure.projectedTokens),
    contextWindow: toNum(pressure.contextWindow),
    hasError,
  }
}

export function apply(ctx) {
  const dshHome = process.env.DSH_HOME ?? path.join(homedir(), '.dsh')
  const cacheRoot = path.join(dshHome, 'storages', 'session_projcache', 'sessions')
  let cached = null
  let cachedAt = 0

  function send(res, status, body) {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    })
    res.end(JSON.stringify(body))
  }

  function originAllowed(origin, req) {
    if (origin === undefined) return true
    let url
    try { url = new URL(origin) } catch { return false }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
    for (const host of [req.headers.host, String(req.headers['x-forwarded-host'] ?? '').split(',')[0].trim()]) {
      if (!host) continue
      try { if (new URL(`${url.protocol}//${host}`).host === url.host) return true } catch {}
    }
    const loopback = ['127.0.0.1', 'localhost', '[::1]', '::1'].includes(url.hostname)
    if (!loopback) return false
    try { return url.port === new URL(ctx.webServer.getOrigin()).port } catch { return false }
  }

  async function collectSessions(forceFresh) {
    const now = Date.now()
    if (!forceFresh && cached && now - cachedAt < CACHE_TTL_MS) return cached
    let entries
    try {
      entries = await readdir(cacheRoot, { withFileTypes: true })
    } catch {
      cached = { ok: true, generatedAt: now, sessions: [] }
      cachedAt = now
      return cached
    }
    const jsonFiles = entries.filter(entry => entry.isFile() && entry.name.endsWith('.json'))
    const results = await Promise.all(jsonFiles.map(async entry => {
      const fullPath = path.join(cacheRoot, entry.name)
      try {
        const [raw, info] = await Promise.all([readFile(fullPath, 'utf8'), stat(fullPath)])
        return summarizeRecord(entry.name.slice(0, -5), JSON.parse(raw), info.mtimeMs)
      } catch {
        return null
      }
    }))
    cached = {
      ok: true,
      generatedAt: now,
      sessions: results.filter(Boolean).sort((a, b) => b.updatedAt - a.updatedAt),
    }
    cachedAt = now
    return cached
  }

  async function handler(req, res) {
    if (req.method !== 'GET') return send(res, 405, { ok: false, code: 'METHOD' })
    if (req.headers['x-dsh-powertools'] !== '1') return send(res, 403, { ok: false, code: 'FORBIDDEN' })
    if (!originAllowed(req.headers.origin, req)) return send(res, 403, { ok: false, code: 'ORIGIN' })
    const rawUrl = String(req.url ?? '')
    const forceFresh = rawUrl.includes('fresh=1')
    const payload = await collectSessions(forceFresh)
    return send(res, 200, payload)
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE, handler }), 'powertools: telemetry route')
}
