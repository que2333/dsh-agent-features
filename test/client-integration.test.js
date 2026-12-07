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
  const entries = [], dictionaries = new Map(), effects = [], menuContributions = [], hostSettings = []
  const list = { ids: [], byId: {} }, workspaces = { items: [], archivedSessionIds: [] }
  const session = { running: false, id: 'session-test' }
  const chat = { navigation: { items: () => [] }, legacy: { nodes: [
    { kind: 'assistant', seq: 1, turn: 1, usage: { outputTokens: 4 }, timing: { stepStartTime: 0, completedTime: 10, firstTokenTime: 1 } },
    { kind: 'tool-result', seq: 2, callTime: 10000, time: 30000, name: 'rg', call: { name: 'rg' } },
    { kind: 'assistant', seq: 3, turn: 1, usage: { outputTokens: 8 }, timing: { stepStartTime: 31, completedTime: 41, firstTokenTime: 32 } },
  ] } }
  const projections = { contextPressure: { projectedTokens: 12800, contextWindow: 128000 }, tokenUsage: { uncachedInputTokens: 10, cacheReadTokens: 90, outputTokens: 40 }, sessionStats: { turns: 1, steps: 1, llmMs: 2200, toolMs: 300, ttftMs: 200, ttftSteps: 1, decodeMs: 2000, decodeTokens: 40 }, todos: [{ content: '读取项目', status: 'completed' }, { content: '验证界面', status: 'in_progress' }] }
  const common = { sessionId: 'session-test', useSession: fn => fn(session), useSessions: fn => fn(list), useWorkspaces: fn => fn(workspaces), useSessionStatus: fn => fn(new Map()), useChat: fn => fn(chat), useProjection: name => projections[name] }
  const makeContext = (cleanup = effects) => {
    const ctx = {
      sessions: { list: { getSnapshot: () => list } }, workspaces: { list: { getSnapshot: () => workspaces } },
      uiWorkspace: { unarchiveSession() {}, openSession() {} },
      contextMenus: { register(entry) { menuContributions.push(entry); return () => { const i = menuContributions.indexOf(entry); if (i >= 0) menuContributions.splice(i, 1) } }, notify() {} },
      remote: { session: {
        openWorkspacePath: async request => { ctx.lastOpenedPath = request; return { opened: true } },
        workspacePathApplications: async () => [{ id: 'editor', name: 'Editor', default: true, icon: null }],
      } },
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
  dom.window.fetch = async (url, options = {}) => {
    if (String(url).startsWith('/powertools/telemetry')) {
      return {
        ok: true,
        json: async () => ({
          ok: true,
          generatedAt: Date.now(),
          sessions: [{
            id: 'session-test',
            title: '测试会话',
            cwd: 'E:\\repo\\demo',
            createdAt: Date.now() - 3600000,
            updatedAt: Date.now(),
            blank: false,
            model: 'workbuddy/deepseek-v4.1-flash',
            provider: 'magpie',
            turns: 4,
            steps: 18,
            llmMs: 12000,
            toolMs: 4000,
            ttftMs: 2400,
            ttftSteps: 4,
            decodeMs: 5000,
            decodeTokens: 1200,
            uncachedInputTokens: 4000,
            cacheReadTokens: 36000,
            cacheWriteTokens: 0,
            inputTokens: 40000,
            outputTokens: 1200,
            totalTokens: 41200,
            contextUsed: 42000,
            contextWindow: 256000,
          }],
        }),
      }
    }
    hostSettings.push({ url, ...JSON.parse(options.body) })
    return { ok: true }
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
    await act(async () => Promise.resolve())
    const click = async label => { const target = [...document.querySelectorAll('button')].find(e => e.textContent === label || e.getAttribute('aria-label') === label); assert.ok(target, label); await act(async () => target.click()) }
    assert.ok(document.querySelector('[data-testid="agy-global-overview"]'), 'Powertools panel defaults to the redesigned Overview dashboard like AGY')
    assert.ok(document.querySelector('[data-testid="agy-model-performance"]'), 'Overview renders the per-model performance comparison card from host telemetry')
    assert.ok(document.querySelector('[data-testid="agy-session-insights"]'), 'Overview renders the sortable session insights list')
    assert.equal(document.querySelectorAll('select').length, 0, 'Overview uses custom modern popover dropdowns with zero native <select> elements')
    assert.ok(document.querySelector('[role="combobox"][aria-label="时间范围"]'), 'time range filter uses CustomSelect combobox')
    await click('设置')
    assert.match(document.body.textContent, /常规与外观/)
    assert.equal(document.querySelectorAll('select').length, 0, 'Settings page uses custom modern popover dropdowns with zero native <select> elements')
    assert.equal(document.querySelector('.pt-heading h1 > .pt-heading-icon') !== null, true, 'the title icon stays inside the heading rail')
    assert.equal(document.querySelector('.pt-settings-section-bare h2'), null, 'the general tab keeps AGY\'s heading-free first card')
    assert.ok(document.querySelector('[role=switch][aria-label="启用 Powertools"]'))
    assert.equal(menuContributions.length, 2)
    const fileActions = await menuContributions.find(entry => entry.target === 'file').resolve({ sessionId: 'session-test', path: 'C:/repo/file.txt' })
    await fileActions[1].run()
    assert.equal(ctx.lastOpenedPath.path, 'C:/repo/file.txt')
    assert.equal(ctx.lastOpenedPath.action, undefined)
    assert.equal(fileActions[2].children[0].label, 'Editor')
    await fileActions[2].children[0].run()
    assert.equal(ctx.lastOpenedPath.application, 'editor')
    await fileActions[3].run()
    assert.equal(ctx.lastOpenedPath.action, 'reveal')
    await act(async () => Promise.resolve())
    assert.deepEqual(hostSettings.at(-1), { url: '/powertools/settings', efficientIO: false, bundledRules: true, stageUpdates: false })
    assert.equal(ctx.lastOpenedPath.action, 'reveal')
    const customCssToggle = document.querySelector('[role=switch][aria-label="启用自定义样式"]')
    await act(async () => customCssToggle.click())
    assert.ok(document.querySelector('[aria-label="自定义 CSS 编辑器"]'))
    await act(async () => document.querySelector('[role=switch][aria-label="启用自定义样式"]').click())
    assert.equal(document.querySelector('[aria-label="自定义 CSS 编辑器"]'), null)
    await act(async () => document.querySelector('[role=switch][aria-label="用户消息气泡着色"]').click())
    assert.doesNotMatch(document.querySelector('style[data-dsh-powertools-features]').textContent, /var\(--primary\)/, 'default accent bubble tint uses a real color token instead of undefined --primary')
    await act(async () => document.querySelector('[aria-label="石墨青灰"]').click())
    assert.match(document.querySelector('style[data-dsh-powertools-features]').textContent, /#52647a/)
    // Verify custom font & 5-tier weight ladder override DSH font variables and remap hardcoded native CSS module weights without flattening hierarchy.
    const nativeCss = document.createElement('style')
    nativeCss.dataset.pluginCss = 'pkg/SidebarRoot.module.css'
    nativeCss.textContent = '.SidebarRoot_item{font-weight:400}.SidebarRoot_brandName{font-weight:600}.SidebarRoot_btn{font-weight:500}'
    document.head.append(nativeCss)
    dom.window.queryLocalFonts = async () => [
      { family: 'Microsoft YaHei', style: 'Light' },
      { family: 'Microsoft YaHei', style: 'Regular' },
      { family: 'Microsoft YaHei', style: 'Bold' },
    ]
    await act(async () => document.querySelector('[aria-label="本地字体"]').click())
    const fontOpt = [...document.querySelectorAll('.pt-font-option')].find(el => el.textContent.includes('微软雅黑'))
    assert.ok(fontOpt, 'font picker displays localized Chinese alias alongside system family')
    await act(async () => fontOpt.click())
    const weightTrigger = document.querySelector('[role="combobox"][aria-label="字重"]')
    assert.ok(weightTrigger, 'font weight uses CustomSelect combobox instead of retro native <select>')
    await act(async () => weightTrigger.click())
    const weightOptions = [...document.querySelectorAll('[role="listbox"][aria-label="字重"] [role="option"]')]
    const opt500 = weightOptions.find(o => o.getAttribute('data-value') === '500')
    const opt300 = weightOptions.find(o => o.getAttribute('data-value') === '300')
    assert.match(opt500.textContent, /未内置/, 'marks weights absent from installed font faces')
    assert.doesNotMatch(opt300.textContent, /未内置/)
    await act(async () => opt500.click())
    const fontCss = document.querySelector('style[data-dsh-powertools-features]').textContent
    assert.match(fontCss, /--dsw-font-family:"Microsoft YaHei"/, 'overrides DSH --dsw-font-family token')
    assert.match(fontCss, /--ds-font-family-code:"Microsoft YaHei"/, 'overrides DSH --ds-font-family-code token')
    assert.match(fontCss, /font-variation-settings:normal!important/, 'resets variable font settings like AGY')
    assert.match(fontCss, /--agy-fw-normal:500;--agy-fw-medium:600;--agy-fw-semibold:700;--agy-fw-bold:750/, 'computes AGY 5-tier relative weight ladder')
    assert.match(fontCss, /--dsw-font-s-strong-14:var\(--agy-fw-medium\)/, 'remaps DSH shorthand font weight tokens')
    assert.match(fontCss, /\.SidebarRoot_item\{font-weight:var\(--agy-fw-normal\)!important\}/, 'remaps native 400 weight to normal tier')
    assert.match(fontCss, /\.SidebarRoot_brandName\{font-weight:var\(--agy-fw-semibold\)!important\}/, 'remaps native 600 weight to semibold tier without flattening')
    assert.doesNotMatch(fontCss, /body :not\([^\n]*\{font-weight:500!important\}/, 'never flattens every element to a single font-weight')
    await act(async () => weightTrigger.click())
    await act(async () => document.querySelector('[role="listbox"][aria-label="字重"] [data-value="0"]').click())
    nativeCss.remove()
    await click('统计与增强')
    assert.match(document.body.textContent, /类似 Codex Agent，在任务执行过程中实时汇报当前进度/)
    assert.equal(entries.some(e => e.options.name === 'conversation.session.header.utilities'), false, 'no unsolicited overview or search icons clutter the conversation header by default')
    assert.equal(entries.some(e => e.options.key === 'powertools.search'), false, 'no standalone unstyled SearchPanel page is registered')
    const settingsTabs = [...document.querySelectorAll('[data-testid="agy-settings-categories"] [role="tab"]')]
    assert.equal(settingsTabs.length, 3)
    assert.equal(document.querySelector('[data-testid="agy-settings-panel"]').getAttribute('aria-labelledby'), 'powertools-settings-features')
    await act(async () => settingsTabs[1].dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })))
    assert.equal(settingsTabs[2].getAttribute('aria-selected'), 'true', 'settings tabs support AGY-style arrow navigation')
    await click('统计与增强')
    await click('阶段汇报')
    await act(async () => Promise.resolve())
    assert.equal(hostSettings.at(-1).stageUpdates, true)
    await click('阶段汇报')
    await act(async () => Promise.resolve())
    assert.equal(hostSettings.at(-1).stageUpdates, false)
    const archiveRow = document.querySelector('[data-setting="archiveChats"]')
    const archiveToggle = archiveRow?.querySelector('[role="switch"]')
    const archiveSection = () => entries.find(e => e.options.name === 'settings.section' && e.options.id === 'archived-sessions')
    assert.ok(archiveToggle, 'archive toggle remains in the conversation settings list')
    assert.equal(archiveRow.textContent.includes('管理'), false, 'archive management is not embedded in Powertools settings')
    assert.ok(archiveSection(), 'archive page is registered in the original DSH Settings navigation')
    await act(async () => archiveToggle.click())
    assert.equal(archiveSection(), undefined)
    await act(async () => document.querySelector('[data-setting="archiveChats"] [role="switch"]').click())
    assert.ok(archiveSection(), 'turning archive management back on restores the original Settings entry')
    await click('常规与外观')
    await click('启用 Powertools')
    assert.equal(entries.some(e => e.options.name === 'conversation.chat.node' && e.options.key === 'user'), false)
    assert.equal(entries.some(e => e.options.id === 'activity'), false)
    assert.equal(entries.some(e => e.options.id === 'todo'), false)
    assert.equal(document.querySelector('style[data-dsh-powertools-features]').textContent, '')
    assert.doesNotMatch(document.body.textContent, /增强已暂停/)
    await click('启用 Powertools')
    assert.equal(entries.filter(e => e.options.name === 'conversation.chat.node' && e.options.key === 'user').length, 1)
    const uiCss = document.querySelector('style[data-dsh-powertools]').textContent
    const featureStyleCss = document.querySelector('style[data-dsh-powertools-features]').textContent
    assert.doesNotMatch(featureStyleCss, /\[data-step-process\]\{margin-block/, 'compact mode does not force vertical margins on hidden collapsed step-process groups')
    assert.doesNotMatch(uiCss, /--dsw-specific-menu/, 'popovers use opaque surface colors rather than translucent menu glass')
    assert.doesNotMatch(uiCss, /\.pt-settings-section\s*\{\s*margin:\s*0/, 'settings cards preserve horizontal centering')
    assert.match(uiCss, /--primary:\s*#2563eb/, 'settings accent matches AGY blue instead of DSH black brand primary')
    assert.equal(document.querySelector('.pt-mac-sidebar'), null, 'uses AGY clean single-column layout without a second sidebar')
    const stats = entries.find(e => e.options.id === 'powertools.stats')
    assert.equal(stats.options.name, 'conversation.input.left', 'context and speed pills mount inside the composer toolbar like AGY')
    assert.equal(entries.some(e => e.options.id === 'powertools.outline'), false, 'no legacy details outline box is injected above the composer')
    // Blank new session with zero-filled projections must stay completely hidden like AGY.
    const blankCommon = {
      ...common,
      sessionId: 'session-blank',
      useSession: fn => fn({ id: 'session-blank', running: false, blank: true, pendingSubmissions: [] }),
      useSessions: fn => fn({ ids: ['session-blank'], byId: { 'session-blank': { id: 'session-blank', blank: true } } }),
      useChat: fn => fn({ navigation: { items: () => [] }, legacy: { nodes: [] } }),
      useProjection: name => ({
        contextPressure: { projectedTokens: 0, contextWindow: 0 },
        tokenUsage: { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
        sessionStats: { turns: 0, steps: 0, llmMs: 0, toolMs: 0, ttftMs: 0, ttftSteps: 0, decodeMs: 0, decodeTokens: 0 },
      }[name]),
    }
    await act(async () => root.render(React.createElement(stats.component, blankCommon)))
    assert.equal(document.querySelector('[data-testid="agy-context-ring-trigger"]'), null, 'blank new session hides context ring')
    assert.equal(document.querySelector('[data-testid="agy-speed-stats-trigger"]'), null, 'blank new session hides speed indicator')
    // Once first message is running before numbers arrive, show clean icons without placeholder dashes.
    const runningCommon = {
      ...blankCommon,
      useSession: fn => fn({ id: 'session-blank', running: true, blank: false, pendingSubmissions: [{ requestId: 'r1' }] }),
      useSessions: fn => fn({ ids: ['session-blank'], byId: { 'session-blank': { id: 'session-blank', blank: false } } }),
    }
    await act(async () => root.render(React.createElement(stats.component, runningCommon)))
    assert.ok(document.querySelector('[data-testid="agy-context-ring-trigger"]'), 'sending first message reveals context ring icon')
    assert.ok(document.querySelector('[data-testid="agy-speed-stats-trigger"]'), 'sending first message reveals speed dial icon')
    assert.doesNotMatch(document.body.textContent, /— tok\/s/, 'active session before metrics never shows ugly placeholder dash')
    // Enabling titlebarQuickPanel mounts QuickPopover into [data-conversation-header-corner] even on blank new sessions.
    await act(async () => root.render(React.createElement(main.component, { ...common, renderSlot })))
    await click('设置')
    await click('常规与外观')
    await click('标题栏快捷概览')
    const quick = entries.find(e => e.options.id === 'powertools.quick')
    assert.ok(quick, 'enabling titlebarQuickPanel registers QuickPopover')
    const corner = document.createElement('div')
    corner.setAttribute('data-conversation-header-corner', '')
    document.body.append(corner)
    await act(async () => root.render(React.createElement(quick.component, blankCommon)))
    assert.ok(corner.querySelector('[data-testid="agy-titlebar-quick-trigger"]'), 'QuickPopover button mounts in header corner on blank new sessions')
    await act(async () => corner.querySelector('[data-testid="agy-titlebar-quick-trigger"]').click())
    await act(async () => Promise.resolve())
    assert.ok(document.querySelector('[data-testid="agy-global-overview"]'), 'QuickPopover overview shows the global dashboard instead of repeating composer context window')
    assert.ok(document.querySelector('[data-testid="agy-overview-filters"]'), 'overview exposes time range, model and workspace filters')
    assert.ok(document.querySelector('[data-testid="agy-model-performance"]'), 'overview renders the per-model performance comparison card')
    assert.ok(document.querySelector('[data-testid="agy-distribution-donuts"]'), 'overview renders the 2-column donut distribution cards')
    assert.match(document.body.textContent, /请求次数/)
    assert.match(document.body.textContent, /累计 Token/)
    const qpSettingsTab = [...document.querySelectorAll('.pt-qp-tab')].find(el => el.textContent === '设置')
    assert.ok(qpSettingsTab)
    await act(async () => qpSettingsTab.click())
    assert.equal(document.querySelectorAll('[data-testid="agy-qp-settings-categories"] [role="tab"]').length, 3, 'QuickPopover settings exposes all 3 full setting categories like AGY')
    assert.ok(document.querySelector('[data-testid="agy-settings-about"]'), 'general settings includes the AGY-style About card with version pill')
    corner.remove()
    await act(async () => root.render(React.createElement(main.component, { ...common, renderSlot })))
    await click('设置')
    await click('标题栏快捷概览')
    await act(async () => root.render(React.createElement(stats.component, common)))
    assert.match(document.body.textContent, /10%/)
    assert.match(document.body.textContent, /20.0 tok\/s/)
    await click('上下文统计')
    assert.ok(document.querySelector('[data-testid="agy-context-popup"]'), 'context trigger opens an AGY-style floating popover')
    assert.match(document.body.textContent, /上下文窗口/)
    assert.match(document.body.textContent, /90.0%/)
    await click('速度与统计')
    assert.ok(document.querySelector('[data-testid="agy-stats-popup"]'), 'speed trigger switches to the AGY-style session stats popover')
    assert.equal(document.querySelector('[data-testid="agy-context-popup"]'), null)
    assert.match(document.body.textContent, /会话统计/)
    assert.match(document.body.textContent, /平均速度/)
    assert.match(document.body.textContent, /峰值速度/)
    assert.ok(document.querySelector('.pt-spark-svg'), 'session stats popover renders the AGY throughput sparkline')
    const progress = entries.find(e => e.options.id === 'todo')
    await act(async () => root.render(React.createElement(progress.component, common)))
    assert.equal(document.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), '1')
    assert.match(document.body.textContent, /验证界面/)
    const timing = entries.find(e => e.options.id === 'powertools.timing')
    await act(async () => root.render(React.createElement(timing.component, { ...common, turn: 1 })))
    const timeButton = [...document.querySelectorAll('button')].find(e => e.textContent.startsWith('模型用时'))
    assert.ok(timeButton)
    await act(async () => timeButton.click())
    assert.match(document.body.textContent, /rg/)
    assert.match(document.body.textContent, /20\.0s/)
    await act(async () => root.render(React.createElement(main.component, { ...common, renderSlot })))
    await click('设置')
    await click('统计与增强')
    await click('并行检索与读取')
    await act(async () => Promise.resolve())
    assert.equal(hostSettings.at(-1).efficientIO, true)
    await click('内置会话规则')
    await act(async () => Promise.resolve())
    assert.equal(hostSettings.at(-1).bundledRules, false)
    await click('文件右键菜单')
    assert.equal(menuContributions.length, 0)
    await click('文件右键菜单')
    assert.equal(menuContributions.length, 2)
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

test('every full-round pill/circle CSS rule pairs corner-shape: round to counter DSH superellipse', () => {
  const files = [
    new URL('../powertools/style.css', import.meta.url),
    new URL('../session-delete/client.js', import.meta.url),
    new URL('../edit-message/client.js', import.meta.url),
  ]
  for (const fileUrl of files) {
    const text = readFileSync(fileUrl, 'utf8')
    const blocks = text.match(/\{[^{}]*\}/g) || []
    for (const block of blocks) {
      if (/border-radius\s*:\s*(999\d*px|50%|100%)\b/i.test(block)) {
        assert.match(block, /corner-shape\s*:\s*round\b/i, `${fileUrl.pathname} missing corner-shape: round in ${block.slice(0, 120)}`)
      }
    }
  }
  const style = readFileSync(new URL('../powertools/style.css', import.meta.url), 'utf8')
  assert.match(style, /\.pt-switch\s*\{[^}]*border-radius:\s*9999px !important;[^}]*corner-shape:\s*round !important;/s)
  assert.match(style, /\.pt-switch span\s*\{[^}]*border-radius:\s*50%;[^}]*corner-shape:\s*round !important;/s)
})

test('plugin controls avoid native selects/color/dialogs and raw text icon glyphs', () => {
  const files = [
    new URL('../powertools/ui.js', import.meta.url),
    new URL('../session-delete/client.js', import.meta.url),
    new URL('../edit-message/client.js', import.meta.url),
  ]
  for (const fileUrl of files) {
    const text = readFileSync(fileUrl, 'utf8')
    assert.doesNotMatch(text, /h\(['"](select|option)['"]/, `${fileUrl.pathname} should not render native select/option`)
    assert.doesNotMatch(text, /type:\s*['"](color|date|time|datetime-local)['"]/, `${fileUrl.pathname} should not render native color/date/time picker`)
    assert.doesNotMatch(text, /\b(window\.)?(alert|confirm|prompt)\s*\(/, `${fileUrl.pathname} should not use native alert/confirm/prompt`)
    assert.doesNotMatch(text, /['"][×✕✓●○]['"]/, `${fileUrl.pathname} should use vector SVG icons instead of raw text glyphs`)
  }
})
