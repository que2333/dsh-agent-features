// Small, reversible adapters for native UI pieces that do not yet expose slots.
function nativeClass(moduleName, localName) {
  const tag = [...document.querySelectorAll('style[data-plugin-css]')].find(node => node.dataset.pluginCss.endsWith(`/${moduleName}.module.css`))
  return tag?.textContent.match(new RegExp(`\\.([a-zA-Z0-9_-]+_${localName})(?=[\\s\\[.{:#>,])`))?.[1]
}

const WEIGHT_VAR_BY_TOKEN = {
  300: 'var(--agy-fw-light)',
  400: 'var(--agy-fw-normal)',
  normal: 'var(--agy-fw-normal)',
  500: 'var(--agy-fw-medium)',
  510: 'var(--agy-fw-medium)',
  600: 'var(--agy-fw-semibold)',
  700: 'var(--agy-fw-bold)',
  bold: 'var(--agy-fw-bold)',
}

function collectNativeWeightCss() {
  if (typeof document === 'undefined') return ''
  let out = ''
  const skipSelector = sel => !sel || /\.xterm\b|\bsvg\b/i.test(sel)
  const walkRules = rules => {
    if (!rules) return ''
    let chunk = ''
    for (const rule of rules) {
      if (rule.selectorText && rule.style) {
        const fw = String(rule.style.getPropertyValue?.('font-weight') || rule.style.fontWeight || '').trim().toLowerCase()
        const mapped = WEIGHT_VAR_BY_TOKEN[fw]
        if (mapped && !skipSelector(rule.selectorText)) {
          chunk += `${rule.selectorText}{font-weight:${mapped}!important}`
        }
      } else if (rule.cssRules && !/^@font-face/i.test(rule.cssText || '')) {
        const inner = walkRules(rule.cssRules)
        if (inner) {
          const media = rule.conditionText || rule.media?.mediaText
          chunk += media ? `@media ${media}{${inner}}` : inner
        }
      }
    }
    return chunk
  }
  for (const tag of document.querySelectorAll('style[data-plugin-css]')) {
    const src = tag.dataset.pluginCss || ''
    if (/xterm|brand-font/i.test(src)) continue
    let chunk = ''
    try {
      if (tag.sheet?.cssRules?.length) chunk = walkRules(tag.sheet.cssRules)
    } catch { /* fallback to text parsing below */ }
    if (!chunk && tag.textContent && tag.textContent.includes('font-weight')) {
      const cleaned = tag.textContent.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '')
      const re = /([^{}@]+)\{([^{}]*font-weight\s*:\s*([^;}{]+)[^{}]*)\}/g
      let m
      while ((m = re.exec(cleaned))) {
        const sel = m[1].trim()
        const fw = m[3].replace(/!important/i, '').trim().toLowerCase()
        const mapped = WEIGHT_VAR_BY_TOKEN[fw]
        if (mapped && !skipSelector(sel)) chunk += `${sel}{font-weight:${mapped}!important}`
      }
    }
    out += chunk
  }
  return out
}

