import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { DEFAULTS, normalizeSettings, createSettingsStore, contextReading, usageReading, speedReading, formatTokens } from '../powertools/core.js'

test('invalid persisted settings cannot inject CSS through font/color controls', () => {
  const s = normalizeSettings({ enabled: 'false', customFont: 'Arial;}body{display:none}', userBubbleColor: 'url(evil)', userBubbleStrength: 1000, pasteCollapseThreshold: -1, customFontWeight: 123, obsoleteProtocol: 'responses' })
  assert.equal(s.enabled, true)
  assert.doesNotMatch(s.customFont, /[;{}]/)
  assert.equal(s.userBubbleColor, '#2f75c3')
  assert.equal(s.userBubbleStrength, 100)
  assert.equal(s.pasteCollapseThreshold, 200)
  assert.equal(s.customFontWeight, 0)
  assert.equal(s.obsoleteProtocol, undefined)
})
test('persistence preserves disabled settings and reports storage failure', () => {
  const data = new Map(), storage = { getItem: k => data.get(k), setItem: (k,v) => data.set(k,v) }
  const store = createSettingsStore(storage)
  let calls = 0; const stop = store.subscribe(() => calls++)
  store.update({ enabled: false, messageEdit: false, customFont: 'Inter' })
  const restored = createSettingsStore(storage)
  assert.equal(restored.getSnapshot().enabled, false)
  assert.equal(restored.getSnapshot().customFont, 'Inter')
  restored.update({ enabled: true })
  assert.equal(restored.getSnapshot().messageEdit, false)
  stop(); store.update({ compact: false }); assert.equal(calls, 1)
  store.receive('invalid'); assert.equal(store.getSnapshot().compact, false)
  const failed = createSettingsStore({ getItem: () => null, setItem: () => { throw Error('full') } })
  assert.throws(() => failed.update({ enabled: false }), /full/)
  assert.equal(failed.getSnapshot().enabled, true)
})
test('settings expose supported session enhancements without unsafe placeholders', () => {
  assert.equal(DEFAULTS.toolDetails, true)
  assert.equal(DEFAULTS.fileContextMenu, true)
  assert.equal(DEFAULTS.efficientIO, false)
  assert.equal(DEFAULTS.stageUpdates, false)
  assert.equal(DEFAULTS.bundledRules, true)
  for (const key of ['autoAllow', 'sshCommandPaste', 'sidebarFolderDrop']) {
    assert.equal(Object.hasOwn(DEFAULTS, key), false)
  }
})
test('context, cache and speed reflect provider values without inventing missing readings', () => {
  assert.equal(contextReading({ contextWindow: 0, projectedTokens: 12 }), null)
  assert.deepEqual(contextReading({ contextWindow: 100, projectedTokens: 30, pressureTokens: 20 }), { used: 30, total: 100, percent: 30 })
  assert.equal(contextReading({ contextWindow: 100, pressureTokens: 110 }).percent, 100)
  assert.deepEqual(usageReading({ uncachedInputTokens: 10, cacheReadTokens: 70, cacheWriteTokens: 20, outputTokens: 12 }), { input: 100, output: 12, cache: 70 })
  assert.equal(speedReading({ decodeMs: 2000, decodeTokens: 80 }), 40)
  assert.equal(speedReading({ decodeMs: 0, decodeTokens: 80 }), null)
  assert.equal(formatTokens(128000), '128K')
  assert.equal(formatTokens(128000, 'zh'), '12.8万')
  assert.equal(formatTokens(undefined), '—')
})
test('built client exposes one module with no protocol or prompt hooks', () => {
  let module
  const source = readFileSync(new URL('../powertools/client.js', import.meta.url), 'utf8')
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load: value => { module = value } } } })
  assert.equal(module.id, '@que2333/dsh-agent-features')
  assert.equal(typeof module.factory, 'function')
  assert.doesNotMatch(source, /setInterval\(|reasoning\.summary|text\.verbosity|\/v1\/responses|autoAllow/)
  assert.match(source, /powertools\.archive/)
  assert.doesNotMatch(source, /name: 'settings.section'/)
})
