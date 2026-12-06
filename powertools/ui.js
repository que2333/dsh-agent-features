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
  const select = (label, value, values, onChange) => h('select', { 'aria-label': label, value, onChange: e => onChange(e.target.value) }, values.map(([v, text]) => h('option', { key: v, value: v }, text)))
  const categories = [['general', '常规与外观'], ['sidebar', '侧栏与布局'], ['features', '统计与增强']]
  const definitions = [
    ['general', '常规与外观', 'enabled', '启用 Powertools', '关闭后暂停全部增强，重新开启即可恢复已保存的设置。'],
    ['general', '常规与外观', 'font', '本地字体', '替换界面、代码块与代码预览字体及字重。'],
    ['general', '常规与外观', 'compact', '紧凑排版', '收紧聊天行高、段落留白与工具行高，字号跟随客户端设置。'],
    ['general', '常规与外观', 'userBubbleTint', '用户消息气泡着色', '为用户消息添加低饱和底色与细边框，便于区分提问和回复。'],
    ['general', '常规与外观', 'titlebarQuickPanel', '标题栏快捷概览', '在会话标题栏显示 Powertools 快捷入口。'],
    ['general', '常规与外观', 'customCssEnabled', '自定义样式 (CSS)', '本地保存自定义 CSS，启用后即时应用。'],
    ['sidebar', '侧栏与布局', 'sidebarRunningGroup', '运行中会话监控', '在侧栏顶部显示运行中、等待审批或等待回答的会话。'],
    ['sidebar', '侧栏与布局', 'sidebarProjectLimit', '项目默认显示会话数', '设置侧栏每个项目默认显示的会话数量。'],
    ['sidebar', '侧栏与布局', 'taskbarBadge', '任务栏未读提醒', '后台会话完成后，在窗口标题前显示未读数字。'],
    ['sidebar', '侧栏与布局', 'keepTurnOutline', '始终显示会话目录', '在输入框上方显示当前会话的轮次导航。'],
    ['sidebar', '侧栏与布局', 'keepOverviewOpen', '切换会话时保持概览', '在切换不同会话时保持右侧概览面板展开。'],
    ['sidebar', '侧栏与布局', 'pinOverview', '窄窗口固定概览面板', '窗口变窄时仍保持右侧概览面板展开。'],
    ['features', '统计与进度', 'tokenUnit', 'Token 计数单位', '切换 Token 与请求计数的缩写单位，支持国际 K / M / B 或中文万 / 亿。'],
    ['features', '统计与进度', 'contextRing', '上下文圆环', '在输入框旁显示当前会话的上下文使用比例。'],
    ['features', '统计与进度', 'speedStats', '速度与统计', '替换输入框上方的原生统计信息，显示 Token、缓存命中率、生成速度与耗时。'],
    ['features', '统计与进度', 'composerIndicatorTone', '底栏指标样式', '选择底栏统计指标的颜色样式。'],
    ['features', '统计与进度', 'composerIndicatorCompact', '仅显示图标', '收起底栏统计数字，点击指标仍可查看详情。'],
    ['features', '统计与进度', 'progress', '原生任务进度替换', '使用 Powertools 的进度栏显示当前任务步骤与完成情况。'],
    ['features', '统计与进度', 'subagentTelemetry', '子智能体上下文与统计', '在会话概览中显示子智能体状态与可用 Token 数据。'],
    ['features', '统计与进度', 'timing', '每轮用时', '在每轮已完成的回复顶部展示总耗时。'],
    ['features', '统计与进度', 'turnMeta', '每轮底栏统计', '在每条回复底部显示所用模型、Token 与生成速度。'],
    ['features', '会话增强', 'sessionSearch', '原生搜索支持全文检索', '原生会话搜索同步检索正文、代码块与终端命令，点击直达对应轮次。'],
    ['features', '会话增强', 'stageUpdates', '阶段汇报', '类似 Codex Agent，在任务执行过程中实时汇报当前进度。'],
    ['features', '会话增强', 'bundledRules', '内置会话规则', '为新请求添加会话统计、分支和工具调用规则。'],
    ['features', '会话增强', 'responseBranch', '分支会话功能', '在侧栏菜单与每条回复底部提供分支会话入口；支持调用过子智能体的会话，并按序号重命名分支。'],
    ['features', '会话增强', 'messageEdit', '消息编辑功能', '在已发消息原位打开原生输入框，修改并重新生成回答。'],
    ['features', '会话增强', 'fileContextMenu', '文件右键菜单', '右键文件链接或文件树可用本机应用打开（含行号）、引用、定位或复制路径。'],
    ['features', '会话增强', 'efficientIO', '并行检索与读取', '引导 Agent 在同一轮合并搜索与读取相关文件，减少来回调用轮次、加快响应速度。'],
    ['features', '会话增强', 'pasteCollapse', '粘贴长文本自动转为附件', '默认关闭。长纯文本会转为 .txt 附件；较大的文本以文件引用插入。'],
    ['features', '会话增强', 'archiveChats', '已归档聊天', '开启后可从 DSH 设置侧栏打开已归档列表，并恢复或永久删除会话。'],
  ]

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
    const choose = font => { update({ customFont: font, customFontWeight: 0 }); setOpen(false) }
    return h('div', { className: 'pt-font-control' },
      button(settings.customFont || '跟随客户端', async () => { setOpen(!open); if (!open && fonts === null) await loadFonts() }, { ref: trigger, className: 'pt-field', 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-label': '本地字体' }),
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
    return h('div', { className: 'pt-bubble-panel', 'data-testid': 'agy-setting-row-userBubbleColor' },
      h('div', { className: 'pt-bubble-head' }, h('div', { className: 'pt-bubble-meta' }, h('div', { className: 'pt-bubble-title' }, '气泡颜色')),
        h('div', { className: 'pt-bubble-controls', role: 'group', 'aria-label': '气泡颜色' },
          button(h(React.Fragment, null, h('i', { className: 'pt-bubble-dot', style: { background: 'var(--primary)' } }), '强调色'), () => choose('accent'), { className: 'pt-bubble-pill', 'aria-pressed': settings.userBubblePreset === 'accent' }),
          h('span', { className: 'pt-bubble-divider', 'aria-hidden': true }),
          h('div', { className: 'pt-bubble-swatches' }, presets.map(([key, swatch, label]) => button('', () => choose(key), { key, className: 'pt-bubble-swatch', title: label, 'aria-label': label, 'aria-pressed': settings.userBubblePreset === key, style: { '--pt-swatch': swatch } }))),
          h('span', { className: 'pt-bubble-divider', 'aria-hidden': true }),
          h('label', { className: 'pt-bubble-pill', 'aria-pressed': settings.userBubblePreset === 'custom' }, h('i', { className: 'pt-bubble-dot', style: { background: settings.userBubbleColor } }), '自定义', field('自定义气泡颜色', settings.userBubbleColor, value => choose('custom', value.toUpperCase()), { type: 'color' })))),
      h('div', { className: 'pt-bubble-strength-row' }, h('span', { className: 'pt-bubble-strength-label' }, '混合强度'), field('混合强度', settings.userBubbleStrength, value => update({ userBubbleStrength: Number(value) }), { type: 'range', min: 10, max: 100, step: 5 }), h('span', null, settings.userBubbleStrength === 100 ? '100% 实色' : `${settings.userBubbleStrength}%`)),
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

  function SettingRow({ item, settings, update }) {
    const [category, section, key, label, description] = item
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
    return h('div', { className: `pt-setting${nested ? ' pt-setting-has-nested' : ''}`, 'data-setting': key, 'data-category': category },
      h('div', { className: 'pt-setting-main' }, h('div', { className: 'pt-setting-copy' }, h('div', { className: 'pt-label' }, label), description && h('div', { className: 'pt-setting-description' }, description)), h('div', { className: 'pt-setting-control' }, control)),
      nested)
  }

  function SettingsPanel(props) {
    const settings = useSettings()
    const [page, setPage] = useState('general'), [query, setQuery] = useState(''), [error, setError] = useState(''), [confirmReset, setConfirmReset] = useState(false)
    const settingsId = 'powertools-settings'
    const tabRefs = useRef([])
    useEffect(() => { changePage = setPage; return () => { changePage = () => {} } }, [])
    const update = patch => { try { store.update(patch); setError('') } catch { setError('设置未保存：客户端本地存储不可用，请检查存储空间后重试。') } }
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matches = definitions.filter(item => !normalizedQuery ? item[0] === page : item.slice(1).join(' ').toLocaleLowerCase().includes(normalizedQuery))
    const groups = [...new Set(matches.map(item => `${item[0]}\u0000${item[1]}`))]
    const activateCategory = id => { setPage(id); setQuery('') }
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
    const searchInput = h('div', { className: 'pt-search pt-settings-search' }, h(SearchIcon, { 'aria-hidden': true }), field('搜索设置', query, setQuery, { placeholder: '搜索设置…', type: 'search', onKeyDown: event => { if (event.key === 'Escape' && query) setQuery('') } }), query && button('×', () => setQuery(''), { className: 'pt-settings-search-clear', 'aria-label': '清除搜索' }))
    return h('div', { className: 'pt-panel', 'data-testid': 'powertools-settings' },
      h('header', { className: 'pt-heading' }, h('h1', null, h('span', { className: 'pt-heading-icon', 'aria-hidden': true }, h(Icon)), 'Powertools')),
      h('div', { className: 'pt-settings-nav', 'data-testid': 'agy-settings-nav' },
        h('nav', { className: 'pt-tabs pt-settings-tabs', role: 'tablist', 'aria-label': '设置分类', 'data-testid': 'agy-settings-categories' }, categories.map(([id, label], index) => button(label, () => activateCategory(id), {
          key: id, ref: node => { tabRefs.current[index] = node }, id: `${settingsId}-${id}`, className: 'pt-tab', role: 'tab', tabIndex: page === id ? 0 : -1,
          'aria-selected': page === id, 'aria-current': page === id ? 'page' : undefined, 'aria-controls': `${settingsId}-panel`, 'data-testid': `agy-settings-cat-${id}`,
          onKeyDown: event => navigateTabs(event, index)
        }))), searchInput),
      error && h('div', { className: 'pt-error', role: 'alert' }, error),
      h('div', { className: 'pt-settings-panel', id: `${settingsId}-panel`, role: 'tabpanel', 'aria-labelledby': `${settingsId}-${page}`, 'data-testid': 'agy-settings-panel' }, groups.length ? groups.map(group => {
          const [category, section] = group.split('\u0000')
          const bare = !normalizedQuery && category === 'general'
          return h('section', { className: `pt-settings-section${bare ? ' pt-settings-section-bare' : ''}`, key: group }, !bare && h('h2', { className: 'pt-section-title' }, section), h('div', { className: 'pt-card', 'data-section': section }, matches.filter(item => item[0] === category && item[1] === section).map(item => h(SettingRow, { key: item[2], item, settings, update }))))
        }) : h('div', { className: 'pt-empty', role: 'status' }, '未找到匹配的设置项')),
      h('footer', { className: 'pt-footer' }, button('恢复默认', () => setConfirmReset(true))),
      confirmReset && createPortal(h('div', { className: 'pt-modal-backdrop', onMouseDown: event => { if (event.target === event.currentTarget) setConfirmReset(false) } }, h('section', { className: 'pt-modal-card', role: 'alertdialog', 'aria-modal': true, 'aria-labelledby': 'pt-reset-title', 'aria-describedby': 'pt-reset-description' }, h('h2', { id: 'pt-reset-title' }, '恢复全部默认设置？'), h('p', { id: 'pt-reset-description', className: 'pt-muted' }, '所有 Powertools 开关和外观选项将恢复默认值。此操作不会删除会话或其他 DSH 数据。'), h('div', { className: 'pt-modal-actions' }, button('取消', () => setConfirmReset(false)), button('恢复默认', () => { update(DEFAULTS); setConfirmReset(false); setPage('general') }, { className: 'pt-primary-button' })))), document.body))
  }

  function StatContent({ pressure, usage, stats, settings }) {
    const reading = contextReading(pressure), tokens = usageReading(usage), speed = speedReading(stats)
    const fmt = v => formatTokens(v, settings.tokenUnit)
    const rows = [['上下文', reading ? `${fmt(reading.used)} / ${fmt(reading.total)} (${reading.percent}%)` : '暂无上下文数据'], ['输入 Token', tokens ? fmt(tokens.input) : '—'], ['输出 Token', tokens ? fmt(tokens.output) : '—'], ['缓存命中', tokens?.cache == null ? '—' : `${tokens.cache.toFixed(1)}%`], ['生成速度', speed == null ? '—' : `${speed.toFixed(1)} tok/s`], ['模型总耗时', duration(stats?.llmMs)], ['工具总耗时', duration(stats?.toolMs)], ['平均首 Token', stats?.ttftSteps > 0 ? duration(stats.ttftMs / stats.ttftSteps) : '—'], ['已完成轮次 / 请求', stats ? `${stats.turns} / ${stats.steps}` : '—']]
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
    return h('section', { className: 'pt-side-overview' }, h('h2', null, '会话概览'), h(StatContent, { pressure, usage, stats, settings }), settings.subagentTelemetry && children.length > 0 && h('div', { className: 'pt-children' }, h('strong', null, '子智能体'), children.map(child => h('div', { key: child.id }, h('span', null, child.title || child.id), ' / ', child.running ? '运行中' : '空闲', ' / ', formatTokens(child.projectionValues?.tokenUsage?.outputTokens, settings.tokenUnit), ' 输出 Token'))))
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
    return h('details', { className: 'pt-outline', open, onToggle: e => setOpen(e.currentTarget.open) }, h('summary', null, `会话大纲 (${entries.length})`), h('div', { className: 'pt-outline-items' }, entries.map((entry, i) => button(`${i + 1}. ${entry.prompt || entry.response || '会话轮次'}`, () => jump(entry), { key: entry.anchorKey || i, title: entry.prompt }))))
  }

  function TurnMetrics({ useChat, turn }) {
    const settings = useSettings()
    const [expanded, setExpanded] = useState(false)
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
    const firstSeq = Math.min(...steps.map(node => node.seq)), lastSeq = Math.max(...steps.map(node => node.seq))
    const tools = settings.toolDetails ? nodes.filter(node => node.kind === 'tool-result' && node.seq >= firstSeq && node.seq <= lastSeq) : []
    return h('div', { className: 'pt-turn-meta' },
      settings.timing && timed.length > 0 && (settings.toolDetails && tools.length
        ? button(`模型用时 ${duration(ms)}`, () => setExpanded(!expanded), { className: 'pt-turn-time', 'aria-expanded': expanded })
        : h('span', null, `模型用时 ${duration(ms)}`)),
      settings.turnMeta && h('span', null, [models, `${formatTokens(output, settings.tokenUnit)} 输出 Token`, speed == null ? '' : `${speed.toFixed(1)} tok/s`].filter(Boolean).join(' / ')),
      expanded && tools.length > 0 && h('ul', { className: 'pt-tool-details' }, tools.map(node => h('li', { key: node.seq }, h('span', null, node.call?.name || node.name || '工具调用'), h('span', null, node.callTime == null ? '—' : duration(Math.max(0, node.time - node.callTime)))))))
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
      ctx.effect(() => { sync(); const unsubscribe = store.subscribe(sync); return () => { unsubscribe(); for (const dispose of features.values()) dispose?.(); features.clear(); if ([PANEL, 'powertools.search'].includes(ctx.layout.panelInfo.getSnapshot().activePanelId)) ctx.layout.selectPanel(null) } }, 'powertools: feature registrations')
    },
  }
}