function dshFontWeightVarsCss(w) {
  const light = Math.max(100, w - 100)
  const normal = w
  const medium = Math.min(900, w + 100)
  const semibold = Math.min(900, w + 200)
  const bold = Math.min(900, Math.max(700, w + 250))
  const tokenDefs = [
    '--dsw-font-markdown-h1:var(--agy-fw-bold) calc(21px + var(--dsh-content-font-delta,0px))/calc(30px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-h1-font-weight:var(--agy-fw-bold)!important',
    '--dsw-font-markdown-h2:var(--agy-fw-bold) calc(19px + var(--dsh-content-font-delta,0px))/calc(28px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-h2-font-weight:var(--agy-fw-bold)!important',
    '--dsw-font-markdown-h3:var(--agy-fw-bold) calc(18px + var(--dsh-content-font-delta,0px))/calc(26px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-h3-font-weight:var(--agy-fw-bold)!important',
    '--dsw-font-markdown-h4:var(--agy-fw-semibold) var(--dsh-content-font-size,14px)/calc(24px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-h4-font-weight:var(--agy-fw-semibold)!important',
    '--dsw-font-markdown-base:var(--agy-fw-normal) var(--dsh-content-font-size,14px)/calc(24px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-base-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-base-strong:var(--agy-fw-semibold) var(--dsh-content-font-size,14px)/calc(24px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-base-strong-font-weight:var(--agy-fw-semibold)!important',
    '--dsw-font-markdown-base-italic:italic var(--agy-fw-normal) var(--dsh-content-font-size,14px)/calc(24px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-base-italic-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-base-strong-italic:italic var(--agy-fw-semibold) var(--dsh-content-font-size,14px)/calc(24px + var(--dsh-content-font-delta,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-base-strong-italic-font-weight:var(--agy-fw-semibold)!important',
    '--dsw-font-markdown-table:var(--agy-fw-normal) var(--dsh-content-font-size-secondary,13px)/calc(22px + var(--dsh-content-font-delta-secondary,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-table-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-table-head:var(--agy-fw-medium) var(--dsh-content-font-size-secondary,13px)/calc(22px + var(--dsh-content-font-delta-secondary,0px)) var(--dsw-font-family)!important',
    '--dsw-font-markdown-table-head-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-markdown-small:var(--agy-fw-normal) 12px/20px var(--dsw-font-family)!important',
    '--dsw-font-markdown-small-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-small-strong:var(--agy-fw-semibold) 12px/20px var(--dsw-font-family)!important',
    '--dsw-font-markdown-small-strong-font-weight:var(--agy-fw-semibold)!important',
    '--dsw-font-markdown-small-italic:italic var(--agy-fw-normal) 12px/20px var(--dsw-font-family)!important',
    '--dsw-font-markdown-small-italic-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-small-strong-italic:italic var(--agy-fw-semibold) 12px/20px var(--dsw-font-family)!important',
    '--dsw-font-markdown-small-strong-italic-font-weight:var(--agy-fw-semibold)!important',
    '--dsw-font-markdown-code:var(--agy-fw-normal) calc(12px + var(--dsh-code-font-delta,0px))/calc(19px + var(--dsh-code-font-delta,0px)) var(--ds-font-family-code)!important',
    '--dsw-font-markdown-code-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-code-block:var(--agy-fw-normal) var(--dsh-code-font-size,11px)/calc(19px + var(--dsh-code-font-delta,0px)) var(--ds-font-family-code)!important',
    '--dsw-font-markdown-code-block-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-markdown-code-block-small:var(--agy-fw-normal) var(--dsh-code-font-size,11px)/calc(16px + var(--dsh-code-font-delta,0px)) var(--ds-font-family-code)!important',
    '--dsw-font-markdown-code-block-small-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-xl-24:var(--agy-fw-semibold) 24px/32px var(--dsw-font-family)!important',
    '--dsw-font-xl-24-font-weight:var(--agy-fw-semibold)!important',
    '--dsw-font-l-20:var(--agy-fw-medium) 20px/28px var(--dsw-font-family)!important',
    '--dsw-font-l-20-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-m-18:var(--agy-fw-medium) 16px/28px var(--dsw-font-family)!important',
    '--dsw-font-m-18-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-base-16:var(--agy-fw-normal) 16px/24px var(--dsw-font-family)!important',
    '--dsw-font-base-16-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-base-strong-16:var(--agy-fw-medium) 16px/24px var(--dsw-font-family)!important',
    '--dsw-font-base-strong-16-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-s-14:var(--agy-fw-normal) 14px/22px var(--dsw-font-family)!important',
    '--dsw-font-s-14-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-s-strong-14:var(--agy-fw-medium) 14px/22px var(--dsw-font-family)!important',
    '--dsw-font-s-strong-14-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-xs-13:var(--agy-fw-normal) 13px/20px var(--dsw-font-family)!important',
    '--dsw-font-xs-13-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-xs-strong-13:var(--agy-fw-medium) 13px/20px var(--dsw-font-family)!important',
    '--dsw-font-xs-strong-13-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-xxs-12:var(--agy-fw-normal) 12px/18px var(--dsw-font-family)!important',
    '--dsw-font-xxs-12-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-xxs-strong-12:var(--agy-fw-medium) 12px/18px var(--dsw-font-family)!important',
    '--dsw-font-xxs-strong-12-font-weight:var(--agy-fw-medium)!important',
    '--dsw-font-xxxs-11:var(--agy-fw-normal) 11px/14px var(--dsw-font-family)!important',
    '--dsw-font-xxxs-11-font-weight:var(--agy-fw-normal)!important',
    '--dsw-font-xxxs-strong-11:var(--agy-fw-medium) 11px/14px var(--dsw-font-family)!important',
    '--dsw-font-xxxs-strong-11-font-weight:var(--agy-fw-medium)!important',
  ].join(';')
  return `:root,html,body{--agy-custom-weight:${w};--agy-fw-light:${light};--agy-fw-normal:${normal};--agy-fw-medium:${medium};--agy-fw-semibold:${semibold};--agy-fw-bold:${bold};--font-weight-light:var(--agy-fw-light)!important;--font-weight-normal:var(--agy-fw-normal)!important;--font-weight-medium:var(--agy-fw-medium)!important;--font-weight-semibold:var(--agy-fw-semibold)!important;--font-weight-bold:var(--agy-fw-bold)!important;${tokenDefs}}`
    + `html,body{font-weight:var(--agy-fw-normal)!important}`
    + `:where(button,input,textarea,select,[contenteditable=true]):not(.xterm):not(.xterm *){font-weight:var(--agy-fw-normal)}`
    + `:where(.font-light){font-weight:var(--agy-fw-light)!important}`
    + `:where(.font-normal){font-weight:var(--agy-fw-normal)!important}`
    + `:where(.font-medium){font-weight:var(--agy-fw-medium)!important}`
    + `:where(.font-semibold,h4,h5,h6,th){font-weight:var(--agy-fw-semibold)!important}`
    + `:where(b,strong,.font-bold,h1,h2,h3){font-weight:var(--agy-fw-bold)!important}`
    + collectNativeWeightCss()
}

