// Embedded into client.js by scripts/build-powertools.mjs.
function createPowertools(require, archivePlugin, editPlugin) {
  const React = require('react')
  const { createPortal } = require('react-dom')
  const h = React.createElement
  const { useState, useEffect, useRef, useSyncExternalStore } = React
  const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
  const Icon = primitives.IconSlidersTwoOutlineRegular
  const SearchIcon = primitives.IconSearchOutlineRegular
  const ArchiveIcon = primitives.IconArchiveOutlineRegular
  const store = createSettingsStore(localStorage)
  const useSettings = () => useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const PANEL = 'dsh-powertools'
  let context
  let changePage = () => {}
  const openPanel = (page = 'general') => { changePage(page); context.layout.selectPanel(PANEL) }
  const button = (label, onClick, props = {}) => h('button', { type: 'button', onClick, ...props }, label)
  const field = (label, value, onChange, props = {}) => h('input', { 'aria-label': label, value, onChange: e => onChange(e.target.value), ...props })
  const select = (label, value, values, onChange) => h('select', { 'aria-label': label, value, onChange: e => onChange(e.target.value) }, values.map(([v, text]) => h('option', { key: v, value: v }, text)))
  const categories = [['general', '常规与外观'], ['sidebar', '侧栏与布局'], ['chat', '会话增强'], ['stats', '统计与进度'], ['archive', '已归档聊天']]
  const definitions = [
    ['general', 'enabled', '启用 Powertools', '暂停增强时保留当前设置。'],
    ['general', 'font', '本地字体与字重', '替换界面、代码块与代码预览字体；内置终端沿用客户端字体。'],
    ['general', 'compact', '紧凑排版', '收紧聊天行高、段落留白与工具行间距，字号跟随 DSH 设置。'],
    ['general', 'userBubbleTint', '用户消息气泡着色', '为提问添加柔和底色，在长对话中更容易区分提问与回复。'],
    ['general', 'bubble', '气泡颜色', '选择颜色与混合强度，预览即时更新。'],
    ['general', 'titlebarQuickPanel', '标题栏快捷入口', '在会话标题旁打开 Powertools，无需翻找设置。'],
    ['general', 'customCssEnabled', '自定义 CSS', '应用你填写的界面样式。关闭总开关或卸载插件会移除样式。'],
    ['general', 'css', '样式内容', '在下方编辑并保存 CSS。'],
    ['sidebar', 'sidebarRunningGroup', '运行中会话监控', '在工作区上方集中显示运行中、等待审批或等待回答的会话。'],
    ['sidebar', 'keepUnread', '保留未读完成的会话', '任务结束后留在监控区，打开会话后移除。'],
    ['sidebar', 'keepRead', '保留已读会话', '监控过的会话继续保留，可手动从监控区移除。'],
    ['sidebar', 'sidebarProjectLimit', '每个项目默认显示会话数', '可展开查看全部会话；当前会话和运行中的会话保持可见。'],
    ['sidebar', 'keepTurnOutline', '常驻会话大纲', '在输入框上方展开当前会话的提问目录，点击跳转到对应轮次。'],
    ['sidebar', 'keepOverviewOpen', '保持右侧概览展开', '切换会话时继续打开右侧概览，展示上下文、Token 和耗时。'],
    ['sidebar', 'pinOverview', '窄窗口保留概览', '窄窗口也自动展开概览，沿用 DSH 的窄屏面板布局。'],
    ['sidebar', 'taskbarBadge', '窗口标题未读计数', '在窗口和浏览器标签标题显示未读完成数量。'],
    ['chat', 'archiveChats', '已归档聊天', '集中查找、恢复或永久删除已归档会话。'],
    ['chat', 'messageEdit', '消息编辑', '回复完成后编辑已发送的消息，并从该位置重新生成。'],
    ['chat', 'responseBranch', '分支会话', '显示 DSH 原生分支按钮，从已完成轮次的最后一条回复创建分支。'],
    ['chat', 'sessionSearch', '全文会话搜索', '在会话标题栏提供搜索入口，检索消息正文、代码与命令。'],
    ['chat', 'pasteCollapse', '长文本粘贴为附件', '把粘贴到输入框的长纯文本转换为 .txt 附件，可在发送前移除。'],
    ['chat', 'pasteCollapseThreshold', '长文本阈值', '达到此字符数时转为附件。'],
    ['stats', 'tokenUnit', 'Token 计数单位', '切换 K / M / B 与中文万 / 亿。'],
    ['stats', 'contextRing', '上下文圆环', '替换 DSH 原生上下文显示，展示占用比例及完整数值。'],
    ['stats', 'speedStats', '速度与统计', '替换原生统计栏；生成速度基于模型实际输出 Token 与解码耗时。'],
    ['stats', 'composerIndicatorTone', '底栏指标样式', '语义彩色或静谧灰。'],
    ['stats', 'composerIndicatorCompact', '仅显示图标', '收起内联数字，点击指标查看完整统计。'],
    ['stats', 'progress', '任务进度', '替换原生任务清单，显示完成比例和当前执行步骤。'],
    ['stats', 'subagentTelemetry', '子智能体统计', '在概览中显示已加载的子智能体状态和可用的 Token 数据。'],
    ['stats', 'timing', '每轮用时', '在回复底部显示该轮模型处理时间。'],
    ['stats', 'turnMeta', '每轮底栏统计', '显示当前轮次的输出 Token、模型和生成速度。'],
  ]

  function SettingRow({ item, settings, update }) {
    const [, key, label, description] = item
    const [draft, setDraft] = useState(settings.customCss)
    let control
    if (typeof DEFAULTS[key] === 'boolean') control = h('button', { type: 'button', className: 'pt-switch', role: 'switch', 'aria-checked': settings[key], 'aria-label': label, onClick: () => update({ [key]: !settings[key] }) }, h('span'))
    else if (key === 'font') control = h('div', { className: 'pt-controls' },
      field('字体名称', settings.customFont, value => update({ customFont: value }), { list: 'pt-fonts', placeholder: '跟随客户端', maxLength: 128 }),
      h('datalist', { id: 'pt-fonts' }, ['Microsoft YaHei UI', 'Segoe UI', 'Inter', 'Noto Sans SC', 'PingFang SC', 'Arial', 'Consolas'].map(font => h('option', { key: font, value: font }))),
      select('字重', settings.customFontWeight, [[0, '字重 默认'], [300, '细体 300'], [400, '常规 400'], [500, '中等 500'], [600, '半粗 600'], [700, '粗体 700']], value => update({ customFontWeight: Number(value) })))
    else if (key === 'bubble') control = h('div', { className: 'pt-controls' },
      ...['#2f75c3', '#52657a', '#3d7c69', '#9b6a37', '#725889'].map(color => button('', () => update({ userBubbleColor: color, userBubbleTint: true }), { key: color, className: 'pt-swatch', 'aria-label': `气泡颜色 ${color}`, 'aria-pressed': settings.userBubbleColor === color, style: { background: color } })),
      field('自定义气泡颜色', settings.userBubbleColor, value => update({ userBubbleColor: value }), { type: 'color' }),
      field('气泡混合强度', settings.userBubbleStrength, value => update({ userBubbleStrength: Number(value) }), { type: 'range', min: 10, max: 100 }), h('span', null, `${settings.userBubbleStrength}%`))
    else if (key === 'sidebarProjectLimit') control = select(label, settings[key], [[0, '跟随 DSH'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [10, '10'], [-1, '全部']], value => update({ [key]: Number(value) }))
    else if (key === 'tokenUnit') control = select(label, settings[key], [['compact', 'K / M / B'], ['zh', '万 / 亿']], value => update({ [key]: value }))
    else if (key === 'composerIndicatorTone') control = select(label, settings[key], [['semantic', '语义彩色'], ['muted', '静谧灰']], value => update({ [key]: value }))
    else if (key === 'pasteCollapseThreshold') control = field(label, settings[key], value => update({ [key]: Number(value) }), { type: 'number', min: 200, max: 100000, step: 100 })
    else if (key === 'css') control = h('div', { className: 'pt-css-editor' }, h('textarea', { 'aria-label': '自定义 CSS 内容', value: draft, onChange: e => setDraft(e.target.value), rows: 5, spellCheck: false, placeholder: '.pt-panel { ... }' }), button('保存 CSS', () => update({ customCss: draft })))
    return h('div', { className: `pt-setting${key === 'css' ? ' pt-setting-stack' : ''}`, 'data-setting': key }, h('div', { className: 'pt-setting-copy' }, h('div', { className: 'pt-label' }, label), h('div', { className: 'pt-muted' }, description)), h('div', { className: 'pt-setting-control' }, control))
  }

  function SettingsPanel(props) {
    const settings = useSettings()
    const [page, setPage] = useState('general')
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const [confirmReset, setConfirmReset] = useState(false)
    useEffect(() => { changePage = setPage; return () => { changePage = () => {} } }, [])
    const update = patch => { try { store.update(patch); setError('') } catch { setError('设置未保存：浏览器存储不可用。请检查存储空间后重试。') } }
    const items = definitions.filter(item => query.trim() ? `${item[2]} ${item[3]}`.toLowerCase().includes(query.trim().toLowerCase()) : item[0] === page)
    return h('div', { className: 'pt-panel', 'data-testid': 'powertools-settings' },
      h('header', { className: 'pt-heading' }, h('div', null, h('h1', null, 'Powertools'), h('p', { className: 'pt-muted' }, '调整你的 DSH 工作空间')), h('span', { className: 'pt-version' }, 'dsh-powertools · 2.0.0')),
      h('div', { className: 'pt-toolbar' }, h('nav', { className: 'pt-tabs', 'aria-label': 'Powertools 设置分类' }, categories.map(([id, label]) => button(label, () => { setPage(id); setQuery('') }, { key: id, 'aria-current': page === id && !query ? 'page' : undefined, disabled: id === 'archive' && (!settings.enabled || !settings.archiveChats) }))), h('div', { className: 'pt-search' }, h(SearchIcon), field('搜索设置', query, setQuery, { placeholder: '搜索设置…', type: 'search' }))),
      error && h('div', { className: 'pt-error', role: 'alert' }, error),
      !settings.enabled && h('div', { className: 'pt-notice' }, '增强已暂停，当前设置已保留。'),
      page === 'archive' && !query
        ? settings.enabled && settings.archiveChats ? props.renderSlot('powertools.archive', {}) : h('p', { className: 'pt-empty' }, '启用已归档聊天后可在这里管理会话。')
        : h('div', { className: 'pt-card' }, items.length ? items.map(item => h(SettingRow, { key: item[1], item, settings, update })) : h('p', { className: 'pt-empty' }, '没有找到匹配的设置')),
      page === 'general' && !query && h('div', { className: 'pt-bubble-preview' }, h('span', { style: settings.userBubbleTint ? { background: `color-mix(in srgb, ${settings.userBubbleColor} ${settings.userBubbleStrength}%, transparent)`, borderColor: settings.userBubbleColor } : {} }, '帮我检查一下这段实现有没有边界问题')),
      h('footer', { className: 'pt-footer' }, h('span', null, '设置在当前客户端自动保存并即时生效'), confirmReset ? h('div', { className: 'pt-controls' }, h('span', null, '恢复全部默认设置？'), button('确认重置', () => { update(DEFAULTS); setConfirmReset(false) }), button('取消', () => setConfirmReset(false))) : button('恢复默认', () => setConfirmReset(true))))
  }

  function StatContent({ pressure, usage, stats, settings }) {
    const reading = contextReading(pressure), tokens = usageReading(usage), speed = speedReading(stats)
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const rows = [['上下文', reading ? `${fmt(reading.used)} / ${fmt(reading.total)} · ${reading.percent}%` : '暂无上下文数据'], ['输入 Token', tokens ? fmt(tokens.input) : '—'], ['输出 Token', tokens ? fmt(tokens.output) : '—'], ['缓存命中', tokens?.cache == null ? '—' : `${tokens.cache.toFixed(1)}%`], ['生成速度', speed == null ? '—' : `${speed.toFixed(1)} tok/s`], ['模型总耗时', duration(stats?.llmMs)], ['工具总耗时', duration(stats?.toolMs)], ['平均首 Token', stats?.ttftSteps > 0 ? duration(stats.ttftMs / stats.ttftSteps) : '—'], ['已完成轮次 / 请求', stats ? `${stats.turns} / ${stats.steps}` : '—']]
    return h('dl', { className: 'pt-metrics' }, rows.map(([key, value]) => h('div', { key }, h('dt', null, key), h('dd', null, value))))
  }

  function Statistics({ useProjection }) {
    const settings = useSettings()
    const pressure = useProjection('contextPressure'), usage = useProjection('tokenUsage'), stats = useProjection('sessionStats')
    const [open, setOpen] = useState(false)
    const reading = contextReading(pressure), speed = speedReading(stats)
    if (!settings.enabled) return null
    return h('div', { className: 'pt-stats', 'data-tone': settings.composerIndicatorTone },
      settings.contextRing && button(h(React.Fragment, null, h('svg', { width: 16, height: 16, viewBox: '0 0 20 20', 'aria-hidden': true }, h('circle', { cx: 10, cy: 10, r: 7, fill: 'none', stroke: 'currentColor', opacity: .2, strokeWidth: 2 }), h('circle', { cx: 10, cy: 10, r: 7, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeDasharray: `${44 * (reading?.percent ?? 0) / 100} 44`, transform: 'rotate(-90 10 10)' })), !settings.composerIndicatorCompact && (reading ? `${reading.percent}%` : '—')), () => setOpen(!open), { className: 'pt-indicator', title: reading ? `上下文 ${reading.used.toLocaleString()} / ${reading.total.toLocaleString()}` : '暂无上下文数据', 'aria-label': '上下文统计', 'aria-expanded': open, 'data-high': reading?.percent >= 85 }),
      settings.speedStats && button(h(React.Fragment, null, h(primitives.IconGaugeOutlineRegular), !settings.composerIndicatorCompact && (speed === null ? '— tok/s' : `${speed.toFixed(1)} tok/s`)), () => setOpen(!open), { className: 'pt-indicator', 'aria-label': '速度与统计', 'aria-expanded': open }),
      open && h('div', { className: 'pt-inline-overview' }, h(StatContent, { pressure, usage, stats, settings }), button('收起统计', () => setOpen(false))))
  }

  function Progress({ useProjection }) {
    const todos = useProjection('todos') ?? []
    const [expanded, setExpanded] = useState(false)
    if (!todos.length) return null
    const done = todos.filter(item => item.status === 'completed').length
    const active = todos.find(item => item.status === 'in_progress')
    return h('section', { className: 'pt-progress', 'aria-label': '任务进度' }, button(h(React.Fragment, null, h(primitives.IconChecklistOutlineRegular), h('strong', null, '任务进度'), h('span', { className: 'pt-ellipsis' }, active?.content ?? (done === todos.length ? '已完成' : '等待执行')), h('span', null, `${done} / ${todos.length}`)), () => setExpanded(!expanded), { className: 'pt-progress-head', 'aria-expanded': expanded }), h('div', { className: 'pt-segments', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': todos.length, 'aria-valuenow': done, 'aria-label': '已完成任务' }, Array.from({ length: 20 }, (_, i) => h('i', { key: i, 'data-complete': i < Math.round(done / todos.length * 20) }))), expanded && h('ol', null, todos.map((item, i) => h('li', { key: i, 'data-status': item.status }, h('span', null, item.status === 'completed' ? '✓' : item.status === 'in_progress' ? '●' : '○'), item.content))))
  }

  function Overview(props) {
    const settings = useSettings()
    const pressure = props.useProjection('contextPressure'), usage = props.useProjection('tokenUsage'), stats = props.useProjection('sessionStats')
    const list = props.useSessions(s => s)
    const children = Object.values(list.byId ?? {}).filter(s => s.origin === 'subagent' && (s.parentSessionId === props.sessionId || s.parentId === props.sessionId))
    return h('section', { className: 'pt-side-overview' }, h('h2', null, '会话概览'), h(StatContent, { pressure, usage, stats, settings }), settings.subagentTelemetry && children.length > 0 && h('div', { className: 'pt-children' }, h('strong', null, '子智能体'), children.map(child => h('div', { key: child.id }, h('span', null, child.title || child.id), ' · ', child.running ? '运行中' : '空闲', ' · ', formatTokens(child.projectionValues?.tokenUsage?.outputTokens, settings.tokenUnit), ' 输出 Token'))))
  }

  function OverviewPresence({ sessionId }) {
    const settings = useSettings()
    useEffect(() => {
      if (!settings.enabled || !settings.keepOverviewOpen || (!settings.pinOverview && window.innerWidth < 700)) return
      context.sidebarRight.openTab('powertools-overview')
    }, [sessionId, settings.enabled, settings.keepOverviewOpen, settings.pinOverview])
    return null
  }

  function Outline({ useChat }) {
    const navigation = useChat(s => s.navigation.items())
    const [open, setOpen] = useState(true)
    const entries = navigation ?? []
    if (!entries.length) return null
    const jump = entry => {
      const node = document.querySelector(`[data-chat-anchor-key="${CSS.escape(entry.anchorKey)}"]`) ?? document.querySelector(`[data-chat-turn="${entry.turn}"]`)
      if (node) node.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    return h('details', { className: 'pt-outline', open, onToggle: e => setOpen(e.currentTarget.open) }, h('summary', null, `会话大纲 · ${entries.length}`), h('div', { className: 'pt-outline-items' }, entries.map((entry, i) => button(`${i + 1}. ${entry.prompt || entry.response || '会话轮次'}`, () => jump(entry), { key: entry.anchorKey || i, title: entry.prompt }))))
  }

  function TurnMetrics({ useChat, turn }) {
    const settings = useSettings()
    const nodes = useChat(s => s.legacy.nodes)
    const steps = nodes.filter(node => node.kind === 'assistant' && node.turn === (typeof turn === 'object' ? turn.turn : turn))
    if (!steps.length) return null
    const timed = steps.filter(n => Number.isFinite(n.timing?.stepStartTime) && Number.isFinite(n.timing?.completedTime))
    const ms = timed.reduce((sum, n) => sum + Math.max(0, n.timing.completedTime - n.timing.stepStartTime), 0)
    const output = steps.reduce((sum, n) => sum + (n.usage?.outputTokens ?? 0), 0)
    const decodeSteps = steps.filter(n => Number.isFinite(n.timing?.firstTokenTime) && Number.isFinite(n.timing?.completedTime) && Number.isFinite(n.usage?.outputTokens))
    const decodeMs = decodeSteps.reduce((sum,n) => sum + Math.max(0,n.timing.completedTime - n.timing.firstTokenTime), 0)
    const decodeTokens = decodeSteps.reduce((sum,n) => sum + n.usage.outputTokens, 0)
    const speed = speedReading({ decodeMs, decodeTokens })
    const models = [...new Set(steps.map(n => n.requestConfig?.model).filter(Boolean))].join(', ')
    return h('div', { className: 'pt-turn-meta' }, settings.timing && timed.length > 0 && `模型用时 ${duration(ms)}`, settings.turnMeta && h('span', null, [models, `${formatTokens(output, settings.tokenUnit)} 输出 Token`, speed == null ? '' : `${speed.toFixed(1)} tok/s`].filter(Boolean).join(' · ')))
  }

  function SearchPanel() {
    const [query, setQuery] = useState(''), [results, setResults] = useState([]), [error, setError] = useState(''), [busy, setBusy] = useState(false)
    useEffect(() => {
      if (!query.trim()) { setResults([]); setBusy(false); return }
      const abort = new AbortController()
      const timer = setTimeout(async () => {
        setBusy(true); setError('')
        try {
          const result = await context.sessions.search(query.slice(0, 500), abort.signal)
          if (!abort.signal.aborted) {
            if (!result.ok) throw new Error(result.error.message)
            setResults(result.value.items ?? result.value)
          }
        } catch (e) { if (!abort.signal.aborted) setError(e.message) } finally { if (!abort.signal.aborted) setBusy(false) }
      }, 250)
      return () => { clearTimeout(timer); abort.abort() }
    }, [query])
    return h('div', { className: 'pt-panel' }, h('h1', null, '搜索会话'), field('全文搜索', query, setQuery, { autoFocus: true, type: 'search', placeholder: '搜索正文、代码与命令…', className: 'pt-full-search' }), error && h('p', { role: 'alert' }, error), busy && h('p', null, '搜索中…'), !busy && query && results.length === 0 && h('p', null, '没有匹配的会话'), h('div', { className: 'pt-search-results' }, Array.isArray(results) && results.map(item => button(h(React.Fragment, null, h('strong', null, item.title || item.sessionId), h('span', { className: 'pt-muted' }, item.snippet)), () => context.uiWorkspace.openSession(item.sessionId), { key: item.sessionId }))))
  }

  function RunningSessions({ useSessions, useSessionStatus, useWorkspaces }) {
    const settings = useSettings(), sessions = useSessions(s => s), statuses = useSessionStatus(s => s), workspaces = useWorkspaces(s => s)
    const [target, setTarget] = useState(null), [dismissed, setDismissed] = useState(new Set())
    const seen = useRef(new Set())
    const archived = new Set(workspaces.archivedSessionIds ?? [])
    const candidates = Object.values(sessions.byId ?? {}).filter(s => {
      const status = statuses.get(s.id)
      if (archived.has(s.id) || s.blank) return false
      if (status?.running || status?.pendingInteraction) { seen.current.add(s.id); return true }
      if (dismissed.has(s.id)) return false
      return (settings.keepUnread && status?.completionUnread) || (settings.keepRead && seen.current.has(s.id))
    })
    const unread = [...statuses.values()].filter(s => s.completionUnread).length
    useEffect(() => {
      if (!settings.enabled || !settings.taskbarBadge) return
      let ownTitle = ''
      const apply = () => { const base = document.title.replace(/^\[\d+ 未读\] /, ''); const next = unread ? `[${unread} 未读] ${base}` : base; if (next !== document.title) { ownTitle = next; document.title = next } }
      apply()
      const observer = new MutationObserver(apply), title = document.querySelector('title')
      if (title) observer.observe(title, { childList: true })
      return () => { observer.disconnect(); if (document.title === ownTitle) document.title = document.title.replace(/^\[\d+ 未读\] /, '') }
    }, [unread, settings.enabled, settings.taskbarBadge])
    useEffect(() => {
      if (!settings.enabled || !settings.sidebarRunningGroup) return
      const anchor = document.createElement('div'); anchor.className = 'pt-monitor-host'
      const place = () => { const head = document.querySelector('[data-sidebar-workspace-header]'); if (head && anchor.nextSibling !== head) head.before(anchor) }
      place(); setTarget(anchor)
      const observer = new MutationObserver(place); observer.observe(document.body, { childList: true, subtree: true })
      return () => { observer.disconnect(); anchor.remove(); setTarget(null) }
    }, [settings.enabled, settings.sidebarRunningGroup])
    if (!target || !candidates.length) return null
    return createPortal(h('div', { className: 'pt-monitor' }, h('div', { className: 'pt-monitor-heading' }, '运行与待处理', h('span', null, candidates.length)), candidates.map(s => {
      const status = statuses.get(s.id), active = status?.running || status?.pendingInteraction
      return h('div', { key: s.id, className: 'pt-monitor-row' }, button(h(React.Fragment, null, h('i', { 'data-active': !!active }), h('span', { className: 'pt-ellipsis' }, s.title || '未命名会话'), h('small', null, status?.pendingInteraction ? '待处理' : status?.running ? '运行中' : status?.completionUnread ? '未读' : '完成')), () => context.uiWorkspace.openSession(s.id)), !active && button('×', () => setDismissed(new Set([...dismissed, s.id])), { 'aria-label': `移除监控 ${s.title || s.id}` }))
    })), target)
  }

  return {
    inject: ['slots', 'layout', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'sidebarRight', 'sidebarRightTabs'],
    apply(ctx) {
      context = ctx
      ctx.effect(() => {
        const style = document.createElement('style'); style.dataset.dshPowertools = ''; style.textContent = UI_CSS; document.head.append(style)
        const featureStyle = document.createElement('style'); featureStyle.dataset.dshPowertoolsFeatures = ''; document.head.append(featureStyle)
        const syncStyle = () => { featureStyle.textContent = featureCss(store.getSnapshot(), ctx.locale.bind('chat')('message.branch')) }
        syncStyle(); const unsubscribe = store.subscribe(syncStyle)
        const storage = e => { if (e.key === store.key) store.receive(e.newValue) }; window.addEventListener('storage', storage)
        const cleanupDom = installDomEnhancements(store, ctx)
        return () => { unsubscribe(); cleanupDom(); window.removeEventListener('storage', storage); featureStyle.remove(); style.remove() }
      }, 'powertools: presentation lifetime')
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL, children: { 'powertools.archive': { kind: 'single', scope: 'root' } } }, SettingsPanel))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL, order: 15, label: 'Powertools' }, props => h(Icon, { width: props.size, height: props.size })))
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'powertools.monitor' }, RunningSessions))
      const features = new Map()
      function control(key, active, mount) {
        if (active && !features.has(key)) features.set(key, mount())
        else if (!active && features.has(key)) { features.get(key)?.(); features.delete(key) }
      }
      function slot(name, id, Component, extra = {}) { return ctx.slots.inject(name, () => ctx.slots.register({ name, id, priority: -20, ...extra }, Component)) }
      function plugin(p) { const fork = ctx.plugin(p); return () => fork.dispose() }
      const sync = () => {
        const s = store.getSnapshot(), on = key => s.enabled && s[key]
        control('archive', on('archiveChats'), () => plugin(archivePlugin))
        control('edit', on('messageEdit'), () => plugin(editPlugin))
        control('stats', s.enabled && (s.contextRing || s.speedStats), () => slot('conversation.composer.dock', 'powertools.stats', Statistics, { order: -10 }))
        control('activity', on('speedStats'), () => slot('conversation.composer.dock', 'activity', () => null))
        control('usage', on('speedStats'), () => slot('conversation.composer.dock', 'usage', () => null))
        control('progress', on('progress'), () => slot('conversation.input.dock', 'todo', Progress, { order: 0 }))
        control('overviewType', s.enabled, () => {
          const id = '@que2333/dsh-powertools/overview'
          const unregister = ctx.sidebarRightTabs.register({ id, kind: 'powertools-overview', title: () => '会话概览', guide: [{ id: 'powertools-overview', order: 15, title: () => '会话概览', description: () => '上下文、Token、速度与耗时', icon: Icon }] })
          const body = ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: id }, Overview))
          return () => {
            for (const sessionId of ctx.sessions.list.getSnapshot().ids) {
              for (const tab of ctx.sidebarRight.tabsIn(sessionId)) if (tab.kind === 'powertools-overview') ctx.sidebarRight.closeIn(sessionId, tab.id)
            }
            body(); unregister()
          }
        })
        control('overview', on('keepOverviewOpen'), () => slot('conversation.composer.dock', 'powertools.overview', OverviewPresence, { order: 10 }))
        control('overviewButton', s.enabled, () => slot('conversation.session.header.utilities', 'powertools.overview', () => button(h(primitives.IconGaugeOutlineRegular), () => ctx.sidebarRight.openTab('powertools-overview'), { className: 'pt-icon-button', title: '会话概览', 'aria-label': '会话概览' })))
        control('outline', on('keepTurnOutline'), () => slot('conversation.input.dock', 'powertools.outline', Outline, { order: -10 }))
        control('timing', s.enabled && (s.timing || s.turnMeta), () => slot('conversation.chat.turnTail', 'powertools.timing', TurnMetrics))
        control('quick', on('titlebarQuickPanel'), () => slot('conversation.session.header.utilities', 'powertools.quick', () => button(h(Icon), () => openPanel(), { className: 'pt-icon-button', title: 'Powertools', 'aria-label': 'Powertools' })))
        control('searchPage', on('sessionSearch'), () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'powertools.search' }, SearchPanel)))
        control('search', on('sessionSearch'), () => slot('conversation.session.header.utilities', 'powertools.search', () => button(h(SearchIcon), () => ctx.layout.selectPanel('powertools.search'), { className: 'pt-icon-button', title: '全文搜索会话', 'aria-label': '全文搜索会话' })))
      }
      ctx.effect(() => { sync(); const unsubscribe = store.subscribe(sync); return () => { unsubscribe(); for (const dispose of features.values()) dispose?.(); features.clear(); if ([PANEL, 'powertools.search'].includes(ctx.layout.panelInfo.getSnapshot().activePanelId)) ctx.layout.selectPanel(null) } }, 'powertools: feature registrations')
    },
  }
}
