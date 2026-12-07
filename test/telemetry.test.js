import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { apply } from '../powertools/host/telemetry.js'

test('telemetry route summarizes session_projcache safely and enforces origin/header guards', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-telemetry-'))
  const prevHome = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  try {
    const sessDir = path.join(dir, 'storages', 'session_projcache', 'sessions')
    await mkdir(sessDir, { recursive: true })
    await writeFile(path.join(sessDir, 'session-a.json'), JSON.stringify({
      version: 7,
      record: {
        identity: { createdAt: 1796000000000, cwd: 'E:\\work\\proj-a' },
        rows: {
          title: { val: '优化构建' },
          modelSelection: { val: { lastUsed: { provider: 'magpie', model: 'workbuddy/deepseek-v4.1-flash', reasoningEffort: 'high' } } },
          sessionListMetadata: { val: { blank: false, lastPromptAt: 1796600000000 } },
          sessionStats: { val: { turns: 3, steps: 12, llmMs: 10000, toolMs: 5000, ttftMs: 3000, ttftSteps: 3, decodeMs: 4000, decodeTokens: 1000 } },
          tokenUsage: { val: { totals: { uncachedInputTokens: 5000, cacheReadTokens: 45000, cacheWriteTokens: 0, outputTokens: 1000 } } },
          contextPressure: { val: { pressureTokens: 50000, contextWindow: 256000 } },
        },
      },
    }))
    let route = null
    const disposals = []
    apply({
      webServer: {
        getOrigin: () => 'http://127.0.0.1:3000',
        register(r) { route = r; return () => { route = null } },
      },
      effect(fn) { const d = fn(); if (typeof d === 'function') disposals.push(d) },
    })
    assert.ok(route)
    const call = async (method = 'GET', headers = { 'x-dsh-powertools': '1' }, url = '/powertools/telemetry') => {
      let status, body
      await route.handler({ method, headers, url }, { writeHead(s) { status = s }, end(raw) { body = JSON.parse(raw) } })
      return { status, body }
    }
    assert.equal((await call('POST')).status, 405)
    assert.equal((await call('GET', {})).status, 403)
    assert.equal((await call('GET', { 'x-dsh-powertools': '1', origin: 'https://evil.example' })).status, 403)
    const ok = await call('GET', { 'x-dsh-powertools': '1', origin: 'http://127.0.0.1:3000' }, '/powertools/telemetry?fresh=1')
    assert.equal(ok.status, 200)
    assert.equal(ok.body.ok, true)
    assert.equal(ok.body.sessions.length, 1)
    assert.equal(ok.body.sessions[0].id, 'session-a')
    assert.equal(ok.body.sessions[0].model, 'workbuddy/deepseek-v4.1-flash')
    assert.equal(ok.body.sessions[0].steps, 12)
    assert.equal(ok.body.sessions[0].inputTokens, 50000)
    assert.equal(ok.body.sessions[0].totalTokens, 51000)
    assert.equal(ok.body.sessions[0].contextUsed, 50000)
    disposals.forEach(fn => fn())
    assert.equal(route, null)
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(dir, { recursive: true, force: true })
  }
})
