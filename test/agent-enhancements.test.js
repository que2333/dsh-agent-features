import assert from 'node:assert/strict'
import test from 'node:test'
import { apply } from '../powertools/host/agent-enhancements.js'

function makeContext() {
  let promptHandler, route, disposals = []
  const ctx = {
    webServer: {
      getOrigin: () => 'http://127.0.0.1:3000',
      register(value) { route = value; return () => { route = null } },
    },
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') disposals.push(dispose) },
    on(event, handler) { assert.equal(event, 'system-prompt/assemble'); promptHandler = handler; return () => { promptHandler = null } },
  }
  apply(ctx)
  return {
    ctx,
    get route() { return route },
    async assemble(seed = { sections: [{ name: 'native', text: 'native' }], tools: [] }) {
      return promptHandler(seed, {}, async () => seed)
    },
    dispose() { for (const fn of disposals.reverse()) fn() },
  }
}

async function post(route, body, { headers = {}, chunks = [Buffer.from(JSON.stringify(body))] } = {}) {
  const req = {
    method: 'POST',
    headers: { 'x-dsh-powertools': '1', 'content-type': 'application/json', ...headers },
    async *[Symbol.asyncIterator]() { yield* chunks },
  }
  let status, response
  const res = { writeHead(code) { status = code }, end(data) { response = JSON.parse(data) } }
  await route.handler(req, res)
  return { status, response }
}

test('prompt additions are independently controlled and preserve other sections and tools', async () => {
  const host = makeContext()
  const initial = await host.assemble()
  assert.ok(initial.sections.some(section => section.name === 'powertools:conversation-rules'))
  assert.equal(initial.sections.some(section => section.name === 'powertools:efficient-io'), false)
  assert.equal(initial.sections.some(section => section.name === 'powertools:stage-updates'), false)

  assert.equal((await post(host.route, { efficientIO: true, bundledRules: false, stageUpdates: true })).status, 200)
  const changed = await host.assemble({ sections: [{ name: 'native', text: 'keep' }, { name: 'another-plugin', text: 'also keep' }], tools: ['tool'] })
  assert.deepEqual(changed.sections.map(section => section.name), ['native', 'another-plugin', 'powertools:efficient-io', 'powertools:stage-updates'])
  assert.deepEqual(changed.tools, ['tool'])
  assert.match(changed.sections.find(section => section.name === 'powertools:efficient-io').text, /Batch already-known, independent searches/)
  assert.match(changed.sections.find(section => section.name === 'powertools:stage-updates').text, /brief visible progress updates/)

  assert.equal((await post(host.route, { efficientIO: false, bundledRules: false, stageUpdates: false })).status, 200)
  const disabled = await host.assemble(changed)
  assert.deepEqual(disabled.sections.map(section => section.name), ['native', 'another-plugin'])
  host.dispose()
})

test('settings route rejects invalid and cross-origin updates', async () => {
  const host = makeContext()
  assert.equal((await post(host.route, {}, { headers: { origin: 'https://attacker.example' } })).status, 403)
  assert.equal((await post(host.route, { efficientIO: 1, bundledRules: true, stageUpdates: false })).status, 400)
  const oversized = Buffer.alloc(5000, 0x20)
  assert.equal((await post(host.route, null, { chunks: [oversized] })).status, 400)
  host.dispose()
  assert.equal(host.route, null)
})
