// Embedded into client.js by scripts/build-powertools.mjs.
function createPowertools(require, archivePlugin, editPlugin) {
  const React = require('react')
  const { createPortal } = require('react-dom')
  const h = React.createElement
  const { useState, useEffect, useRef, useSyncExternalStore } = React
  const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
  const Icon = primitives.IconSlidersTwoOutlineRegular
  const SearchIcon = primitives.IconSearchOutlineRegular
  const store = createSettingsStore(localStorage)
  const useSettings = () => useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const PANEL = 'dsh-powertools'
  let context
  let changePage = () => {}
  const openPanel = (page = 'general') => { changePage(page); context.layout.selectPanel(PANEL) }
  const button = (label, onClick, props = {}) => h('button', { type: 'button', onClick, ...props }, label)
  const field = (label, value, onChange, props = {}) => h('input', { 'aria-label': label, value, onChange: e => onChange(e.target.value), ...props })
  const categories = [['general', '常规与外观'], ['sidebar', '侧栏与布局'], ['features', '统计与增强']]
  const definitions = [
    ['general', '常规与外观', 'enabled', '启用 Powertools', '关闭后暂停全部增强，重新开启即可恢复已保存的设置。'],
    ['general', '常规与外观', 'font', '本地字体与字重', '替换界面、代码块与代码预览字体及字重，内置终端沿用客户端默认字体。'],
    ['general', '常规与外观', 'compact', '紧凑排版', '收紧聊天行高、段落留白与工具行高，字号跟随客户端设置。'],
    ['general', '常规与外观', 'userBubbleTint', '用户消息气泡着色', '默认关闭。开启后为用户发出的消息气泡添加低饱和底色与细边框，便于在长对话中快速区分提问与回复。'],
    ['general', '常规与外观', 'titlebarQuickPanel', '标题栏快捷概览', '在右上角标题栏显示 Powertools 快捷入口，无需离开当前会话即可查看与管理。'],
    ['general', '常规与外观', 'customCssEnabled', '自定义样式 (CSS)', '本地保存自定义 CSS，启用后即时应用。'],
    ['sidebar', '侧栏与布局', 'sidebarRunningGroup', '运行中会话监控', '在侧栏顶部显示运行中、等待审批或等待回答的会话。'],
    ['sidebar', '侧栏与布局', 'sidebarProjectLimit', '项目默认显示会话数', '设置侧栏每个项目默认显示的会话数量。'],
    ['sidebar', '侧栏与布局', 'taskbarBadge', '任务栏未读提醒', '后台会话完成后，在窗口标题前显示未读数字。'],
    ['sidebar', '侧栏与布局', 'keepTurnOutline', '始终显示会话目录', '在多轮对话侧边常驻显示轮次快速跳转目录，窄窗口下不自动隐藏。'],
    ['sidebar', '侧栏与布局', 'keepOverviewOpen', '切换会话时保持概览', '在切换不同会话时保持右侧概览面板展开。'],
    ['sidebar', '侧栏与布局', 'pinOverview', '窄窗口固定概览面板', '窗口变窄时仍保持右侧概览面板展开。'],
    ['features', '统计与进度', 'tokenUnit', 'Token 计数单位', '切换 Token 与请求计数的缩写单位，支持国际 K / M / B 或中文万 / 亿。'],
    ['features', '统计与进度', 'contextRing', '上下文圆环', '在输入框底栏显示当前会话的上下文使用比例，点击查看分类明细。'],
    ['features', '统计与进度', 'speedStats', '速度与统计', '在输入框底栏显示生成速度并弹出完整会话统计，替换原生底部统计栏。'],
    ['features', '统计与进度', 'composerIndicatorTone', '底栏指标样式', '选择输入框底栏统计指标的颜色样式。'],
    ['features', '统计与进度', 'composerIndicatorCompact', '仅显示图标', '收起底栏统计数字，点击指标仍可查看详情卡片。'],
    ['features', '统计与进度', 'progress', '原生任务进度替换', '使用 Powertools 的点阵进度栏显示当前任务步骤与完成情况。'],
    ['features', '统计与进度', 'subagentTelemetry', '子智能体上下文与统计', '在上下文与会话概览中显示子智能体状态与可用 Token 数据。'],
    ['features', '统计与进度', 'timing', '每轮用时', '在每轮已完成的回复底部展示总耗时。'],
    ['features', '统计与进度', 'turnMeta', '每轮底栏统计', '在每条回复底部显示所用模型、Token 与生成速度。'],
    ['features', '会话增强', 'stageUpdates', '阶段汇报', '类似 Codex Agent，在任务执行过程中实时汇报当前进度。'],
    ['features', '会话增强', 'bundledRules', '内置会话规则', '为新请求添加会话统计、分支和工具调用规则。'],
    ['features', '会话增强', 'responseBranch', '分支会话功能', '在侧栏菜单与每条回复底部提供分支会话入口；支持调用过子智能体的会话，并按序号重命名分支。'],
    ['features', '会话增强', 'messageEdit', '消息编辑功能', '在已发消息原位打开原生输入框，修改并重新生成回答。'],
    ['features', '会话增强', 'fileContextMenu', '文件右键菜单', '右键文件链接或文件树可用本机应用打开（含行号）、引用、定位或复制路径。'],
    ['features', '会话增强', 'efficientIO', '并行检索与读取', '引导 Agent 在同一轮合并搜索与读取相关文件，减少来回调用轮次、加快响应速度。'],
    ['features', '会话增强', 'pasteCollapse', '粘贴长文本自动转为附件', '默认关闭。长纯文本会转为 .txt 附件；较大的文本以文件引用插入。'],
    ['features', '会话增强', 'archiveChats', '已归档聊天', '开启后可从 DSH 设置侧栏打开已归档列表，并恢复或永久删除会话。'],
  ]

  // macOS System Settings colorful squircle icon badges
  const BADGE_SPEC = {
    // Categories & Dashboard
    general: ['slate', 'gear'],
    sidebar: ['indigo', 'layout'],
    features: ['blue', 'spark'],
    overview: ['orange', 'dashboard'],
    // General settings
    enabled: ['blue', 'power'],
    font: ['slate', 'type'],
    compact: ['teal', 'lines'],
    userBubbleTint: ['pink', 'bubble'],
    titlebarQuickPanel: ['purple', 'sliders'],
    customCssEnabled: ['indigo', 'code'],
    // Sidebar settings
    sidebarRunningGroup: ['green', 'pulse'],
    sidebarProjectLimit: ['blue', 'folder'],
    taskbarBadge: ['red', 'bell'],
    keepTurnOutline: ['orange', 'list'],
    keepOverviewOpen: ['teal', 'pane'],
    pinOverview: ['amber', 'pin'],
    // Features: telemetry & progress
    tokenUnit: ['indigo', 'hash'],
    contextRing: ['blue', 'ring'],
    speedStats: ['green', 'gauge'],
    composerIndicatorTone: ['pink', 'palette'],
    composerIndicatorCompact: ['slate', 'eye'],
    progress: ['teal', 'check'],
    subagentTelemetry: ['purple', 'nodes'],
    timing: ['orange', 'clock'],
    turnMeta: ['amber', 'bars'],
    // Features: conversation enhancements
    stageUpdates: ['blue', 'radio'],
    bundledRules: ['slate', 'shield'],
    responseBranch: ['purple', 'branch'],
    messageEdit: ['orange', 'edit'],
    fileContextMenu: ['teal', 'file'],
    efficientIO: ['amber', 'bolt'],
    pasteCollapse: ['indigo', 'clip'],
    archiveChats: ['slate', 'archive'],
    // KPI icons
    kpiSessions: ['blue', 'bubble'],
    kpiTokens: ['indigo', 'layers'],
    kpiWorkspaces: ['orange', 'folder'],
    kpiSpeed: ['green', 'gauge'],
  }

  function MacGlyph({ name, size = 14 }) {
    const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
    switch (name) {
      case 'gear': return h('svg', p, h('circle', { cx: 12, cy: 12, r: 3.2 }), h('path', { d: 'M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7' }))
      case 'layout': return h('svg', p, h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }), h('line', { x1: 9, y1: 4, x2: 9, y2: 20 }))
      case 'spark': return h('svg', p, h('path', { d: 'M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9z' }))
      case 'dashboard': return h('svg', p, h('rect', { x: 3, y: 3, width: 7.5, height: 8, rx: 2 }), h('rect', { x: 13.5, y: 3, width: 7.5, height: 5, rx: 2 }), h('rect', { x: 13.5, y: 11, width: 7.5, height: 10, rx: 2 }), h('rect', { x: 3, y: 14, width: 7.5, height: 7, rx: 2 }))
      case 'power': return h('svg', p, h('path', { d: 'M12 3v8' }), h('path', { d: 'M6.8 6.4a7.5 7.5 0 1 0 10.4 0' }))
      case 'type': return h('svg', p, h('path', { d: 'M4 7V5h16v2' }), h('line', { x1: 12, y1: 5, x2: 12, y2: 19 }), h('line', { x1: 9, y1: 19, x2: 15, y2: 19 }))
      case 'lines': return h('svg', p, h('line', { x1: 4, y1: 7, x2: 20, y2: 7 }), h('line', { x1: 4, y1: 12, x2: 20, y2: 12 }), h('line', { x1: 4, y1: 17, x2: 15, y2: 17 }))
      case 'bubble': return h('svg', p, h('path', { d: 'M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l2.2-2.8A7.5 7.5 0 1 1 20 11.5z' }))
      case 'sliders': return h('svg', p, h('line', { x1: 4, y1: 8, x2: 20, y2: 8 }), h('line', { x1: 4, y1: 16, x2: 20, y2: 16 }), h('circle', { cx: 9, cy: 8, r: 2.2, fill: 'currentColor' }), h('circle', { cx: 15, cy: 16, r: 2.2, fill: 'currentColor' }))
      case 'code': return h('svg', p, h('polyline', { points: '8 7 3 12 8 17' }), h('polyline', { points: '16 7 21 12 16 17' }), h('line', { x1: 13.5, y1: 5, x2: 10.5, y2: 19 }))
      case 'pulse': return h('svg', p, h('polyline', { points: '3 12 7 12 10 5 14 19 17 12 21 12' }))
      case 'folder': return h('svg', p, h('path', { d: 'M3 7a2 2 0 0 1 2-2h4.2l2 2.2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }))
      case 'bell': return h('svg', p, h('path', { d: 'M18 15H6c1.2-1.2 1.8-2.6 1.8-5a4.2 4.2 0 1 1 8.4 0c0 2.4.6 3.8 1.8 5z' }), h('path', { d: 'M10 18.5a2 2 0 0 0 4 0' }))
      case 'list': return h('svg', p, h('line', { x1: 9, y1: 6, x2: 20, y2: 6 }), h('line', { x1: 9, y1: 12, x2: 20, y2: 12 }), h('line', { x1: 9, y1: 18, x2: 20, y2: 18 }), h('circle', { cx: 4.5, cy: 6, r: 1, fill: 'currentColor' }), h('circle', { cx: 4.5, cy: 12, r: 1, fill: 'currentColor' }), h('circle', { cx: 4.5, cy: 18, r: 1, fill: 'currentColor' }))
      case 'pane': return h('svg', p, h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }), h('line', { x1: 15, y1: 4, x2: 15, y2: 20 }))
      case 'pin': return h('svg', p, h('path', { d: 'M14.5 4.5l5 5-3.2 3.2 1 3.8-3.8-1-3.2 3.2-5-5 3.2-3.2-1-3.8 3.8 1z' }), h('line', { x1: 5, y1: 19, x2: 9.5, y2: 14.5 }))
      case 'hash': return h('svg', p, h('line', { x1: 5, y1: 9, x2: 19, y2: 9 }), h('line', { x1: 5, y1: 15, x2: 19, y2: 15 }), h('line', { x1: 10, y1: 4, x2: 8, y2: 20 }), h('line', { x1: 16, y1: 4, x2: 14, y2: 20 }))
      case 'ring': return h('svg', p, h('circle', { cx: 12, cy: 12, r: 8, strokeOpacity: 0.35 }), h('path', { d: 'M12 4a8 8 0 0 1 8 8' }))
      case 'gauge': return h('svg', p, h('path', { d: 'M4.8 16.5a8.5 8.5 0 1 1 14.4 0' }), h('line', { x1: 12, y1: 13.5, x2: 16, y2: 8.5 }), h('circle', { cx: 12, cy: 13.5, r: 1.5, fill: 'currentColor' }))
      case 'palette': return h('svg', p, h('circle', { cx: 12, cy: 12, r: 8 }), h('circle', { cx: 9, cy: 10, r: 1.1, fill: 'currentColor' }), h('circle', { cx: 14.5, cy: 9.5, r: 1.1, fill: 'currentColor' }), h('circle', { cx: 15, cy: 14.5, r: 1.1, fill: 'currentColor' }))
      case 'eye': return h('svg', p, h('path', { d: 'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z' }), h('circle', { cx: 12, cy: 12, r: 2.5 }))
      case 'check': return h('svg', p, h('polyline', { points: '5 12.5 9.5 17 19 7.5' }))
      case 'nodes': return h('svg', p, h('circle', { cx: 12, cy: 6, r: 2.5 }), h('circle', { cx: 6, cy: 18, r: 2.5 }), h('circle', { cx: 18, cy: 18, r: 2.5 }), h('line', { x1: 10.8, y1: 8.2, x2: 7.2, y2: 15.8 }), h('line', { x1: 13.2, y1: 8.2, x2: 16.8, y2: 15.8 }))
      case 'clock': return h('svg', p, h('circle', { cx: 12, cy: 12, r: 8.5 }), h('polyline', { points: '12 7.5 12 12 15.2 14' }))
      case 'bars': return h('svg', p, h('line', { x1: 6, y1: 18, x2: 6, y2: 13 }), h('line', { x1: 12, y1: 18, x2: 12, y2: 7 }), h('line', { x1: 18, y1: 18, x2: 18, y2: 10 }))
      case 'radio': return h('svg', p, h('circle', { cx: 12, cy: 12, r: 2, fill: 'currentColor' }), h('path', { d: 'M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6' }), h('path', { d: 'M5.2 5.2a9.6 9.6 0 0 0 0 13.6M18.8 5.2a9.6 9.6 0 0 1 0 13.6' }))
      case 'shield': return h('svg', p, h('path', { d: 'M12 3l7 3v5.5c0 4.5-3 8.1-7 9.5-4-1.4-7-5-7-9.5V6z' }))
      case 'branch': return h('svg', p, h('circle', { cx: 7, cy: 6, r: 2 }), h('circle', { cx: 7, cy: 18, r: 2 }), h('circle', { cx: 17, cy: 9, r: 2 }), h('line', { x1: 7, y1: 8, x2: 7, y2: 16 }), h('path', { d: 'M17 11c0 3-3 4-10 4' }))
      case 'edit': return h('svg', p, h('path', { d: 'M15.5 4.5l4 4-11 11H4.5v-4z' }))
      case 'file': return h('svg', p, h('path', { d: 'M6 3h8l5 5v13H6z' }), h('polyline', { points: '14 3 14 8 19 8' }))
      case 'bolt': return h('svg', p, h('polygon', { points: '13 3 5 13.5 11.5 13.5 10.5 21 19 10.5 12.5 10.5' }))
      case 'clip': return h('svg', p, h('path', { d: 'M16.5 7.5l-7.8 7.8a2.5 2.5 0 0 0 3.5 3.5l8.5-8.5a4.5 4.5 0 0 0-6.4-6.4L5.8 12.4a6.5 6.5 0 0 0 9.2 9.2l7-7' }))
      case 'archive': return h('svg', p, h('rect', { x: 3, y: 4, width: 18, height: 4, rx: 1 }), h('path', { d: 'M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8' }), h('line', { x1: 10, y1: 13, x2: 14, y2: 13 }))
      case 'layers': return h('svg', p, h('polygon', { points: '12 3 3 8 12 13 21 8 12 3' }), h('polyline', { points: '3 13 12 18 21 13' }), h('polyline', { points: '3 17.5 12 22.5 21 17.5' }))
      default: return h('svg', p, h('circle', { cx: 12, cy: 12, r: 6 }))
    }
  }

  function MacBadge({ badgeKey, size = 'md' }) {
    const [color, glyph] = BADGE_SPEC[badgeKey] ?? ['blue', 'spark']
    return h('span', { className: `pt-mac-badge pt-mac-badge-${size}`, 'data-color': color, 'aria-hidden': true },
      h(MacGlyph, { name: glyph, size: size === 'sm' ? 12 : 14 }))
  }

  function MacDoubleChevron() {
    return h('svg', { width: 11, height: 11, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'pt-field-chevron', 'aria-hidden': true },
      h('path', { d: 'M5 6.2 8 3.2l3 3' }),
      h('path', { d: 'M5 9.8 8 12.8l3-3' }))
  }

  const valueSelect = (label, value, values, onChange, className = 'pt-field') => h('select', { 'aria-label': label, value, className, onChange: e => onChange(e.target.value) }, values.map(([v, text]) => h('option', { key: v, value: v }, text)))
  const switchControl = (key, label, settings, update) => h('button', { type: 'button', className: 'pt-switch', role: 'switch', 'aria-checked': settings[key], 'aria-label': label, onClick: () => update({ [key]: !settings[key] }) }, h('span'))
  const subToggle = (key, label, _description, settings, update) => h('div', { className: 'pt-subrow', key }, h('div', { className: 'pt-bubble-meta' }, h('div', { className: 'pt-bubble-title' }, label)), switchControl(key, label, settings, update))

  function LocalFontPicker({ settings, update }) {
    const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [fonts, setFonts] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(false)
    const trigger = useRef(null), popup = useRef(null)
    const loadFonts = async () => {
      setLoading(true); setError('')
      try {
        if (typeof window.queryLocalFonts !== 'function') throw new Error('此客户端不支持读取本地字体。')
        const result = await window.queryLocalFonts()
        setFonts([...new Set(result.map(font => font.family).filter(Boolean))].sort((a, b) => a.localeCompare(b)))
      } catch (cause) { setError(cause?.message || '读取字体失败，请检查字体访问权限后重试。') } finally { setLoading(false) }
    }
    useEffect(() => {
      if (!open) return
      const outside = event => { if (!popup.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false) }
      const escape = event => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus() } }
      document.addEventListener('pointerdown', outside, true); window.addEventListener('keydown', escape, true)
      return () => { document.removeEventListener('pointerdown', outside, true); window.removeEventListener('keydown', escape, true) }
    }, [open])
    const visibleFonts = (fonts ?? []).filter(font => font.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
    const choose = font => { update({ customFont: font }); setOpen(false) }
    return h('div', { className: 'pt-font-control' },
      button(h(React.Fragment, null, h('span', null, settings.customFont || '跟随客户端'), h(MacDoubleChevron)), async () => { setOpen(!open); if (!open && fonts === null) await loadFonts() }, { ref: trigger, className: 'pt-field pt-font-trigger', 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-label': '本地字体' }),
      valueSelect('字重', settings.customFontWeight, [[0, '默认字重'], [300, '细体 (300)'], [400, '常规 (400)'], [500, '中等 (500)'], [600, '半粗 (600)'], [700, '粗体 (700)']], value => update({ customFontWeight: Number(value) })),
      open && createPortal(h('div', { ref: popup, className: 'pt-font-popup pt-popover-card', role: 'dialog', 'aria-label': '选择本地字体' },
        h('div', { className: 'pt-bubble-head' }, h('span', { className: 'pt-muted', role: 'status' }, loading ? '正在读取字体…' : fonts ? `${visibleFonts.length} / ${fonts.length} 个字体族` : '已安装字体'),
          h('div', { className: 'pt-css-btns' }, button('恢复默认', () => { update({ customFont: '', customFontWeight: 0 }); setOpen(false) }), button('重新读取', loadFonts, { disabled: loading }))),
        field('搜索字体', query, setQuery, { type: 'search', placeholder: '搜索字体名称', className: 'pt-acct-input', autoFocus: true }),
        error && h('p', { className: 'pt-error', role: 'alert' }, error),
        h('div', { className: 'pt-font-options', role: 'listbox', 'aria-label': '已安装字体' }, loading ? h('span', { className: 'pt-muted' }, '读取中…') : visibleFonts.length ? visibleFonts.map(font => button(h(React.Fragment, null, h('span', { style: { fontFamily: JSON.stringify(font) } }, font), font === settings.customFont && h('span', { 'aria-hidden': true }, '✓')), () => choose(font), { key: font, role: 'option', 'aria-selected': font === settings.customFont, className: 'pt-font-option' })) : h('span', { className: 'pt-muted' }, fonts ? '没有匹配的字体' : '允许访问本地字体后可在此搜索'))), document.body))
  }

  function BubblePanel({ settings, update }) {
    const presets = [['slate', '#52647a', '石墨青灰'], ['ocean', '#2f6fb8', '静谧海蓝'], ['sage', '#3d7a64', '松雾青绿'], ['sand', '#9a6b3c', '暖砂米棕'], ['plum', '#6f5a8e', '暮色灰紫']]
    const color = settings.userBubblePreset === 'accent' ? 'var(--primary)' : settings.userBubblePreset === 'custom' ? settings.userBubbleColor : (presets.find(([key]) => key === settings.userBubblePreset)?.[1] ?? 'var(--primary)')
    const choose = (preset, userBubbleColor = settings.userBubbleColor) => update({ userBubblePreset: preset, userBubbleColor })
    const checkIcon = h('svg', { width: 11, height: 11, viewBox: '0 0 12 12', fill: 'none', stroke: '#fff', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M2.2 6.2 4.8 8.8 9.8 3.4' }))
    return h('div', { className: 'pt-bubble-panel', 'data-testid': 'agy-setting-row-userBubbleColor' },
      h('div', { className: 'pt-bubble-head' },
        h('div', { className: 'pt-bubble-meta' },
          h('div', { className: 'pt-bubble-title' }, '气泡颜色'),
          h('div', { className: 'pt-muted' }, '选择聊天中用户消息气泡的配色方案。')),
        h('div', { className: 'pt-bubble-controls', role: 'group', 'aria-label': '气泡颜色' },
          button(h(React.Fragment, null, h('i', { className: 'pt-bubble-dot', style: { background: 'var(--primary)' } }), '强调色'), () => choose('accent'), { className: 'pt-bubble-pill', 'aria-pressed': settings.userBubblePreset === 'accent' }),
          h('span', { className: 'pt-bubble-divider', 'aria-hidden': true }),
          h('div', { className: 'pt-bubble-swatches' }, presets.map(([key, swatch, label]) => button(settings.userBubblePreset === key ? checkIcon : '', () => choose(key), { key, className: 'pt-bubble-swatch', title: label, 'aria-label': label, 'aria-pressed': settings.userBubblePreset === key, style: { '--pt-swatch': swatch } }))),
          h('span', { className: 'pt-bubble-divider', 'aria-hidden': true }),
          h('label', { className: 'pt-bubble-pill', 'aria-pressed': settings.userBubblePreset === 'custom' }, h('i', { className: 'pt-bubble-dot', style: { background: settings.userBubbleColor } }), '自定义', field('自定义气泡颜色', settings.userBubbleColor, value => choose('custom', value.toUpperCase()), { type: 'color' })))),
      h('div', { className: 'pt-bubble-strength-row' }, h('span', { className: 'pt-bubble-strength-label' }, '混合强度'), field('混合强度', settings.userBubbleStrength, value => update({ userBubbleStrength: Number(value) }), { type: 'range', min: 10, max: 100, step: 5 }), h('span', { className: 'pt-bubble-strength-val' }, settings.userBubbleStrength === 100 ? '100% 实色' : `${settings.userBubbleStrength}%`)),
      h('div', { className: 'pt-bubble-stage' }, h('span', { className: 'pt-bubble-preview', style: { '--pt-preview-tint': color, '--pt-preview-bg': `${settings.userBubbleStrength}%`, '--pt-preview-border': `${Math.min(100, settings.userBubbleStrength + 16)}%` } }, '帮我检查一下这段实现有没有边界问题')))
  }

  function CssEditor({ settings, update }) {
    const [expanded, setExpanded] = useState(settings.customCssEnabled), [draft, setDraft] = useState(settings.customCss), [feedback, setFeedback] = useState('')
    const dirty = draft !== settings.customCss
    const save = value => { update({ customCss: value }); setDraft(value); setFeedback(value ? '自定义样式已保存并生效' : '自定义样式已清空') }
    useEffect(() => { if (!dirty) setDraft(settings.customCss) }, [settings.customCss])
    return h(React.Fragment, null,
      h('div', { className: 'pt-css-actions' }, settings.customCss && h('span', { className: 'pt-proxy-cand-tag' }, `${new Blob([draft]).size} B`),
        settings.customCssEnabled && button(expanded ? '收起' : '编辑', () => setExpanded(!expanded)), switchControl('customCssEnabled', '启用自定义样式', settings, patch => { update(patch); setExpanded(patch.customCssEnabled) })),
      settings.customCssEnabled && expanded && h('div', { className: 'pt-bubble-panel', 'data-testid': 'agy-setting-row-customCssEditor' },
        h('div', { className: 'pt-css-bar' }, h('code', { className: 'pt-css-path' }, 'DSH 本地设置 · custom.css'), button('复制 AI 定制提示词', async () => { try { await navigator.clipboard.writeText('请编辑 DSH Powertools 设置中的自定义 CSS，先保留现有规则，再按我的描述追加样式。'); setFeedback('已复制 AI 定制提示词') } catch { setFeedback('复制失败，请重试') } })),
        h('textarea', { className: 'pt-css-editor', 'aria-label': '自定义 CSS 编辑器', value: draft, onChange: event => { setDraft(event.target.value); setFeedback('') }, rows: 8, spellCheck: false, maxLength: 50000, onKeyDown: event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); if (dirty) save(draft) } } }),
        h('div', { className: 'pt-css-actions' }, h('span', { className: 'pt-muted' }, `${new Blob([draft]).size} B / 50 KB${dirty ? ' (未保存)' : ''}`), h('div', { className: 'pt-css-btns' }, button('重新读取', () => { setDraft(settings.customCss); setFeedback('已重新读取设置') }), button('清空', () => { setDraft(''); save('') }, { disabled: !draft }), button(dirty ? '保存并应用' : '保存', () => save(draft), { disabled: !dirty }))),
        feedback && h('div', { className: 'pt-css-hint', role: 'status' }, feedback)))
  }

  function SettingRow({ item, settings, update, compact = false }) {
    const [category, _section, key, label, description] = item
    let control
    if (key === 'font') control = h(LocalFontPicker, { settings, update })
    else if (key === 'customCssEnabled') control = h(CssEditor, { settings, update })
    else if (typeof DEFAULTS[key] === 'boolean') control = switchControl(key, label, settings, update)
    else if (key === 'sidebarProjectLimit') control = valueSelect(label, settings[key], [[0, '默认 (6)'], [1, '1 条'], [2, '2 条'], [3, '3 条'], [4, '4 条'], [5, '5 条'], [10, '10 条'], [-1, '全部展开']], value => update({ [key]: Number(value) }))
    else if (key === 'tokenUnit') control = valueSelect(label, settings[key], [['compact', 'K / M / B (国际通用)'], ['zh', '万 / 亿 (中文计数)']], value => update({ [key]: value }))
    else if (key === 'composerIndicatorTone') control = valueSelect(label, settings[key], [['semantic', '语义彩色'], ['muted', '静谧灰']], value => update({ [key]: value }))
    else if (key === 'pasteCollapseThreshold') control = valueSelect(label, settings[key], [[1000, '1000 字符'], [2000, '2000 字符'], [4000, '4000 字符'], [8000, '8000 字符']], value => update({ [key]: Number(value) }))
    let nested = null
    if (key === 'userBubbleTint' && settings.userBubbleTint) nested = h(BubblePanel, { settings, update })
    if (key === 'sidebarRunningGroup' && settings.sidebarRunningGroup) nested = h('div', { className: 'pt-nested' }, subToggle('keepUnread', '在顶部分组保留未读会话', '会话完成后保留未读项目，打开查看后自动移出。', settings, update), subToggle('keepRead', '在顶部分组保留已查看会话', '已查看的会话保留在监控分组，可手动移除。', settings, update))
    if (key === 'pasteCollapse' && settings.pasteCollapse) nested = h('div', { className: 'pt-nested' }, h('div', { className: 'pt-subrow' }, h('div', { className: 'pt-bubble-meta' }, h('div', { className: 'pt-bubble-title' }, '触发阈值')), valueSelect('触发阈值', settings.pasteCollapseThreshold, [[1000, '1000 字符'], [2000, '2000 字符'], [4000, '4000 字符'], [8000, '8000 字符']], value => update({ pasteCollapseThreshold: Number(value) }), 'pt-field')))
    if (key === 'timing' && settings.timing) nested = h('div', { className: 'pt-nested' }, subToggle('toolDetails', '点击用时展开工具', '点击每轮用时标签展开或收起工具调用详情。', settings, update))
    return h('div', { className: `pt-setting${nested ? ' pt-setting-has-nested' : ''}${compact ? ' pt-setting-compact' : ''}`, 'data-setting': key, 'data-category': category },
      h('div', { className: 'pt-setting-main' },
        h(MacBadge, { badgeKey: key, size: compact ? 'sm' : 'md' }),
        h('div', { className: 'pt-setting-copy' },
          h('div', { className: 'pt-label' }, label),
          !compact && description && h('div', { className: 'pt-setting-description' }, description)),
        h('div', { className: 'pt-setting-control' }, control)),
      nested)
  }

  function relativeTime(ts) {
    if (!Number.isFinite(ts) || ts <= 0) return ''
    const diff = Math.max(0, Date.now() - ts)
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
    if (diff < 2592000000) return `${Math.floor(diff / 86400000)}天前`
    return `${Math.floor(diff / 2592000000)}个月前`
  }

  function workspaceLabel(ws) {
    if (!ws) return '未分组'
    const raw = ws.name || ws.title || ws.path || ws.workspaceId || ''
    const cleaned = String(raw).replace(/[\\/]+$/, '')
    const parts = cleaned.split(/[\\/]/).filter(Boolean)
    return parts.at(-1) || cleaned || '未分组'
  }

  function GlobalOverview({ sessions, workspaces, statuses, currentSessionId, liveUsage, liveStats, settings, onSelectSession, compact = false }) {
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const archived = new Set(workspaces?.archivedSessionIds ?? [])
    const allItems = Object.values(sessions?.byId ?? {})
    const activeSessions = allItems.filter(s => s && !s.blank && !archived.has(s.id) && s.origin !== 'subagent')
    const subagentCount = allItems.filter(s => s && s.origin === 'subagent' && !archived.has(s.id)).length
    const runningCount = activeSessions.filter(s => statuses?.get?.(s.id)?.running || s.running).length
    const pendingCount = activeSessions.filter(s => statuses?.get?.(s.id)?.pendingInteraction).length
    const unreadCount = activeSessions.filter(s => statuses?.get?.(s.id)?.completionUnread).length

    let totalIn = 0, totalOut = 0, totalCache = 0
    for (const s of allItems) {
      if (!s || s.blank) continue
      const u = s.id === currentSessionId && liveUsage ? liveUsage : s.projectionValues?.tokenUsage
      if (!u) continue
      const r = usageReading(u)
      if (!r) continue
      totalIn += r.input
      totalOut += r.output
      totalCache += Math.max(0, u.cacheReadTokens ?? 0)
    }
    if (liveUsage && (!currentSessionId || !sessions?.byId?.[currentSessionId])) {
      const r = usageReading(liveUsage)
      if (r) { totalIn += r.input; totalOut += r.output; totalCache += Math.max(0, liveUsage.cacheReadTokens ?? 0) }
    }
    const grandTotal = totalIn + totalOut
    const globalCachePct = totalIn > 0 ? (totalCache / totalIn) * 100 : null
    const liveSpeed = speedReading(liveStats)

    const wsBySession = new Map()
    const wsDist = []
    for (const ws of workspaces?.items ?? []) {
      const ids = (ws.sessionIds ?? []).filter(id => !archived.has(id) && sessions?.byId?.[id] && !sessions.byId[id].blank && sessions.byId[id].origin !== 'subagent')
      const label = workspaceLabel(ws)
      for (const id of ids) wsBySession.set(id, label)
      if (ids.length > 0) wsDist.push({ id: ws.workspaceId || label, label, count: ids.length })
    }
    wsDist.sort((a, b) => b.count - a.count)
    const maxWsCount = Math.max(1, ...wsDist.map(w => w.count))

    const recent = [...activeSessions].sort((a, b) => {
      const sa = statuses?.get?.(a.id), sb = statuses?.get?.(b.id)
      const pa = (sa?.pendingInteraction ? 3 : sa?.running || a.running ? 2 : sa?.completionUnread ? 1 : 0)
      const pb = (sb?.pendingInteraction ? 3 : sb?.running || b.running ? 2 : sb?.completionUnread ? 1 : 0)
      if (pa !== pb) return pb - pa
      return (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0)
    }).slice(0, compact ? 6 : 8)

    const kpiTile = (title, value, sub, badgeKey) => h('div', { className: 'pt-card pt-kpi-card' },
      h('div', { className: 'pt-kpi-head' },
        h(MacBadge, { badgeKey, size: 'sm' }),
        h('span', { className: 'pt-kpi-title' }, title)),
      h('div', { className: 'pt-kpi-val' }, value),
      h('div', { className: 'pt-kpi-sub' }, sub))

    return h('div', { className: `pt-dashboard${compact ? ' pt-dashboard-compact' : ''}`, 'data-testid': 'agy-global-overview' },
      h('div', { className: compact ? 'pt-bento-grid' : 'pt-kpi-grid' },
        kpiTile(
          '活跃会话',
          String(activeSessions.length),
          h('span', { className: 'pt-kpi-chips' },
            runningCount > 0 && h('span', { className: 'pt-kpi-chip', 'data-tone': 'running' }, h('i'), `${runningCount} 运行中`),
            pendingCount > 0 && h('span', { className: 'pt-kpi-chip', 'data-tone': 'warn' }, h('i'), `${pendingCount} 待处理`),
            unreadCount > 0 && h('span', { className: 'pt-kpi-chip', 'data-tone': 'ok' }, h('i'), `${unreadCount} 未读`),
            h('span', { className: 'pt-kpi-chip' }, `${archived.size} 已归档`)),
          'kpiSessions'),
        kpiTile(
          '全局累计 Token',
          grandTotal > 0 ? fmt(grandTotal) : '—',
          grandTotal > 0
            ? h('span', { className: 'pt-kpi-chips' },
                !compact && h('span', null, `${fmt(totalIn)} 入 / ${fmt(totalOut)} 出`),
                globalCachePct != null ? h('span', { className: 'pt-kpi-hit' }, `缓存 ${globalCachePct.toFixed(1)}%`) : h('span', null, `${fmt(totalIn)} 入 / ${fmt(totalOut)} 出`))
            : '暂无用量记录',
          'kpiTokens'),
        kpiTile(
          '工作区',
          String((workspaces?.items ?? []).length),
          subagentCount > 0 ? `${subagentCount} 个子智能体` : `${wsDist.length} 个活跃工作区`,
          'kpiWorkspaces'),
        kpiTile(
          '生成效率',
          liveSpeed != null ? `${liveSpeed.toFixed(1)}` : '—',
          liveSpeed != null ? 'tok/s 当前会话' : (runningCount > 0 ? `${runningCount} 个任务运行中` : '等待新请求'),
          'kpiSpeed')),
      wsDist.length > 0 && h('section', { className: 'pt-dash-section' },
        h('div', { className: 'pt-dash-head' }, h('h3', null, '工作区会话分布'), h('span', { className: 'pt-muted' }, `${activeSessions.length} 个会话`)),
        h('div', { className: 'pt-card pt-ws-dist' },
          wsDist.slice(0, compact ? 4 : 6).map(item => h('div', { key: item.id, className: 'pt-ws-row' },
            h('span', { className: 'pt-ws-name' }, item.label),
            h('div', { className: 'pt-ws-bar-track' }, h('div', { className: 'pt-ws-bar-fill', style: { width: `${Math.max(8, Math.round((item.count / maxWsCount) * 100))}%` } })),
            h('span', { className: 'pt-ws-count' }, `${item.count}`))))),
      h('section', { className: 'pt-dash-section' },
        h('div', { className: 'pt-dash-head' }, h('h3', null, '最近与运行中会话'), h('span', { className: 'pt-muted' }, '点击快速切换')),
        recent.length > 0
          ? h('div', { className: 'pt-card pt-recent-list' },
              recent.map(s => {
                const st = statuses?.get?.(s.id)
                const isRunning = Boolean(st?.running || s.running)
                const isPending = Boolean(st?.pendingInteraction)
                const isUnread = Boolean(st?.completionUnread)
                const isCurrent = s.id === currentSessionId
                const u = s.projectionValues?.tokenUsage
                const r = u ? usageReading(u) : null
                const tok = r ? r.input + r.output : 0
                const wsName = wsBySession.get(s.id)
                const timeText = relativeTime(s.updatedAt ?? s.createdAt)
                return h('button', {
                  key: s.id,
                  type: 'button',
                  className: 'pt-recent-row',
                  'data-current': isCurrent ? 'true' : undefined,
                  onClick: () => { onSelectSession?.(s.id) },
                },
                  h('i', { className: 'pt-status-dot', 'data-state': isPending ? 'warn' : isRunning ? 'running' : isUnread ? 'unread' : 'idle' }),
                  h('span', { className: 'pt-recent-title' }, s.title || '未命名会话'),
                  !compact && wsName && h('span', { className: 'pt-recent-tag' }, wsName),
                  tok > 0 && h('span', { className: 'pt-recent-tok' }, fmt(tok)),
                  isPending
                    ? h('span', { className: 'pt-badge', 'data-tone': 'warn' }, '待处理')
                    : isRunning
                      ? h('span', { className: 'pt-badge', 'data-tone': 'running' }, '运行中')
                      : isUnread
                        ? h('span', { className: 'pt-badge', 'data-tone': 'ok' }, '未读')
                        : (timeText && h('span', { className: 'pt-recent-time' }, timeText)))
              }))
          : h('div', { className: 'pt-card pt-empty' }, '暂无活跃会话，开始对话后将在此展示工作区与用量概览')))
  }

  function ResetConfirmModal({ open, onCancel, onConfirm }) {
    if (!open) return null
    return createPortal(
      h('div', { className: 'pt-modal-backdrop', onMouseDown: event => { if (event.target === event.currentTarget) onCancel() } },
        h('section', { className: 'pt-modal-card', role: 'alertdialog', 'aria-modal': true, 'aria-labelledby': 'pt-reset-title', 'aria-describedby': 'pt-reset-description' },
          h('h2', { id: 'pt-reset-title' }, '恢复全部默认设置？'),
          h('p', { id: 'pt-reset-description', className: 'pt-muted' }, '所有 Powertools 开关和外观选项将恢复默认值。此操作不会删除会话或其他 DSH 数据。'),
          h('div', { className: 'pt-modal-actions' },
            button('取消', onCancel),
            button('恢复默认', onConfirm, { className: 'pt-primary-button' })))),
      document.body)
  }

  function SettingsPanel(props) {
    const settings = useSettings()
    const [activeView, setActiveView] = useState('general') // 'general' | 'sidebar' | 'features' | 'overview'
    const [lastCategory, setLastCategory] = useState('general')
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const [confirmReset, setConfirmReset] = useState(false)
    const tabRefs = useRef([])
    const sessions = typeof props.useSessions === 'function' ? props.useSessions(s => s) : context?.sessions?.list?.getSnapshot?.()
    const workspaces = typeof props.useWorkspaces === 'function' ? props.useWorkspaces(s => s) : context?.workspaces?.list?.getSnapshot?.()
    const statuses = typeof props.useSessionStatus === 'function' ? props.useSessionStatus(s => s) : null
    useEffect(() => {
      changePage = next => {
        if (next === 'overview') { setActiveView('overview'); setQuery(''); return }
        const cat = categories.some(([id]) => id === next) ? next : 'general'
        setLastCategory(cat)
        setActiveView(cat)
        setQuery('')
      }
      return () => { changePage = () => {} }
    }, [])
    const update = patch => { try { store.update(patch); setError('') } catch { setError('设置未保存：客户端本地存储不可用，请检查存储空间后重试。') } }
    const activateCategory = id => { setLastCategory(id); setActiveView(id); setQuery('') }
    const navigateTabs = (event, index) => {
      let next = index
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % categories.length
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + categories.length) % categories.length
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = categories.length - 1
      else return
      event.preventDefault()
      const id = categories[next][0]
      activateCategory(id)
      tabRefs.current[next]?.focus()
    }

    const normalizedQuery = query.trim().toLocaleLowerCase()
    const isSearching = normalizedQuery.length > 0
    const isOverview = activeView === 'overview' && !isSearching
    const activeCategory = isOverview ? lastCategory : activeView
    const matches = definitions.filter(item => !isSearching ? item[0] === activeCategory : item.slice(1).join(' ').toLocaleLowerCase().includes(normalizedQuery))
    const groups = [...new Set(matches.map(item => `${item[0]}\u0000${item[1]}`))]
    const pageTitle = isSearching ? `搜索 “${query.trim()}”` : isOverview ? '全局概览' : (categories.find(([id]) => id === activeCategory)?.[1] ?? 'Powertools')
    const pageSubtitle = isSearching ? `找到 ${matches.length} 项匹配设置` : isOverview ? '跨工作区会话状态、累计用量与快捷切换' : null

    return h('div', { className: 'pt-panel pt-mac-shell', 'data-testid': 'powertools-settings' },
      h('aside', { className: 'pt-mac-sidebar', 'aria-label': 'Powertools 导航' },
        h('header', { className: 'pt-heading' },
          h('h1', null, h('span', { className: 'pt-heading-icon', 'aria-hidden': true }, h(Icon)), 'Powertools')),
        h('div', { className: 'pt-search pt-mac-search' },
          h(SearchIcon, { 'aria-hidden': true }),
          field('搜索设置', query, setQuery, { placeholder: '搜索', type: 'search', onKeyDown: event => { if (event.key === 'Escape' && query) setQuery('') } }),
          query && button('×', () => setQuery(''), { className: 'pt-settings-search-clear', 'aria-label': '清除搜索' })),
        h('div', { className: 'pt-mac-nav-scroll' },
          h('nav', { className: 'pt-mac-nav-list', role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': '设置分类', 'data-testid': 'agy-settings-categories' },
            categories.map(([id, label], index) => {
              const selected = !isOverview && !isSearching && activeCategory === id
              return button(
                h(React.Fragment, null, h(MacBadge, { badgeKey: id, size: 'sm' }), h('span', { className: 'pt-mac-nav-label' }, label)),
                () => activateCategory(id),
                {
                  key: id,
                  ref: node => { tabRefs.current[index] = node },
                  id: `powertools-settings-${id}`,
                  className: 'pt-mac-nav-item',
                  role: 'tab',
                  tabIndex: selected || (isOverview && lastCategory === id) ? 0 : -1,
                  'aria-label': label,
                  'aria-selected': selected,
                  'aria-current': selected ? 'page' : undefined,
                  'aria-controls': 'powertools-settings-panel',
                  'data-testid': `agy-settings-cat-${id}`,
                  onKeyDown: event => navigateTabs(event, index),
                })
            })),
          h('div', { className: 'pt-mac-nav-divider', 'aria-hidden': true }),
          h('div', { className: 'pt-mac-nav-group-label' }, '状态与统计'),
          button(
            h(React.Fragment, null, h(MacBadge, { badgeKey: 'overview', size: 'sm' }), h('span', { className: 'pt-mac-nav-label' }, '全局概览')),
            () => { setActiveView('overview'); setQuery('') },
            {
              className: 'pt-mac-nav-item',
              'aria-label': '全局概览',
              'aria-current': isOverview ? 'page' : undefined,
              'data-testid': 'agy-settings-nav-overview',
            })),
        h('footer', { className: 'pt-mac-sidebar-footer' },
          button('恢复默认', () => setConfirmReset(true), { className: 'pt-mac-reset-btn' }))),
      h('main', { className: 'pt-mac-main' },
        h('div', { className: 'pt-mac-main-inner' },
          h('div', { className: 'pt-mac-page-head' },
            h('h2', { className: 'pt-mac-page-title' }, pageTitle),
            pageSubtitle && h('p', { className: 'pt-mac-page-sub' }, pageSubtitle)),
          error && h('div', { className: 'pt-error', role: 'alert' }, error),
          isOverview
            ? h('div', { className: 'pt-mac-overview-wrap' },
                h(GlobalOverview, {
                  sessions, workspaces, statuses, settings,
                  onSelectSession: id => { context?.uiWorkspace?.openSession?.(id) },
                }))
            : h('div', { className: 'pt-settings-panel', id: 'powertools-settings-panel', role: 'tabpanel', 'aria-labelledby': `powertools-settings-${activeCategory}`, 'data-testid': 'agy-settings-panel' },
                groups.length
                  ? groups.map(group => {
                      const [category, section] = group.split('\u0000')
                      const bare = !isSearching && category === 'general'
                      return h('section', { className: `pt-settings-section${bare ? ' pt-settings-section-bare' : ''}`, key: group },
                        !bare && h('h2', { className: 'pt-section-title' }, section),
                        h('div', { className: 'pt-card', 'data-section': section },
                          matches.filter(item => item[0] === category && item[1] === section).map(item => h(SettingRow, { key: item[2], item, settings, update }))))
                    })
                  : h('div', { className: 'pt-card pt-empty', role: 'status' }, '未找到匹配的设置项')))),
      h(ResetConfirmModal, {
        open: confirmReset,
        onCancel: () => setConfirmReset(false),
        onConfirm: () => { update(DEFAULTS); setConfirmReset(false); setActiveView('general'); setLastCategory('general') },
      }))
  }

  const stepSeriesCache = new Map()
  const stepSeriesListeners = new Set()
  const publishStepTelemetry = (sessionId, data) => {
    if (!sessionId) return
    const prev = stepSeriesCache.get(sessionId)
    if (prev && prev.sig === data.sig) return
    stepSeriesCache.set(sessionId, data)
    for (const fn of stepSeriesListeners) fn()
  }
  const useSessionStepTelemetry = (sessionId, useChat) => {
    const cached = useSyncExternalStore(
      listener => { stepSeriesListeners.add(listener); return () => stepSeriesListeners.delete(listener) },
      () => (sessionId ? stepSeriesCache.get(sessionId) : null) ?? null,
      () => null
    )
    const directNodes = typeof useChat === 'function' ? useChat(s => s?.legacy?.nodes) : null
    if (Array.isArray(directNodes)) return extractStepTelemetry(directNodes)
    return cached
  }
  function extractStepTelemetry(nodes) {
    const series = []
    let toolCount = 0
    for (const node of nodes ?? []) {
      if (!node) continue
      if (node.kind === 'tool-result') { toolCount += 1; continue }
      if (node.kind !== 'assistant') continue
      const outTok = node.usage?.outputTokens
      const first = node.timing?.firstTokenTime
      const done = node.timing?.completedTime
      const start = node.timing?.stepStartTime
      const baseTime = Number.isFinite(first) && Number.isFinite(done) && done > first
        ? first
        : (Number.isFinite(start) && Number.isFinite(done) && done > start ? start : null)
      if (Number.isFinite(outTok) && outTok > 0 && baseTime !== null) {
        const tps = Number((outTok / ((done - baseTime) / 1000)).toFixed(1))
        if (Number.isFinite(tps) && tps > 0 && tps < 2000) {
          series.push({
            idx: series.length + 1,
            tps,
            outTok,
            ttftMs: Number.isFinite(start) && Number.isFinite(first) && first >= start ? first - start : null,
            model: node.requestConfig?.model || '',
            completedTime: done,
          })
        }
      }
    }
    const last = series.at(-1)
    const sig = `${series.length}:${toolCount}:${last?.tps ?? ''}:${last?.completedTime ?? ''}`
    return { series, toolCount, sig }
  }

  function StepTelemetryBridge({ sessionId, useSession, useChat }) {
    const resolvedId = sessionId || (typeof useSession === 'function' ? useSession(s => s?.id) : null) || null
    const nodes = typeof useChat === 'function' ? useChat(s => s?.legacy?.nodes) : null
    useEffect(() => {
      if (resolvedId && Array.isArray(nodes)) publishStepTelemetry(resolvedId, extractStepTelemetry(nodes))
    }, [resolvedId, nodes])
    return null
  }

  function ContextRingSvg({ percent, size = 16 }) {
    const clamped = Math.min(100, Math.max(0, percent || 0))
    return h('svg', { width: size, height: size, viewBox: '0 0 18 18', className: 'pt-ring-svg', 'aria-hidden': true },
      h('circle', { cx: 9, cy: 9, r: 6.5, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.22, strokeWidth: 2 }),
      h('circle', { cx: 9, cy: 9, r: 6.5, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeDasharray: 40.84, strokeDashoffset: 40.84 * (1 - clamped / 100) }))
  }

  function SpeedDialSvg({ tps, size = 16 }) {
    const deg = tps == null ? -80 : Math.round(Math.max(-105, Math.min(105, -105 + (Math.log1p(Math.max(0, Number(tps)) / 15) / Math.log1p(240 / 15)) * 210)))
    return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', className: 'pt-dial-svg', 'aria-hidden': true },
      h('circle', { cx: 12, cy: 12, r: 9.1, strokeWidth: 2.15 }),
      h('path', { d: 'M7.7 16.3a6.1 6.1 0 1 1 8.6 0', strokeWidth: 1.55, strokeOpacity: 0.35 }),
      h('line', { x1: 12, y1: 12.2, x2: 12, y2: 6.4, strokeWidth: 2, style: { transformOrigin: '12px 12.2px', transform: `rotate(${deg}deg)`, transition: 'transform 220ms ease-out' } }),
      h('circle', { cx: 12, cy: 12.2, r: 1.5, fill: 'currentColor', stroke: 'none' }))
  }

  function ChevronRightSvg() {
    return h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M6 4.25 9.75 8 6 11.75' }))
  }

  function AnchoredPopover({ open, anchorRef, onClose, width, label, testId, children }) {
    const popRef = useRef(null)
    const [pos, setPos] = useState(null)
    useEffect(() => {
      if (!open) return
      const place = () => {
        const rect = anchorRef.current?.getBoundingClientRect?.()
        if (!rect || (!rect.width && !rect.height)) { setPos({ bottom: 96, left: 24 }); return }
        const cardRect = anchorRef.current?.closest?.('[data-composer-card]')?.getBoundingClientRect?.()
        const anchorTop = cardRect && cardRect.top > 0 ? Math.min(rect.top, cardRect.top) : rect.top
        const vw = window.innerWidth || 1024
        const vh = window.innerHeight || 768
        const w = Math.min(width, vw - 24)
        const left = Math.max(12, Math.min(rect.left, vw - w - 12))
        const bottom = Math.max(12, vh - anchorTop + 10)
        setPos({ bottom, left })
      }
      place()
      const outside = event => {
        if (popRef.current?.contains(event.target) || anchorRef.current?.contains(event.target)) return
        onClose()
      }
      const escape = event => { if (event.key === 'Escape') { event.preventDefault(); onClose() } }
      window.addEventListener('resize', place)
      window.addEventListener('scroll', place, true)
      document.addEventListener('pointerdown', outside, true)
      window.addEventListener('keydown', escape, true)
      return () => {
        window.removeEventListener('resize', place)
        window.removeEventListener('scroll', place, true)
        document.removeEventListener('pointerdown', outside, true)
        window.removeEventListener('keydown', escape, true)
      }
    }, [open, anchorRef, onClose, width])
    if (!open) return null
    return createPortal(h('div', {
      ref: popRef,
      className: 'pt-popover-card pt-composer-popover',
      'data-side': 'top',
      'data-testid': testId,
      role: 'dialog',
      'aria-label': label,
      style: { width, bottom: pos?.bottom ?? 72, left: pos?.left ?? 24 },
    }, children), document.body)
  }

  function ContextPopoverBody({ pressure, breakdown, usage, subagents, settings }) {
    const [hoveredKey, setHoveredKey] = useState(null)
    const reading = contextReading(pressure)
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const total = reading?.total ?? 0
    const used = reading?.used ?? 0
    const freeTokens = Math.max(0, total - used)
    const cats = []
    if (reading) {
      const bSys = Math.max(0, breakdown?.systemTokens ?? 0)
      const bTools = Math.max(0, breakdown?.toolsTokens ?? 0)
      const bMsg = Math.max(0, breakdown?.messageTokens ?? 0)
      const bSum = bSys + bTools + bMsg
      if (bSum > 0) {
        const scale = used / bSum
        const entries = [
          ['messages', '消息', Math.round(bMsg * scale), '#007aff'],
          ['system', '系统提示', Math.round(bSys * scale), '#ff9500'],
          ['tools', '系统工具', Math.round(bTools * scale), '#34c759'],
        ]
        for (const [key, label, value, color] of entries) {
          if (value > 0) cats.push({ key, label, tokens: value, percent: total > 0 ? (value / total) * 100 : 0, color })
        }
      } else if (used > 0) {
        cats.push({ key: 'used', label: '已使用上下文', tokens: used, percent: total > 0 ? (used / total) * 100 : 0, color: '#007aff' })
      }
      cats.push({ key: 'free', label: '剩余空间', tokens: freeTokens, percent: total > 0 ? (freeTokens / total) * 100 : 0, color: 'var(--secondary)' })
    }
    const cacheRead = Math.max(0, usage?.cacheReadTokens ?? 0)
    const freshInput = Math.max(0, (usage?.uncachedInputTokens ?? 0) + (usage?.cacheWriteTokens ?? 0))
    const inputTotal = cacheRead + freshInput
    const cachePct = inputTotal > 0 ? Math.min(100, Math.max(0, (cacheRead / inputTotal) * 100)) : null
    const freshPct = cachePct == null ? null : Math.max(0, 100 - cachePct)
    return h('div', { className: 'pt-ctx-body', 'data-testid': 'agy-context-breakdown' },
      h('div', { className: 'pt-pop-kicker' }, '上下文窗口'),
      h('div', { className: 'pt-pop-card' },
        h('div', { className: 'pt-ctx-headline' },
          h('span', { className: 'pt-ctx-used' }, reading ? `已使用 ${reading.percent}%` : '暂无上下文数据'),
          reading && h('span', { className: 'pt-ctx-cap' }, `${fmt(reading.used)} / ${fmt(reading.total)}`)),
        reading && h('div', { className: 'pt-ctx-bar', role: 'meter', 'aria-label': '上下文用量', 'aria-valuenow': reading.percent, 'aria-valuemin': 0, 'aria-valuemax': 100 },
          cats.filter(c => c.key !== 'free' && c.percent > 0).map(c => h('span', {
            key: c.key,
            className: 'pt-ctx-seg',
            'data-active': hoveredKey === c.key ? 'true' : undefined,
            'data-dimmed': hoveredKey && hoveredKey !== c.key ? 'true' : undefined,
            onMouseEnter: () => setHoveredKey(c.key),
            onMouseLeave: () => setHoveredKey(null),
            style: { width: `${Math.max(0.6, c.percent)}%`, background: c.color },
          }))),
        cats.length > 0 && h('div', { className: 'pt-ctx-rows' },
          cats.map(c => h('div', {
            key: c.key,
            className: 'pt-ctx-row',
            'data-active': hoveredKey === c.key ? 'true' : undefined,
            'data-dimmed': hoveredKey && hoveredKey !== c.key ? 'true' : undefined,
            onMouseEnter: () => setHoveredKey(c.key),
            onMouseLeave: () => setHoveredKey(null),
          },
            h('span', { className: 'pt-ctx-swatch', style: { background: c.color, boxShadow: c.key === 'free' ? 'inset 0 0 0 1px var(--border)' : 'none' } }),
            h('span', { className: 'pt-ctx-label' }, c.label),
            h('span', { className: 'pt-ctx-tok' }, fmt(c.tokens)),
            h('span', { className: 'pt-ctx-pct' }, `${c.percent.toFixed(1)}%`))))),
      inputTotal > 0 && h('div', { className: 'pt-pop-card pt-ctx-cache' },
        h('div', { className: 'pt-cache-bar' },
          cachePct > 0 && h('span', { style: { width: `${cachePct}%`, background: '#007aff' } }),
          freshPct > 0 && h('span', { style: { width: `${freshPct}%`, background: '#ff9500' } })),
        h('div', { className: 'pt-ctx-row' },
          h('span', { className: 'pt-ctx-dot', style: { background: '#007aff' } }),
          h('span', { className: 'pt-ctx-label' }, '缓存复用上下文'),
          h('span', { className: 'pt-ctx-tok' }, fmt(cacheRead)),
          h('span', { className: 'pt-ctx-pct' }, `${cachePct.toFixed(1)}%`)),
        h('div', { className: 'pt-ctx-row' },
          h('span', { className: 'pt-ctx-dot', style: { background: '#ff9500' } }),
          h('span', { className: 'pt-ctx-label' }, '本步新增输入'),
          h('span', { className: 'pt-ctx-tok' }, fmt(freshInput)),
          h('span', { className: 'pt-ctx-pct' }, `${freshPct.toFixed(1)}%`))),
      settings.subagentTelemetry && subagents?.length > 0 && h('div', { className: 'pt-pop-card pt-ctx-subagents' },
        h('div', { className: 'pt-pop-kicker' }, `子智能体 (${subagents.length})`),
        subagents.map(child => {
          const out = child.projectionValues?.tokenUsage?.outputTokens
          return h('div', { key: child.id, className: 'pt-subagent-line' },
            h('i', { className: 'pt-subagent-dot', 'data-running': child.running ? 'true' : undefined }),
            h('span', { className: 'pt-ellipsis' }, child.title || child.id),
            h('span', { className: 'pt-subagent-meta' }, out != null ? fmt(out) : (child.running ? '运行中' : '空闲')))
        })))
  }

  function SpeedSparkline({ series, avgSpeed, settings }) {
    const [hoverIdx, setHoverIdx] = useState(null)
    if (!series || series.length < 2) return null
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const recent = series.slice(-20)
    const w = 240, height = 44, padX = 4, padY = 5
    const vals = recent.map(p => p.tps)
    const minV = Math.min(...vals, avgSpeed ?? Infinity)
    const maxV = Math.max(...vals, avgSpeed ?? 0)
    const span = Math.max(1, maxV - minV)
    const yOf = v => padY + (1 - (v - minV) / span) * (height - padY * 2)
    const coords = recent.map((pt, i) => ({
      ...pt,
      x: recent.length === 1 ? w / 2 : padX + (i / (recent.length - 1)) * (w - padX * 2),
      y: yOf(pt.tps),
    }))
    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
    const areaPath = `${linePath} L${coords.at(-1).x.toFixed(1)} ${height} L${coords[0].x.toFixed(1)} ${height} Z`
    const avgY = avgSpeed != null ? yOf(avgSpeed) : null
    const active = hoverIdx != null ? coords[hoverIdx] : coords.at(-1)
    const gradId = `pt-spark-grad-${React.useId().replaceAll(':', '')}`
    const shortModel = active?.model ? String(active.model).replace(/\s*\([^)]*\)\s*/g, '').slice(0, 22) : ''
    const timeStr = Number.isFinite(active?.completedTime) ? new Date(active.completedTime).toTimeString().slice(0, 8) : ''
    return h('div', { className: 'pt-spark-card' },
      h('div', { className: 'pt-spark-head' },
        h('span', { className: 'pt-spark-val' }, `#${active.idx} ${active.tps.toFixed(1)} tok/s`),
        h('span', { className: 'pt-spark-meta' }, [shortModel, timeStr].filter(Boolean).join(' ') || `近 ${recent.length} 次`)),
      h('svg', {
        viewBox: `0 0 ${w} ${height}`,
        className: 'pt-spark-svg',
        role: 'img',
        'aria-label': '近期请求吞吐曲线',
        onMouseMove: ev => {
          const rect = ev.currentTarget.getBoundingClientRect()
          if (!rect.width) return
          const relX = ((ev.clientX - rect.left) / rect.width) * w
          let best = 0, bestDist = Infinity
          coords.forEach((c, i) => { const d = Math.abs(c.x - relX); if (d < bestDist) { bestDist = d; best = i } })
          setHoverIdx(best)
        },
        onMouseLeave: () => setHoverIdx(null),
      },
        h('defs', null, h('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' },
          h('stop', { offset: '0%', stopColor: 'var(--primary)', stopOpacity: '0.24' }),
          h('stop', { offset: '100%', stopColor: 'var(--primary)', stopOpacity: '0' }))),
        avgY != null && h('line', { x1: padX, y1: avgY.toFixed(1), x2: w - padX, y2: avgY.toFixed(1), stroke: 'var(--muted-foreground)', strokeWidth: 1, strokeDasharray: '3 3', opacity: 0.5 }),
        h('path', { d: areaPath, fill: `url(#${gradId})` }),
        h('path', { d: linePath, fill: 'none', stroke: 'var(--primary)', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        hoverIdx == null && h(React.Fragment, null,
          h('circle', { cx: coords.at(-1).x.toFixed(1), cy: coords.at(-1).y.toFixed(1), r: 4.5, fill: 'var(--primary)', opacity: 0.22 }),
          h('circle', { cx: coords.at(-1).x.toFixed(1), cy: coords.at(-1).y.toFixed(1), r: 2.5, fill: 'var(--primary)' })),
        hoverIdx != null && h(React.Fragment, null,
          h('line', { x1: active.x.toFixed(1), y1: 2, x2: active.x.toFixed(1), y2: height - 2, stroke: 'var(--foreground)', strokeWidth: 1, strokeDasharray: '2 2', opacity: 0.35 }),
          h('circle', { cx: active.x.toFixed(1), cy: active.y.toFixed(1), r: 3.5, fill: 'var(--card)', stroke: 'var(--primary)', strokeWidth: 2 }))),
      (active.outTok > 0 || active.ttftMs != null) && h('div', { className: 'pt-spark-detail' },
        active.outTok > 0 && h('span', null, `输出 ${fmt(active.outTok)}`),
        active.ttftMs != null && h('span', null, `TTFT ${duration(active.ttftMs)}`)))
  }

  function SessionStatsPopoverBody({ usage, stats, stepTelemetry, settings }) {
    const [moreOpen, setMoreOpen] = useState(false)
    const tokens = usageReading(usage)
    const avgSpeed = speedReading(stats)
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const series = stepTelemetry?.series ?? []
    const peakSpeed = series.length ? Math.max(...series.map(s => s.tps)) : null
    const latestSpeed = series.length ? series.at(-1).tps : null
    const totalTokens = tokens ? tokens.input + tokens.output : null
    const row = (label, value, key) => h('div', { key: key || label, className: 'pt-stat-row' },
      h('span', { className: 'pt-stat-label' }, label),
      h('span', { className: 'pt-stat-val' }, value))
    return h('div', { className: 'pt-stats-body' },
      h('div', { className: 'pt-pop-kicker' }, '会话统计'),
      h('div', { className: 'pt-pop-card' },
        row('轮次 / 步数', stats ? `${stats.turns} / ${stats.steps}` : '—', 'turns'),
        row('累计 Token', totalTokens == null ? '—' : fmt(totalTokens), 'total'),
        row('平均速度', avgSpeed == null ? '—' : `${avgSpeed.toFixed(1)} tok/s`, 'avg-speed'),
        peakSpeed != null && row('峰值速度', `${peakSpeed.toFixed(1)} tok/s`, 'peak-speed'),
        latestSpeed != null && row('最近速度', `${latestSpeed.toFixed(1)} tok/s`, 'latest-speed'),
        h(SpeedSparkline, { series, avgSpeed, settings }),
        row('缓存命中', tokens?.cache == null ? '—' : `${tokens.cache.toFixed(1)}%`, 'cache'),
        h('button', { type: 'button', className: 'pt-stats-more-btn', 'aria-expanded': moreOpen, onClick: () => setMoreOpen(!moreOpen) },
          h('span', null, '更多统计'),
          h('span', { className: 'pt-ctx-chevron', 'data-open': moreOpen ? 'true' : undefined }, h(ChevronRightSvg))),
        moreOpen && h('div', { className: 'pt-stats-more-list' },
          row('输入 Token', tokens ? fmt(tokens.input) : '—', 'in'),
          row('缓存读取', usage?.cacheReadTokens != null ? fmt(usage.cacheReadTokens) : '—', 'cache-read'),
          row('输出 Token', tokens ? fmt(tokens.output) : '—', 'out'),
          stepTelemetry?.toolCount > 0 && row('工具调用', String(stepTelemetry.toolCount), 'tools'))),
      h('div', { className: 'pt-pop-card' },
        row('模型用时', duration(stats?.llmMs), 'llm'),
        row('工具用时', duration(stats?.toolMs), 'tool'),
        row('首 Token 延迟', stats?.ttftSteps > 0 ? duration(stats.ttftMs / stats.ttftSteps) : '—', 'ttft')))
  }

  function Statistics({ sessionId, useSession, useProjection, useSessions, useChat }) {
    const settings = useSettings()
    const session = typeof useSession === 'function' ? useSession(s => s) : null
    const resolvedId = sessionId || session?.id || null
    const pressure = useProjection('contextPressure')
    const breakdown = useProjection('contextBreakdown')
    const usage = useProjection('tokenUsage')
    const stats = useProjection('sessionStats')
    const sessions = typeof useSessions === 'function' ? useSessions(s => s) : null
    const stepTelemetry = useSessionStepTelemetry(resolvedId, useChat)
    const [activePop, setActivePop] = useState(null)
    const ctxBtnRef = useRef(null)
    const speedBtnRef = useRef(null)
    useEffect(() => { setActivePop(null) }, [resolvedId])
    const reading = contextReading(pressure)
    const tokens = usageReading(usage)
    const avgSpeed = speedReading(stats)
    const liveSpeed = avgSpeed ?? (stepTelemetry?.series?.length ? stepTelemetry.series.at(-1).tps : null)
    const summary = resolvedId ? sessions?.byId?.[resolvedId] : null
    const hasPending = (session?.pendingSubmissions?.length ?? 0) > 0
    const hasTokens = tokens != null && (tokens.input > 0 || tokens.output > 0)
    const hasActivity = Boolean(
      session?.running || hasPending || (reading != null && reading.used > 0) || liveSpeed != null || hasTokens || (stats?.steps ?? 0) > 0 || (stats?.turns ?? 0) > 0
    )
    const isBlankSession = Boolean((summary?.blank || session?.blank) && !session?.running && !hasPending && !hasTokens && !(stats?.steps > 0) && !(reading?.used > 0))
    if (!settings.enabled || isBlankSession || !hasActivity) return null
    const muted = settings.composerIndicatorTone === 'muted'
    const compact = Boolean(settings.composerIndicatorCompact)
    const ringText = reading ? (reading.percent > 0 ? `${reading.percent}%` : (reading.used > 0 ? '<0.1%' : '')) : ''
    const showRingLabel = Boolean(ringText && !compact)
    const showSpeedLabel = Boolean(liveSpeed != null && !compact)
    const ringColor = muted || !reading ? undefined : reading.percent >= 95 ? 'var(--error)' : reading.percent >= 80 ? 'var(--warning)' : undefined
    const speedColor = muted || liveSpeed == null ? undefined : liveSpeed >= 60 ? 'var(--success)' : liveSpeed < 25 ? 'var(--warning)' : undefined
    const subagents = sessions?.byId && resolvedId
      ? Object.values(sessions.byId).filter(s => s.origin === 'subagent' && (s.parentSessionId === resolvedId || s.parentId === resolvedId))
      : []
    const toggle = which => setActivePop(prev => prev === which ? null : which)
    return h('span', { className: 'pt-composer-stats', 'data-tone': settings.composerIndicatorTone, 'data-compact': compact ? 'true' : undefined },
      settings.contextRing && h(React.Fragment, null,
        button(h(React.Fragment, null,
          h(ContextRingSvg, { percent: reading?.percent ?? 0 }),
          showRingLabel && h('span', { className: 'pt-composer-label' }, ringText)),
        () => toggle('context'), {
          ref: ctxBtnRef,
          className: `pt-composer-trigger${showRingLabel ? '' : ' pt-composer-trigger-icon'}`,
          'data-testid': 'agy-context-ring-trigger',
          'aria-label': '上下文统计',
          'aria-haspopup': 'dialog',
          'aria-expanded': activePop === 'context',
          'data-open': activePop === 'context' ? 'true' : undefined,
          'data-high': reading?.percent >= 80 ? 'true' : undefined,
          title: reading ? `上下文窗口 ${reading.percent}%` : '上下文窗口',
          style: ringColor ? { color: ringColor } : undefined,
        }),
        h(AnchoredPopover, { open: activePop === 'context', anchorRef: ctxBtnRef, onClose: () => setActivePop(null), width: 320, label: '上下文窗口', testId: 'agy-context-popup' },
          h(ContextPopoverBody, { pressure, breakdown, usage, subagents, settings }))),
      settings.speedStats && h(React.Fragment, null,
        button(h(React.Fragment, null,
          h(SpeedDialSvg, { tps: liveSpeed }),
          showSpeedLabel && h('span', { className: 'pt-composer-label' }, `${liveSpeed.toFixed(1)} tok/s`)),
        () => toggle('stats'), {
          ref: speedBtnRef,
          className: `pt-composer-trigger${showSpeedLabel ? '' : ' pt-composer-trigger-icon'}`,
          'data-testid': 'agy-speed-stats-trigger',
          'aria-label': '速度与统计',
          'aria-haspopup': 'dialog',
          'aria-expanded': activePop === 'stats',
          'data-open': activePop === 'stats' ? 'true' : undefined,
          title: '会话统计',
          style: speedColor ? { color: speedColor } : undefined,
        }),
        h(AnchoredPopover, { open: activePop === 'stats', anchorRef: speedBtnRef, onClose: () => setActivePop(null), width: 292, label: '会话统计', testId: 'agy-stats-popup' },
          h(SessionStatsPopoverBody, { usage, stats, stepTelemetry, settings }))))
  }

  function Progress({ sessionId, useProjection }) {
    const todos = useProjection('todos') ?? []
    const [expanded, setExpanded] = useState(false)
    useEffect(() => { setExpanded(false) }, [sessionId])
    if (!todos.length) return null
    const done = todos.filter(item => item.status === 'completed').length
    const pct = Math.round((done / todos.length) * 100)
    const active = todos.find(item => item.status === 'in_progress')
    return h('section', { className: 'pt-progress', 'aria-label': '任务进度' },
      button(h(React.Fragment, null,
        h('span', { className: 'pt-progress-title' }, active?.content ?? (done === todos.length ? '任务已完成' : '等待执行')),
        h('span', { className: 'pt-progress-badge' }, `${done}/${todos.length}`),
        h('span', { className: 'pt-progress-pct' }, `${pct}%`)),
      () => setExpanded(!expanded), { className: 'pt-progress-head', 'aria-expanded': expanded }),
      h('div', { className: 'pt-dot-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': todos.length, 'aria-valuenow': done, 'aria-label': '已完成任务' },
        h('div', { className: 'pt-dot-progress-fill', 'data-full': pct >= 100 ? 'true' : undefined, style: { width: `${pct}%` } },
          pct > 0 && pct < 100 && h('span', { className: 'pt-dot-progress-edge' })),
        h('div', { className: 'pt-dot-progress-dots', 'aria-hidden': true })),
      expanded && h('ol', { className: 'pt-progress-steps' }, todos.map((item, i) =>
        h('li', { key: i, 'data-status': item.status },
          h('span', { className: 'pt-step-mark', 'aria-hidden': true }, item.status === 'completed' ? '✓' : item.status === 'in_progress' ? '●' : '○'),
          h('span', { className: 'pt-step-text' }, item.content)))))
  }

  function Overview(props) {
    const settings = useSettings()
    const resolvedId = props.sessionId || (typeof props.useSession === 'function' ? props.useSession(s => s?.id) : null) || null
    const pressure = props.useProjection('contextPressure')
    const usage = props.useProjection('tokenUsage')
    const stats = props.useProjection('sessionStats')
    const todos = props.useProjection('todos') ?? []
    const list = props.useSessions(s => s)
    const stepTelemetry = useSessionStepTelemetry(resolvedId, props.useChat)
    const reading = contextReading(pressure)
    const tokens = usageReading(usage)
    const avgSpeed = speedReading(stats)
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const totalTokens = tokens ? tokens.input + tokens.output : null
    const children = resolvedId
      ? Object.values(list.byId ?? {}).filter(s => s.origin === 'subagent' && (s.parentSessionId === resolvedId || s.parentId === resolvedId))
      : []
    return h('section', { className: `pt-side-overview${settings.pinOverview ? ' pt-overview-pinned' : ''}` },
      h('h2', null, '会话概览'),
      todos.length > 0 && h(Progress, { sessionId: resolvedId, useProjection: props.useProjection }),
      h('div', { className: 'pt-ov-kpi-grid' },
        h('div', { className: 'pt-card pt-ov-kpi' }, h('span', null, '轮次 / 步数'), h('strong', null, stats ? `${stats.turns} / ${stats.steps}` : '—')),
        h('div', { className: 'pt-card pt-ov-kpi' }, h('span', null, '累计 Token'), h('strong', null, totalTokens == null ? '—' : fmt(totalTokens))),
        h('div', { className: 'pt-card pt-ov-kpi' }, h('span', null, '平均速度'), h('strong', null, avgSpeed == null ? '—' : `${avgSpeed.toFixed(1)} tok/s`)),
        h('div', { className: 'pt-card pt-ov-kpi' }, h('span', null, '缓存命中'), h('strong', null, tokens?.cache == null ? '—' : `${tokens.cache.toFixed(1)}%`))),
      (reading || (stepTelemetry?.series?.length ?? 0) >= 2) && h('div', { className: 'pt-card pt-ov-card' },
        reading && h('div', { className: 'pt-ov-ctx-strip' },
          h('div', { className: 'pt-ov-ctx-head' }, h('span', null, '上下文水位'), h('span', null, `${reading.percent}% · ${fmt(reading.used)} / ${fmt(reading.total)}`)),
          h('div', { className: 'pt-ov-ctx-track' }, h('div', { className: 'pt-ov-ctx-fill', 'data-tone': reading.percent >= 95 ? 'error' : reading.percent >= 80 ? 'warn' : 'ok', style: { width: `${reading.percent}%` } }))),
        h(SpeedSparkline, { series: stepTelemetry?.series ?? [], avgSpeed, settings })),
      h('div', { className: 'pt-card pt-ov-card' },
        h('div', { className: 'pt-stat-row' }, h('span', { className: 'pt-stat-label' }, '模型用时'), h('span', { className: 'pt-stat-val' }, duration(stats?.llmMs))),
        h('div', { className: 'pt-stat-row' }, h('span', { className: 'pt-stat-label' }, '工具用时'), h('span', { className: 'pt-stat-val' }, duration(stats?.toolMs))),
        h('div', { className: 'pt-stat-row' }, h('span', { className: 'pt-stat-label' }, '首 Token 延迟'), h('span', { className: 'pt-stat-val' }, stats?.ttftSteps > 0 ? duration(stats.ttftMs / stats.ttftSteps) : '—'))),
      settings.subagentTelemetry && children.length > 0 && h('div', { className: 'pt-card pt-ov-card' },
        h('div', { className: 'pt-dash-head' }, h('h3', null, '子智能体'), h('span', { className: 'pt-progress-badge' }, String(children.length))),
        h('div', { className: 'pt-ov-sublist' }, children.map(child => {
          const out = child.projectionValues?.tokenUsage?.outputTokens
          return h('button', { key: child.id, type: 'button', className: 'pt-recent-row', onClick: () => context?.uiWorkspace?.openSession?.(child.id) },
            h('i', { className: 'pt-status-dot', 'data-state': child.running ? 'running' : 'idle' }),
            h('span', { className: 'pt-recent-title', title: child.title || child.id }, child.title || child.id),
            h('span', { className: 'pt-recent-tok' }, out != null ? fmt(out) : (child.running ? '运行中' : '空闲')))
        }))))
  }

  function OverviewPresence({ sessionId, useSession, useSessions }) {
    const settings = useSettings()
    const session = typeof useSession === 'function' ? useSession(s => s) : null
    const resolvedId = sessionId || session?.id || null
    const summaryBlank = typeof useSessions === 'function' ? useSessions(s => resolvedId ? s.byId?.[resolvedId]?.blank : true) : false
    const isBlank = Boolean((summaryBlank || session?.blank) && !session?.running)
    useEffect(() => {
      if (!settings.enabled || !settings.keepOverviewOpen || isBlank || (!settings.pinOverview && window.innerWidth < 700)) return
      context.sidebarRight.openTab('powertools-overview')
    }, [resolvedId, isBlank, settings.enabled, settings.keepOverviewOpen, settings.pinOverview])
    return null
  }

  function TurnMetrics({ sessionId, useSession, useChat, turn }) {
    const settings = useSettings()
    const [expanded, setExpanded] = useState(false)
    const resolvedId = sessionId || (typeof useSession === 'function' ? useSession(s => s?.id) : null) || null
    const nodes = useChat(s => s.legacy.nodes)
    useEffect(() => {
      if (resolvedId && Array.isArray(nodes)) publishStepTelemetry(resolvedId, extractStepTelemetry(nodes))
    }, [resolvedId, nodes])
    if (!settings.timing && !settings.turnMeta) return null
    const steps = nodes.filter(node => node.kind === 'assistant' && node.turn === (typeof turn === 'object' ? turn.turn : turn))
    if (!steps.length) return null
    const timed = steps.filter(n => Number.isFinite(n.timing?.stepStartTime) && Number.isFinite(n.timing?.completedTime))
    const ms = timed.reduce((sum, n) => sum + Math.max(0, n.timing.completedTime - n.timing.stepStartTime), 0)
    const output = steps.reduce((sum, n) => sum + (n.usage?.outputTokens ?? 0), 0)
    const decodeSteps = steps.filter(n => Number.isFinite(n.timing?.firstTokenTime) && Number.isFinite(n.timing?.completedTime) && Number.isFinite(n.usage?.outputTokens))
    const decodeMs = decodeSteps.reduce((sum, n) => sum + Math.max(0, n.timing.completedTime - n.timing.firstTokenTime), 0)
    const decodeTokens = decodeSteps.reduce((sum, n) => sum + n.usage.outputTokens, 0)
    const speed = speedReading({ decodeMs, decodeTokens })
    const models = [...new Set(steps.map(n => n.requestConfig?.model).filter(Boolean))].join(', ')
    const firstSeq = Math.min(...steps.map(node => node.seq)), lastSeq = Math.max(...steps.map(node => node.seq))
    const tools = settings.toolDetails ? nodes.filter(node => node.kind === 'tool-result' && node.seq >= firstSeq && node.seq <= lastSeq) : []
    const showTiming = settings.timing && timed.length > 0
    const metaParts = [models, output > 0 ? `${formatTokens(output, settings.tokenUnit)} 输出 Token` : '', speed == null ? '' : `${speed.toFixed(1)} tok/s`].filter(Boolean)
    const showTurnMeta = settings.turnMeta && metaParts.length > 0
    if (!showTiming && !showTurnMeta) return null
    return h('div', { className: 'pt-turn-meta' },
      showTiming && (settings.toolDetails && tools.length
        ? button(`模型用时 ${duration(ms)}`, () => setExpanded(!expanded), { className: 'pt-turn-time', 'aria-expanded': expanded })
        : h('span', null, `模型用时 ${duration(ms)}`)),
      showTurnMeta && h('span', null, metaParts.join(' / ')),
      expanded && tools.length > 0 && h('ul', { className: 'pt-tool-details' }, tools.map(node => h('li', { key: node.seq }, h('span', null, node.call?.name || node.name || '工具调用'), h('span', null, node.callTime == null ? '—' : duration(Math.max(0, node.time - node.callTime)))))))
  }

  function QuickPopover({ sessionId, useSession, useProjection, useSessions, useSessionStatus, useWorkspaces }) {
    const settings = useSettings()
    const [open, setOpen] = useState(false)
    const [tab, setTab] = useState('overview')
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const [confirmReset, setConfirmReset] = useState(false)
    const [host, setHost] = useState(null)
    const btnRef = useRef(null)
    const popRef = useRef(null)
    const [pos, setPos] = useState(null)
    const session = typeof useSession === 'function' ? useSession(s => s) : null
    const resolvedId = sessionId || session?.id || null
    const usage = typeof useProjection === 'function' ? useProjection('tokenUsage') : null
    const stats = typeof useProjection === 'function' ? useProjection('sessionStats') : null
    const sessions = typeof useSessions === 'function' ? useSessions(s => s) : context?.sessions?.list?.getSnapshot?.()
    const workspaces = typeof useWorkspaces === 'function' ? useWorkspaces(s => s) : context?.workspaces?.list?.getSnapshot?.()
    const statuses = typeof useSessionStatus === 'function' ? useSessionStatus(s => s) : null
    useEffect(() => { setOpen(false) }, [resolvedId])
    useEffect(() => {
      const anchor = document.createElement('span')
      anchor.className = 'pt-quick-host'
      const place = () => {
        const corner = document.querySelector('[data-conversation-header-corner]')
        if (corner && anchor.parentElement !== corner) corner.prepend(anchor)
      }
      place()
      setHost(anchor)
      const observer = new MutationObserver(place)
      observer.observe(document.body, { childList: true, subtree: true })
      return () => { observer.disconnect(); anchor.remove(); setHost(null) }
    }, [])
    useEffect(() => {
      if (!open) return
      const place = () => {
        const rect = btnRef.current?.getBoundingClientRect?.()
        const vw = window.innerWidth || 1024
        if (!rect || (!rect.width && !rect.height)) { setPos({ top: 48, right: 16 }); return }
        setPos({ top: Math.round(rect.bottom + 8), right: Math.max(12, Math.round(vw - rect.right)) })
      }
      place()
      const outside = event => {
        if (popRef.current?.contains(event.target) || btnRef.current?.contains(event.target)) return
        if (event.target?.closest?.('.pt-font-popup, .pt-modal-backdrop')) return
        setOpen(false)
      }
      const escape = event => { if (event.key === 'Escape' && !confirmReset) { event.preventDefault(); setOpen(false) } }
      window.addEventListener('resize', place)
      window.addEventListener('scroll', place, true)
      document.addEventListener('pointerdown', outside, true)
      window.addEventListener('keydown', escape, true)
      return () => {
        window.removeEventListener('resize', place)
        window.removeEventListener('scroll', place, true)
        document.removeEventListener('pointerdown', outside, true)
        window.removeEventListener('keydown', escape, true)
      }
    }, [open, confirmReset])
    const update = patch => { try { store.update(patch); setError('') } catch { setError('设置未保存：本地存储不可用。') } }
    if (!host) return null
    const triggerEl = button(h(Icon), () => setOpen(prev => !prev), {
      ref: btnRef,
      className: 'pt-icon-button',
      'data-testid': 'agy-titlebar-quick-trigger',
      'aria-haspopup': 'dialog',
      'aria-expanded': open,
      title: 'Powertools 控制中心',
      'aria-label': 'Powertools 快捷概览',
    })

    const normalizedQuery = query.trim().toLocaleLowerCase()
    const filteredDefs = normalizedQuery
      ? definitions.filter(item => item.slice(1).join(' ').toLocaleLowerCase().includes(normalizedQuery))
      : definitions
    const qpGroups = [...new Set(filteredDefs.map(item => `${item[0]}\u0000${item[1]}`))]

    return h(React.Fragment, null,
      createPortal(triggerEl, host),
      open && createPortal(h('div', {
        ref: popRef,
        className: 'pt-popover-card pt-qp-pop',
        'data-testid': 'agy-quick-popover',
        role: 'dialog',
        'aria-label': 'Powertools 控制中心',
        style: { top: pos?.top ?? 48, right: pos?.right ?? 16 },
      },
        h('div', { className: 'pt-qp-head' },
          h('div', { className: 'pt-qp-tabs', role: 'tablist', 'aria-label': '控制中心视图' },
            button('全局概览', () => setTab('overview'), { className: 'pt-qp-tab', role: 'tab', 'aria-selected': tab === 'overview', 'aria-current': tab === 'overview' ? 'page' : undefined }),
            button('全部设置', () => setTab('settings'), { className: 'pt-qp-tab', role: 'tab', 'aria-selected': tab === 'settings', 'aria-current': tab === 'settings' ? 'page' : undefined })),
          button(
            h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
              h('path', { d: 'M6 3h7v7' }), h('path', { d: 'M13 3L6 10' }), h('path', { d: 'M11 10v3H3V5h3' })),
            () => { setOpen(false); openPanel(tab === 'overview' ? 'overview' : 'general') },
            { className: 'pt-qp-open', title: '打开完整 Powertools 设置页', 'aria-label': '打开完整 Powertools 设置页' })),
        tab === 'overview'
          ? h('div', { className: 'pt-qp-scroll' },
              h(GlobalOverview, {
                sessions, workspaces, statuses,
                currentSessionId: resolvedId,
                liveUsage: usage,
                liveStats: stats,
                settings,
                compact: true,
                onSelectSession: id => { setOpen(false); context?.uiWorkspace?.openSession?.(id) },
              }))
          : h('div', { className: 'pt-qp-scroll pt-qp-settings-list', 'data-testid': 'agy-qp-settings-panel' },
              h('div', { className: 'pt-search pt-qp-search' },
                h(SearchIcon, { 'aria-hidden': true }),
                field('搜索快捷设置', query, setQuery, { placeholder: '搜索全部设置…', type: 'search', onKeyDown: event => { if (event.key === 'Escape' && query) { event.stopPropagation(); setQuery('') } } }),
                query && button('×', () => setQuery(''), { className: 'pt-settings-search-clear', 'aria-label': '清除搜索' })),
              error && h('div', { className: 'pt-error', role: 'alert' }, error),
              qpGroups.length
                ? qpGroups.map(group => {
                    const [category, section] = group.split('\u0000')
                    return h('section', { className: 'pt-qp-section', key: group, 'data-qp-section': section },
                      h('h3', { className: 'pt-qp-section-title' }, section),
                      h('div', { className: 'pt-card' },
                        filteredDefs.filter(item => item[0] === category && item[1] === section).map(item => h(SettingRow, { key: item[2], item, settings, update, compact: true }))))
                  })
                : h('div', { className: 'pt-card pt-empty', role: 'status' }, '未找到匹配的设置项'),
              h('div', { className: 'pt-qp-footer' },
                button('恢复默认', () => setConfirmReset(true)))),
        h(ResetConfirmModal, {
          open: confirmReset,
          onCancel: () => setConfirmReset(false),
          onConfirm: () => { update(DEFAULTS); setConfirmReset(false) },
        })), document.body))
  }

  function RunningSessions({ useSessions, useSessionStatus, useWorkspaces }) {
    const settings = useSettings(), sessions = useSessions(s => s), statuses = useSessionStatus(s => s), workspaces = useWorkspaces(s => s)
    const [target, setTarget] = useState(null), [dismissed, setDismissed] = useState(() => new Set())
    const seen = useRef(new Set())
    const archived = new Set(workspaces.archivedSessionIds ?? [])
    useEffect(() => {
      let changed = false
      for (const id of dismissed) {
        const status = statuses.get(id)
        if (status?.running || status?.pendingInteraction || !sessions.byId?.[id]) { changed = true; break }
      }
      if (changed) {
        setDismissed(prev => {
          const next = new Set(prev)
          for (const id of prev) {
            const status = statuses.get(id)
            if (status?.running || status?.pendingInteraction || !sessions.byId?.[id]) next.delete(id)
          }
          return next
        })
      }
    }, [statuses, sessions, dismissed])
    const candidates = Object.values(sessions.byId ?? {}).filter(s => {
      const status = statuses.get(s.id)
      if (archived.has(s.id) || s.blank) return false
      if (status?.running || status?.pendingInteraction) { seen.current.add(s.id); return true }
      if (dismissed.has(s.id)) return false
      return (settings.keepUnread && status?.completionUnread) || (settings.keepRead && seen.current.has(s.id))
    })
    const unread = Object.values(sessions.byId ?? {}).filter(s => !archived.has(s.id) && !s.blank && statuses.get(s.id)?.completionUnread).length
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
      return h('div', { key: s.id, className: 'pt-monitor-row' }, button(h(React.Fragment, null, h('i', { 'data-active': !!active, 'data-pending': !!status?.pendingInteraction }), h('span', { className: 'pt-ellipsis' }, s.title || '未命名会话'), h('small', null, status?.pendingInteraction ? '待处理' : status?.running ? '运行中' : status?.completionUnread ? '未读' : '完成')), () => context.uiWorkspace.openSession(s.id)), !active && button('×', () => setDismissed(new Set([...dismissed, s.id])), { 'aria-label': `移除监控 ${s.title || s.id}` }))
    })), target)
  }

  return {
    inject: ['slots', 'layout', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'sidebarRight', 'sidebarRightTabs'],
    apply(ctx) {
      context = ctx
      let contextMenus
      try { contextMenus = ctx.contextMenus } catch { contextMenus = undefined }
      ctx.effect(() => {
        const style = document.createElement('style'); style.dataset.dshPowertools = ''; style.textContent = UI_CSS; document.head.append(style)
        const featureStyle = document.createElement('style'); featureStyle.dataset.dshPowertoolsFeatures = ''; document.head.append(featureStyle)
        const syncStyle = () => { featureStyle.textContent = featureCss(store.getSnapshot(), ctx.locale.bind('chat')('message.branch')) }
        syncStyle(); const unsubscribe = store.subscribe(syncStyle)
        let lastEfficientIO = null
        const syncHostEnhancements = () => {
          const settings = store.getSnapshot()
          const settingsKey = `${settings.enabled && settings.efficientIO}:${settings.enabled && settings.bundledRules}:${settings.enabled && settings.stageUpdates}`
          if (settingsKey === lastEfficientIO) return
          lastEfficientIO = settingsKey
          void fetch('/powertools/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-dsh-powertools': '1' },
            body: JSON.stringify({
              efficientIO: settings.enabled && settings.efficientIO,
              bundledRules: settings.enabled && settings.bundledRules,
              stageUpdates: settings.enabled && settings.stageUpdates,
            }),
          }).catch(() => {})
        }
        syncHostEnhancements()
        const unsubscribeHost = store.subscribe(syncHostEnhancements)
        const storage = e => { if (e.key === store.key) store.receive(e.newValue) }; window.addEventListener('storage', storage)
        const cleanupDom = installDomEnhancements(store, ctx)
        return () => { unsubscribe(); unsubscribeHost(); cleanupDom(); window.removeEventListener('storage', storage); featureStyle.remove(); style.remove() }
      }, 'powertools: presentation lifetime')
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL }, SettingsPanel))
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
        control('stats', s.enabled && (s.contextRing || s.speedStats), () => slot('conversation.input.left', 'powertools.stats', Statistics, { order: 10 }))
        control('activity', on('speedStats'), () => slot('conversation.composer.dock', 'activity', StepTelemetryBridge))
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
        control('timing', s.enabled && (s.timing || s.turnMeta || s.speedStats), () => slot('conversation.chat.turnTail', 'powertools.timing', TurnMetrics))
        control('quick', on('titlebarQuickPanel'), () => slot('conversation.input.left', 'powertools.quick', QuickPopover, { order: 20 }))
        control('fileContextMenu', on('fileContextMenu') && !!contextMenus, () => {
          const register = (target, id) => contextMenus.register({
            id, target, order: 60,
            resolve: async value => {
              const actions = [
                { id: 'copy-path', label: '复制文件路径', run: async () => {
                  await navigator.clipboard.writeText(value.path)
                  contextMenus.notify('文件路径已复制', true)
                } },
                { id: 'open-file', label: '打开文件', run: async () => {
                  const result = await ctx.remote.session.openWorkspacePath({ path: value.path })
                  if (result?.opened !== true) throw new Error('无法打开此文件')
                } },
                { id: 'reveal-path', label: '在文件管理器中显示', separatorBefore: true, run: async () => {
                  const result = await ctx.remote.session.openWorkspacePath({ path: value.path, action: 'reveal' })
                  if (result?.opened !== true) throw new Error('无法在文件管理器中显示此路径')
                } },
              ]
              if (target === 'file') {
                try {
                  const applications = await ctx.remote.session.workspacePathApplications({ path: value.path })
                  if (applications.length) actions.splice(2, 0, {
                    id: 'open-with', label: '用其他应用打开', children: applications.map(application => ({
                      id: `open-with-${application.id}`,
                      label: application.name,
                      run: async () => {
                        const result = await ctx.remote.session.openWorkspacePath({ path: value.path, application: application.id })
                        if (result?.opened !== true) throw new Error(`无法使用 ${application.name} 打开此文件`)
                      },
                    })),
                  })
                } catch { /* The default opener remains available if application discovery is unsupported. */ }
              }
              return actions
            },
          })
          const file = register('file', 'powertools.file-actions')
          const directory = register('directory', 'powertools.directory-actions')
          return () => { file(); directory() }
        })
      }
      ctx.effect(() => { sync(); const unsubscribe = store.subscribe(sync); return () => { unsubscribe(); for (const dispose of features.values()) dispose?.(); features.clear(); if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL) ctx.layout.selectPanel(null) } }, 'powertools: feature registrations')
    },
  }
}
