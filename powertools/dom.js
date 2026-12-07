// Small, reversible adapters for native UI pieces that do not yet expose slots.
function nativeClass(moduleName, localName) {
  const tag = [...document.querySelectorAll('style[data-plugin-css]')].find(node => node.dataset.pluginCss.endsWith(`/${moduleName}.module.css`))
  return tag?.textContent.match(new RegExp(`\\.([a-zA-Z0-9_-]+_${localName})(?=[\\s\\[.{:#>,])`))?.[1]
}

function featureCss(s, branchLabel = '在新对话中分支') {
  if (!s.enabled) return ''
  let css = ''
  if (s.customFont) css += `body :not(.xterm):not(.xterm *):not(svg):not(svg *){font-family:${JSON.stringify(s.customFont)},system-ui,sans-serif!important}`
  if (s.customFontWeight) css += `body :not(.xterm):not(.xterm *):not(svg):not(svg *){font-weight:${s.customFontWeight}!important}`
  if (s.compact) css += '[data-chat-flow] p{line-height:1.4!important;margin-block:6px!important}[data-chat-flow] li{line-height:1.4!important}[data-chat-flow-kind=user]:not([hidden]){margin-block:10px!important}'
  if (s.userBubbleTint) {
    const presets = { slate: '#52647a', ocean: '#2f6fb8', sage: '#3d7a64', sand: '#9a6b3c', plum: '#6f5a8e' }
    const color = s.userBubblePreset === 'custom' ? s.userBubbleColor : presets[s.userBubblePreset]
    const tint = s.userBubblePreset === 'accent' ? '#007aff' : (color ?? '#007aff')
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
