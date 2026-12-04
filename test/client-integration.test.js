import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import * as ReactDOM from 'react-dom'
import { JSDOM } from 'jsdom'

test('settings render, archive mounts, and disabling restores native slots and styles', async () => {
  const dom = new JSDOM('<html><head><title>DSH</title></head><body><div id="root"></div></body></html>', { url: 'https://dsh.test', runScripts: 'outside-only', pretendToBeVisual: true })
  const saved = new Map()
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'MutationObserver']) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] }) }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  let client
  const entries = [], dictionaries = new Map(), effects = []
  const list = { ids: [], byId: {} }, workspaces = { items: [], archivedSessionIds: [] }
  const session = { running: false, id: 'session-test' }
  const chat = { navigation: { items: () => [] }, legacy: { nodes: [] } }
  const projections = { contextPressure: { projectedTokens: 12800, contextWindow: 128000 }, tokenUsage: { uncachedInputTokens: 10, cacheReadTokens: 90, outputTokens: 40 }, sessionStats: { turns: 1, steps: 1, llmMs: 2200, toolMs: 300, ttftMs: 200, ttftSteps: 1, decodeMs: 2000, decodeTokens: 40 }, todos: [{ content: '读取项目', status: 'completed' }, { content: '验证界面', status: 'in_progress' }] }
  const common = { sessionId: 'session-test', useSession: fn => fn(session), useSessions: fn => fn(list), useWorkspaces: fn => fn(workspaces), useSessionStatus: fn => fn(new Map()), useChat: fn => fn(chat), useProjection: name => projections[name] }
  const makeContext = (cleanup = effects) => {
    const ctx = {
      sessions: { list: { getSnapshot: () => list } }, workspaces: { list: { getSnapshot: () => workspaces } },
      uiWorkspace: { unarchiveSession() {}, openSession() {} },
      sidebarRightTabs: { register: () => () => {} },
      sidebarRight: { tabsIn: () => [], closeIn() {}, openTab() {} },
      layout: { selectPanel() {}, panelInfo: { getSnapshot: () => ({ activePanelId: null }) } },
      locale: { register: (ns, dict) => { dictionaries.set(ns, dict.zh); return () => dictionaries.delete(ns) }, bind: ns => (key, args = {}) => { let text = dictionaries.get(ns)?.[key] ?? key; for (const [k,v] of Object.entries(args)) text = text.replaceAll(`{${k}}`, v); return text } },
      effect(fn) { const effect = fn(); const dispose = typeof effect === 'function' ? effect : () => {}; cleanup.push(dispose); return dispose },
      plugin(p) { const own = []; p.apply(makeContext(own)); let done = false; return { dispose() { if (done) return; done = true; own.reverse().forEach(fn => fn()) } } },
    }
    ctx.slots = {
      register(options, component) { const entry = { options, component }; entries.push(entry); const dispose = () => { const index = entries.indexOf(entry); if (index >= 0) entries.splice(index, 1) }; cleanup.push(dispose); return dispose },
      inject(name, fn) { const dispose = fn(); cleanup.push(dispose); return dispose },
    }
    return ctx
  }
  dom.window.__ModuleLoader__ = { load(module) { client = module.factory(id => id === 'react' ? React : id === 'react-dom' ? ReactDOM : new Proxy({}, { get: () => props => React.createElement('svg', { ...props, 'aria-hidden': true }) })) } }
  vm.runInContext(readFileSync(new URL('../powertools/client.js', import.meta.url), 'utf8'), dom.getInternalVMContext())
  const ctx = makeContext()
  client.apply(ctx)
  const renderSlot = name => entries.filter(e => e.options.name === name).map((e,i) => React.createElement(e.component, { ...common, ...e.options.inject?.(), t: ctx.locale.bind(e.options.locale), renderSlot, key: i }))
  const main = entries.find(e => e.options.name === 'main' && e.options.key === 'dsh-powertools')
  const root = createRoot(document.getElementById('root'))
  try {
    await act(async () => root.render(React.createElement(main.component, { ...common, renderSlot })))
    assert.match(document.body.textContent, /常规与外观/)
    assert.ok(document.querySelector('[role=switch][aria-label="启用 Powertools"]'))
    const click = async label => { const target = [...document.querySelectorAll('button')].find(e => e.textContent === label || e.getAttribute('aria-label') === label); assert.ok(target, label); await act(async () => target.click()) }
    await click('已归档聊天')
    assert.match(document.body.textContent, /已归档/)
    await click('常规与外观')
    await click('启用 Powertools')
    assert.equal(entries.some(e => e.options.name === 'conversation.chat.node' && e.options.key === 'user'), false)
    assert.equal(entries.some(e => e.options.id === 'activity'), false)
    assert.equal(entries.some(e => e.options.id === 'todo'), false)
    assert.equal(document.querySelector('style[data-dsh-powertools-features]').textContent, '')
    assert.match(document.body.textContent, /增强已暂停/)
    await click('启用 Powertools')
    assert.equal(entries.filter(e => e.options.name === 'conversation.chat.node' && e.options.key === 'user').length, 1)
    const stats = entries.find(e => e.options.id === 'powertools.stats')
    await act(async () => root.render(React.createElement(stats.component, common)))
    assert.match(document.body.textContent, /10%/)
    assert.match(document.body.textContent, /20.0 tok\/s/)
    await click('上下文统计')
    assert.match(document.body.textContent, /90.0%/)
    const progress = entries.find(e => e.options.id === 'todo')
    await act(async () => root.render(React.createElement(progress.component, common)))
    assert.equal(document.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), '1')
    assert.match(document.body.textContent, /验证界面/)
    await act(async () => root.unmount())
    effects.reverse().forEach(fn => fn())
    assert.equal(document.querySelector('style[data-dsh-powertools]'), null)
    assert.equal(document.querySelector('style[data-dsh-powertools-features]'), null)
    assert.equal(entries.length, 0)
  } finally {
    dom.window.close()
    for (const [key, desc] of saved) { if (desc) Object.defineProperty(globalThis, key, desc); else delete globalThis[key] }
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})