function featureCss(s, branchLabel = '在新对话中分支') {
  if (!s.enabled) return ''
  let css = ''
  if (s.customFont) {
    const family = JSON.stringify(s.customFont)
    const uiStack = `${family},-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',system-ui,sans-serif`
    const codeStack = `${family},'SF Mono','JetBrains Mono',Consolas,Menlo,'PingFang SC','Microsoft YaHei',ui-monospace,monospace`
    css += `:root,html,body{--agy-custom-font:${family};--dsh-font-family-text:${family}!important;--dsh-font-family-text-default:${uiStack}!important;--dsw-font-family:${uiStack}!important;--dsw-font-family-brand:${uiStack}!important;--dsh-font-family-code:${family}!important;--dsh-font-family-code-default:${codeStack}!important;--ds-font-family-code:${codeStack}!important;--font-sans:${uiStack}!important;--font-mono:${codeStack}!important;--editor-font-family:${codeStack}!important;--vscode-editor-font-family:${codeStack}!important}`
    css += `html,body,body *:not(.xterm):not(.xterm *):not(svg):not(svg *):not(.codicon):not(.codicon *),body *:not(.xterm):not(.xterm *):not(svg):not(svg *):not(.codicon):not(.codicon *)::before,body *:not(.xterm):not(.xterm *):not(svg):not(svg *):not(.codicon):not(.codicon *)::after,body *:not(.xterm):not(.xterm *)::placeholder{font-family:${uiStack}!important;font-variation-settings:normal!important}`
    css += `body :is(pre,code,kbd,samp,.font-mono,.code-block):not(.xterm):not(.xterm *):not(.codicon):not(.codicon *){font-family:${codeStack}!important;font-variation-settings:normal!important}`
  }
  if (s.customFontWeight) css += dshFontWeightVarsCss(s.customFontWeight)
  if (s.compact) css += '[data-chat-flow] p{line-height:1.4!important;margin-block:6px!important}[data-chat-flow] li{line-height:1.4!important}[data-chat-flow-kind=user]:not([hidden]){margin-block:10px!important}'
  if (s.userBubbleTint) {
    const presets = { slate: '#52647a', ocean: '#2f6fb8', sage: '#3d7a64', sand: '#9a6b3c', plum: '#6f5a8e' }
    const color = s.userBubblePreset === 'custom' ? s.userBubbleColor : presets[s.userBubblePreset]
    const tint = s.userBubblePreset === 'accent' ? '#2563eb' : (color ?? '#2563eb')
    const borderStrength = Math.min(100, s.userBubbleStrength + 16)
    css += `[data-message-bubble],.dshem-editor{background:color-mix(in srgb, ${tint} ${s.userBubbleStrength}%, var(--dsw-alias-bg-base, #ffffff))!important;border:1px solid color-mix(in srgb, ${tint} ${borderStrength}%, var(--dsw-alias-border-l2, #e2e4e9))!important}`
  }
  if (!s.responseBranch) css += `[data-chat-flow] button[aria-label=${JSON.stringify(branchLabel)}]{display:none!important}`
  const meter = nativeClass('ContextMeter', 'root')
  if (s.contextRing && meter) css += `.${meter}{display:none!important}`
  const inputDock = nativeClass('InputBar', 'dock')
  if (s.contextRing && s.speedStats && inputDock) css += `[data-composer-dock].${inputDock}{min-height:0!important;padding-top:0!important}`
  const navFrame = nativeClass('TurnNavigator', 'frame')
  if (s.keepTurnOutline && navFrame) css += `.${navFrame}{display:block!important;visibility:visible!important}`
  const turnUsage = nativeClass('TurnUsagePanel', 'root')
  if (s.turnMeta && turnUsage) css += `.${turnUsage}{display:none!important}`
  if (s.customCssEnabled) css += `\n${s.customCss}`
  return css
}

