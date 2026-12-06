// Pure settings and telemetry helpers, shared by the client build and tests.
export const DEFAULTS = Object.freeze({
  enabled: true, customFont: '', customFontWeight: 0, compact: true,
  userBubbleTint: false, userBubblePreset: 'accent', userBubbleColor: '#2f75c3', userBubbleStrength: 20,
  customCssEnabled: false, customCss: '', titlebarQuickPanel: false,
  sidebarRunningGroup: true, keepUnread: true, keepRead: false,
  sidebarProjectLimit: 0, keepTurnOutline: true, keepOverviewOpen: false,
  pinOverview: false, taskbarBadge: true,
  archiveChats: true, messageEdit: true, responseBranch: true, sessionSearch: true,
  fileContextMenu: true, efficientIO: false, bundledRules: true, stageUpdates: false,
  pasteCollapse: false, pasteCollapseThreshold: 2000,
  contextRing: true, speedStats: true, progress: true, subagentTelemetry: true,
  timing: true, toolDetails: true, turnMeta: false, tokenUnit: 'compact',
  composerIndicatorTone: 'semantic', composerIndicatorCompact: false,
})

export function normalizeSettings(input = {}) {
  const result = { ...DEFAULTS }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    if (typeof fallback === 'boolean' && typeof input[key] === 'boolean') result[key] = input[key]
  }
  if (typeof input.customFont === 'string') result.customFont = input.customFont.replace(/[\x00-\x1f<>;{}]/g, '').slice(0, 128).trim()
  if ([0, 300, 400, 500, 600, 700].includes(input.customFontWeight)) result.customFontWeight = input.customFontWeight
  if (['accent', 'slate', 'ocean', 'sage', 'sand', 'plum', 'custom'].includes(input.userBubblePreset)) result.userBubblePreset = input.userBubblePreset
  if (/^#[\da-f]{6}$/i.test(input.userBubbleColor ?? '')) result.userBubbleColor = input.userBubbleColor
  for (const [key, min, max] of [['userBubbleStrength', 10, 100], ['pasteCollapseThreshold', 200, 100000]]) {
    if (Number.isFinite(input[key])) result[key] = Math.min(max, Math.max(min, Math.round(input[key])))
  }
  if ([0, 1, 2, 3, 4, 5, 6, 10, -1].includes(input.sidebarProjectLimit)) result.sidebarProjectLimit = input.sidebarProjectLimit
  if (typeof input.customCss === 'string') result.customCss = input.customCss.slice(0, 50000)
  if (['compact', 'zh'].includes(input.tokenUnit)) result.tokenUnit = input.tokenUnit
  if (['semantic', 'muted'].includes(input.composerIndicatorTone)) result.composerIndicatorTone = input.composerIndicatorTone
  return result
}

export function createSettingsStore(storage, onError = () => {}) {
  const key = 'que2333.dsh-powertools.settings'
  let value
  try { value = normalizeSettings(JSON.parse(storage.getItem(key) ?? '{}')) } catch { value = normalizeSettings() }
  const listeners = new Set()
  const publish = (next) => { value = normalizeSettings(next); for (const listener of listeners) listener() }
  return {
    key, getSnapshot: () => value,
    subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
    update(patch) {
      const next = normalizeSettings({ ...value, ...patch })
      try { storage.setItem(key, JSON.stringify(next)) } catch (error) { onError(error); throw error }
      publish(next)
    },
    reset() { this.update(DEFAULTS) },
    receive(raw) { try { publish(JSON.parse(raw ?? '{}')) } catch { /* Ignore corrupt cross-tab data. */ } },
  }
}

export function formatTokens(value, unit = 'compact') {
  if (!Number.isFinite(value) || value < 0) return '—'
  const scale = unit === 'zh' ? [[1e8, '亿'], [1e4, '万']] : [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  for (const [base, suffix] of scale) if (value >= base) return `${Number((value / base).toFixed(1))}${suffix}`
  return String(Math.round(value))
}

export function duration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—'
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.floor(ms / 60000)}m ${Math.floor(ms % 60000 / 1000)}s`
}

export function contextReading(pressure) {
  const used = pressure?.projectedTokens ?? pressure?.pressureTokens
  const total = pressure?.contextWindow
  if (!Number.isFinite(used) || used < 0 || !Number.isFinite(total) || total <= 0) return null
  return { used, total, percent: Math.min(100, Math.max(0, Math.round(used / total * 100))) }
}

export function usageReading(usage) {
  if (!usage) return null
  const input = (usage.uncachedInputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
  return { input, output: usage.outputTokens ?? 0, cache: input > 0 ? (usage.cacheReadTokens ?? 0) / input * 100 : null }
}

export function speedReading(stats) {
  return Number.isFinite(stats?.decodeMs) && stats.decodeMs > 0 && Number.isFinite(stats.decodeTokens)
    ? stats.decodeTokens / (stats.decodeMs / 1000) : null
}
