const ROUTE = '/powertools/settings'
const MAX_BODY_BYTES = 4096
const STAGE_UPDATES_RULE = 'During this task, communicate brief visible progress updates in the user-facing response alongside tool calls. Before the first substantial tool action, write one concise sentence explaining the immediate next action and its purpose. After a meaningful finding, change of direction, or a few execution steps, write one or two concise sentences stating the result and next action. These are intermediate updates, not final answers: continue executing the task after each update. Do not narrate every command. Do not put updates only in private thinking, tool summaries, task artifacts, or notifications. Use the user language. Never invent progress or expose private reasoning.'
const EFFICIENT_IO_RULE = 'Reduce unnecessary model round trips while respecting the task and platform permissions. Locate relevant files and symbols with available purpose-built search tools first. Batch already-known, independent searches and file reads in the same tool round when supported. Keep dependent operations sequential, honor the requested order, read sufficient surrounding code once, reuse unchanged information, and prefer focused edits that preserve unrelated work.'
const BUNDLED_RULES = 'When presenting session statistics, keep telemetry formatting clean and avoid middle-dot separators. For session branching, use DSH native Fork conversation behavior; never replace it with a summary, transcript export, or a new-conversation prompt.'

export const inject = ['webServer', 'systemPrompt']

export function apply(ctx) {
  let preferences = { efficientIO: false, bundledRules: true, stageUpdates: false }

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

  async function readJson(req) {
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > MAX_BODY_BYTES) throw new Error('request body too large')
      chunks.push(chunk)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }

  async function handler(req, res) {
    if (req.method !== 'POST') return send(res, 405, { ok: false, code: 'METHOD' })
    if (req.headers['x-dsh-powertools'] !== '1') return send(res, 403, { ok: false, code: 'FORBIDDEN' })
    if (!originAllowed(req.headers.origin, req)) return send(res, 403, { ok: false, code: 'ORIGIN' })
    if (!String(req.headers['content-type'] ?? '').includes('application/json')) {
      return send(res, 415, { ok: false, code: 'CONTENT_TYPE' })
    }
    const contentLength = Number(req.headers['content-length'])
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return send(res, 413, { ok: false, code: 'BODY' })
    }
    let body
    try { body = await readJson(req) } catch { return send(res, 400, { ok: false, code: 'BODY' }) }
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || typeof body.efficientIO !== 'boolean' || typeof body.bundledRules !== 'boolean'
      || typeof body.stageUpdates !== 'boolean') {
      return send(res, 400, { ok: false, code: 'SETTINGS' })
    }
    preferences = { efficientIO: body.efficientIO, bundledRules: body.bundledRules, stageUpdates: body.stageUpdates }
    return send(res, 200, { ok: true })
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE, handler }), 'powertools: settings route')
  const disposePrompt = ctx.on('system-prompt/assemble', async (assembly, _context, next) => {
    const current = typeof next === 'function' ? await next() : assembly
    if (!current || typeof current !== 'object') return current
    const sections = Array.isArray(current.sections) ? current.sections : []
    const additions = [
      ...(preferences.bundledRules ? [{ name: 'powertools:conversation-rules', text: BUNDLED_RULES, interpolate: false }] : []),
      ...(preferences.efficientIO ? [{ name: 'powertools:efficient-io', text: EFFICIENT_IO_RULE, interpolate: false }] : []),
      ...(preferences.stageUpdates ? [{ name: 'powertools:stage-updates', text: STAGE_UPDATES_RULE, interpolate: false }] : []),
    ]
    const ownedNames = new Set(['powertools:conversation-rules', 'powertools:efficient-io', 'powertools:stage-updates'])
    if (!additions.length) return { ...current, sections: sections.filter(section => !ownedNames.has(section?.name)) }
    return { ...current, sections: [...sections.filter(section => !ownedNames.has(section?.name)), ...additions] }
  })
  ctx.effect(() => () => {
    preferences = { efficientIO: false, bundledRules: false, stageUpdates: false }
    disposePrompt()
  }, 'powertools: prompt settings')
}
