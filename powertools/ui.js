// Embedded into client.js by scripts/build-powertools.mjs.
function createPowertools(require, archivePlugin, editPlugin) {
  const React = require('react')
  const { createPortal } = require('react-dom')
  const h = React.createElement
  const { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } = React
  const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
  const Icon = primitives.IconSlidersTwoOutlineRegular
  const SearchIcon = primitives.IconSearchOutlineRegular
  const store = createSettingsStore(localStorage)
  const useSettings = () => useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const PANEL = 'dsh-powertools'
  const VERSION = '2.1.24'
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

  const ChevronDownSvg = ({ size = 12, className = 'pt-field-chevron' }) => h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', className, 'aria-hidden': true,
  }, h('path', { d: 'M4.5 6.5 8 10l3.5-3.5' }))

  const CheckSvg = ({ size = 13 }) => h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'pt-select-check', 'aria-hidden': true,
  }, h('path', { d: 'M3.5 8.5 6.6 11.5 12.6 4.8' }))

  function computeAnchoredPos(anchorEl, minW = 148, estHeight = 220, alignEnd = false) {
    const rect = anchorEl?.getBoundingClientRect?.()
    const vw = Math.min(window.innerWidth || 1024, document.documentElement?.clientWidth || window.innerWidth || 1024)
    const vh = Math.min(window.innerHeight || 768, document.documentElement?.clientHeight || window.innerHeight || 768)
    if (!rect || (!rect.width && !rect.height)) return { top: 48, left: 8, minWidth: Math.min(minW, vw - 16), maxHeight: 280, placement: 'bottom' }
    const width = Math.min(vw - 16, Math.max(minW, Math.round(rect.width)))
    const spaceBelow = vh - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const openUp = spaceBelow < Math.min(estHeight, 200) && spaceAbove > spaceBelow
    const maxHeight = Math.max(120, Math.min(300, Math.floor(openUp ? spaceAbove - 6 : spaceBelow - 6)))
    let left = alignEnd ? rect.right - width : rect.left
    left = Math.max(8, Math.min(left, vw - width - 8))
    return openUp
      ? { bottom: Math.max(8, Math.round(vh - rect.top + 6)), left: Math.round(left), minWidth: width, maxHeight, placement: 'top' }
      : { top: Math.round(rect.bottom + 6), left: Math.round(left), minWidth: width, maxHeight, placement: 'bottom' }
  }

  function CustomSelect({ label, value, values, onChange, className = 'pt-field', alignEnd = false }) {
    const [open, setOpen] = useState(false)
    const [pos, setPos] = useState(null)
    const [highlighted, setHighlighted] = useState(0)
    const triggerRef = useRef(null)
    const menuRef = useRef(null)
    const suppressClickRef = useRef(false)
    const listId = `pt-select-${React.useId().replaceAll(':', '')}`
    const activeIndex = Math.max(0, values.findIndex(([v]) => String(v) === String(value)))
    const selectedText = values[activeIndex]?.[1] ?? label

    useLayoutEffect(() => {
      if (!open) { setPos(null); return }
      setHighlighted(activeIndex)
      const place = () => setPos(computeAnchoredPos(triggerRef.current, 148, Math.min(280, values.length * 34 + 12), alignEnd))
      place()
      const outside = event => {
        if (menuRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return
        setOpen(false)
      }
      const onKey = event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          triggerRef.current?.focus()
        } else if (event.key === 'Tab') {
          setOpen(false)
        }
      }
      window.addEventListener('resize', place)
      window.addEventListener('scroll', place, true)
      document.addEventListener('pointerdown', outside, true)
      window.addEventListener('keydown', onKey, true)
      return () => {
        window.removeEventListener('resize', place)
        window.removeEventListener('scroll', place, true)
        document.removeEventListener('pointerdown', outside, true)
        window.removeEventListener('keydown', onKey, true)
      }
    }, [open, values.length, alignEnd])

    useEffect(() => {
      if (!open || !menuRef.current) return
      const item = menuRef.current.querySelector(`[data-index="${highlighted}"]`)
      if (item && typeof item.scrollIntoView === 'function') item.scrollIntoView({ block: 'nearest' })
    }, [open, highlighted])

    const pick = nextVal => { onChange(String(nextVal)); setOpen(false); triggerRef.current?.focus() }
    const onTriggerKeyDown = event => {
      if (!values.length) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (!open) { setHighlighted(activeIndex); setOpen(true); return }
        const step = event.key === 'ArrowDown' ? 1 : -1
        setHighlighted(idx => (idx + step + values.length) % values.length)
      } else if (event.key === 'Home' && open) {
        event.preventDefault(); setHighlighted(0)
      } else if (event.key === 'End' && open) {
        event.preventDefault(); setHighlighted(values.length - 1)
      } else if ((event.key === 'Enter' || event.key === ' ') && open) {
        event.preventDefault()
        event.stopPropagation()
        suppressClickRef.current = true
        setTimeout(() => { suppressClickRef.current = false }, 50)
        const target = values[highlighted] ?? values[activeIndex]
        if (target) pick(target[0])
      }
    }

    const activeOptionId = open && values[highlighted] ? `${listId}-opt-${highlighted}` : undefined
    return h(React.Fragment, null,
      h('button', {
        ref: triggerRef,
        type: 'button',
        role: 'combobox',
        'aria-label': label,
        'aria-haspopup': 'listbox',
        'aria-expanded': open,
        'aria-controls': open ? listId : undefined,
        'aria-activedescendant': activeOptionId,
        'data-value': String(value),
        className: `${className} pt-select-trigger`,
        onClick: () => {
          if (suppressClickRef.current) { suppressClickRef.current = false; return }
          setOpen(v => !v)
        },
        onKeyDown: onTriggerKeyDown,
      },
        h('span', { className: 'pt-select-value' }, selectedText),
        h(ChevronDownSvg, { className: 'pt-field-chevron pt-select-chevron' })),
      open && createPortal(h('div', {
        ref: menuRef,
        id: listId,
        className: 'pt-popover-card pt-select-menu',
        role: 'listbox',
        'aria-label': label,
        'data-placement': pos?.placement ?? 'bottom',
        style: pos ? { top: pos.top, bottom: pos.bottom, left: pos.left, minWidth: pos.minWidth, maxHeight: pos.maxHeight } : { top: 48, left: 24, minWidth: 148 },
      },
        values.map(([v, text], idx) => {
          const selected = String(v) === String(value)
          const isHighlighted = idx === highlighted
          return h('button', {
            key: String(v),
            id: `${listId}-opt-${idx}`,
            type: 'button',
            role: 'option',
            tabIndex: -1,
            className: 'pt-select-option',
            'aria-selected': selected,
            'data-highlighted': isHighlighted ? 'true' : undefined,
            'data-index': idx,
            'data-value': String(v),
            onMouseEnter: () => setHighlighted(idx),
            onClick: () => pick(v),
          },
            h('span', { className: 'pt-select-option-label' }, text),
            selected && h(CheckSvg))
        })), document.body))
  }

  const valueSelect = (label, value, values, onChange, className = 'pt-field', alignEnd = false) => h(CustomSelect, { label, value, values, onChange, className, alignEnd })
  const switchControl = (key, label, settings, update, id) => h('button', { id, type: 'button', className: 'pt-switch', role: 'switch', 'aria-checked': settings[key], 'aria-label': label, onClick: () => update({ [key]: !settings[key] }) }, h('span'))
  const subToggle = (key, label, _description, settings, update) => {
    const switchId = `pt-subswitch-${key}`
    return h('div', { className: 'pt-subrow', key },
      h('div', { className: 'pt-bubble-meta' }, h('label', { htmlFor: switchId, className: 'pt-bubble-title pt-label-clickable' }, label)),
      switchControl(key, label, settings, update, switchId))
  }

  const CloseSvg = ({ size = 12 }) => h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('path', { d: 'M4 4l8 8M12 4l-8 8' }))

  const StepCheckSvg = () => h('svg', {
    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('path', { d: 'M3.5 8.2 6.6 11.3 12.5 4.8' }))

  const StepActiveSvg = () => h('svg', {
    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
  }, h('circle', { cx: 8, cy: 8, r: 5.5, stroke: 'currentColor', strokeWidth: 1.6, opacity: 0.35 }), h('circle', { cx: 8, cy: 8, r: 2.8, fill: 'currentColor' }))

  const StepPendingSvg = () => h('svg', {
    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
  }, h('circle', { cx: 8, cy: 8, r: 4.5, stroke: 'currentColor', strokeWidth: 1.6, opacity: 0.45 }))

  const RefreshSvg = ({ spinning = false, size = 14 }) => h('svg', {
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round',
    className: spinning ? 'pt-spin' : undefined, 'aria-hidden': true,
  }, h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }), h('polyline', { points: '21 3 21 9 15 9' }))

  const OpenExternalSvg = ({ size = 13 }) => h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('path', { d: 'M6 3h7v7' }), h('path', { d: 'M13 3L6 10' }), h('path', { d: 'M11 10v3H3V5h3' }))

  const FONT_ALIASES = new Map([
    ['microsoft yahei', '微软雅黑'], ['microsoft yahei ui', '微软雅黑 UI'],
    ['simsun', '宋体'], ['nsimsun', '新宋体'], ['simhei', '黑体'], ['kaiti', '楷体'], ['fangsong', '仿宋'],
    ['dengxian', '等线'], ['youyuan', '幼圆'], ['lisu', '隶书'],
    ['stsong', '华文宋体'], ['stheiti', '华文黑体'], ['stkaiti', '华文楷体'], ['stfangsong', '华文仿宋'], ['stxihei', '华文细黑'], ['stzhongsong', '华文中宋'],
    ['pingfang sc', '苹方 简'], ['pingfang tc', '苹方 繁'], ['pingfang hk', '苹方 港'],
    ['hiragino sans gb', '冬青黑体'], ['songti sc', '宋体 简'], ['kaiti sc', '楷体 简'], ['heiti sc', '黑体 简'],
    ['noto sans sc', '思源黑体'], ['noto sans cjk sc', '思源黑体'], ['source han sans sc', '思源黑体'],
    ['noto serif sc', '思源宋体'], ['noto serif cjk sc', '思源宋体'], ['source han serif sc', '思源宋体'],
    ['lxgw wenkai', '霞鹜文楷'], ['lxgw wenkai mono', '霞鹜文楷等宽'],
    ['harmonyos sans sc', '鸿蒙黑体'], ['alibaba puhuiti', '阿里巴巴普惠体'],
    ['sarasa gothic sc', '更纱黑体 SC'], ['sarasa mono sc', '等距更纱黑体 SC'],
    ['smiley sans', '得意黑'], ['maple mono nf cn', '枫叶等宽 NF CN'],
  ])
  const fontAlias = family => FONT_ALIASES.get(String(family || '').trim().toLowerCase()) || ''
  const fontStyleWeight = (style = '') => {
    const name = String(style).toLowerCase().replace(/[\s_-]/g, '')
    for (const [pattern, weight] of [[/thin/, 100], [/extralight|ultralight/, 200], [/light/, 300], [/medium/, 500], [/semibold|demibold/, 600], [/extrabold|ultrabold/, 800], [/black|heavy/, 900], [/bold/, 700], [/regular|normal|book|roman/, 400]]) {
      if (pattern.test(name)) return weight
    }
    return 0
  }

  function LocalFontPicker({ settings, update }) {
    const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [fonts, setFonts] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(false), [pos, setPos] = useState(null)
    const trigger = useRef(null), popup = useRef(null)
    const loadFonts = async () => {
      setLoading(true); setError('')
      try {
        if (typeof window.queryLocalFonts !== 'function') throw new Error('此客户端不支持读取本地字体。')
        const result = await window.queryLocalFonts()
        const byFamily = new Map()
        for (const face of result) {
          const family = face?.family?.trim?.()
          if (!family) continue
          if (!byFamily.has(family)) byFamily.set(family, { family, alias: fontAlias(family), weights: [] })
          const entry = byFamily.get(family)
          const weight = fontStyleWeight(face.style)
          if (weight && !entry.weights.includes(weight)) entry.weights.push(weight)
        }
        setFonts([...byFamily.values()].sort((a, b) => a.family.localeCompare(b.family)))
      } catch (cause) { setError(cause?.message || '读取字体失败，请检查字体访问权限后重试。') } finally { setLoading(false) }
    }
    useLayoutEffect(() => {
      if (!open) { setPos(null); return }
      const place = () => setPos(computeAnchoredPos(trigger.current, 320, 340, true))
      place()
      const outside = event => { if (!popup.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false) }
      const escape = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus() } }
      window.addEventListener('resize', place); window.addEventListener('scroll', place, true)
      document.addEventListener('pointerdown', outside, true); window.addEventListener('keydown', escape, true)
      return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); document.removeEventListener('pointerdown', outside, true); window.removeEventListener('keydown', escape, true) }
    }, [open])
    const q = query.trim().toLocaleLowerCase()
    const visibleFonts = (fonts ?? []).filter(entry => !q || entry.family.toLocaleLowerCase().includes(q) || (entry.alias && entry.alias.toLocaleLowerCase().includes(q)))
    const selectedEntry = settings.customFont ? (fonts ?? []).find(entry => entry.family === settings.customFont) : null
    const knownWeights = selectedEntry && selectedEntry.weights.length > 0 ? new Set(selectedEntry.weights) : null
    const weightOptions = [[0, '默认字重'], [300, '细体 (300)'], [400, '常规 (400)'], [500, '中等 (500)'], [600, '半粗 (600)'], [700, '粗体 (700)']].map(([val, label]) => [
      val,
      val > 0 && knownWeights && !knownWeights.has(val) ? `${label} · 未内置` : label,
    ])
    const triggerDisplay = settings.customFont ? (fontAlias(settings.customFont) || settings.customFont) : '跟随客户端'
    const choose = family => { update({ customFont: family }); setOpen(false); trigger.current?.focus() }
    return h('div', { className: 'pt-font-control' },
      button(h(React.Fragment, null, h('span', { title: settings.customFont || undefined }, triggerDisplay), h(ChevronDownSvg, { className: 'pt-field-chevron pt-select-chevron' })), async () => { setOpen(!open); if (!open && fonts === null) await loadFonts() }, { ref: trigger, className: 'pt-field pt-font-trigger', 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-label': '本地字体' }),
      valueSelect('字重', settings.customFontWeight, weightOptions, value => update({ customFontWeight: Number(value) }), `pt-field${settings.customFontWeight === 0 ? ' pt-field-muted' : ''}`, true),
      open && createPortal(h('div', {
        ref: popup,
        className: 'pt-font-popup pt-popover-card',
        role: 'dialog',
        'aria-label': '选择本地字体',
        'data-placement': pos?.placement ?? 'bottom',
        style: pos ? { top: pos.top, bottom: pos.bottom, left: pos.left } : undefined,
      },
        h('div', { className: 'pt-bubble-head' }, h('span', { className: 'pt-muted', role: 'status' }, loading ? '正在读取字体…' : fonts ? `${visibleFonts.length} / ${fonts.length} 个字体族` : '已安装字体'),
          h('div', { className: 'pt-css-btns' }, button('恢复默认', () => { update({ customFont: '', customFontWeight: 0 }); setOpen(false) }, { className: 'pt-pill-btn pt-pill-btn-sm' }), button('重新读取', loadFonts, { disabled: loading, className: 'pt-pill-btn pt-pill-btn-sm' }))),
        h('div', { className: 'pt-search pt-font-search' },
          h(SearchIcon, { 'aria-hidden': true }),
          field('搜索字体', query, setQuery, { type: 'search', placeholder: '搜索字体名称或中文别名…', autoFocus: true }),
          query && button(h(CloseSvg, { size: 11 }), () => setQuery(''), { className: 'pt-settings-search-clear', 'aria-label': '清除字体搜索' })),
        error && h('p', { className: 'pt-error', role: 'alert' }, error),
        h('div', { className: 'pt-font-options', role: 'listbox', 'aria-label': '已安装字体' }, loading ? h('span', { className: 'pt-muted' }, '读取中…') : visibleFonts.length ? visibleFonts.map(entry => button(h(React.Fragment, null, h('span', { className: 'pt-font-option-main' }, h('span', { style: { fontFamily: JSON.stringify(entry.family) } }, entry.alias || entry.family), entry.alias && h('span', { className: 'pt-font-alias' }, entry.family)), entry.family === settings.customFont && h(CheckSvg)), () => choose(entry.family), { key: entry.family, role: 'option', 'aria-selected': entry.family === settings.customFont, className: 'pt-font-option' })) : h('span', { className: 'pt-muted' }, fonts ? '没有匹配的字体' : '允许访问本地字体后可在此搜索'))), document.body))
  }

  const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/
  function hexToHsl(hex) {
    const clean = HEX_COLOR_RE.test(hex || '') ? hex : '#2563EB'
    const r = parseInt(clean.slice(1, 3), 16) / 255
    const g = parseInt(clean.slice(3, 5), 16) / 255
    const b = parseInt(clean.slice(5, 7), 16) / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    let h = 0, s = 0
    const l = (max + min) / 2
    if (max !== min) {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
      else if (max === g) h = ((b - r) / d + 2) / 6
      else h = ((r - g) / d + 4) / 6
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
  }
  function hslToHex(h, s, l) {
    const hn = ((Number(h) % 360) + 360) % 360
    const sn = Math.max(0, Math.min(100, Number(s))) / 100
    const ln = Math.max(0, Math.min(100, Number(l))) / 100
    const c = (1 - Math.abs(2 * ln - 1)) * sn
    const x = c * (1 - Math.abs(((hn / 60) % 2) - 1))
    const m = ln - c / 2
    let r = 0, g = 0, b = 0
    if (hn < 60) { r = c; g = x }
    else if (hn < 120) { r = x; g = c }
    else if (hn < 180) { g = c; b = x }
    else if (hn < 240) { g = x; b = c }
    else if (hn < 300) { r = x; b = c }
    else { r = c; b = x }
    const toHex = n => Math.round((n + m) * 255).toString(16).padStart(2, '0').toUpperCase()
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`
  }

  function BubbleColorPopover({ value, active, onSelect }) {
    const [open, setOpen] = useState(false)
    const [pos, setPos] = useState(null)
    const [hexDraft, setHexDraft] = useState(String(value || '#2563EB').toUpperCase())
    const [hexError, setHexError] = useState('')
    const triggerRef = useRef(null)
    const popRef = useRef(null)
    const hsl = hexToHsl(value)
    const swatches = [
      ['#2563EB', '钴蓝'], ['#0284C7', '晴空蓝'], ['#0D9488', '深青'], ['#16A34A', '翠绿'], ['#65A30D', '苔绿'], ['#CA8A04', '琥珀'],
      ['#EA580C', '焦糖橙'], ['#DC2626', '绯红'], ['#DB2777', '玫红'], ['#9333EA', '鸢尾紫'], ['#4F46E5', '靛蓝'], ['#475569', '岩灰'],
    ]
    useEffect(() => { setHexDraft(String(value || '#2563EB').toUpperCase()); setHexError('') }, [value])
    useLayoutEffect(() => {
      if (!open) { setPos(null); return }
      const place = () => setPos(computeAnchoredPos(triggerRef.current, 252, 236, true))
      place()
      const outside = event => {
        if (popRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return
        setOpen(false)
      }
      const onKey = event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          triggerRef.current?.focus()
        }
      }
      window.addEventListener('resize', place)
      window.addEventListener('scroll', place, true)
      document.addEventListener('pointerdown', outside, true)
      window.addEventListener('keydown', onKey, true)
      return () => {
        window.removeEventListener('resize', place)
        window.removeEventListener('scroll', place, true)
        document.removeEventListener('pointerdown', outside, true)
        window.removeEventListener('keydown', onKey, true)
      }
    }, [open])

    const applyHex = raw => {
      const normalized = raw.startsWith('#') ? raw.toUpperCase() : `#${raw.toUpperCase()}`
      setHexDraft(normalized)
      if (HEX_COLOR_RE.test(normalized)) {
        setHexError('')
        onSelect(normalized)
      } else {
        setHexError('请输入 6 位十六进制色值，例如 #2563EB')
      }
    }
    const updateHsl = (nextH, nextS, nextL) => {
      const nextHex = hslToHex(nextH, nextS, nextL)
      setHexDraft(nextHex)
      setHexError('')
      onSelect(nextHex)
    }

    return h(React.Fragment, null,
      button(h(React.Fragment, null,
        h('i', { className: 'pt-bubble-dot', style: { background: value } }),
        '自定义'),
      () => setOpen(v => !v),
      {
        ref: triggerRef,
        className: 'pt-bubble-pill',
        'aria-pressed': active,
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-label': '自定义气泡颜色',
        'data-testid': 'agy-custom-color-trigger',
      }),
      open && createPortal(h('div', {
        ref: popRef,
        className: 'pt-popover-card pt-color-pop',
        role: 'dialog',
        'aria-label': '自定义气泡颜色',
        'data-testid': 'agy-custom-color-popover',
        'data-placement': pos?.placement ?? 'bottom',
        style: pos ? { top: pos.top, bottom: pos.bottom, left: pos.left, width: 252 } : { top: 48, left: 24, width: 252 },
      },
        h('div', { className: 'pt-color-head' },
          h('span', { className: 'pt-color-title' }, '自定义气泡色'),
          h('span', { className: 'pt-color-badge' },
            h('i', { className: 'pt-bubble-dot', style: { background: value } }),
            String(value || '#2563EB').toUpperCase())),
        h('div', { className: 'pt-color-grid', role: 'group', 'aria-label': '精选色板' },
          swatches.map(([hex, name]) => button('', () => { setHexDraft(hex); setHexError(''); onSelect(hex) }, {
            key: hex,
            className: 'pt-color-chip',
            'aria-label': name,
            'aria-pressed': String(value).toUpperCase() === hex,
            'data-pt-tooltip': name,
            style: { '--pt-swatch': hex },
          }))),
        h('div', { className: 'pt-color-sliders' },
          h('label', { className: 'pt-color-slider-row' },
            h('span', null, '色相'),
            h('input', {
              type: 'range', min: 0, max: 359, step: 1, value: hsl.h,
              'aria-label': '颜色色相',
              className: 'pt-bubble-range pt-color-hue',
              onChange: e => updateHsl(Number(e.target.value), Math.max(hsl.s, 48), Math.max(28, Math.min(62, hsl.l))),
            })),
          h('label', { className: 'pt-color-slider-row' },
            h('span', null, '明度'),
            h('input', {
              type: 'range', min: 22, max: 68, step: 1, value: Math.max(22, Math.min(68, hsl.l)),
              'aria-label': '颜色明度',
              className: 'pt-bubble-range pt-color-light',
              style: { background: `linear-gradient(to right, hsl(${hsl.h}, ${Math.max(hsl.s, 40)}%, 22%), hsl(${hsl.h}, ${Math.max(hsl.s, 40)}%, 46%), hsl(${hsl.h}, ${Math.max(hsl.s, 40)}%, 68%))` },
              onChange: e => updateHsl(hsl.h, Math.max(hsl.s, 40), Number(e.target.value)),
            }))),
        h('div', { className: 'pt-color-hex-row' },
          h('span', { className: 'pt-color-hex-label' }, 'HEX'),
          h('input', {
            type: 'text',
            className: 'pt-color-hex-input',
            'aria-label': '十六进制色值',
            'aria-invalid': hexError ? true : undefined,
            value: hexDraft,
            maxLength: 7,
            spellCheck: false,
            onChange: e => applyHex(e.target.value.trim()),
          })),
        hexError && h('div', { className: 'pt-color-hex-error', role: 'alert' }, hexError)), document.body))
  }

  function BubblePanel({ settings, update }) {
    const presets = [['slate', '#52647a', '石墨青灰'], ['ocean', '#2f6fb8', '静谧海蓝'], ['sage', '#3d7a64', '松雾青绿'], ['sand', '#9a6b3c', '暖砂米棕'], ['plum', '#6f5a8e', '暮色灰紫']]
    const color = settings.userBubblePreset === 'accent' ? 'var(--primary)' : settings.userBubblePreset === 'custom' ? settings.userBubbleColor : (presets.find(([key]) => key === settings.userBubblePreset)?.[1] ?? 'var(--primary)')
    const choose = (preset, userBubbleColor = settings.userBubbleColor) => update({ userBubblePreset: preset, userBubbleColor })
    const pct = Math.round(((settings.userBubbleStrength - 10) / 90) * 100)
    const checkIcon = h('svg', { width: 11, height: 11, viewBox: '0 0 12 12', fill: 'none', stroke: '#fff', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M2.2 6.2 4.8 8.8 9.8 3.4' }))
    return h('div', { className: 'pt-bubble-panel', 'data-testid': 'agy-setting-row-userBubbleColor' },
      h('div', { className: 'pt-bubble-head' },
        h('div', { className: 'pt-bubble-meta' },
          h('div', { className: 'pt-bubble-title' }, '气泡颜色'),
          h('div', { className: 'pt-muted' }, '选择聊天中用户消息气泡的配色方案。')),
        h('div', { className: 'pt-bubble-controls', role: 'group', 'aria-label': '气泡颜色' },
          button(h(React.Fragment, null, h('i', { className: 'pt-bubble-dot', style: { background: 'var(--primary)' } }), '强调色'), () => choose('accent'), { className: 'pt-bubble-pill', 'aria-pressed': settings.userBubblePreset === 'accent' }),
          h('span', { className: 'pt-bubble-divider', 'aria-hidden': true }),
          h('div', { className: 'pt-bubble-swatches' }, presets.map(([key, swatch, label]) => button(settings.userBubblePreset === key ? checkIcon : '', () => choose(key), { key, className: 'pt-bubble-swatch', 'data-pt-tooltip': label, 'aria-label': label, 'aria-pressed': settings.userBubblePreset === key, style: { '--pt-swatch': swatch } }))),
          h('span', { className: 'pt-bubble-divider', 'aria-hidden': true }),
          h(BubbleColorPopover, { value: settings.userBubbleColor, active: settings.userBubblePreset === 'custom', onSelect: hex => choose('custom', hex) }))),
      h('div', { className: 'pt-bubble-strength-row' },
        h('span', { className: 'pt-bubble-strength-label' }, '混合强度'),
        field('混合强度', settings.userBubbleStrength, value => update({ userBubbleStrength: Number(value) }), {
          type: 'range', min: 10, max: 100, step: 5, className: 'pt-bubble-range',
          style: { background: `linear-gradient(to right, var(--primary) ${pct}%, var(--secondary) ${pct}%)` },
        }),
        h('span', { className: 'pt-bubble-strength-val' }, settings.userBubbleStrength === 100 ? '100% 实色' : `${settings.userBubbleStrength}%`)),
      h('div', { className: 'pt-bubble-stage' },
        h('span', { className: 'pt-bubble-stage-tag' }, '效果预览'),
        h('span', { className: 'pt-bubble-preview', style: { '--pt-preview-tint': color, '--pt-preview-bg': `${settings.userBubbleStrength}%`, '--pt-preview-border': `${Math.min(100, settings.userBubbleStrength + 16)}%` } }, '帮我检查一下这段实现有没有边界问题')))
  }

  function CssEditorPanel({ settings, update, draft, setDraft, feedback, setFeedback, dirty, save }) {
    return h('div', { className: 'pt-bubble-panel', 'data-testid': 'agy-setting-row-customCssEditor' },
      h('div', { className: 'pt-css-bar' }, h('code', { className: 'pt-css-path' }, 'DSH 本地设置 · custom.css'), button('复制 AI 定制提示词', async () => { try { await navigator.clipboard.writeText('请编辑 DSH Powertools 设置中的自定义 CSS，先保留现有规则，再按我的描述追加样式。'); setFeedback('已复制 AI 定制提示词') } catch { setFeedback('复制失败，请重试') } }, { className: 'pt-pill-btn pt-pill-btn-sm' })),
      h('textarea', { className: 'pt-css-editor', 'aria-label': '自定义 CSS 编辑器', value: draft, onChange: event => { setDraft(event.target.value); setFeedback('') }, rows: 8, spellCheck: false, maxLength: 50000, onKeyDown: event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); if (dirty) save(draft) } } }),
      h('div', { className: 'pt-css-actions' }, h('span', { className: 'pt-muted' }, `${new Blob([draft]).size} B / 50 KB${dirty ? ' · 未保存' : ''}`), h('div', { className: 'pt-css-btns' }, button('重新读取', () => { setDraft(settings.customCss); setFeedback('已重新读取设置') }, { className: 'pt-pill-btn pt-pill-btn-sm' }), button('清空', () => { setDraft(''); save('') }, { disabled: !draft, className: 'pt-pill-btn pt-pill-btn-sm' }), button(dirty ? '保存并应用' : '保存', () => save(draft), { disabled: !dirty, className: `pt-pill-btn pt-pill-btn-sm${dirty ? ' pt-primary-button' : ''}` }))),
      feedback && h('div', { className: 'pt-css-hint', role: 'status' }, feedback))
  }

  function SettingRow({ item, settings, update }) {
    const [category, _section, key, label, description] = item
    const [cssExpanded, setCssExpanded] = useState(Boolean(settings.customCssEnabled))
    const [cssDraft, setCssDraft] = useState(settings.customCss)
    const [cssFeedback, setCssFeedback] = useState('')
    const cssDirty = cssDraft !== settings.customCss
    useEffect(() => { if (key === 'customCssEnabled' && !cssDirty) setCssDraft(settings.customCss) }, [key, settings.customCss, cssDirty])
    const saveCss = value => { update({ customCss: value }); setCssDraft(value); setCssFeedback(value ? '自定义样式已保存并生效' : '自定义样式已清空') }
    const switchId = `pt-switch-${key}-${React.useId().replaceAll(':', '')}`
    const isSwitchRow = key === 'customCssEnabled' || typeof DEFAULTS[key] === 'boolean'
    let control
    if (key === 'font') control = h(LocalFontPicker, { settings, update })
    else if (key === 'customCssEnabled') {
      control = h('div', { className: 'pt-css-actions' },
        settings.customCss && h('span', { className: 'pt-proxy-cand-tag' }, `${new Blob([cssDraft]).size} B`),
        settings.customCssEnabled && button(cssExpanded ? '收起' : '编辑', () => setCssExpanded(!cssExpanded), { className: 'pt-pill-btn pt-pill-btn-sm' }),
        switchControl('customCssEnabled', '启用自定义样式', settings, patch => { update(patch); setCssExpanded(patch.customCssEnabled) }, switchId))
    }
    else if (typeof DEFAULTS[key] === 'boolean') control = switchControl(key, label, settings, update, switchId)
    else if (key === 'sidebarProjectLimit') control = valueSelect(label, settings[key], [[0, '默认 (6)'], [1, '1 条'], [2, '2 条'], [3, '3 条'], [4, '4 条'], [5, '5 条'], [10, '10 条'], [-1, '全部展开']], value => update({ [key]: Number(value) }), 'pt-field', true)
    else if (key === 'tokenUnit') control = valueSelect(label, settings[key], [['compact', 'K / M / B (国际通用)'], ['zh', '万 / 亿 (中文计数)']], value => update({ [key]: value }), 'pt-field', true)
    else if (key === 'composerIndicatorTone') control = valueSelect(label, settings[key], [['semantic', '语义彩色'], ['muted', '静谧灰']], value => update({ [key]: value }), 'pt-field', true)
    else if (key === 'pasteCollapseThreshold') control = valueSelect(label, settings[key], [[1000, '1000 字符'], [2000, '2000 字符'], [4000, '4000 字符'], [8000, '8000 字符']], value => update({ [key]: Number(value) }), 'pt-field', true)
    let nested = null
    if (key === 'userBubbleTint' && settings.userBubbleTint) nested = h(BubblePanel, { settings, update })
    if (key === 'customCssEnabled' && settings.customCssEnabled && cssExpanded) nested = h(CssEditorPanel, { settings, update, draft: cssDraft, setDraft: setCssDraft, feedback: cssFeedback, setFeedback: setCssFeedback, dirty: cssDirty, save: saveCss })
    if (key === 'sidebarRunningGroup' && settings.sidebarRunningGroup) nested = h('div', { className: 'pt-nested' }, subToggle('keepUnread', '在顶部分组保留未读会话', '会话完成后保留未读项目，打开查看后自动移出。', settings, update), subToggle('keepRead', '在顶部分组保留已查看会话', '已查看的会话保留在监控分组，可手动移除。', settings, update))
    if (key === 'pasteCollapse' && settings.pasteCollapse) nested = h('div', { className: 'pt-nested' }, h('div', { className: 'pt-subrow' }, h('div', { className: 'pt-bubble-meta' }, h('div', { className: 'pt-bubble-title' }, '触发阈值')), valueSelect('触发阈值', settings.pasteCollapseThreshold, [[1000, '1000 字符'], [2000, '2000 字符'], [4000, '4000 字符'], [8000, '8000 字符']], value => update({ pasteCollapseThreshold: Number(value) }), 'pt-field', true)))
    if (key === 'timing' && settings.timing) nested = h('div', { className: 'pt-nested' }, subToggle('toolDetails', '点击用时展开工具', '点击每轮用时标签展开或收起工具调用详情。', settings, update))
    const paused = !settings.enabled && key !== 'enabled'
    return h('div', { className: `pt-setting${nested ? ' pt-setting-has-nested' : ''}`, 'data-setting': key, 'data-category': category, 'data-paused': paused ? 'true' : undefined },
      h('div', { className: 'pt-setting-main' },
        h('div', { className: 'pt-setting-copy' },
          isSwitchRow ? h('label', { htmlFor: switchId, className: 'pt-label pt-label-clickable' }, label) : h('div', { className: 'pt-label' }, label),
          description && h('div', { className: 'pt-setting-description' }, description)),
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

  function shortDate(ts) {
    const d = new Date(ts)
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
  }

  function workspaceLabel(ws) {
    if (!ws) return '未分组'
    const raw = ws.name || ws.title || ws.path || ws.workspaceId || ''
    const cleaned = String(raw).replace(/[\\/]+$/, '')
    const parts = cleaned.split(/[\\/]/).filter(Boolean)
    return parts.at(-1) || cleaned || '未分组'
  }

  const CHART_COLORS = ['#2563eb', '#ea580c', '#10b981', '#8b5cf6', '#06b6d4', '#94a3b8']

  function MetricMiniSpark({ values }) {
    const id = `pt-mspark-${React.useId().replaceAll(':', '')}`
    const pts = Array.isArray(values) && values.length >= 2 ? values : [0, 0, 0, 0, 0, 0]
    const w = 180, height = 32, padY = 4
    const maxV = Math.max(1, ...pts)
    const hasData = pts.some(v => v > 0)
    const coords = pts.map((v, i) => ({
      x: (i / (pts.length - 1)) * w,
      y: hasData ? padY + (1 - v / maxV) * (height - padY * 2) : height - 3,
    }))
    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
    const areaPath = `${linePath} L${w} ${height} L0 ${height} Z`
    return h('svg', { viewBox: `0 0 ${w} ${height}`, className: 'pt-spark', preserveAspectRatio: 'none', 'aria-hidden': true },
      h('defs', null, h('linearGradient', { id, x1: '0', y1: '0', x2: '0', y2: '1' },
        h('stop', { offset: '0%', stopColor: 'var(--primary)', stopOpacity: hasData ? '0.18' : '0.06' }),
        h('stop', { offset: '100%', stopColor: 'var(--primary)', stopOpacity: '0' }))),
      h('path', { d: areaPath, fill: `url(#${id})` }),
      h('path', { d: linePath, fill: 'none', stroke: 'var(--primary)', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', strokeOpacity: hasData ? 0.92 : 0.35 }))
  }

  function DonutBody({ title, totalText, unitText, items, emptyText, onPick, activeId }) {
    const [hoverIdx, setHoverIdx] = useState(null)
    const size = 128, r = 48, cx = size / 2, cy = size / 2
    const circ = 2 * Math.PI * r
    const sum = items.reduce((acc, it) => acc + it.value, 0)
    let offset = 0
    const segments = items.map((it, idx) => {
      const ratio = sum > 0 ? it.value / sum : 0
      const len = ratio * circ
      const seg = { ...it, idx, color: CHART_COLORS[idx % CHART_COLORS.length], len, offset, pct: ratio * 100 }
      offset += len
      return seg
    })
    return sum > 0
      ? h('div', { className: 'pt-dist-card' },
          h('div', { className: 'pt-donut' },
            h('svg', { viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': `${title} ${totalText}` },
              h('circle', { cx, cy, r, fill: 'none', className: 'pt-donut-track', strokeWidth: 13 }),
              segments.map(seg => h('circle', {
                key: seg.id,
                cx, cy, r,
                fill: 'none',
                strokeWidth: 13,
                strokeDasharray: `${Math.max(0.8, seg.len - (segments.length > 1 ? 1.5 : 0))} ${circ}`,
                strokeDashoffset: -seg.offset,
                transform: `rotate(-90 ${cx} ${cy})`,
                className: 'pt-donut-segment',
                style: { '--pt-chart': seg.color },
                'data-dim': hoverIdx != null && hoverIdx !== seg.idx ? 'true' : undefined,
                'data-clickable': onPick && seg.filterKey ? 'true' : undefined,
                onMouseEnter: () => setHoverIdx(seg.idx),
                onMouseLeave: () => setHoverIdx(null),
                onClick: () => { if (onPick && seg.filterKey) onPick(seg.filterKey) },
              }))),
            h('div', { className: 'pt-donut-total' },
              h('strong', null, totalText),
              h('span', { className: 'pt-muted' }, unitText))),
          h('div', { className: 'pt-dist-card-legend' },
            segments.map(seg => h('button', {
              key: seg.id,
              type: 'button',
              className: 'pt-dist-card-row',
              'data-selected': activeId && seg.filterKey === activeId ? 'true' : undefined,
              'data-dim': hoverIdx != null && hoverIdx !== seg.idx ? 'true' : undefined,
              onMouseEnter: () => setHoverIdx(seg.idx),
              onMouseLeave: () => setHoverIdx(null),
              onClick: () => { if (onPick && seg.filterKey) onPick(seg.filterKey) },
            },
              h('span', { className: 'pt-distribution-model' },
                h('span', { className: 'pt-donut-dot', style: { background: seg.color } }),
                h('span', { className: 'pt-label', title: seg.label }, seg.label)),
              h('span', { className: 'pt-dist-val' }, seg.display),
              h('span', { className: 'pt-dist-card-share' }, `${seg.pct.toFixed(1)}%`)))))
      : h('div', { className: 'pt-empty' }, emptyText)
  }

  function DonutCard(props) {
    return h('section', { className: 'pt-card' },
      h('div', { className: 'pt-card-head' }, h('h2', null, props.title)),
      h(DonutBody, props))
  }

  function formatDurationLong(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '0s'
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    if (ms < 3600000) return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`
    return `${(ms / 3600000).toFixed(1)}h`
  }

  function shortModelName(model) {
    const raw = String(model || '').trim()
    if (!raw) return ''
    const parts = raw.split('/').filter(Boolean)
    return parts.at(-1) || raw
  }

  function pathBaseName(p) {
    const cleaned = String(p || '').replace(/[\\/]+$/, '')
    const parts = cleaned.split(/[\\/]/).filter(Boolean)
    return parts.at(-1) || cleaned || ''
  }

  function useHostTelemetry(refreshKey = 0) {
    const [data, setData] = useState(null)
    useEffect(() => {
      let alive = true
      const url = refreshKey > 0 ? `/powertools/telemetry?fresh=1&t=${refreshKey}` : '/powertools/telemetry'
      fetch(url, { headers: { 'x-dsh-powertools': '1' } })
        .then(res => (res && res.ok && typeof res.json === 'function' ? res.json() : null))
        .then(json => { if (alive && json?.ok && Array.isArray(json.sessions)) setData(json) })
        .catch(() => {})
      return () => { alive = false }
    }, [refreshKey])
    return data
  }

  function GlobalOverview({ sessions, workspaces, statuses, currentSessionId, liveUsage, liveStats, settings, onSelectSession, refreshKey = 0 }) {
    const [range, setRange] = useState('all')
    const [modelFilter, setModelFilter] = useState('all')
    const [wsFilter, setWsFilter] = useState('all')
    const [wsMetric, setWsMetric] = useState('tokens')
    const [sessionSort, setSessionSort] = useState('recent')
    const hostTelemetry = useHostTelemetry(refreshKey)

    const fmt = v => formatTokens(v, settings.tokenUnit)
    const archived = new Set(workspaces?.archivedSessionIds ?? [])
    const liveById = sessions?.byId ?? {}

    const wsBySession = new Map()
    const wsByPath = new Map()
    const wsOptionsMap = new Map()
    for (const ws of workspaces?.items ?? []) {
      const label = workspaceLabel(ws)
      const wsKey = ws.workspaceId || label
      const wsPath = String(ws.path || '').replace(/[\\/]+$/, '').toLowerCase()
      if (wsPath) wsByPath.set(wsPath, { key: wsKey, label })
      const ids = (ws.sessionIds ?? []).filter(id => liveById[id] && !liveById[id].blank && liveById[id].origin !== 'subagent')
      for (const id of ids) wsBySession.set(id, { key: wsKey, label })
      if (!wsOptionsMap.has(wsKey) && (ids.length > 0 || wsPath)) wsOptionsMap.set(wsKey, { key: wsKey, label })
    }

    const resolveWorkspace = (id, cwd) => {
      if (wsBySession.has(id)) return wsBySession.get(id)
      const norm = String(cwd || '').replace(/[\\/]+$/, '').toLowerCase()
      if (norm && wsByPath.has(norm)) return wsByPath.get(norm)
      const base = pathBaseName(cwd)
      if (base) return { key: `cwd:${norm || base}`, label: base }
      return { key: '__ungrouped__', label: '未分组' }
    }

    const hostById = new Map()
    for (const rec of hostTelemetry?.sessions ?? []) {
      if (rec?.id) hostById.set(rec.id, rec)
    }
    const mergedIds = new Set([...Object.keys(liveById), ...hostById.keys()])
    const mergedRecords = []
    for (const id of mergedIds) {
      const live = liveById[id]
      const host = hostById.get(id)
      const isSubagent = live?.origin === 'subagent'
      const isArchived = archived.has(id) || (!live && Boolean(host))
      const liveU = id === currentSessionId && liveUsage ? liveUsage : live?.projectionValues?.tokenUsage
      const liveR = usageReading(liveU)
      const liveIn = liveR?.input ?? 0
      const liveOut = liveR?.output ?? 0
      const liveCache = Math.max(0, liveU?.cacheReadTokens ?? 0)
      const hostIn = host?.inputTokens ?? 0
      const hostOut = host?.outputTokens ?? 0
      const hostCache = host?.cacheReadTokens ?? 0
      const inputTokens = Math.max(liveIn, hostIn)
      const outputTokens = Math.max(liveOut, hostOut)
      const cacheReadTokens = Math.max(liveCache, hostCache)
      const totalTokens = inputTokens + outputTokens

      const isCurrent = id === currentSessionId
      const statsSrc = isCurrent && liveStats ? liveStats : null
      const turns = Math.max(statsSrc?.turns ?? 0, host?.turns ?? 0)
      const steps = Math.max(statsSrc?.steps ?? 0, host?.steps ?? 0)
      const llmMs = Math.max(statsSrc?.llmMs ?? 0, host?.llmMs ?? 0)
      const toolMs = Math.max(statsSrc?.toolMs ?? 0, host?.toolMs ?? 0)
      const ttftMs = Math.max(statsSrc?.ttftMs ?? 0, host?.ttftMs ?? 0)
      const ttftSteps = Math.max(statsSrc?.ttftSteps ?? 0, host?.ttftSteps ?? 0)
      const decodeMs = Math.max(statsSrc?.decodeMs ?? 0, host?.decodeMs ?? 0)
      const decodeTokens = Math.max(statsSrc?.decodeTokens ?? 0, host?.decodeTokens ?? 0)
      const contextUsed = host?.contextUsed ?? 0
      const contextWindow = host?.contextWindow ?? 0
      const contextPct = contextWindow > 0 ? Math.min(100, Math.round((contextUsed / contextWindow) * 100)) : null
      const blank = Boolean((live?.blank ?? host?.blank) && totalTokens === 0 && steps === 0 && turns === 0)
      if (blank) continue

      const ws = resolveWorkspace(id, live?.cwd || host?.cwd)
      if (ws.key !== '__ungrouped__' && !wsOptionsMap.has(ws.key)) wsOptionsMap.set(ws.key, ws)
      const modelRaw = host?.model || ''
      const modelLabel = shortModelName(modelRaw)
      const updatedAt = Math.max(Number(live?.updatedAt ?? 0), Number(live?.createdAt ?? 0), Number(host?.updatedAt ?? 0))
      mergedRecords.push({
        id,
        title: live?.title || host?.title || '未命名会话',
        ws,
        modelKey: modelLabel || '',
        modelRaw,
        isSubagent,
        isArchived,
        canOpen: Boolean(live && !archived.has(id) && !isSubagent),
        running: Boolean(statuses?.get?.(id)?.running || live?.running),
        pending: Boolean(statuses?.get?.(id)?.pendingInteraction),
        unread: Boolean(statuses?.get?.(id)?.completionUnread),
        updatedAt,
        turns,
        steps,
        llmMs,
        toolMs,
        ttftMs,
        ttftSteps,
        decodeMs,
        decodeTokens,
        speed: decodeMs > 0 && decodeTokens > 0 ? decodeTokens / (decodeMs / 1000) : null,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        totalTokens,
        contextUsed,
        contextWindow,
        contextPct,
      })
    }

    const modelOptionMap = new Map()
    for (const r of mergedRecords) {
      if (r.modelKey && !modelOptionMap.has(r.modelKey)) modelOptionMap.set(r.modelKey, r.modelKey)
    }
    const modelOptions = [...modelOptionMap.keys()].sort((a, b) => a.localeCompare(b))
    const wsOptions = [...wsOptionsMap.values()]

    const now = Date.now()
    const cutoff = range === 'today' ? now - 86400000 : range === '7d' ? now - 7 * 86400000 : range === '30d' ? now - 30 * 86400000 : 0
    const scopedAll = mergedRecords.filter(r => {
      if (wsFilter !== 'all' && r.ws.key !== wsFilter) return false
      if (modelFilter !== 'all' && r.modelKey !== modelFilter) return false
      if (cutoff > 0 && r.updatedAt > 0 && r.updatedAt < cutoff) return false
      return true
    })

    const primaryRecords = scopedAll.filter(r => !r.isSubagent)
    const activeRecords = primaryRecords.filter(r => !r.isArchived)
    const archivedInScope = primaryRecords.filter(r => r.isArchived).length
    const runningCount = activeRecords.filter(r => r.running).length
    const pendingCount = activeRecords.filter(r => r.pending).length
    const unreadCount = activeRecords.filter(r => r.unread).length

    let totalTurns = 0, totalSteps = 0, totalIn = 0, totalOut = 0, totalCache = 0
    let totalLlmMs = 0, totalToolMs = 0, totalDecodeMs = 0, totalDecodeTok = 0, totalTtftMs = 0, totalTtftSteps = 0
    for (const r of scopedAll) {
      totalTurns += r.turns
      totalSteps += r.steps
      totalIn += r.inputTokens
      totalOut += r.outputTokens
      totalCache += r.cacheReadTokens
      totalLlmMs += r.llmMs
      totalToolMs += r.toolMs
      totalDecodeMs += r.decodeMs
      totalDecodeTok += r.decodeTokens
      totalTtftMs += r.ttftMs
      totalTtftSteps += r.ttftSteps
    }
    if (wsFilter === 'all' && modelFilter === 'all' && liveUsage && (!currentSessionId || !liveById[currentSessionId])) {
      const r = usageReading(liveUsage)
      if (r) { totalIn += r.input; totalOut += r.output; totalCache += Math.max(0, liveUsage.cacheReadTokens ?? 0) }
    }
    const grandTotal = totalIn + totalOut
    const globalCachePct = totalIn > 0 ? (totalCache / totalIn) * 100 : null
    const avgDecodeSpeed = totalDecodeMs > 0 && totalDecodeTok > 0 ? totalDecodeTok / (totalDecodeMs / 1000) : speedReading(liveStats)
    const avgTtftMs = totalTtftSteps > 0 ? totalTtftMs / totalTtftSteps : null
    const totalDurationMs = totalLlmMs + totalToolMs

    const chrono = [...primaryRecords].sort((a, b) => a.updatedAt - b.updatedAt).slice(-16)
    const stepSeries = chrono.length >= 2 ? chrono.map(r => r.steps || 1) : [0, totalSteps || activeRecords.length]
    const tokSeries = chrono.length >= 2 ? chrono.map(r => r.totalTokens) : [0, grandTotal]
    const speedPts = chrono.filter(r => r.speed != null).map(r => r.speed)
    const speedSeries = speedPts.length >= 2 ? speedPts : [0, avgDecodeSpeed ?? 0]

    const modelStatsMap = new Map()
    for (const r of scopedAll) {
      if (!r.modelKey) continue
      if (!modelStatsMap.has(r.modelKey)) {
        modelStatsMap.set(r.modelKey, {
          id: r.modelKey, label: r.modelKey, sessions: 0, steps: 0, turns: 0,
          input: 0, output: 0, cache: 0, tokens: 0, decodeMs: 0, decodeTokens: 0, llmMs: 0,
        })
      }
      const m = modelStatsMap.get(r.modelKey)
      if (!r.isSubagent) m.sessions += 1
      m.steps += r.steps; m.turns += r.turns
      m.input += r.inputTokens; m.output += r.outputTokens; m.cache += r.cacheReadTokens; m.tokens += r.totalTokens
      m.decodeMs += r.decodeMs; m.decodeTokens += r.decodeTokens; m.llmMs += r.llmMs
    }
    const modelStats = [...modelStatsMap.values()].sort((a, b) => b.tokens - a.tokens || b.steps - a.steps)
    const maxModelTokens = Math.max(1, ...modelStats.map(m => m.tokens || m.steps))

    const wsStatsMap = new Map()
    for (const r of primaryRecords) {
      const ws = r.ws
      if (!wsStatsMap.has(ws.key)) {
        wsStatsMap.set(ws.key, {
          id: ws.key,
          filterKey: ws.key === '__ungrouped__' ? null : ws.key,
          label: ws.label,
          sessions: 0,
          steps: 0,
          tokens: 0,
          durationMs: 0,
        })
      }
      const rec = wsStatsMap.get(ws.key)
      rec.sessions += 1
      rec.steps += r.steps
      rec.tokens += r.totalTokens
      rec.durationMs += r.llmMs + r.toolMs
    }
    const wsStats = [...wsStatsMap.values()].sort((a, b) => b.tokens - a.tokens || b.sessions - a.sessions)

    const hasModels = modelStats.length > 0
    const leftDonutItems = hasModels
      ? modelStats.slice(0, 5).map(m => ({ id: m.id, filterKey: m.id, label: m.label, value: m.tokens || m.steps, display: m.tokens > 0 ? fmt(m.tokens) : `${m.steps} 次` }))
      : wsStats.filter(w => w.tokens > 0).slice(0, 5).map(w => ({ id: w.id, filterKey: w.filterKey, label: w.label, value: w.tokens, display: fmt(w.tokens) }))

    const wsMetricKey = wsMetric === 'duration' && totalDurationMs > 0 ? 'duration' : wsMetric === 'sessions' ? 'sessions' : 'tokens'
    const rightDonutSorted = [...wsStats].sort((a, b) => (wsMetricKey === 'duration' ? b.durationMs - a.durationMs : wsMetricKey === 'sessions' ? b.sessions - a.sessions : b.tokens - a.tokens))
    const rightDonutItems = rightDonutSorted
      .filter(w => (wsMetricKey === 'duration' ? w.durationMs > 0 : wsMetricKey === 'sessions' ? w.sessions > 0 : w.tokens > 0))
      .slice(0, 5)
      .map(w => ({
        id: w.id,
        filterKey: w.filterKey,
        label: w.label,
        value: wsMetricKey === 'duration' ? w.durationMs : wsMetricKey === 'sessions' ? w.sessions : w.tokens,
        display: wsMetricKey === 'duration' ? formatDurationLong(w.durationMs) : wsMetricKey === 'sessions' ? `${w.sessions}` : fmt(w.tokens),
      }))

    const listCandidates = [...primaryRecords].filter(r => r.canOpen || r.totalTokens > 0 || r.steps > 0)
    listCandidates.sort((a, b) => {
      if (sessionSort === 'tokens') return b.totalTokens - a.totalTokens || b.updatedAt - a.updatedAt
      if (sessionSort === 'context') return (b.contextPct ?? -1) - (a.contextPct ?? -1) || b.totalTokens - a.totalTokens
      const pa = (a.pending ? 3 : a.running ? 2 : a.unread ? 1 : 0)
      const pb = (b.pending ? 3 : b.running ? 2 : b.unread ? 1 : 0)
      if (pa !== pb) return pb - pa
      return b.updatedAt - a.updatedAt
    })
    const visibleSessions = listCandidates.slice(0, 8)

    const toggleWorkspaceFilter = key => setWsFilter(prev => (prev === key ? 'all' : key))
    const toggleModelFilter = key => setModelFilter(prev => (prev === key ? 'all' : key))
    const hasFilter = range !== 'all' || modelFilter !== 'all' || wsFilter !== 'all'

    const metricCard = (title, value, sub, iconNode, series) => h('section', { className: 'pt-card pt-metric' },
      h('div', { className: 'pt-metric-label' },
        h('span', { className: 'pt-muted' }, title),
        h('span', { className: 'pt-metric-icon', 'aria-hidden': true }, iconNode)),
      h('div', { className: 'pt-value' }, value),
      h('div', { className: 'pt-muted pt-metric-sub' }, sub),
      h(MetricMiniSpark, { values: series }))

    const summaryText = totalSteps > 0
      ? `${totalTurns} 轮对话 · ${fmt(totalSteps)} 次请求${modelOptions.length ? ` · ${modelOptions.length} 个模型` : ''}`
      : `共 ${activeRecords.length} 个活跃会话 · ${wsStats.length || wsOptions.length} 个工作区`

    return h('div', { className: 'pt-dashboard pt-view-in', 'data-testid': 'agy-global-overview' },
      h('div', { className: 'pt-filter-bar', 'data-testid': 'agy-overview-filters' },
        valueSelect('时间范围', range, [['all', '全部时间'], ['today', '今天'], ['7d', '近 7 天'], ['30d', '近 30 天']], setRange, 'pt-field pt-filter-pill'),
        modelOptions.length > 0 && valueSelect('模型筛选', modelFilter, [['all', '全部模型'], ...modelOptions.map(m => [m, m])], setModelFilter, 'pt-field pt-filter-pill'),
        wsOptions.length > 0 && valueSelect('工作区筛选', wsFilter, [['all', '全部工作区'], ...wsOptions.map(w => [w.key, w.label])], setWsFilter, 'pt-field pt-filter-pill'),
        hasFilter && button('清除筛选', () => { setRange('all'); setModelFilter('all'); setWsFilter('all') }, { className: 'pt-filter-chip-action' }),
        h('span', { className: 'pt-muted pt-filter-summary' }, summaryText)),
      h('div', { className: 'pt-metrics' },
        metricCard(
          totalSteps > 0 ? '请求次数' : '活跃会话',
          totalSteps > 0 ? fmt(totalSteps) : String(activeRecords.length),
          h('span', { className: 'pt-metric-stack' },
            totalSteps > 0 && h('span', null, `${totalTurns} 轮对话 · ${activeRecords.length} 活跃 / ${archivedInScope} 归档`),
            h('span', { className: 'pt-metric-counts' },
              runningCount > 0 && h('span', { className: 'pt-kpi-chip', 'data-tone': 'running' }, h('i'), `${runningCount} 运行中`),
              pendingCount > 0 && h('span', { className: 'pt-kpi-chip', 'data-tone': 'warn' }, h('i'), `${pendingCount} 待处理`),
              unreadCount > 0 && h('span', { className: 'pt-kpi-chip', 'data-tone': 'ok' }, h('i'), `${unreadCount} 未读`),
              totalSteps === 0 && h('span', { className: 'pt-kpi-chip' }, `${archivedInScope} 已归档`))),
          h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' },
            h('polyline', { points: '22 12 18 12 15 21 9 3 6 12 2 12' })),
          stepSeries),
        metricCard(
          '累计 Token',
          grandTotal > 0 ? fmt(grandTotal) : '—',
          grandTotal > 0
            ? h('span', { className: 'pt-metric-stack' },
                h('span', null, `${fmt(totalIn)} 输入 / ${fmt(totalOut)} 输出`),
                globalCachePct != null && h('span', null, '缓存命中 ', h('strong', { className: 'pt-kpi-hit' }, `${globalCachePct.toFixed(1)}%`), totalCache > 0 ? ` (${fmt(totalCache)})` : ''))
            : '暂无累计用量记录',
          h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' },
            h('polygon', { points: '12 2 2 7 12 12 22 7 12 2' }),
            h('polyline', { points: '2 17 12 22 22 17' }),
            h('polyline', { points: '2 12 12 17 22 12' })),
          tokSeries),
        metricCard(
          '生成效率与耗时',
          avgDecodeSpeed != null ? `${avgDecodeSpeed.toFixed(1)} tok/s` : (totalDurationMs > 0 ? formatDurationLong(totalDurationMs) : `${wsOptions.length} 工作区`),
          h('span', { className: 'pt-metric-stack' },
            avgTtftMs != null
              ? h('span', null, `平均首字 ${duration(avgTtftMs)}`)
              : h('span', null, `${wsOptions.length} 个工作区 · ${activeRecords.length} 活跃会话`),
            totalDurationMs > 0 && h('span', null, `模型 ${formatDurationLong(totalLlmMs)} / 工具 ${formatDurationLong(totalToolMs)}`)),
          h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' },
            h('path', { d: 'M4.8 16.5a8.5 8.5 0 1 1 14.4 0' }), h('line', { x1: 12, y1: 13.5, x2: 16, y2: 8.5 })),
          speedSeries)),
      hasModels && h('section', { className: 'pt-card', 'data-testid': 'agy-model-performance' },
        h('div', { className: 'pt-card-head' },
          h('div', { className: 'pt-card-title-group' },
            h('h2', null, '模型性能与用量'),
            h('span', { className: 'pt-muted' }, '点击模型可联动筛选')),
          h('span', { className: 'pt-muted' }, `${modelStats.length} 个模型`)),
        h('div', { className: 'pt-model-list' },
          modelStats.slice(0, 6).map((m, idx) => {
            const pct = Math.max(2, Math.round(((m.tokens || m.steps) / maxModelTokens) * 100))
            const speed = m.decodeMs > 0 && m.decodeTokens > 0 ? m.decodeTokens / (m.decodeMs / 1000) : null
            const cachePct = m.input > 0 ? (m.cache / m.input) * 100 : null
            const color = CHART_COLORS[idx % CHART_COLORS.length]
            return h('button', {
              key: m.id,
              type: 'button',
              className: 'pt-model-perf-row',
              'data-selected': modelFilter === m.id ? 'true' : undefined,
              onClick: () => toggleModelFilter(m.id),
            },
              h('div', { className: 'pt-model-perf-top' },
                h('span', { className: 'pt-distribution-model' },
                  h('span', { className: 'pt-donut-dot', style: { background: color } }),
                  h('span', { className: 'pt-label', title: m.label }, m.label)),
                h('span', { className: 'pt-model-perf-metrics' },
                  speed != null && h('span', { className: 'pt-model-pill pt-model-pill-speed' }, `${speed.toFixed(1)} tok/s`),
                  m.steps > 0 && h('span', { className: 'pt-muted' }, `${fmt(m.steps)} 请求`),
                  cachePct != null && h('span', { className: 'pt-kpi-hit' }, `缓存 ${cachePct.toFixed(0)}%`),
                  h('strong', { className: 'pt-model-tok' }, m.tokens > 0 ? fmt(m.tokens) : `${m.sessions} 会话`))),
              h('div', { className: 'pt-model-bar-track', 'aria-hidden': true },
                h('div', { className: 'pt-model-bar-fill', style: { width: `${pct}%`, background: color } })))
          }))),
      h('div', { className: 'pt-grid2', 'data-testid': 'agy-distribution-donuts' },
        h(DonutCard, {
          title: hasModels ? '模型 Token 分布' : '工作区 Token 分布',
          totalText: grandTotal > 0 ? fmt(grandTotal) : '0',
          unitText: 'Token',
          items: leftDonutItems,
          emptyText: '暂无 Token 分布数据',
          onPick: hasModels ? toggleModelFilter : toggleWorkspaceFilter,
          activeId: hasModels ? (modelFilter !== 'all' ? modelFilter : null) : (wsFilter !== 'all' ? wsFilter : null),
        }),
        h('section', { className: 'pt-card' },
          h('div', { className: 'pt-card-head' },
            h('h2', null, '工作区分布'),
            h('div', { className: 'pt-tabs pt-seg-mini', role: 'tablist', 'aria-label': '工作区维度' },
              button('Token', () => setWsMetric('tokens'), { className: 'pt-tab', role: 'tab', 'aria-selected': wsMetricKey === 'tokens', 'aria-current': wsMetricKey === 'tokens' ? 'page' : undefined }),
              totalDurationMs > 0 && button('耗时', () => setWsMetric('duration'), { className: 'pt-tab', role: 'tab', 'aria-selected': wsMetricKey === 'duration', 'aria-current': wsMetricKey === 'duration' ? 'page' : undefined }),
              button('会话', () => setWsMetric('sessions'), { className: 'pt-tab', role: 'tab', 'aria-selected': wsMetricKey === 'sessions', 'aria-current': wsMetricKey === 'sessions' ? 'page' : undefined }))),
          h(DonutBody, {
            totalText: wsMetricKey === 'duration' ? formatDurationLong(totalDurationMs) : wsMetricKey === 'sessions' ? String(primaryRecords.length) : (grandTotal > 0 ? fmt(grandTotal) : '0'),
            unitText: wsMetricKey === 'duration' ? '总耗时' : wsMetricKey === 'sessions' ? '会话' : 'Token',
            title: '工作区分布',
            items: rightDonutItems,
            emptyText: '暂无工作区分布数据',
            onPick: toggleWorkspaceFilter,
            activeId: wsFilter !== 'all' ? wsFilter : null,
          }))),
      h('section', { className: 'pt-card', 'data-testid': 'agy-session-insights' },
        h('div', { className: 'pt-card-head' },
          h('div', { className: 'pt-card-title-group' },
            h('h2', null, '会话监控与排行'),
            h('span', { className: 'pt-muted' }, '点击活跃会话可快速跳转')),
          h('div', { className: 'pt-tabs pt-seg-mini', role: 'tablist', 'aria-label': '会话排序' },
            button('最近活跃', () => setSessionSort('recent'), { className: 'pt-tab', role: 'tab', 'aria-selected': sessionSort === 'recent', 'aria-current': sessionSort === 'recent' ? 'page' : undefined }),
            button('Token 最高', () => setSessionSort('tokens'), { className: 'pt-tab', role: 'tab', 'aria-selected': sessionSort === 'tokens', 'aria-current': sessionSort === 'tokens' ? 'page' : undefined }),
            button('上下文水位', () => setSessionSort('context'), { className: 'pt-tab', role: 'tab', 'aria-selected': sessionSort === 'context', 'aria-current': sessionSort === 'context' ? 'page' : undefined }))),
        visibleSessions.length > 0
          ? h('div', { className: 'pt-recent-list' },
              visibleSessions.map(s => {
                const isCurrent = s.id === currentSessionId
                const timeText = relativeTime(s.updatedAt)
                const ctxTone = s.contextPct != null ? (s.contextPct >= 95 ? 'error' : s.contextPct >= 80 ? 'warn' : 'ok') : undefined
                return h('button', {
                  key: s.id,
                  type: 'button',
                  className: 'pt-recent-row',
                  disabled: !s.canOpen,
                  'data-current': isCurrent ? 'true' : undefined,
                  'data-archived': s.isArchived ? 'true' : undefined,
                  onClick: () => { if (s.canOpen) onSelectSession?.(s.id) },
                },
                  h('i', { className: 'pt-status-dot', 'data-state': s.pending ? 'warn' : s.running ? 'running' : s.unread ? 'unread' : 'idle' }),
                  h('span', { className: 'pt-recent-title', title: s.title }, s.title),
                  s.modelKey && h('span', { className: 'pt-recent-tag pt-recent-model', title: s.modelRaw || s.modelKey }, s.modelKey),
                  s.ws.key !== '__ungrouped__' && h('span', { className: 'pt-recent-tag' }, s.ws.label),
                  s.contextPct != null && h('span', { className: 'pt-ctx-pill', 'data-tone': ctxTone, title: `上下文 ${fmt(s.contextUsed)} / ${fmt(s.contextWindow)}` }, `${s.contextPct}%`),
                  s.totalTokens > 0 && h('span', { className: 'pt-recent-tok' }, fmt(s.totalTokens)),
                  s.pending
                    ? h('span', { className: 'pt-badge', 'data-tone': 'warn' }, '待处理')
                    : s.running
                      ? h('span', { className: 'pt-badge', 'data-tone': 'running' }, '运行中')
                      : s.unread
                        ? h('span', { className: 'pt-badge', 'data-tone': 'ok' }, '未读')
                        : s.isArchived
                          ? h('span', { className: 'pt-badge', 'data-tone': 'muted' }, '已归档')
                          : (timeText && h('span', { className: 'pt-recent-time' }, timeText)))
              }))
          : h('div', { className: 'pt-empty' }, '暂无匹配会话，调整筛选条件或开始新对话后将在此展示')))
  }

  function ResetConfirmModal({ open, onCancel, onConfirm }) {
    const cancelRef = useRef(null)
    const confirmRef = useRef(null)
    const restoreRef = useRef(null)
    useEffect(() => {
      if (!open) return
      restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      cancelRef.current?.focus()
      const onKey = event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onCancel()
        } else if (event.key === 'Tab') {
          const focusables = [cancelRef.current, confirmRef.current].filter(Boolean)
          if (focusables.length < 2) return
          const first = focusables[0], last = focusables[focusables.length - 1]
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
        }
      }
      window.addEventListener('keydown', onKey, true)
      return () => {
        window.removeEventListener('keydown', onKey, true)
        if (restoreRef.current && document.contains(restoreRef.current)) restoreRef.current.focus()
      }
    }, [open, onCancel])
    if (!open) return null
    return createPortal(
      h('div', { className: 'pt-modal-backdrop', onMouseDown: event => { if (event.target === event.currentTarget) onCancel() } },
        h('section', { className: 'pt-modal-card', role: 'alertdialog', 'aria-modal': true, 'aria-labelledby': 'pt-reset-title', 'aria-describedby': 'pt-reset-description' },
          h('div', { className: 'pt-modal-head' },
            h('span', { className: 'pt-metric-icon pt-modal-icon', 'aria-hidden': true }, h(RefreshSvg, { size: 15 })),
            h('h2', { id: 'pt-reset-title' }, '恢复全部默认设置？')),
          h('p', { id: 'pt-reset-description', className: 'pt-muted' }, '所有 Powertools 开关和外观选项将恢复默认值。此操作不会删除会话或其他 DSH 数据。'),
          h('div', { className: 'pt-modal-actions' },
            button('取消', onCancel, { ref: cancelRef, className: 'pt-pill-btn' }),
            button('恢复默认', onConfirm, { ref: confirmRef, className: 'pt-pill-btn pt-primary-button' })))),
      document.body)
  }

  function AboutSection({ onRequestReset }) {
    return h('section', { className: 'pt-settings-section', 'data-testid': 'agy-settings-about' },
      h('div', { className: 'pt-section-head' },
        h('h2', { className: 'pt-section-title' }, '关于')),
      h('div', { className: 'pt-card pt-about-card' },
        h('div', { className: 'pt-setting' },
          h('div', { className: 'pt-setting-main' },
            h('div', { className: 'pt-about-lead' },
              h('span', { className: 'pt-metric-icon', 'aria-hidden': true }, h(Icon, { width: 15, height: 15 })),
              h('div', { className: 'pt-setting-copy' },
                h('div', { className: 'pt-about-head' },
                  h('span', { className: 'pt-label' }, 'DSH Powertools'),
                  h('a', { href: 'https://github.com/que2333/dsh-agent-features', target: '_blank', rel: 'noreferrer', className: 'pt-about-link', 'data-pt-tooltip': '打开 GitHub 仓库', 'aria-label': '打开 GitHub 仓库' }, h(OpenExternalSvg, { size: 12 })),
                  h('span', { className: 'pt-about-ver' }, `v${VERSION}`)),
                h('div', { className: 'pt-setting-description' }, 'DSH 外观、侧栏、遥测统计与会话增强套件。'))),
            h('div', { className: 'pt-setting-control' },
              button('恢复默认', onRequestReset, { className: 'pt-about-btn' }))))))
  }

  function SettingsBody({ settings, update, error, page, setPage, query, setQuery, onRequestReset, idPrefix = 'powertools-settings', compact = false }) {
    const tabRefs = useRef([])
    const panelRef = useRef(null)
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matches = definitions.filter(item => !normalizedQuery ? item[0] === page : item.slice(1).join(' ').toLocaleLowerCase().includes(normalizedQuery))
    const groups = [...new Set(matches.map(item => `${item[0]}\u0000${item[1]}`))]
    const activateCategory = id => { setPage(id); setQuery(''); if (panelRef.current) panelRef.current.scrollTop = 0 }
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
    const searchInput = h('div', { className: 'pt-search pt-settings-search' },
      h(SearchIcon, { 'aria-hidden': true }),
      field('搜索设置', query, setQuery, { placeholder: '搜索设置…', type: 'search', onKeyDown: event => { if (event.key === 'Escape' && query) { event.stopPropagation(); setQuery('') } } }),
      query && button(h(CloseSvg, { size: 11 }), () => setQuery(''), { className: 'pt-settings-search-clear', 'aria-label': '清除搜索' }))
    const showAbout = !normalizedQuery && page === 'general'
    return h('div', { className: `pt-settings${compact ? ' pt-settings-compact' : ''}` },
      h('div', { className: `pt-settings-nav${compact ? ' pt-settings-nav-compact' : ''}`, 'data-testid': compact ? 'agy-qp-settings-nav' : 'agy-settings-nav' },
        h('nav', { className: 'pt-tabs pt-settings-tabs', role: 'tablist', 'aria-label': '设置分类', 'data-testid': compact ? 'agy-qp-settings-categories' : 'agy-settings-categories' },
          categories.map(([id, label], index) => button(label, () => activateCategory(id), {
            key: id,
            ref: node => { tabRefs.current[index] = node },
            id: `${idPrefix}-${id}`,
            className: 'pt-tab',
            role: 'tab',
            tabIndex: page === id ? 0 : -1,
            'aria-selected': page === id,
            'aria-current': page === id ? 'page' : undefined,
            'aria-controls': `${idPrefix}-panel`,
            'data-testid': compact ? `agy-qp-settings-cat-${id}` : `agy-settings-cat-${id}`,
            onKeyDown: event => navigateTabs(event, index),
          }))),
        searchInput),
      error && h('div', { className: 'pt-error', role: 'alert' }, error),
      h('div', { ref: panelRef, className: `pt-settings-panel pt-view-in${compact ? ' pt-settings-panel-compact' : ''}`, id: `${idPrefix}-panel`, role: 'tabpanel', 'aria-labelledby': `${idPrefix}-${page}`, 'data-testid': compact ? 'agy-qp-settings-panel' : 'agy-settings-panel' },
        normalizedQuery && h('div', { className: 'pt-search-summary' },
          h('span', { className: 'pt-muted' }, matches.length ? `找到 ${matches.length} 项匹配设置` : '未找到匹配的设置项'),
          button('清除搜索', () => setQuery(''), { className: 'pt-filter-chip-action' })),
        groups.length ? groups.map(group => {
          const [category, section] = group.split('\u0000')
          const bare = !normalizedQuery && category === 'general'
          const items = matches.filter(item => item[0] === category && item[1] === section)
          const enabledCount = items.filter(item => {
            const k = item[2]
            if (typeof DEFAULTS[k] === 'boolean') return Boolean(settings[k])
            if (k === 'font') return Boolean(settings.customFont || settings.customFontWeight)
            return true
          }).length
          return h('section', { className: `pt-settings-section${bare ? ' pt-settings-section-bare' : ''}`, key: group },
            !bare && h('div', { className: 'pt-section-head' },
              h('h2', { className: 'pt-section-title' }, section),
              h('span', { className: 'pt-section-pill' }, `${enabledCount}/${items.length} 项`)),
            h('div', { className: 'pt-card', 'data-section': section },
              items.map(item => h(SettingRow, { key: item[2], item, settings, update }))))
        }) : h('div', { className: 'pt-card pt-empty', role: 'status' }, '未找到匹配的设置项'),
        showAbout
          ? h(AboutSection, { onRequestReset })
          : h('footer', { className: 'pt-footer' }, button('恢复默认', onRequestReset, { className: 'pt-pill-btn' }))))
  }

  function SettingsPanel(props) {
    const settings = useSettings()
    const [topTab, setTopTab] = useState('overview')
    const [page, setPage] = useState('general'), [query, setQuery] = useState(''), [error, setError] = useState(''), [confirmReset, setConfirmReset] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [tick, setTick] = useState(0)
    const sessions = typeof props.useSessions === 'function' ? props.useSessions(s => s) : context?.sessions?.list?.getSnapshot?.()
    const workspaces = typeof props.useWorkspaces === 'function' ? props.useWorkspaces(s => s) : context?.workspaces?.list?.getSnapshot?.()
    const statuses = typeof props.useSessionStatus === 'function' ? props.useSessionStatus(s => s) : null
    useEffect(() => {
      changePage = next => {
        if (next === 'overview') { setTopTab('overview'); return }
        setTopTab('settings')
        setPage(categories.some(([id]) => id === next) ? next : 'general')
      }
      return () => { changePage = () => {} }
    }, [])
    const doRefresh = () => {
      setRefreshing(true)
      setTick(n => n + 1)
      setTimeout(() => setRefreshing(false), 380)
    }
    const update = patch => { try { store.update(patch); setError('') } catch { setError('设置未保存：客户端本地存储不可用，请检查存储空间后重试。') } }
    return h('div', { className: 'pt-panel pt-page', 'data-testid': 'powertools-settings' },
      h('header', { className: 'pt-header-wrap pt-heading' },
        h('div', { className: 'pt-header' },
          h('h1', null, h('span', { className: 'pt-heading-icon', 'aria-hidden': true }, h(Icon)), 'Powertools'),
          h('div', { className: 'pt-toolbar' },
            h('nav', { className: 'pt-tabs', role: 'tablist', 'aria-label': 'Powertools 视图' },
              button('概览', () => setTopTab('overview'), { className: 'pt-tab', role: 'tab', 'aria-selected': topTab === 'overview', 'aria-current': topTab === 'overview' ? 'page' : undefined }),
              button('设置', () => setTopTab('settings'), { className: 'pt-tab', role: 'tab', 'aria-selected': topTab === 'settings', 'aria-current': topTab === 'settings' ? 'page' : undefined })),
            button(h(RefreshSvg, { spinning: refreshing }), doRefresh, { className: 'pt-qp-open', 'data-pt-tooltip': '刷新数据', 'data-pt-tooltip-pos': 'bottom', 'aria-label': '刷新数据', 'data-testid': 'agy-overview-refresh' })))),
      topTab === 'overview'
        ? h('div', { className: 'pt-content' },
            h('div', { className: 'pt-body' },
              h(GlobalOverview, {
                sessions, workspaces, statuses, settings, refreshKey: tick,
                onSelectSession: id => { context?.uiWorkspace?.openSession?.(id) },
              })))
        : h(SettingsBody, { settings, update, error, page, setPage, query, setQuery, onRequestReset: () => setConfirmReset(true) }),
      h(ResetConfirmModal, {
        open: confirmReset,
        onCancel: () => setConfirmReset(false),
        onConfirm: () => { update(DEFAULTS); setConfirmReset(false); setPage('general') },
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
        const maxRight = cardRect && cardRect.width >= w ? cardRect.right : vw - 12
        const minLeft = cardRect && cardRect.width >= w ? cardRect.left : 12
        const left = Math.max(minLeft, Math.min(rect.left, maxRight - w))
        const bottom = Math.max(12, vh - anchorTop + 10)
        setPos({ bottom, left })
      }
      place()
      const outside = event => {
        if (popRef.current?.contains(event.target) || anchorRef.current?.contains(event.target)) return
        onClose()
      }
      const escape = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); anchorRef.current?.focus() } }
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
          ['messages', '消息', Math.round(bMsg * scale), '#3b82f6'],
          ['system', '系统提示', Math.round(bSys * scale), '#ea580c'],
          ['tools', '系统工具', Math.round(bTools * scale), '#10b981'],
        ]
        for (const [key, label, value, color] of entries) {
          if (value > 0) cats.push({ key, label, tokens: value, percent: total > 0 ? (value / total) * 100 : 0, color })
        }
      } else if (used > 0) {
        cats.push({ key: 'used', label: '已使用上下文', tokens: used, percent: total > 0 ? (used / total) * 100 : 0, color: '#3b82f6' })
      }
      cats.push({ key: 'free', label: '剩余空间', tokens: freeTokens, percent: total > 0 ? (freeTokens / total) * 100 : 0, color: 'var(--secondary)' })
    }
    const cacheRead = Math.max(0, usage?.cacheReadTokens ?? 0)
    const freshInput = Math.max(0, (usage?.uncachedInputTokens ?? 0) + (usage?.cacheWriteTokens ?? 0))
    const inputTotal = cacheRead + freshInput
    const cachePct = inputTotal > 0 ? Math.min(100, Math.max(0, (cacheRead / inputTotal) * 100)) : null
    const freshPct = cachePct == null ? null : Math.max(0, 100 - cachePct)
    const ctxTone = reading ? (reading.percent >= 95 ? 'error' : reading.percent >= 80 ? 'warn' : 'ok') : undefined
    return h('div', { className: 'pt-ctx-body', 'data-testid': 'agy-context-breakdown' },
      h('div', { className: 'pt-pop-head' },
        h('span', { className: 'pt-pop-title-group' },
          h('span', { className: 'pt-pop-icon', 'aria-hidden': true }, h(ContextRingSvg, { percent: reading?.percent ?? 0, size: 13 })),
          h('span', { className: 'pt-pop-title' }, '上下文窗口')),
        reading && h('span', { className: 'pt-ctx-pill', 'data-tone': ctxTone }, `${reading.percent}%`)),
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
          h('span', { className: 'pt-ctx-pct' }, `${c.percent.toFixed(1)}%`)))),
      inputTotal > 0 && h('div', { className: 'pt-ctx-cache' },
        h('div', { className: 'pt-cache-bar' },
          cachePct > 0 && h('span', { style: { width: `${cachePct}%`, background: '#2563eb' } }),
          freshPct > 0 && h('span', { style: { width: `${freshPct}%`, background: '#ea580c' } })),
        h('div', { className: 'pt-ctx-row' },
          h('span', { className: 'pt-ctx-dot', style: { background: '#2563eb' } }),
          h('span', { className: 'pt-ctx-label' }, '缓存复用上下文'),
          h('span', { className: 'pt-ctx-tok' }, fmt(cacheRead)),
          h('span', { className: 'pt-ctx-pct' }, `${cachePct.toFixed(1)}%`)),
        h('div', { className: 'pt-ctx-row' },
          h('span', { className: 'pt-ctx-dot', style: { background: '#ea580c' } }),
          h('span', { className: 'pt-ctx-label' }, '本步新增输入'),
          h('span', { className: 'pt-ctx-tok' }, fmt(freshInput)),
          h('span', { className: 'pt-ctx-pct' }, `${freshPct.toFixed(1)}%`))),
      settings.subagentTelemetry && subagents?.length > 0 && h('div', { className: 'pt-ctx-subagents' },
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
    const shortModel = active?.model ? shortModelName(String(active.model).replace(/\s*\([^)]*\)\s*/g, '')).slice(0, 22) : ''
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
          h('stop', { offset: '0%', stopColor: 'var(--primary)', stopOpacity: '0.2' }),
          h('stop', { offset: '100%', stopColor: 'var(--primary)', stopOpacity: '0' }))),
        avgY != null && h('line', { x1: padX, y1: avgY.toFixed(1), x2: w - padX, y2: avgY.toFixed(1), stroke: 'var(--muted-foreground)', strokeWidth: 1, strokeDasharray: '3 3', opacity: 0.45 }),
        h('path', { d: areaPath, fill: `url(#${gradId})` }),
        h('path', { d: linePath, fill: 'none', stroke: 'var(--primary)', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        hoverIdx == null && h(React.Fragment, null,
          h('circle', { cx: coords.at(-1).x.toFixed(1), cy: coords.at(-1).y.toFixed(1), r: 4.5, fill: 'var(--primary)', opacity: 0.2 }),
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
      h('div', { className: 'pt-pop-head' },
        h('span', { className: 'pt-pop-title-group' },
          h('span', { className: 'pt-pop-icon', 'aria-hidden': true }, h(SpeedDialSvg, { tps: avgSpeed, size: 13 })),
          h('span', { className: 'pt-pop-title' }, '会话统计')),
        stats && h('span', { className: 'pt-section-pill' }, `${stats.turns} 轮 · ${stats.steps} 步`)),
      h('div', { className: 'pt-pop-kpi-strip' },
        h('div', { className: 'pt-pop-kpi' },
          h('span', null, '累计 Token'),
          h('strong', null, totalTokens == null ? '—' : fmt(totalTokens))),
        h('div', { className: 'pt-pop-kpi' },
          h('span', null, '平均速度'),
          h('strong', null, avgSpeed == null ? '—' : `${avgSpeed.toFixed(1)} tok/s`))),
      row('轮次 / 步数', stats ? `${stats.turns} / ${stats.steps}` : '—', 'turns'),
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
        stepTelemetry?.toolCount > 0 && row('工具调用', String(stepTelemetry.toolCount), 'tools')),
      h('div', { className: 'pt-pop-sep' }),
      row('模型用时', duration(stats?.llmMs), 'llm'),
      row('工具用时', duration(stats?.toolMs), 'tool'),
      row('首 Token 延迟', stats?.ttftSteps > 0 ? duration(stats.ttftMs / stats.ttftSteps) : '—', 'ttft'))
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
        h(AnchoredPopover, { open: activePop === 'stats', anchorRef: speedBtnRef, onClose: () => setActivePop(null), width: 288, label: '会话统计', testId: 'agy-stats-popup' },
          h(SessionStatsPopoverBody, { usage, stats, stepTelemetry, settings }))))
  }

  function Progress({ sessionId, useProjection }) {
    const todos = useProjection('todos') ?? []
    const [expanded, setExpanded] = useState(false)
    useEffect(() => { setExpanded(false) }, [sessionId])
    if (!todos.length) return null
    const done = todos.filter(item => item.status === 'completed').length
    const pct = Math.round((done / todos.length) * 100)
    const filledPips = Math.round((pct / 100) * 20)
    const active = todos.find(item => item.status === 'in_progress')
    return h('section', { className: 'pt-progress', 'aria-label': '任务进度' },
      button(h(React.Fragment, null,
        h('span', { className: 'pt-progress-title' }, active?.content ?? (done === todos.length ? '任务已完成' : '等待执行')),
        h('span', { className: 'pt-progress-badge' }, `${done}/${todos.length}`),
        h('span', { className: 'pt-progress-pct' }, `${pct}%`),
        h('span', { className: 'pt-ctx-chevron', 'data-open': expanded ? 'true' : undefined }, h(ChevronRightSvg))),
      () => setExpanded(!expanded), { className: 'pt-progress-head', 'aria-expanded': expanded }),
      h('div', { className: 'pt-dot-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': todos.length, 'aria-valuenow': done, 'aria-label': '已完成任务' },
        h('div', { className: 'pt-dot-progress-fill', 'data-full': pct >= 100 ? 'true' : undefined, style: { width: `${pct}%` } },
          pct > 0 && pct < 100 && h('span', { className: 'pt-dot-progress-edge' })),
        h('div', { className: 'pt-dot-progress-dots', 'aria-hidden': true },
          Array.from({ length: 20 }, (_, i) => h('span', { key: i, className: 'pt-dot-progress-pip', 'data-filled': i < filledPips ? 'true' : undefined })))),
      expanded && h('ol', { className: 'pt-progress-steps' }, todos.map((item, i) =>
        h('li', { key: i, 'data-status': item.status },
          h('span', { className: 'pt-step-mark', 'aria-hidden': true }, item.status === 'completed' ? h(StepCheckSvg) : item.status === 'in_progress' ? h(StepActiveSvg) : h(StepPendingSvg)),
          h('span', { className: 'pt-step-text' }, item.content)))))
  }

  function Overview(props) {
    const settings = useSettings()
    const resolvedId = props.sessionId || (typeof props.useSession === 'function' ? props.useSession(s => s?.id) : null) || null
    const session = typeof props.useSession === 'function' ? props.useSession(s => s) : null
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
    const llmMs = Math.max(0, stats?.llmMs ?? 0)
    const toolMs = Math.max(0, stats?.toolMs ?? 0)
    const totalMs = llmMs + toolMs
    const llmPct = totalMs > 0 ? Math.round((llmMs / totalMs) * 100) : 0
    const toolPct = totalMs > 0 ? Math.max(0, 100 - llmPct) : 0
    const latestModel = shortModelName(stepTelemetry?.series?.at(-1)?.model || '')
    const ctxTone = reading ? (reading.percent >= 95 ? 'error' : reading.percent >= 80 ? 'warn' : 'ok') : undefined
    const children = resolvedId
      ? Object.values(list.byId ?? {}).filter(s => s.origin === 'subagent' && (s.parentSessionId === resolvedId || s.parentId === resolvedId))
      : []
    return h('section', { className: `pt-side-overview${settings.pinOverview ? ' pt-overview-pinned' : ''}`, 'data-testid': 'agy-side-overview' },
      h('div', { className: 'pt-ov-header' },
        h('div', { className: 'pt-ov-title-group' },
          h('span', { className: 'pt-ov-icon', 'aria-hidden': true }, h(Icon, { width: 14, height: 14 })),
          h('h2', null, '会话概览')),
        session?.running
          ? h('span', { className: 'pt-badge', 'data-tone': 'running' }, '运行中')
          : (latestModel && h('span', { className: 'pt-recent-tag pt-recent-model', title: latestModel }, latestModel))),
      todos.length > 0 && h('div', { className: 'pt-card pt-ov-card' },
        h(Progress, { sessionId: resolvedId, useProjection: props.useProjection })),
      h('div', { className: 'pt-card pt-ov-card' },
        h('div', { className: 'pt-ov-card-head' },
          h('span', { className: 'pt-ov-sec-title' }, '会话指标'),
          stats && h('span', { className: 'pt-section-pill' }, `${stats.turns} 轮 · ${stats.steps} 步`)),
        h('div', { className: 'pt-ov-kpi-grid' },
          h('div', { className: 'pt-ov-kpi pt-ov-kpi-accent' }, h('span', null, '累计 Token'), h('strong', null, totalTokens == null ? '—' : fmt(totalTokens))),
          h('div', { className: 'pt-ov-kpi' }, h('span', null, '平均速度'), h('strong', null, avgSpeed == null ? '—' : `${avgSpeed.toFixed(1)} tok/s`)),
          h('div', { className: 'pt-ov-kpi' }, h('span', null, '缓存命中'), h('strong', { className: tokens?.cache != null ? 'pt-kpi-hit' : undefined }, tokens?.cache == null ? '—' : `${tokens.cache.toFixed(1)}%`)),
          h('div', { className: 'pt-ov-kpi' }, h('span', null, '轮次 / 步数'), h('strong', null, stats ? `${stats.turns} / ${stats.steps}` : '—'))),
        reading && h('div', { className: 'pt-ov-ctx-strip' },
          h('div', { className: 'pt-ov-ctx-head' },
            h('span', { className: 'pt-ov-ctx-label' }, '上下文水位', h('span', { className: 'pt-ctx-pill', 'data-tone': ctxTone }, `${reading.percent}%`)),
            h('span', null, `${fmt(reading.used)} / ${fmt(reading.total)}`)),
          h('div', { className: 'pt-ov-ctx-track' }, h('div', { className: 'pt-ov-ctx-fill', 'data-tone': ctxTone, style: { width: `${reading.percent}%` } }))),
        h(SpeedSparkline, { series: stepTelemetry?.series ?? [], avgSpeed, settings })),
      h('div', { className: 'pt-card pt-ov-card' },
        h('div', { className: 'pt-ov-card-head' },
          h('span', { className: 'pt-ov-sec-title' }, '耗时明细'),
          totalMs > 0 && h('span', { className: 'pt-section-pill' }, formatDurationLong(totalMs))),
        totalMs > 0 && h('div', { className: 'pt-ov-time-bar', 'aria-hidden': true },
          llmPct > 0 && h('span', { style: { width: `${llmPct}%`, background: 'var(--primary)' } }),
          toolPct > 0 && h('span', { style: { width: `${toolPct}%`, background: '#ea580c' } })),
        h('div', { className: 'pt-ov-rows' },
          h('div', { className: 'pt-stat-row' }, h('span', { className: 'pt-stat-label pt-stat-label-dot' }, h('i', { style: { background: 'var(--primary)' } }), '模型用时'), h('span', { className: 'pt-stat-val' }, duration(stats?.llmMs))),
          h('div', { className: 'pt-stat-row' }, h('span', { className: 'pt-stat-label pt-stat-label-dot' }, h('i', { style: { background: '#ea580c' } }), '工具用时'), h('span', { className: 'pt-stat-val' }, duration(stats?.toolMs))),
          h('div', { className: 'pt-stat-row' }, h('span', { className: 'pt-stat-label' }, '首 Token 延迟'), h('span', { className: 'pt-stat-val' }, stats?.ttftSteps > 0 ? duration(stats.ttftMs / stats.ttftSteps) : '—')))),
      settings.subagentTelemetry && children.length > 0 && h('div', { className: 'pt-card pt-ov-card' },
        h('div', { className: 'pt-ov-card-head' }, h('span', { className: 'pt-ov-sec-title' }, '子智能体'), h('span', { className: 'pt-progress-badge' }, String(children.length))),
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
    const [page, setPage] = useState('general')
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const [confirmReset, setConfirmReset] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [tick, setTick] = useState(0)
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
        if (event.target?.closest?.('.pt-select-menu, .pt-font-popup, .pt-color-pop, .pt-modal-backdrop')) return
        setOpen(false)
      }
      const escape = event => {
        if (event.key !== 'Escape' || confirmReset) return
        if (document.querySelector('.pt-select-menu, .pt-font-popup, .pt-color-pop, .pt-modal-backdrop')) return
        event.preventDefault()
        setOpen(false)
        btnRef.current?.focus()
      }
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
    const doRefresh = () => {
      setRefreshing(true)
      setTick(n => n + 1)
      setTimeout(() => setRefreshing(false), 380)
    }
    const update = patch => { try { store.update(patch); setError('') } catch { setError('设置未保存：本地存储不可用。') } }
    if (!host) return null
    const triggerEl = button(h(Icon), () => setOpen(prev => !prev), {
      ref: btnRef,
      className: 'pt-icon-button',
      'data-testid': 'agy-titlebar-quick-trigger',
      'aria-haspopup': 'dialog',
      'aria-expanded': open,
      'data-pt-tooltip': 'Powertools 快捷概览',
      'data-pt-tooltip-pos': 'bottom',
      'aria-label': 'Powertools 快捷概览',
    })
    return h(React.Fragment, null,
      createPortal(triggerEl, host),
      open && createPortal(h('div', {
        ref: popRef,
        className: 'pt-popover-card pt-qp-pop',
        'data-testid': 'agy-quick-popover',
        role: 'dialog',
        'aria-label': 'Powertools 快捷概览',
        style: { top: pos?.top ?? 48, right: pos?.right ?? 16 },
      },
        h('div', { className: 'pt-qp' },
          h('div', { className: 'pt-qp-head' },
            h('div', { className: 'pt-qp-brand' },
              h('span', { className: 'pt-qp-icon', 'aria-hidden': true }, h(Icon, { width: 13, height: 13 })),
              h('span', { className: 'pt-qp-title' }, 'Powertools')),
            h('nav', { className: 'pt-qp-tabs', role: 'tablist', 'aria-label': 'Powertools 快捷概览' },
              button('概览', () => setTab('overview'), { className: 'pt-qp-tab', role: 'tab', 'aria-selected': tab === 'overview', 'aria-current': tab === 'overview' ? 'page' : undefined }),
              button('设置', () => setTab('settings'), { className: 'pt-qp-tab', role: 'tab', 'aria-selected': tab === 'settings', 'aria-current': tab === 'settings' ? 'page' : undefined })),
            h('div', { className: 'pt-qp-actions' },
              button(h(RefreshSvg, { spinning: refreshing, size: 14 }), doRefresh, { className: 'pt-qp-open', 'data-pt-tooltip': '刷新数据', 'data-pt-tooltip-pos': 'bottom', 'aria-label': '刷新数据' }),
              button(h(OpenExternalSvg, { size: 14 }), () => { setOpen(false); openPanel(tab === 'overview' ? 'overview' : page) }, { className: 'pt-qp-open', 'data-pt-tooltip': '打开完整页', 'data-pt-tooltip-pos': 'bottom', 'aria-label': '打开完整页' }))),
          tab === 'overview'
            ? h('div', { className: 'pt-qp-scroll' },
                h(GlobalOverview, {
                  sessions, workspaces, statuses,
                  currentSessionId: resolvedId,
                  liveUsage: usage,
                  liveStats: stats,
                  settings,
                  refreshKey: tick,
                  onSelectSession: id => { setOpen(false); context?.uiWorkspace?.openSession?.(id) },
                }))
            : h('div', { className: 'pt-qp-scroll pt-qp-scroll-settings' },
                h(SettingsBody, { settings, update, error, page, setPage, query, setQuery, onRequestReset: () => setConfirmReset(true), idPrefix: 'powertools-qp', compact: true }))),
        h(ResetConfirmModal, {
          open: confirmReset,
          onCancel: () => setConfirmReset(false),
          onConfirm: () => { update(DEFAULTS); setConfirmReset(false); setPage('general') },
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
      const tone = status?.pendingInteraction ? 'warn' : status?.running ? 'running' : status?.completionUnread ? 'ok' : 'muted'
      return h('div', { key: s.id, className: 'pt-monitor-row' }, button(h(React.Fragment, null, h('i', { 'data-active': !!active, 'data-pending': !!status?.pendingInteraction }), h('span', { className: 'pt-ellipsis' }, s.title || '未命名会话'), h('small', { 'data-tone': tone }, status?.pendingInteraction ? '待处理' : status?.running ? '运行中' : status?.completionUnread ? '未读' : '完成')), () => context.uiWorkspace.openSession(s.id)), !active && button(h(CloseSvg, { size: 11 }), () => setDismissed(new Set([...dismissed, s.id])), { className: 'pt-monitor-dismiss', 'aria-label': `移除监控 ${s.title || s.id}` }))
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
        let stylePending = false, disposed = false
        const headObserver = new MutationObserver(records => {
          if (stylePending || disposed) return
          const hasPluginStyle = records.some(r => [...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1 && n.tagName === 'STYLE' && n.hasAttribute('data-plugin-css')))
          if (!hasPluginStyle) return
          stylePending = true
          queueMicrotask(() => { stylePending = false; if (!disposed) syncStyle() })
        })
        headObserver.observe(document.head, { childList: true })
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
        return () => { disposed = true; headObserver.disconnect(); unsubscribe(); unsubscribeHost(); cleanupDom(); window.removeEventListener('storage', storage); featureStyle.remove(); style.remove() }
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