function installDomEnhancements(store, context) {
  let frame = 0, stopped = false, currentLimit = null
  const expanded = new Set(), extras = new Map()
  const resetRows = () => {
    for (const element of document.querySelectorAll('[data-pt-hidden]')) element.removeAttribute('data-pt-hidden')
    for (const entry of extras.values()) entry.remove()
    extras.clear()
  }
  const sync = () => {
    frame = 0
    if (stopped) return
    observer.disconnect()
    const s = store.getSnapshot(), limit = s.enabled ? s.sidebarProjectLimit : 0
    if (currentLimit !== limit) { resetRows(); expanded.clear(); currentLimit = limit }
    if (limit !== 0) {
      const sessionList = context.sessions.list.getSnapshot()
      const workspaces = context.workspaces?.list?.getSnapshot()
      const groupClass = nativeClass('WorkspaceBrowser', 'groupSection')
      for (const heading of document.querySelectorAll('[data-row-key^="workspace:"]')) {
        const key = heading.getAttribute('data-row-key').slice(10), group = groupClass ? heading.closest(`.${groupClass}`) : heading.parentElement
        if (heading.getAttribute('aria-expanded') === 'false') { extras.get(key)?.remove(); extras.delete(key); continue }
        if (!group || !group.querySelector('[data-row-key^="session:"]')) continue
        const rows = [...group.querySelectorAll('[data-row-key^="session:"]')].filter(row => row.closest('[data-sidebar-list-area]') && (!groupClass || row.closest(`.${groupClass}`) === group))
        const nativeIds = rows.map(row => row.getAttribute('data-row-key').slice(8))
        const workspace = workspaces?.items.find(item => item.workspaceId === key)
        const archived = new Set(workspaces?.archivedSessionIds ?? [])
        const missing = (workspace?.sessionIds ?? []).filter(id => !nativeIds.includes(id) && !archived.has(id) && sessionList.byId[id] && !sessionList.byId[id].blank)
        const all = [...nativeIds, ...missing]
        const max = expanded.has(key) || limit === -1 ? Infinity : limit
        rows.forEach((row, i) => {
          const id = nativeIds[i], summary = sessionList.byId[id]
          const attention = summary?.running || (summary?.retainedBy?.mainView ?? 0) > 0 || row.getAttribute('aria-selected') === 'true'
          if (i >= max && !attention) row.setAttribute('data-pt-hidden', '')
          else row.removeAttribute('data-pt-hidden')
        })
        const overflow = group.querySelector('[data-row-key^="overflow:"]')
        if (overflow) overflow.setAttribute('data-pt-hidden', '')
        let extra = extras.get(key)
        if (!extra || !extra.isConnected) { extra?.remove(); extra = document.createElement('div'); extra.className = 'pt-project-extras'; group.append(extra); extras.set(key, extra) }
        extra.replaceChildren()
        for (const id of all.slice(nativeIds.length, Number.isFinite(max) ? max : undefined)) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'pt-project-extra'; b.textContent = sessionList.byId[id].title || '未命名会话'; b.title = b.textContent; b.onclick = () => context.uiWorkspace.openSession(id); extra.append(b)
        }
        if (all.length > limit && limit !== -1) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'pt-project-more'; b.textContent = expanded.has(key) ? '收起会话' : `显示全部 ${all.length} 个会话`; b.onclick = () => { if (expanded.has(key)) expanded.delete(key); else expanded.add(key); schedule() }; extra.append(b)
        }
      }
    }
    observer.observe(document.body, { childList: true, subtree: true })
  }
  const schedule = () => { if (!frame && !stopped) frame = requestAnimationFrame(sync) }
  const observer = new MutationObserver(schedule)
  const unsubscribe = store.subscribe(schedule)
  const paste = event => {
    const s = store.getSnapshot()
    if (!s.enabled || !s.pasteCollapse || !event.isTrusted || event.defaultPrevented) return
    if (!(event.target instanceof Element) || !event.target.closest('[data-composer-card]') || !event.target.closest('[contenteditable=true]')) return
    if (event.clipboardData?.files.length) return
    const text = event.clipboardData?.getData('text/plain')
    if (!text || text.length < s.pasteCollapseThreshold) return
    // Route a normal file-paste through DSH's existing attachment validation/upload path.
    // If the native editor declines it, keep the original paste intact.
    const transfer = new DataTransfer()
    transfer.items.add(new File([text], `pasted-text-${Date.now()}.txt`, { type: 'text/plain' }))
    const replacement = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer })
    const accepted = !event.target.dispatchEvent(replacement)
    if (accepted) { event.preventDefault(); event.stopImmediatePropagation() }
  }
  document.addEventListener('paste', paste, true)
  sync()
  return () => { stopped = true; observer.disconnect(); unsubscribe(); if (frame) cancelAnimationFrame(frame); document.removeEventListener('paste', paste, true); resetRows() }
}
