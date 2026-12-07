window.__ModuleLoader__.load({
  id: '@que2333/dsh-session-delete',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'session-delete'
    const ROUTE = '/session-delete/delete'

    /** Simplified Chinese dictionary (key-set source of truth). */
    const zh = {
      'nav.archived': '已归档的聊天',
      'page.title': '已归档的聊天',
      'page.subtitle': '{count} 个已归档会话',
      'deleteAll': '全部删除',
      'search.placeholder': '搜索已归档的聊天',
      'filter.all': '全部项目',
      'group.ungrouped': '未分组',
      'group.count': '{count} 个聊天',
      'unarchive': '取消归档',
      'delete': '删除',
      'cancel': '取消',
      'deleting': '删除中…',
      'confirm.row': '删除？',
      'confirm.all': '删除全部 {count} 个已归档会话？此操作无法恢复。',
      'empty.none': '没有已归档的聊天',
      'empty.filter': '没有匹配的已归档聊天',
      'untitled': '未命名会话',
      'notice.skipped': '已删除 {removed} 个；{skipped} 个未能关闭或删除。',
      'error.active': '该会话正在使用，暂时无法关闭。请稍后重试。',
      'error.notArchived': '只能删除已归档的会话。',
      'error.forbidden': '删除请求被拒绝，请重试。',
      'error.failed': '删除失败，请重试。',
    }
    /** English dictionary, checked complete against the zh key set. */
    const en = {
      'nav.archived': 'Archived chats',
      'page.title': 'Archived chats',
      'page.subtitle': '{count} archived chats',
      'deleteAll': 'Delete all',
      'search.placeholder': 'Search archived chats',
      'filter.all': 'All projects',
      'group.ungrouped': 'Ungrouped',
      'group.count': '{count} chats',
      'unarchive': 'Unarchive',
      'delete': 'Delete',
      'cancel': 'Cancel',
      'deleting': 'Deleting…',
      'confirm.row': 'Delete?',
      'confirm.all': 'Delete all {count} archived chats? This cannot be undone.',
      'empty.none': 'No archived chats',
      'empty.filter': 'No archived chats match',
      'untitled': 'Untitled chat',
      'notice.skipped': 'Deleted {removed}; {skipped} could not be closed or deleted.',
      'error.active': 'The chat is in use and could not be closed. Try again shortly.',
      'error.notArchived': 'Only archived chats can be deleted.',
      'error.forbidden': 'The delete request was rejected. Try again.',
      'error.failed': 'Delete failed. Try again.',
    }

    const STYLE_TAG = '@que2333/dsh-session-delete/ArchivedChats.css'
    const CSS = `
.dsdel-page{--dsdel-card:#ffffff;--dsdel-secondary:#f3f4f6;--dsdel-border:#e5e7eb;--dsdel-border-subtle:#eef0f3;--dsdel-fg:var(--dsw-alias-label-primary,#111827);--dsdel-fg-sec:#4b5563;--dsdel-muted:#6b7280;--dsdel-primary:#2563eb;--dsdel-error:#dc2626;display:flex;flex-direction:column;gap:14px;width:100%;padding:8px 0 24px;font-size:13px;color:var(--dsdel-fg)}
body[data-ds-dark-theme] .dsdel-page{--dsdel-card:#1c1e23;--dsdel-secondary:rgba(255,255,255,.08);--dsdel-border:rgba(255,255,255,.1);--dsdel-border-subtle:rgba(255,255,255,.07);--dsdel-fg:var(--dsw-alias-label-primary,#f3f4f6);--dsdel-fg-sec:#a1a8b5;--dsdel-muted:#8b93a2;--dsdel-primary:#3b82f6;--dsdel-error:#ef4444}
.dsdel-page *{box-sizing:border-box}
@keyframes dsdel-menu-in{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
.dsdel-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 16px;border:1px solid var(--dsdel-border);border-radius:12px;background:linear-gradient(155deg,color-mix(in srgb,var(--dsdel-primary) 5%,var(--dsdel-card)),var(--dsdel-card) 68%)}
.dsdel-heading{display:flex;align-items:center;gap:12px;min-width:0}
.dsdel-heading-icon{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:8px;background:color-mix(in srgb,var(--dsdel-primary) 12%,var(--dsdel-card));color:var(--dsdel-primary)}
.dsdel-heading-icon svg{width:16px;height:16px;display:block}
.dsdel-heading-copy{min-width:0;display:flex;flex-direction:column;gap:2px}
.dsdel-title-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsdel-title{margin:0;font-size:18px;line-height:24px;font-weight:var(--agy-fw-semibold,600);letter-spacing:-.02em;color:var(--dsdel-fg)}
.dsdel-subtitle{margin:0;font-size:12px;line-height:17px;color:var(--dsdel-muted);font-variant-numeric:tabular-nums}
.dsdel-danger-button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 13px;flex:none;border:1px solid color-mix(in srgb,var(--dsdel-error) 35%,var(--dsdel-border));border-radius:9999px;corner-shape:round;background:color-mix(in srgb,var(--dsdel-error) 6%,var(--dsdel-card));color:var(--dsdel-error);font-family:inherit;font-size:12.5px;font-weight:var(--agy-fw-medium,500);cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.dsdel-danger-button:hover:not(:disabled){border-color:var(--dsdel-error);background:var(--dsdel-error);color:#ffffff}
.dsdel-danger-button:disabled{opacity:.42;cursor:not-allowed}
.dsdel-danger-button svg{width:14px;height:14px;display:block}
.dsdel-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dsdel-search{position:relative;flex:1 1 220px;min-width:0;display:flex;align-items:center}
.dsdel-search > svg{position:absolute;left:12px;width:14px;height:14px;color:var(--dsdel-muted);pointer-events:none;opacity:.75}
.dsdel-input{width:100%;height:34px;padding:0 30px 0 34px;border:1px solid transparent;border-radius:9999px;corner-shape:round;background:var(--dsdel-secondary);color:var(--dsdel-fg);font-family:inherit;font-size:13px;outline:none;transition:border-color .12s,background-color .12s,box-shadow .12s}
.dsdel-input::placeholder{color:var(--dsdel-muted)}
.dsdel-input::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.dsdel-input:focus{border-color:var(--dsdel-primary);background:var(--dsdel-card);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsdel-primary) 16%,transparent)}
.dsdel-search-clear{position:absolute;right:7px;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:9999px;corner-shape:round;background:transparent;color:var(--dsdel-muted);font-size:14px;line-height:1;cursor:pointer;transition:background-color .12s,color .12s}
.dsdel-search-clear:hover{background:color-mix(in srgb,var(--dsdel-fg) 10%,transparent);color:var(--dsdel-fg)}
.dsdel-filter{position:relative;flex:none;min-width:148px}
.dsdel-filter-button{width:100%;height:34px;padding:0 12px 0 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--dsdel-border);border-radius:9999px;corner-shape:round;background:color-mix(in srgb,var(--dsdel-secondary) 45%,var(--dsdel-card));color:var(--dsdel-fg);font-family:inherit;font-size:13px;cursor:pointer;transition:background-color .12s,border-color .12s,box-shadow .12s}
.dsdel-filter-button:hover{background:var(--dsdel-secondary);border-color:color-mix(in srgb,var(--dsdel-fg) 16%,var(--dsdel-border))}
.dsdel-filter-button[aria-expanded=true]{border-color:color-mix(in srgb,var(--dsdel-primary) 55%,var(--dsdel-border));background:var(--dsdel-secondary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsdel-primary) 14%,transparent)}
.dsdel-filter-button span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsdel-filter-button svg{width:12px;height:12px;flex:none;color:var(--dsdel-muted);transition:transform .15s cubic-bezier(.22,1,.36,1),color .12s}
.dsdel-filter-button[aria-expanded=true] svg{transform:rotate(180deg);color:var(--dsdel-primary)}
.dsdel-filter-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:40;min-width:196px;max-height:260px;overflow:auto;padding:5px;border:1px solid var(--dsdel-border);border-radius:12px;background:var(--dsdel-card);box-shadow:0 12px 32px rgba(15,23,42,.14),0 2px 8px rgba(15,23,42,.06);animation:dsdel-menu-in 130ms cubic-bezier(.22,1,.36,1);transform-origin:top right}
.dsdel-filter-menu[data-placement=top]{top:auto;bottom:calc(100% + 6px);transform-origin:bottom right}
body[data-ds-dark-theme] .dsdel-filter-menu{box-shadow:0 18px 42px rgba(0,0,0,.5)}
.dsdel-filter-option{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:32px;padding:6px 10px;border:none;border-radius:8px;background:transparent;color:var(--dsdel-fg);font-family:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background-color .1s,color .1s}
.dsdel-filter-option span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsdel-filter-option svg{width:13px;height:13px;flex:none;color:var(--dsdel-primary)}
.dsdel-filter-option:hover,.dsdel-filter-option[data-highlighted=true]{background:var(--dsdel-secondary)}
.dsdel-filter-option[data-highlighted=true]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsdel-primary) 35%,transparent)}
.dsdel-filter-option[data-selected=true]{background:color-mix(in srgb,var(--dsdel-primary) 10%,transparent);color:var(--dsdel-primary);font-weight:var(--agy-fw-medium,500)}
.dsdel-banner{padding:11px 14px;border-radius:12px;font-size:12.5px;line-height:18px}
.dsdel-banner.error{color:var(--dsdel-error);background:color-mix(in srgb,var(--dsdel-error) 7%,var(--dsdel-card));border:1px solid color-mix(in srgb,var(--dsdel-error) 30%,var(--dsdel-border))}
.dsdel-banner.notice{color:var(--dsdel-fg-sec);background:var(--dsdel-card);border:1px solid var(--dsdel-border)}
.dsdel-confirm-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 15px;border:1px solid color-mix(in srgb,var(--dsdel-error) 35%,var(--dsdel-border));border-radius:12px;background:color-mix(in srgb,var(--dsdel-error) 6%,var(--dsdel-card))}
.dsdel-confirm-text{min-width:0;font-size:13px;line-height:19px;font-weight:var(--agy-fw-medium,500);color:var(--dsdel-fg)}
.dsdel-confirm-actions{display:flex;gap:8px;flex:none}
.dsdel-button{height:30px;padding:0 13px;border:1px solid var(--dsdel-border);border-radius:9999px;corner-shape:round;background:var(--dsdel-card);color:var(--dsdel-fg-sec);font-family:inherit;font-size:12.5px;font-weight:var(--agy-fw-medium,500);cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.dsdel-button:hover:not(:disabled){background:var(--dsdel-secondary);color:var(--dsdel-fg)}
.dsdel-button.danger{border-color:var(--dsdel-error);background:var(--dsdel-error);color:#ffffff}
.dsdel-button.danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsdel-error) 88%,#000);color:#ffffff}
.dsdel-button:disabled{opacity:.45;cursor:not-allowed}
.dsdel-group{display:flex;flex-direction:column;gap:8px}
.dsdel-group-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:2px 2px 0}
.dsdel-group-title{display:flex;align-items:center;gap:8px;min-width:0;font-size:13.5px;font-weight:var(--agy-fw-semibold,600);color:var(--dsdel-fg)}
.dsdel-group-icon{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:6px;background:color-mix(in srgb,var(--dsdel-primary) 10%,var(--dsdel-card));color:var(--dsdel-primary)}
.dsdel-group-icon svg{width:13px;height:13px;display:block}
.dsdel-group-title span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsdel-group-count{flex:none;display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:9999px;corner-shape:round;background:var(--dsdel-secondary);font-size:11px;font-weight:var(--agy-fw-medium,500);color:var(--dsdel-muted);font-variant-numeric:tabular-nums}
.dsdel-list{border:1px solid var(--dsdel-border);border-radius:12px;overflow:hidden;background:var(--dsdel-card)}
.dsdel-row{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--dsdel-border-subtle);transition:background-color .12s}
.dsdel-row:hover{background:color-mix(in srgb,var(--dsdel-secondary) 42%,transparent)}
.dsdel-row:last-child{border-bottom:none}
.dsdel-row-dot{width:6px;height:6px;flex:none;border-radius:50%;corner-shape:round;background:color-mix(in srgb,var(--dsdel-muted) 45%,transparent)}
.dsdel-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dsdel-row-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;line-height:19px;font-weight:var(--agy-fw-medium,500);color:var(--dsdel-fg)}
.dsdel-row-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsdel-row-date{font-size:12px;line-height:16px;color:var(--dsdel-muted);font-variant-numeric:tabular-nums}
.dsdel-row-tok{display:inline-flex;align-items:center;height:18px;padding:0 7px;border-radius:9999px;corner-shape:round;background:var(--dsdel-secondary);color:var(--dsdel-fg-sec);font-size:11px;font-variant-numeric:tabular-nums}
.dsdel-row-actions{display:flex;align-items:center;gap:6px;flex:none}
.dsdel-icon-button{position:relative;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:9999px;corner-shape:round;background:transparent;color:var(--dsdel-muted);cursor:pointer;transition:background-color .12s,color .12s}
.dsdel-icon-button:hover:not(:disabled){background:color-mix(in srgb,var(--dsdel-error) 10%,transparent);color:var(--dsdel-error)}
.dsdel-icon-button[data-dsdel-tooltip]::after{content:attr(data-dsdel-tooltip);position:absolute;left:50%;bottom:calc(100% + 6px);transform:translate(-50%,3px);padding:4px 8px;border-radius:7px;background:#181a1f;color:#f8fafc;border:1px solid rgba(255,255,255,.1);font-size:11.5px;font-weight:var(--agy-fw-medium,500);line-height:1.3;white-space:nowrap;pointer-events:none;opacity:0;z-index:60;box-shadow:0 6px 16px rgba(15,23,42,.18);transition:opacity .11s,transform .11s}
.dsdel-icon-button[data-dsdel-tooltip]:hover::after,.dsdel-icon-button[data-dsdel-tooltip]:focus-visible::after{opacity:1;transform:translate(-50%,0)}
.dsdel-icon-button svg{width:14px;height:14px;display:block}
.dsdel-unarchive{height:28px;padding:0 12px;border:1px solid var(--dsdel-border);border-radius:9999px;corner-shape:round;background:color-mix(in srgb,var(--dsdel-secondary) 45%,var(--dsdel-card));color:var(--dsdel-fg);font-family:inherit;font-size:12px;font-weight:var(--agy-fw-medium,500);cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.dsdel-unarchive:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsdel-primary) 45%,var(--dsdel-border));background:color-mix(in srgb,var(--dsdel-primary) 9%,var(--dsdel-card));color:var(--dsdel-primary)}
.dsdel-unarchive:disabled{opacity:.45;cursor:not-allowed}
.dsdel-row-confirm{display:flex;align-items:center;gap:6px;flex:none}
.dsdel-row-confirm span{font-size:12px;font-weight:var(--agy-fw-medium,500);color:var(--dsdel-fg-sec);white-space:nowrap}
.dsdel-mini{height:26px;padding:0 10px;border:1px solid var(--dsdel-border);border-radius:9999px;corner-shape:round;background:var(--dsdel-card);color:var(--dsdel-fg-sec);font-family:inherit;font-size:12px;font-weight:var(--agy-fw-medium,500);cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.dsdel-mini:hover:not(:disabled){background:var(--dsdel-secondary);color:var(--dsdel-fg)}
.dsdel-mini.danger{border-color:var(--dsdel-error);background:color-mix(in srgb,var(--dsdel-error) 8%,var(--dsdel-card));color:var(--dsdel-error)}
.dsdel-mini.danger:hover:not(:disabled){background:var(--dsdel-error);color:#ffffff}
.dsdel-mini:disabled{opacity:.45;cursor:not-allowed}
.dsdel-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:48px 20px;border:1px solid var(--dsdel-border);border-radius:12px;background:var(--dsdel-card);color:var(--dsdel-muted)}
.dsdel-empty-halo{display:grid;place-items:center;width:48px;height:48px;border-radius:9999px;corner-shape:round;background:color-mix(in srgb,var(--dsdel-primary) 10%,var(--dsdel-card));color:var(--dsdel-primary)}
.dsdel-empty-halo svg{width:22px;height:22px}
.dsdel-empty-text{font-size:13px;color:var(--dsdel-muted)}
`

    function insertStyle() {
      if (typeof document === 'undefined') return () => {}
      const existing = document.querySelector(`style[data-plugin-css=${JSON.stringify(STYLE_TAG)}]`)
      if (existing !== null) return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = '@que2333/dsh-session-delete'
      tag.dataset.pluginCss = STYLE_TAG
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => {
        tag.remove()
      }
    }

    function SearchIcon() {
      return h(
        'svg',
        { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', 'aria-hidden': true },
        h('circle', { cx: 7, cy: 7, r: 4.2 }),
        h('path', { d: 'M10.2 10.2L13.4 13.4' }),
      )
    }

    function ChevronIcon() {
      return h(
        'svg',
        { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4.5 6.5L8 10l3.5-3.5' }),
      )
    }

    function CheckIcon() {
      return h(
        'svg',
        { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3.5 8.5L6.6 11.5L12.6 4.8' }),
      )
    }

    function ArchiveIcon({ size = 15 }) {
      return h(
        'svg',
        { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('rect', { x: 2.2, y: 3.2, width: 11.6, height: 3, rx: 0.8 }),
        h('path', { d: 'M3.2 6.2v6.1c0 .5.4.9.9.9h7.8c.5 0 .9-.4.9-.9V6.2' }),
        h('path', { d: 'M6.4 8.6h3.2' }),
      )
    }

    function TrashIcon({ size = 15 }) {
      return h(
        'svg',
        { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3 4.6h10' }),
        h('path', { d: 'M6.2 4.6V3.4c0-.5.4-.9.9-.9h1.8c.5 0 .9.4.9.9v1.2' }),
        h('path', { d: 'M4.3 4.6l.6 8.1c.05.65.6 1.15 1.25 1.15h3.7c.65 0 1.2-.5 1.25-1.15l.6-8.1' }),
        h('path', { d: 'M6.8 7.2v4.1M9.2 7.2v4.1' }),
      )
    }

    function CloseIcon() {
      return h(
        'svg',
        {
          width: 11,
          height: 11,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M4 4l8 8M12 4l-8 8' }),
      )
    }

    function codeError(code) {
      const error = new Error(code)
      error.code = code
      return error
    }

    async function callDelete(request) {
      const response = await fetch(ROUTE, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-dsh-session-delete': '1',
        },
        body: JSON.stringify(request.kind === 'all' ? { all: true } : { sessionId: request.sessionId }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || data === null || data.ok !== true) {
        throw codeError(typeof data?.code === 'string' ? data.code : 'FAILED')
      }
      return data
    }

    function errorText(error, t) {
      switch (error?.code) {
        case 'ACTIVE':
        case 'BUSY':
          return t('error.active')
        case 'NOT_ARCHIVED':
          return t('error.notArchived')
        case 'FORBIDDEN':
        case 'ORIGIN':
          return t('error.forbidden')
        default:
          return t('error.failed')
      }
    }

    const dateFormatter = new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    function formatDate(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return ''
      return dateFormatter.format(new Date(ms))
    }

    function workspaceLabel(workspace, t) {
      const title = typeof workspace.title === 'string' ? workspace.title.trim() : ''
      if (title !== '') return title
      const path = typeof workspace.path === 'string' ? workspace.path : ''
      const base = path.split(/[\\/]/).filter(Boolean).at(-1)
      return base !== undefined ? base : t('group.ungrouped')
    }

    function displayTitle(summary, t) {
      const title = typeof summary.title === 'string' ? summary.title.trim() : ''
      return title !== '' ? title : t('untitled')
    }

    function formatTokenBadge(summary) {
      const u = summary?.projectionValues?.tokenUsage
      if (!u) return ''
      const total = (u.uncachedInputTokens ?? 0) + (u.cacheReadTokens ?? 0) + (u.cacheWriteTokens ?? 0) + (u.outputTokens ?? 0)
      if (!Number.isFinite(total) || total <= 0) return ''
      if (total >= 1e9) return `${(total / 1e9).toFixed(1)}B`
      if (total >= 1e6) return `${(total / 1e6).toFixed(1)}M`
      if (total >= 1e3) return `${(total / 1e3).toFixed(1)}K`
      return String(total)
    }

    function ArchivedChatsPage({ useWorkspaces, useSessions, unarchive, t }) {
      const workspaces = useWorkspaces((snapshot) => snapshot)
      const sessions = useSessions((snapshot) => snapshot)
      const [query, setQuery] = React.useState('')
      const [workspaceFilter, setWorkspaceFilter] = React.useState('')
      const [filterOpen, setFilterOpen] = React.useState(false)
      const [filterPlacement, setFilterPlacement] = React.useState('bottom')
      const [filterHighlight, setFilterHighlight] = React.useState(0)
      const [pending, setPending] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const filterRef = React.useRef(null)
      const filterBtnRef = React.useRef(null)
      const suppressFilterClickRef = React.useRef(false)

      React.useEffect(() => {
        if (!filterOpen) return
        const place = () => {
          const rect = filterBtnRef.current?.getBoundingClientRect?.()
          if (!rect) return
          const spaceBelow = (window.innerHeight || 768) - rect.bottom - 12
          const spaceAbove = rect.top - 12
          setFilterPlacement(spaceBelow < 200 && spaceAbove > spaceBelow ? 'top' : 'bottom')
        }
        place()
        const onPointerDown = (event) => {
          if (filterRef.current !== null && !filterRef.current.contains(event.target)) setFilterOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            setFilterOpen(false)
            filterBtnRef.current?.focus()
          } else if (event.key === 'Tab') {
            setFilterOpen(false)
          }
        }
        window.addEventListener('resize', place)
        document.addEventListener('mousedown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          window.removeEventListener('resize', place)
          document.removeEventListener('mousedown', onPointerDown)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [filterOpen])

      const groups = React.useMemo(() => {
        const archivedIds = new Set(workspaces.archivedSessionIds ?? [])
        const accounted = new Set()
        const result = []
        for (const workspace of Array.isArray(workspaces.items) ? workspaces.items : []) {
          const members = []
          for (const id of Array.isArray(workspace.sessionIds) ? workspace.sessionIds : []) {
            if (!archivedIds.has(id)) continue
            const summary = sessions.byId?.[id]
            if (summary === undefined) continue
            accounted.add(id)
            if (summary.origin === 'subagent' || summary.blank === true) continue
            members.push({ id, summary })
          }
          if (members.length === 0) continue
          members.sort((left, right) => (right.summary.updatedAt ?? 0) - (left.summary.updatedAt ?? 0))
          result.push({ key: workspace.workspaceId, label: workspaceLabel(workspace, t), members })
        }
        const stray = []
        for (const id of archivedIds) {
          if (accounted.has(id)) continue
          const summary = sessions.byId?.[id]
          if (summary === undefined) continue
          if (summary.origin === 'subagent' || summary.blank === true) continue
          stray.push({ id, summary })
        }
        if (stray.length > 0) {
          stray.sort((left, right) => (right.summary.updatedAt ?? 0) - (left.summary.updatedAt ?? 0))
          result.push({ key: '', label: t('group.ungrouped'), members: stray })
        }
        return result
      }, [workspaces, sessions, t])

      const total = groups.reduce((sum, group) => sum + group.members.length, 0)
      const filterOptions = React.useMemo(
        () => [
          { value: '', label: t('filter.all') },
          ...groups.filter((group) => group.key !== '').map((group) => ({ value: group.key, label: group.label })),
        ],
        [groups, t],
      )

      React.useEffect(() => {
        if (workspaceFilter === '') return
        if (!groups.some((group) => group.key === workspaceFilter)) setWorkspaceFilter('')
      }, [groups, workspaceFilter])

      const normalizedQuery = query.trim().toLowerCase()
      const visibleGroups = groups
        .filter((group) => workspaceFilter === '' || group.key === workspaceFilter)
        .map((group) => ({
          ...group,
          members: group.members.filter((member) =>
            normalizedQuery === '' ? true : displayTitle(member.summary, t).toLowerCase().includes(normalizedQuery),
          ),
        }))
        .filter((group) => group.members.length > 0)

      const currentFilter =
        filterOptions.find((option) => option.value === workspaceFilter)?.label ?? t('filter.all')

      async function unarchiveOne(id) {
        if (busy) return
        setError(null)
        try {
          await unarchive(id)
        } catch (failure) {
          setError(errorText(failure, t))
        }
      }

      async function deleteOne(id) {
        if (busy) return
        setBusy(true)
        setError(null)
        setNotice(null)
        try {
          await callDelete({ kind: 'one', sessionId: id })
          setPending(null)
        } catch (failure) {
          setError(errorText(failure, t))
          setPending(null)
        } finally {
          setBusy(false)
        }
      }

      async function deleteAll() {
        if (busy) return
        setBusy(true)
        setError(null)
        setNotice(null)
        try {
          const data = await callDelete({ kind: 'all' })
          setPending(null)
          const skipped = Array.isArray(data.skipped) ? data.skipped.length : 0
          if (skipped > 0) {
            const removed = Array.isArray(data.removed) ? data.removed.length : 0
            setNotice(t('notice.skipped', { removed, skipped }))
          }
        } catch (failure) {
          setError(errorText(failure, t))
          setPending(null)
        } finally {
          setBusy(false)
        }
      }

      const row = (member) => {
        const title = displayTitle(member.summary, t)
        const tokenBadge = formatTokenBadge(member.summary)
        const confirming = pending !== null && pending.kind === 'one' && pending.id === member.id
        return h(
          'div',
          { key: member.id, className: 'dsdel-row' },
          h('i', { className: 'dsdel-row-dot', 'aria-hidden': true }),
          h(
            'div',
            { className: 'dsdel-row-main' },
            h('div', { className: 'dsdel-row-title', title }, title),
            h(
              'div',
              { className: 'dsdel-row-meta' },
              h('div', { className: 'dsdel-row-date' }, formatDate(member.summary.updatedAt)),
              tokenBadge !== '' ? h('span', { className: 'dsdel-row-tok' }, `${tokenBadge} Token`) : null,
            ),
          ),
          confirming
            ? h(
                'div',
                { className: 'dsdel-row-confirm' },
                h('span', null, t('confirm.row')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsdel-mini',
                    disabled: busy,
                    onClick: () => setPending(null),
                  },
                  t('cancel'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsdel-mini danger',
                    disabled: busy,
                    onClick: () => deleteOne(member.id),
                  },
                  busy ? t('deleting') : t('delete'),
                ),
              )
            : h(
                'div',
                { className: 'dsdel-row-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsdel-icon-button',
                    'data-dsdel-tooltip': t('delete'),
                    'aria-label': t('delete'),
                    disabled: busy,
                    onClick: () => {
                      setError(null)
                      setNotice(null)
                      setPending({ kind: 'one', id: member.id })
                    },
                  },
                  h(TrashIcon),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsdel-unarchive',
                    disabled: busy,
                    onClick: () => unarchiveOne(member.id),
                  },
                  t('unarchive'),
                ),
              ),
        )
      }

      return h(
        'div',
        { className: 'dsdel-page' },
        h(
          'div',
          { className: 'dsdel-header' },
          h(
            'div',
            { className: 'dsdel-heading' },
            h('span', { className: 'dsdel-heading-icon', 'aria-hidden': true }, h(ArchiveIcon, { size: 16 })),
            h(
              'div',
              { className: 'dsdel-heading-copy' },
              h('h1', { className: 'dsdel-title' }, t('page.title')),
              h('p', { className: 'dsdel-subtitle' }, t('page.subtitle', { count: total })),
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'dsdel-danger-button',
              disabled: busy || total === 0,
              onClick: () => {
                setError(null)
                setNotice(null)
                setPending({ kind: 'all' })
              },
            },
            h(TrashIcon, { size: 14 }),
            t('deleteAll'),
          ),
        ),
        error === null ? null : h('div', { className: 'dsdel-banner error', role: 'alert' }, error),
        notice === null ? null : h('div', { className: 'dsdel-banner notice' }, notice),
        pending !== null && pending.kind === 'all'
          ? h(
              'div',
              { className: 'dsdel-confirm-bar' },
              h('span', { className: 'dsdel-confirm-text' }, t('confirm.all', { count: total })),
              h(
                'div',
                { className: 'dsdel-confirm-actions' },
                h(
                  'button',
                  { type: 'button', className: 'dsdel-button', disabled: busy, onClick: () => setPending(null) },
                  t('cancel'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsdel-button danger',
                    disabled: busy,
                    onClick: deleteAll,
                  },
                  busy ? t('deleting') : t('delete'),
                ),
              ),
            )
          : null,
        h(
          'div',
          { className: 'dsdel-toolbar' },
          h(
            'div',
            { className: 'dsdel-search' },
            h(SearchIcon),
            h('input', {
              className: 'dsdel-input',
              type: 'search',
              value: query,
              placeholder: t('search.placeholder'),
              'aria-label': t('search.placeholder'),
              onChange: (event) => setQuery(event.target.value),
            }),
            query !== ''
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsdel-search-clear',
                    'aria-label': t('cancel'),
                    onClick: () => setQuery(''),
                  },
                  h(CloseIcon),
                )
              : null,
          ),
          h(
            'div',
            { className: 'dsdel-filter', ref: filterRef },
            h(
              'button',
              {
                ref: filterBtnRef,
                type: 'button',
                role: 'combobox',
                className: 'dsdel-filter-button',
                'aria-haspopup': 'listbox',
                'aria-expanded': filterOpen,
                onClick: () => {
                  if (suppressFilterClickRef.current) {
                    suppressFilterClickRef.current = false
                    return
                  }
                  const curIdx = Math.max(0, filterOptions.findIndex((o) => o.value === workspaceFilter))
                  setFilterHighlight(curIdx)
                  setFilterOpen((open) => !open)
                },
                onKeyDown: (event) => {
                  if (!filterOptions.length) return
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    if (!filterOpen) {
                      const curIdx = Math.max(0, filterOptions.findIndex((o) => o.value === workspaceFilter))
                      setFilterHighlight(curIdx)
                      setFilterOpen(true)
                      return
                    }
                    const step = event.key === 'ArrowDown' ? 1 : -1
                    setFilterHighlight((idx) => (idx + step + filterOptions.length) % filterOptions.length)
                  } else if (event.key === 'Home' && filterOpen) {
                    event.preventDefault()
                    setFilterHighlight(0)
                  } else if (event.key === 'End' && filterOpen) {
                    event.preventDefault()
                    setFilterHighlight(filterOptions.length - 1)
                  } else if ((event.key === 'Enter' || event.key === ' ') && filterOpen) {
                    event.preventDefault()
                    event.stopPropagation()
                    suppressFilterClickRef.current = true
                    setTimeout(() => { suppressFilterClickRef.current = false }, 50)
                    const target = filterOptions[filterHighlight]
                    if (target) setWorkspaceFilter(target.value)
                    setFilterOpen(false)
                    filterBtnRef.current?.focus()
                  }
                },
              },
              h('span', null, currentFilter),
              h(ChevronIcon),
            ),
            filterOpen
              ? h(
                  'div',
                  { className: 'dsdel-filter-menu', role: 'listbox', 'data-placement': filterPlacement },
                  filterOptions.map((option, idx) =>
                    h(
                      'button',
                      {
                        key: option.value === '' ? '__all__' : option.value,
                        type: 'button',
                        role: 'option',
                        tabIndex: -1,
                        className: 'dsdel-filter-option',
                        'data-selected': option.value === workspaceFilter,
                        'data-highlighted': idx === filterHighlight ? 'true' : undefined,
                        'aria-selected': option.value === workspaceFilter,
                        onMouseEnter: () => setFilterHighlight(idx),
                        onClick: () => {
                          setWorkspaceFilter(option.value)
                          setFilterOpen(false)
                          filterBtnRef.current?.focus()
                        },
                      },
                      h('span', null, option.label),
                      option.value === workspaceFilter ? h(CheckIcon) : null,
                    ),
                  ),
                )
              : null,
          ),
        ),
        total === 0
          ? h(
              'div',
              { className: 'dsdel-empty' },
              h('span', { className: 'dsdel-empty-halo', 'aria-hidden': true }, h(ArchiveIcon, { size: 22 })),
              h('div', { className: 'dsdel-empty-text' }, t('empty.none')),
            )
          : visibleGroups.length === 0
            ? h(
                'div',
                { className: 'dsdel-empty' },
                h('span', { className: 'dsdel-empty-halo', 'aria-hidden': true }, h(ArchiveIcon, { size: 22 })),
                h('div', { className: 'dsdel-empty-text' }, t('empty.filter')),
              )
            : visibleGroups.map((group) =>
                h(
                  'section',
                  { key: group.key === '' ? '__ungrouped__' : group.key, className: 'dsdel-group' },
                  h(
                    'div',
                    { className: 'dsdel-group-header' },
                    h('div', { className: 'dsdel-group-title' }, h('span', { className: 'dsdel-group-icon', 'aria-hidden': true }, h(ArchiveIcon, { size: 13 })), h('span', null, group.label)),
                    h('span', { className: 'dsdel-group-count' }, t('group.count', { count: group.members.length })),
                  ),
                  h('div', { className: 'dsdel-list' }, group.members.map(row)),
                ),
              ),
      )
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(insertStyle, 'session-delete: styles')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-delete: dictionaries')
        const t = ctx.locale.bind(NS)
        const uiWorkspace = ctx.uiWorkspace

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: 'archived-sessions',
              order: 17,
              locale: NS,
              label: () => t('nav.archived'),
              inject: () => ({
                unarchive: (sessionId) => uiWorkspace.unarchiveSession(sessionId),
              }),
            },
            ArchivedChatsPage,
          ),
        )
      },
    }
  },
})
