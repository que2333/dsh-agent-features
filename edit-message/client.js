window.__ModuleLoader__.load({
  id: '@que2333/dsh-edit-message',
  factory(require) {
    const React = require('react')
    const ReactDOM = (() => {
      try {
        return require('react-dom')
      } catch {
        return null
      }
    })()
    const h = React.createElement
    const NS = 'edit-message'

    /** Simplified Chinese dictionary (key-set source of truth). */
    const zh = {
      'action.edit': '编辑消息',
      'action.revert': '撤回消息',
      'action.copy': '复制',
      'action.copied': '已复制',
      'editor.banner': '正在编辑此条消息（发送后将从此处重新生成）',
      'editor.sendingBanner': '正在重新发送并从此处重新生成…',
      'editor.placeholder': '编辑消息…',
      'editor.cancel': '取消',
      'editor.revert': '撤回',
      'editor.send': '发送',
      'editor.sending': '发送中…',
      'editor.failed': '重发失败，请重试',
      'editor.busy': '会话正忙，请稍后重试',
      'editor.busyTurn': '请等待当前轮次结束后再编辑消息。',
      'editor.stale': '这条消息已变化，请刷新后重试',
      'editor.missing': '找不到这条会话',
      'editor.unavailable': '当前无法编辑这条消息',
      'editor.timeout': '发送超时，原消息未更改，请重试',
      'editor.resume': '会话恢复失败，原消息未更改，请重试',
      'editor.recovery': '回退失败，原消息已保留，请重启 Harness 后重试',
      'revert.title': '确认撤回',
      'revert.loading': '正在检查此轮及之后的文件更改…',
      'revert.noChanges': '此次撤回不会更改任何文件。',
      'revert.noCheckpoint': '此次撤回不会更改任何文件（该轮次未记录文件快照）。',
      'revert.willRestore': '将撤回对话记录，并还原以下 {count} 个文件的更改：',
      'revert.keepFiles': '将仅撤回对话记录，保留当前工作区的 {count} 个文件更改。',
      'revert.restoreLabel': '还原文件更改',
      'revert.action.restore': '恢复',
      'revert.action.delete': '删除',
      'revert.action.recreate': '重建',
      'revert.action.oversized': '过大跳过',
      'revert.confirm': '确认撤回',
      'revert.reverting': '撤回中…',
      'revert.failed': '撤回失败，请重试',
      'revert.busyTurn': '请等待当前轮次结束后再撤回消息。',
      'clock.md': '{m}月{d}日',
      'clock.ymd': '{y}年{m}月{d}日',
    }
    /** English dictionary, checked complete against the zh key set. */
    const en = {
      'action.edit': 'Edit message',
      'action.revert': 'Withdraw message',
      'action.copy': 'Copy',
      'action.copied': 'Copied',
      'editor.banner': 'Editing message (sending will regenerate from this turn)',
      'editor.sendingBanner': 'Resending and regenerating from this turn…',
      'editor.placeholder': 'Edit message…',
      'editor.cancel': 'Cancel',
      'editor.revert': 'Withdraw',
      'editor.send': 'Send',
      'editor.sending': 'Sending…',
      'editor.failed': 'Could not resend. Try again.',
      'editor.busy': 'The conversation is busy. Try again shortly.',
      'editor.busyTurn': 'Wait for the current turn to finish before editing.',
      'editor.stale': 'This message changed. Refresh and try again.',
      'editor.missing': 'This conversation could not be found.',
      'editor.unavailable': 'This message cannot be edited right now.',
      'editor.timeout': 'Sending timed out. The original message was not changed. Try again.',
      'editor.resume': 'The conversation could not be resumed. The original message was not changed.',
      'editor.recovery': 'The rewind failed and the original message was kept. Restart Harness and try again.',
      'revert.title': 'Confirm Undo',
      'revert.loading': 'Checking file changes since this turn…',
      'revert.noChanges': 'This undo action will not make any code changes.',
      'revert.noCheckpoint': 'This undo action will not make any code changes (no snapshot recorded for this turn).',
      'revert.willRestore': 'Conversation will rewind and revert changes to {count} file(s):',
      'revert.keepFiles': 'Conversation will rewind while keeping changes to {count} file(s).',
      'revert.restoreLabel': 'Revert file changes',
      'revert.action.restore': 'Restore',
      'revert.action.delete': 'Delete',
      'revert.action.recreate': 'Recreate',
      'revert.action.oversized': 'Skipped (>10MB)',
      'revert.confirm': 'Confirm',
      'revert.reverting': 'Undoing…',
      'revert.failed': 'Could not withdraw. Try again.',
      'revert.busyTurn': 'Wait for the current turn to finish before withdrawing.',
      'clock.md': '{m}/{d}',
      'clock.ymd': '{y}/{m}/{d}',
    }

    const STYLE_TAG = '@que2333/dsh-edit-message/EditMessageRow.css'
    const CSS = `
.dshem-row{display:flex;flex-direction:column;align-items:flex-end;gap:6px;width:100%}
.dshem-row[data-dshem-editing-target]{align-items:stretch!important}
.dshem-row[data-dshem-editing-target] > :not([data-dshem-editor-slot]){display:none!important}
[data-dshem-editor-slot]{box-sizing:border-box;width:100%;display:flex;flex-direction:column;gap:6px}
.dshem-banner{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1,rgba(15,23,42,.1));background:var(--dsw-alias-interactive-bg-hover,rgba(15,23,42,.04));color:var(--dsw-alias-label-secondary,#525866);font-size:13px;line-height:1.4;user-select:none}
body[data-ds-dark-theme] .dshem-banner{border-color:rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:var(--dsw-alias-label-secondary,#cbd5e1)}
.dshem-banner-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshem-banner-actions{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}
.dshem-banner-cancel,.dshem-banner-revert,.dshem-banner-danger{flex-shrink:0;height:26px;padding:0 10px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1,rgba(15,23,42,.12));background:var(--dsw-alias-bg-base,#ffffff);color:var(--dsw-alias-label-primary,#0f172a);font-family:inherit;font-size:12.5px;font-weight:var(--agy-fw-medium,500);line-height:1;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s,opacity .12s}
.dshem-banner-cancel:hover:not(:disabled),.dshem-banner-revert:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#f3f4f6)}
.dshem-banner-revert{color:var(--dsw-alias-label-secondary,#4b5563)}
.dshem-banner-revert:hover:not(:disabled){color:var(--dsw-alias-state-error-primary,#dc2626);border-color:rgba(220,38,38,.28);background:rgba(220,38,38,.06)}
.dshem-banner-danger{border-color:#dc2626;background:#dc2626;color:#ffffff}
.dshem-banner-danger:hover:not(:disabled){border-color:#b91c1c;background:#b91c1c}
.dshem-banner-cancel:focus-visible,.dshem-banner-revert:focus-visible,.dshem-banner-danger:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
.dshem-banner-cancel:disabled,.dshem-banner-revert:disabled,.dshem-banner-danger:disabled{opacity:.48;cursor:not-allowed}
body[data-ds-dark-theme] .dshem-banner-cancel,body[data-ds-dark-theme] .dshem-banner-revert{border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:var(--dsw-alias-label-primary,#f8fafc)}
body[data-ds-dark-theme] .dshem-banner-cancel:hover:not(:disabled){background:rgba(255,255,255,.14)}
body[data-ds-dark-theme] .dshem-banner-revert:hover:not(:disabled){border-color:rgba(248,113,113,.38);background:rgba(239,68,68,.16);color:#fca5a5}
body[data-ds-dark-theme] .dshem-banner-danger{border-color:#ef4444;background:#ef4444;color:#ffffff}
body[data-ds-dark-theme] .dshem-banner-danger:hover:not(:disabled){border-color:#dc2626;background:#dc2626}
.dshem-modal-backdrop{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,23,42,.26);backdrop-filter:blur(2px)}
body[data-ds-dark-theme] .dshem-modal-backdrop{background:rgba(0,0,0,.56)}
.dshem-modal{box-sizing:border-box;width:min(460px,100%);padding:18px 20px;border-radius:16px;border:1px solid var(--dsw-alias-border-l1,rgba(15,23,42,.1));background:var(--dsw-alias-bg-base,#ffffff);color:var(--dsw-alias-label-primary,#111827);box-shadow:0 20px 56px rgba(15,23,42,.18),0 4px 14px rgba(15,23,42,.08);display:flex;flex-direction:column;gap:14px;font-family:inherit}
body[data-ds-dark-theme] .dshem-modal{border-color:rgba(255,255,255,.12);background:#1f2229;color:#f3f4f6;box-shadow:0 24px 64px rgba(0,0,0,.56)}
.dshem-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dshem-modal-title{margin:0;font-size:16px;font-weight:600;line-height:1.35;color:var(--dsw-alias-label-primary,#111827)}
body[data-ds-dark-theme] .dshem-modal-title{color:#f8fafc}
.dshem-modal-close{width:28px;height:28px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-tertiary,#6b7280);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .12s,color .12s}
.dshem-modal-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(15,23,42,.06));color:var(--dsw-alias-label-primary,#111827)}
.dshem-modal-close:focus-visible{outline:2px solid #0066cc;outline-offset:1px}
.dshem-modal-close:disabled{opacity:.42;cursor:not-allowed}
body[data-ds-dark-theme] .dshem-modal-close{color:#9ca3af}
body[data-ds-dark-theme] .dshem-modal-close:hover:not(:disabled){background:rgba(255,255,255,.08);color:#f8fafc}
.dshem-modal-desc{margin:0;font-size:13.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#6b7280)}
body[data-ds-dark-theme] .dshem-modal-desc{color:#9ca3af}
.dshem-modal-files{max-height:148px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1,rgba(15,23,42,.08));background:var(--dsw-alias-interactive-bg-hover,rgba(15,23,42,.03))}
body[data-ds-dark-theme] .dshem-modal-files{border-color:rgba(255,255,255,.09);background:rgba(255,255,255,.04)}
.dshem-modal-file{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;line-height:1.4;color:var(--dsw-alias-label-primary,#1f2937)}
body[data-ds-dark-theme] .dshem-modal-file{color:#e5e7eb}
.dshem-modal-file-path{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}
.dshem-modal-file-tag{flex-shrink:0;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:500;background:rgba(0,102,204,.1);color:#0066cc}
.dshem-modal-file-tag[data-action="delete"]{background:rgba(220,38,38,.1);color:#dc2626}
.dshem-modal-file-tag[data-action="recreate"]{background:rgba(22,163,74,.1);color:#15803d}
.dshem-modal-file-tag[data-action="oversized"]{background:rgba(107,114,128,.14);color:#6b7280}
body[data-ds-dark-theme] .dshem-modal-file-tag{background:rgba(59,130,246,.2);color:#93c5fd}
body[data-ds-dark-theme] .dshem-modal-file-tag[data-action="delete"]{background:rgba(239,68,68,.2);color:#fca5a5}
body[data-ds-dark-theme] .dshem-modal-file-tag[data-action="recreate"]{background:rgba(34,197,94,.2);color:#86efac}
.dshem-modal-check{display:inline-flex;align-items:center;gap:9px;width:fit-content;font-size:14px;line-height:1.4;color:var(--dsw-alias-label-primary,#111827);cursor:pointer;user-select:none}
body[data-ds-dark-theme] .dshem-modal-check{color:#f3f4f6}
.dshem-modal-check[data-disabled]{opacity:.55;cursor:not-allowed}
.dshem-check-input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.dshem-check-box{position:relative;width:18px;height:18px;border-radius:5px;border:1.5px solid var(--dsw-alias-border-l2,rgba(15,23,42,.26));background:var(--dsw-alias-bg-base,#ffffff);display:inline-flex;align-items:center;justify-content:center;color:#ffffff;transition:background-color .12s,border-color .12s,box-shadow .12s;flex-shrink:0}
body[data-ds-dark-theme] .dshem-check-box{border-color:rgba(255,255,255,.26);background:rgba(255,255,255,.04)}
.dshem-check-input:checked + .dshem-check-box{border-color:#0066cc;background:#0066cc}
.dshem-check-input:focus-visible + .dshem-check-box{box-shadow:0 0 0 2px rgba(0,102,204,.28)}
.dshem-modal-foot{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding-top:4px}
.dshem-modal-cancel{height:34px;padding:0 12px;border:none;border-radius:9999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font-family:inherit;font-size:13.5px;font-weight:500;cursor:pointer;transition:background-color .12s,color .12s}
.dshem-modal-cancel:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(15,23,42,.05));color:var(--dsw-alias-label-primary,#111827)}
.dshem-modal-cancel:focus-visible{outline:2px solid #0066cc;outline-offset:2px}
.dshem-modal-cancel:disabled{opacity:.42;cursor:not-allowed}
body[data-ds-dark-theme] .dshem-modal-cancel{color:#9ca3af}
body[data-ds-dark-theme] .dshem-modal-cancel:hover:not(:disabled){background:rgba(255,255,255,.08);color:#f8fafc}
.dshem-modal-confirm{height:36px;padding:0 18px;border:none;border-radius:9999px;corner-shape:round;background:#0066cc;color:#ffffff;font-family:inherit;font-size:13.5px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;transition:background-color .12s,opacity .12s}
.dshem-modal-confirm:hover:not(:disabled){background:#0052a3}
.dshem-modal-confirm:focus-visible{outline:2px solid #0066cc;outline-offset:2px}
.dshem-modal-confirm:disabled{opacity:.5;cursor:not-allowed}
body[data-ds-dark-theme] .dshem-modal-confirm{background:#2563eb}
body[data-ds-dark-theme] .dshem-modal-confirm:hover:not(:disabled){background:#1d4ed8}
.dshem-enter-glyph{font-size:12px;opacity:.9}
.dshem-composer-mount{width:100%}
.dshem-composer-mount [data-composer-card]{width:100%!important;max-width:100%!important;margin:0!important}
.dshem-composer-mount[data-dshem-sending]{opacity:.76;pointer-events:none}
@container (min-width: 420px){
  [data-composer-card] [data-model-compact] > *{--dsh-composer-model-text-display:block;--dsh-composer-model-icon-display:none}
  [data-composer-card] [data-model-compact] > :last-child{flex:0 1 auto;min-width:0;max-width:100%;gap:8px}
  [data-composer-card] [data-model-compact] > :last-child > :first-child,[data-composer-card] [data-model-compact] > :last-child > :first-child > *{min-width:0;flex:0 1 auto}
  [data-composer-card] [data-model-compact] > :last-child button[aria-haspopup="menu"]{max-width:clamp(96px,34cqw,240px)}
}
@container (min-width: 420px) and (max-width: 560px){
  [data-composer-card] [data-model-compact] > :last-child button[aria-haspopup="menu"]{max-width:clamp(84px,26cqw,160px)}
}
.dshem-actions{display:flex;align-items:center;gap:4px;height:calc(28px + var(--dsh-content-font-delta,0px))}
.dshem-time{color:var(--dsw-alias-label-tertiary);font-size:var(--dsh-content-font-size-secondary,12.5px);line-height:calc(24px + var(--dsh-content-font-delta,0px));white-space:nowrap;padding-right:8px;font-variant-numeric:tabular-nums}
.dshem-action{position:relative;width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));border-radius:8px;border:none;background:transparent;color:var(--dsw-alias-label-tertiary);display:inline-flex;align-items:center;justify-content:center;padding:6px;cursor:pointer;transition:background-color .12s,color .12s}
.dshem-action[data-dshem-tooltip]::after{content:attr(data-dshem-tooltip);position:absolute;left:50%;bottom:calc(100% + 6px);transform:translate(-50%,3px);padding:4px 8px;border-radius:7px;background:#181a1f;color:#f8fafc;border:1px solid rgba(255,255,255,.1);font-size:11.5px;font-weight:var(--agy-fw-medium,500);line-height:1.3;white-space:nowrap;pointer-events:none;opacity:0;z-index:60;box-shadow:0 6px 16px rgba(15,23,42,.18);transition:opacity .11s,transform .11s}
.dshem-action[data-dshem-tooltip]:hover::after,.dshem-action[data-dshem-tooltip]:focus-visible::after{opacity:1;transform:translate(-50%,0)}
.dshem-action:hover,.dshem-action:focus-visible{background:var(--dsw-alias-interactive-bg-hover,#f3f4f6);color:var(--dsw-alias-label-primary)}
.dshem-action:focus-visible{outline:2px solid #2563eb;outline-offset:1px}
.dshem-action svg{width:calc(15px + var(--dsh-content-font-delta,0px));height:calc(15px + var(--dsh-content-font-delta,0px));display:block}
.dshem-editor{box-sizing:border-box;width:100%;background:var(--dsw-specific-input-major,var(--dsw-alias-bg-base,#ffffff));border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1,#e5e7eb));border-radius:var(--dsw-radius-panel,16px);padding:12px 14px 10px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--dsw-elevation-soft,0 4px 16px rgba(15,23,42,.06));transition:border-color .14s,box-shadow .14s}
.dshem-editor:focus-within{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.14),0 4px 16px rgba(15,23,42,.08)}
body[data-ds-dark-theme] .dshem-editor{background:#1c1e23;border-color:rgba(255,255,255,.12);box-shadow:0 8px 24px rgba(0,0,0,.35)}
body[data-ds-dark-theme] .dshem-editor:focus-within{border-color:#3b82f6;box-shadow:0 0 0 2px rgba(59,130,246,.2),0 8px 24px rgba(0,0,0,.4)}
.dshem-input{box-sizing:border-box;width:100%;min-height:calc(22px + var(--dsh-content-font-delta,0px));max-height:40vh;margin:0;padding:0;border:none;outline:none;background:transparent;resize:none;overflow-y:auto;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:var(--dsh-content-font-size,14px);line-height:calc(22px + var(--dsh-content-font-delta,0px));white-space:pre-wrap;word-break:break-word}
.dshem-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.dshem-editor-actions{display:flex;justify-content:flex-end;gap:8px;padding-top:2px}
.dshem-button{height:30px;padding:0 15px;border-radius:9999px;corner-shape:round;border:1px solid transparent;font-family:inherit;font-size:12.5px;font-weight:var(--agy-fw-medium,500);line-height:1;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s,opacity .12s}
.dshem-button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
.dshem-button:disabled{opacity:.42;cursor:not-allowed}
.dshem-send{border-color:#2563eb;background:#2563eb;color:#ffffff}
.dshem-send:hover:not(:disabled){border-color:#1d4ed8;background:#1d4ed8}
body[data-ds-dark-theme] .dshem-send{border-color:#3b82f6;background:#3b82f6}
body[data-ds-dark-theme] .dshem-send:hover:not(:disabled){border-color:#2563eb;background:#2563eb}
.dshem-error{padding:7px 11px;border-radius:9px;border:1px solid rgba(220,38,38,.28);background:rgba(220,38,38,.07);color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12.5px;line-height:17px}
.dshem-error:empty{display:none}
.dshem-notice{align-self:flex-end;max-width:100%;padding:5px 10px;border-radius:8px;border:1px solid rgba(220,38,38,.24);background:rgba(220,38,38,.06);color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:16px}
@media (hover:hover){
  .dshem-actions{opacity:0;transition:opacity 100ms ease}
  .dshem-row:hover .dshem-actions,.dshem-row:focus-within .dshem-actions{opacity:1}
}
`

    function insertStyle() {
      if (typeof document === 'undefined') return () => {}
      const existing = document.querySelector(`style[data-plugin-css=${JSON.stringify(STYLE_TAG)}]`)
      if (existing !== null) return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = '@que2333/dsh-edit-message'
      tag.dataset.pluginCss = STYLE_TAG
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => {
        tag.remove()
      }
    }

    function CopyIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 5.6, y: 5.6, width: 7.2, height: 7.2, rx: 1.5 }),
        h('path', {
          d: 'M10.4 5.6V4.2c0-.9-.7-1.6-1.6-1.6H4.2c-.9 0-1.6.7-1.6 1.6v4.6c0 .9.7 1.6 1.6 1.6h1.4',
        }),
      )
    }

    function CheckIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M3.6 8.4l2.9 2.9 5.9-6.6' }),
      )
    }

    function PencilIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M3.2 12.8l.4-2.5 7.2-7.2a1.4 1.4 0 0 1 2 0l.1.1a1.4 1.4 0 0 1 0 2L5.7 12.4z' }),
        h('path', { d: 'M9.9 4.2l2 2' }),
      )
    }

    function UndoIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M5.5 3.6L2.6 6.5l2.9 2.9' }),
        h('path', { d: 'M3 6.5h6.1a3.6 3.6 0 1 1 0 7.2H6.5' }),
      )
    }

    function CloseIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 15,
          height: 15,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M4 4l8 8M12 4l-8 8' }),
      )
    }

    function CheckboxCheckIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 12 12',
          width: 11,
          height: 11,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M2.3 6.2l2.4 2.5 5-5.3' }),
      )
    }

    /** Split message content the way the shipped user-message row does. */
    function prepareContent(data) {
      const blocks = Array.isArray(data.content) ? data.content : []
      let text = ''
      const attachments = []
      const extraBlocks = []
      for (const block of blocks) {
        if (block === null || typeof block !== 'object') {
          extraBlocks.push(block)
        } else if (block.type === 'text' && typeof block.text === 'string') {
          text += block.text
        } else if (block.type === 'image' && block.attachment !== undefined) {
          attachments.push({ type: 'image', image: { attachment: block.attachment } })
        } else if (block.type === 'file' && block.attachment !== undefined) {
          attachments.push({ type: 'file', file: block.attachment })
        } else {
          extraBlocks.push(block)
        }
      }
      const referenceLabels = Array.isArray(data.referenceLabels) ? data.referenceLabels : undefined
      const skillNames = Array.isArray(data.skillNames) ? data.skillNames : undefined
      const content = {
        text,
        attachments,
        extraBlocks,
        ...(referenceLabels === undefined ? {} : { referenceLabels }),
      }
      const facts = {
        ...(referenceLabels === undefined ? {} : { sessionLabels: referenceLabels }),
        ...(skillNames === undefined ? {} : { skillNames }),
      }
      return { text, content, facts }
    }

    function pad2(value) {
      return value < 10 ? `0${value}` : String(value)
    }

    function clockText(time, t) {
      if (typeof time !== 'number' || !Number.isFinite(time)) return ''
      const d = new Date(time)
      const now = new Date()
      const clock = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
        return clock
      }
      const params = { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }
      const day = d.getFullYear() === now.getFullYear() ? t('clock.md', params) : t('clock.ymd', params)
      return `${day} ${clock}`
    }

    async function writeClipboard(text) {
      if (typeof navigator === 'undefined' || navigator.clipboard === undefined) return false
      if (typeof navigator.clipboard.writeText !== 'function') return false
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        return false
      }
    }

    function rewriteErrorText(error, t, fallbackKey = 'editor.failed') {
      const code = typeof error?.code === 'string' ? error.code : undefined
      if (code === 'BUSY') return t('editor.busy')
      if (code === 'STALE' || code === 'BAD_SEQ') return t('editor.stale')
      if (code === 'NOT_FOUND' || code === 'NO_LOG') return t('editor.missing')
      if (code === 'UNAVAILABLE' || code === 'FORBIDDEN') return t('editor.unavailable')
      if (code === 'ACCEPT_TIMEOUT') return t('editor.timeout')
      if (code === 'RESUME_FAILED') return t('editor.resume')
      if (code === 'RECOVERY') return t('editor.recovery')
      return t(fallbackKey)
    }

    function clientTimeZone() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone
      } catch {
        return undefined
      }
    }

    function findComposerInput(card) {
      if (!card) return null
      return (
        card.querySelector('[data-composer-input]') ||
        card.querySelector('[contenteditable="true"][role="textbox"]') ||
        card.querySelector('textarea') ||
        card.querySelector('[contenteditable="true"]')
      )
    }

    function isEditableComposerCard(card) {
      if (!card || card.isConnected === false) return false
      if (card.closest('[data-dshem-editor-slot]')) return false
      const input = findComposerInput(card)
      if (!input) return false
      if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') return !input.disabled && !input.readOnly
      const ce = input.getAttribute('contenteditable')
      if (ce === 'false') return false
      return input.isContentEditable || ce === 'true' || ce === '' || input.hasAttribute('data-composer-input')
    }

    /** Locate the conversation's live native composer card nearest to the edited user row. */
    function findNativeComposer(rowEl) {
      if (typeof document === 'undefined') return null
      let scope = rowEl?.parentElement || null
      while (scope) {
        const cards = scope.querySelectorAll('[data-composer-card]')
        for (const card of cards) {
          if (isEditableComposerCard(card)) return card
        }
        scope = scope.parentElement
      }
      const fallbackCards = document.querySelectorAll('[data-composer-card]')
      for (const card of fallbackCards) {
        if (isEditableComposerCard(card)) return card
      }
      return null
    }

    function extractEditableText(el) {
      if (!el) return ''
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        return typeof el.value === 'string' ? el.value : ''
      }
      const blocks = el.querySelectorAll(':scope > p, :scope > div')
      if (blocks.length > 0) {
        return [...blocks]
          .map((block) => (block.textContent || '').replace(/\u200B/g, ''))
          .join('\n')
      }
      const raw = typeof el.innerText === 'string' ? el.innerText : (el.textContent || '')
      return raw.replace(/\r\n/g, '\n').replace(/\u200B/g, '')
    }

    function readComposerText(card, liveDraft) {
      if (typeof liveDraft === 'string') return liveDraft
      return extractEditableText(findComposerInput(card))
    }

    function writeComposerText(card, text, inputActions) {
      const value = typeof text === 'string' ? text : ''
      if (typeof inputActions?.setDraft === 'function') {
        inputActions.setDraft(value)
        return true
      }
      const el = findComposerInput(card)
      if (!el) return false
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        const win = el.ownerDocument?.defaultView || globalThis.window
        const proto = el.tagName === 'TEXTAREA' ? win?.HTMLTextAreaElement?.prototype : win?.HTMLInputElement?.prototype
        const setter = proto && Object.getOwnPropertyDescriptor(proto, 'value')?.set
        if (setter) setter.call(el, value)
        else el.value = value
        const EventCtor = win?.Event || globalThis.Event
        if (EventCtor) el.dispatchEvent(new EventCtor('input', { bubbles: true }))
        return true
      }
      el.textContent = value
      const win = el.ownerDocument?.defaultView || globalThis.window
      const EventCtor = win?.Event || globalThis.Event
      if (EventCtor) el.dispatchEvent(new EventCtor('input', { bubbles: true }))
      return true
    }

    function focusComposerAtEnd(card) {
      const el = findComposerInput(card)
      if (!el) return
      try {
        el.focus({ preventScroll: true })
      } catch {
        try {
          el.focus()
        } catch {}
      }
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        const end = (el.value || '').length
        try {
          el.setSelectionRange(end, end)
        } catch {}
        return
      }
      try {
        const doc = el.ownerDocument
        const win = doc?.defaultView || globalThis.window
        const selection = win?.getSelection?.()
        if (!selection || typeof doc?.createRange !== 'function') return
        const range = doc.createRange()
        range.selectNodeContents(el)
        range.collapse(false)
        selection.removeAllRanges()
        selection.addRange(range)
      } catch {}
    }

    function hasOpenPopup(card) {
      if (typeof document === 'undefined') return false
      const selectors = [
        '[role="listbox"]',
        '[role="menu"]',
        '[data-select-popup]',
        '[data-testid="agy-context-popup"]',
        '[data-testid="agy-stats-popup"]',
      ]
      for (const selector of selectors) {
        const nodes = document.querySelectorAll(selector)
        for (const node of nodes) {
          if (!node || node.hidden || node.getAttribute('aria-hidden') === 'true') continue
          const win = node.ownerDocument?.defaultView || globalThis.window
          const style = typeof win?.getComputedStyle === 'function' ? win.getComputedStyle(node) : null
          if (!style || (style.display !== 'none' && style.visibility !== 'hidden')) return true
        }
      }
      if (card && card.querySelector('[aria-expanded="true"][aria-haspopup]')) return true
      return false
    }

    function isNativeSendButton(target, card) {
      const btn = target?.closest?.('button')
      if (!btn || !card || !card.contains(btn)) return false
      if (btn.hasAttribute('data-composer-send')) return true
      if (btn.getAttribute('aria-haspopup')) return false
      const label = (btn.getAttribute('aria-label') || '').trim()
      if (/^(停止|Stop|中止|Abort|取消|Cancel)$/i.test(label)) return false
      if (btn.querySelector('svg rect[x="3"][y="3"][width="10"][height="10"]')) return false
      if (/(^|\b)(发送|发送消息|队列发送|插队发送|Send|Send message|Queue|Steer|Continue|继续)(\b|$)/i.test(label)) {
        return true
      }
      if (btn.hasAttribute('data-sending') || btn.getAttribute('aria-busy') === 'true') return true
      const path = btn.querySelector('svg path')
      if (path && (path.getAttribute('d') || '').startsWith('M8.3125 0.980183')) return true
      if (typeof btn.className === 'string' && /(?:^|\s|_)primary(?:_|$|\s)/i.test(btn.className)) return true
      return false
    }

    function restoreCardHome(record) {
      if (!record || record.restored) return
      record.restored = true
      const { card, homeParent, homeNext, savedDraft, inputActions } = record
      try {
        if (card && homeParent && homeParent.isConnected !== false) {
          if (homeNext && homeNext.parentNode === homeParent) {
            homeParent.insertBefore(card, homeNext)
          } else {
            const dock = homeParent.querySelector(':scope > [data-composer-dock]')
            if (dock && dock.parentNode === homeParent) homeParent.insertBefore(card, dock)
            else homeParent.appendChild(card)
          }
        }
      } catch (error) {
        console.warn('[edit-message] could not restore native composer home:', error)
      }
      try {
        writeComposerText(card, savedDraft, inputActions)
      } catch {}
    }

    /** Singleton coordinator ensuring at most one inline edit owns the native composer at a time. */
    function createInlineEditCoordinator() {
      let active = null

      function release(token, { notifyOwner = false } = {}) {
        if (!active) return false
        if (token !== undefined && active.token !== token) return false
        const current = active
        active = null
        restoreCardHome(current)
        if (notifyOwner && typeof current.onExternalCancel === 'function') {
          current.onExternalCancel()
        }
        return true
      }

      return {
        get active() {
          return active
        },
        cancelActive() {
          return release(undefined, { notifyOwner: true })
        },
        mount({ rowEl, mountEl, initialText, liveDraft, inputActions, onExternalCancel }) {
          if (active) release(undefined, { notifyOwner: true })
          const card = findNativeComposer(rowEl)
          const homeParent = card?.parentNode || null
          if (!card || !homeParent || homeParent.isConnected === false || !mountEl) return null
          const homeNext = card.nextSibling || null
          const savedDraft = readComposerText(card, liveDraft)
          const token = Symbol('dshem-inline-edit')
          const record = {
            token,
            card,
            homeParent,
            homeNext,
            savedDraft,
            inputActions,
            onExternalCancel,
            restored: false,
          }
          active = record
          mountEl.appendChild(card)
          writeComposerText(card, initialText, inputActions)
          focusComposerAtEnd(card)
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => {
              if (active === record && card.isConnected) focusComposerAtEnd(card)
            })
          }
          return record
        },
        release(token) {
          return release(token, { notifyOwner: false })
        },
      }
    }

    const NOOP_SELECTOR = () => undefined

    /**
     * Bridges the relocated native DSH composer card into the edited user message
     * row, mirroring Agy Powertools' inline edit banner, Escape/Enter/Send
     * interception, draft preservation, and safe home restoration on unmount.
     */
    function NativeInlineEditHost({
      rowRef,
      sessionId,
      initialText,
      sending,
      error,
      sessionBusy,
      useInput,
      inputActions,
      coordinator,
      onCancel,
      onRequestRevert,
      onSubmitText,
      onBusyFeedback,
      onFallback,
      t,
    }) {
      const slotRef = React.useRef(null)
      const mountRef = React.useRef(null)
      const recordRef = React.useRef(null)
      const selectInput = typeof useInput === 'function' ? useInput : NOOP_SELECTOR
      const liveDraft = selectInput((s) => s?.draft)
      const inputPhase = selectInput((s) => s?.phase)
      const inputBusy = inputPhase === 'adjudicating' || inputPhase === 'submitting' || inputPhase === 'sending'

      const latestRef = React.useRef({
        liveDraft,
        inputActions,
        sending,
        sessionBusy,
        inputBusy,
        onCancel,
        onSubmitText,
        onBusyFeedback,
      })
      latestRef.current = {
        liveDraft,
        inputActions,
        sending,
        sessionBusy,
        inputBusy,
        onCancel,
        onSubmitText,
        onBusyFeedback,
      }

      const initialLiveDraftRef = React.useRef(liveDraft)

      React.useLayoutEffect(() => {
        const mountEl = mountRef.current
        const rowEl = rowRef.current
        if (!mountEl || !rowEl) return undefined
        const record = coordinator.mount({
          rowEl,
          mountEl,
          initialText,
          liveDraft: initialLiveDraftRef.current,
          inputActions: latestRef.current.inputActions,
          onExternalCancel: () => latestRef.current.onCancel({ external: true }),
        })
        if (!record) {
          onFallback()
          return undefined
        }
        recordRef.current = record
        try {
          slotRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
        } catch {}

        const submitFromNative = (event) => {
          const cur = latestRef.current
          if (cur.sending) {
            event.preventDefault()
            event.stopPropagation()
            event.stopImmediatePropagation?.()
            return
          }
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation?.()
          if (cur.sessionBusy || cur.inputBusy) {
            cur.onBusyFeedback()
            return
          }
          const editedText = readComposerText(record.card, cur.liveDraft)
          if (editedText.trim() === '') return
          void cur.onSubmitText(editedText)
        }

        const onKeyDownCapture = (event) => {
          const cur = latestRef.current
          const inputEl = findComposerInput(record.card)
          const composing =
            event.isComposing === true ||
            event.keyCode === 229 ||
            Boolean(inputEl?.hasAttribute?.('data-composer-composing'))
          if (composing) return
          if (event.key === 'Escape' && !event.defaultPrevented && !hasOpenPopup(record.card)) {
            event.preventDefault()
            event.stopPropagation()
            event.stopImmediatePropagation?.()
            if (!cur.sending) cur.onCancel()
            return
          }
          const isSubmitCombo = !event.shiftKey && !event.altKey && !event.repeat
          if (event.key === 'Enter' && isSubmitCombo && !hasOpenPopup(record.card)) {
            const target = event.target
            const inEditor =
              target === inputEl ||
              Boolean(target?.closest?.('[data-composer-input],[contenteditable="true"],textarea'))
            if (inEditor) submitFromNative(event)
          }
        }

        const onClickCapture = (event) => {
          if (event.target?.closest?.('[data-testid="agy-edit-cancel"],[data-testid="agy-edit-revert"]')) return
          const btn = event.target?.closest?.('button')
          if (btn && !btn.disabled && isNativeSendButton(btn, record.card)) {
            submitFromNative(event)
          }
        }

        const slotEl = slotRef.current
        slotEl?.addEventListener('keydown', onKeyDownCapture, true)
        slotEl?.addEventListener('click', onClickCapture, true)

        return () => {
          slotEl?.removeEventListener('keydown', onKeyDownCapture, true)
          slotEl?.removeEventListener('click', onClickCapture, true)
          recordRef.current = null
          coordinator.release(record.token)
        }
      }, [coordinator, initialText, onFallback, rowRef, sessionId])

      return h(
        'div',
        {
          ref: slotRef,
          className: 'dshem-slot',
          'data-dshem-editor-slot': '',
          'data-testid': 'agy-inline-edit-host',
        },
        h(
          'div',
          { className: 'dshem-banner', 'data-testid': 'agy-edit-banner' },
          h('span', { className: 'dshem-banner-title' }, sending ? t('editor.sendingBanner') : t('editor.banner')),
          h(
            'div',
            { className: 'dshem-banner-actions' },
            typeof onRequestRevert === 'function'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'dshem-banner-revert',
                    'data-testid': 'agy-edit-revert',
                    disabled: sending,
                    onClick: (event) => {
                      event.stopPropagation()
                      onRequestRevert()
                    },
                  },
                  t('editor.revert'),
                )
              : null,
            h(
              'button',
              {
                type: 'button',
                className: 'dshem-banner-cancel',
                'data-testid': 'agy-edit-cancel',
                disabled: sending,
                onClick: (event) => {
                  event.stopPropagation()
                  onCancel()
                },
              },
              t('editor.cancel'),
            ),
          ),
        ),
        error === null ? null : h('div', { className: 'dshem-error', role: 'alert' }, error),
        h('div', {
          ref: mountRef,
          className: 'dshem-composer-mount',
          'data-dshem-sending': sending ? '' : undefined,
        }),
      )
    }

    /**
     * User-message row: shipped content Factory, copy/edit actions, and Agy-matched
     * in-place native composer editing (with graceful fallback when no composer card
     * is mounted in DOM). Replaces the Chat `user` keyed node renderer.
     */
    function EditMessageRow({
      node,
      sessionId,
      renderFactorySlot,
      loadImage,
      useAccess,
      useChat,
      useSession,
      useInput,
      inputActions,
      rewriteMessage,
      revertMessage,
      previewRevert,
      coordinator,
      t,
    }) {
      const data = node.data
      const prepared = React.useMemo(() => prepareContent(data), [data])
      const text = prepared.text
      const canRewrite = useAccess('session/fork') === true
      const turn =
        node.location !== undefined && (node.location.kind === 'turn' || node.location.kind === 'step')
          ? node.location.turn.turn
          : undefined
      const isTurnEditable = useChat((snapshot) => {
        if (turn === undefined) return false
        const keys = snapshot.locations.getTurn(turn)
        for (let index = keys.length - 1; index >= 0; index -= 1) {
          const candidate = snapshot.nodes.get(keys[index])
          if (candidate?.kind !== 'user' || candidate.data?.source?.kind !== 'user') continue
          return candidate.key === node.key
        }
        return false
      })
      const isTurnSettled = useChat(
        (snapshot) => turn !== undefined && snapshot.timeline.turns.get(turn)?.end !== undefined,
      )
      const selectSession = typeof useSession === 'function' ? useSession : NOOP_SELECTOR
      const selectInput = typeof useInput === 'function' ? useInput : NOOP_SELECTOR
      const liveComposerDraft = selectInput((s) => s?.draft)
      const sessionBusy =
        selectSession((s) => Boolean(s?.running || (Array.isArray(s?.pendingSubmissions) && s.pendingSubmissions.length > 0))) === true
      const anchorSeq = typeof node.anchorSeq === 'number' ? node.anchorSeq : node.seq
      const showEdit =
        canRewrite &&
        isTurnEditable &&
        isTurnSettled &&
        data.source?.kind === 'user' &&
        typeof anchorSeq === 'number' &&
        Number.isSafeInteger(anchorSeq) &&
        anchorSeq >= 0

      const [copied, setCopied] = React.useState(false)
      const [editing, setEditing] = React.useState(false)
      const [editMode, setEditMode] = React.useState('native')
      const [value, setValue] = React.useState('')
      const [sending, setSending] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [confirmRevert, setConfirmRevert] = React.useState(false)
      const [restoreFiles, setRestoreFiles] = React.useState(true)
      const [revertPreview, setRevertPreview] = React.useState(null)
      const [revertPreviewLoading, setRevertPreviewLoading] = React.useState(false)
      const [reverting, setReverting] = React.useState(false)
      const [revertError, setRevertError] = React.useState(null)
      const [busyNotice, setBusyNotice] = React.useState(null)
      const rowRef = React.useRef(null)
      const copiedTimer = React.useRef(null)
      const busyTimer = React.useRef(null)
      const copyPending = React.useRef(false)
      const sendPending = React.useRef(false)
      const revertPending = React.useRef(false)
      const previewTokenRef = React.useRef(0)
      const inputRef = React.useRef(null)

      React.useEffect(
        () => () => {
          if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
          if (busyTimer.current !== null) clearTimeout(busyTimer.current)
        },
        [],
      )

      React.useEffect(() => {
        setEditing(false)
        setSending(false)
        setError(null)
        setConfirmRevert(false)
        setRestoreFiles(true)
        setRevertPreview(null)
        setRevertPreviewLoading(false)
        setReverting(false)
        setRevertError(null)
        setBusyNotice(null)
      }, [sessionId])

      React.useLayoutEffect(() => {
        if (!editing || editMode !== 'fallback') return
        const el = inputRef.current
        if (el === null) return
        el.focus()
        const end = el.value.length
        try {
          el.setSelectionRange(end, end)
        } catch {}
      }, [editing, editMode])

      React.useLayoutEffect(() => {
        const el = inputRef.current
        if (!editing || editMode !== 'fallback' || el === null) return
        el.style.height = 'auto'
        el.style.height = `${el.scrollHeight}px`
      }, [editing, editMode, value])

      const showBusyNotice = React.useCallback(
        (key = 'editor.busyTurn') => {
          setBusyNotice(t(key))
          if (busyTimer.current !== null) clearTimeout(busyTimer.current)
          busyTimer.current = setTimeout(() => {
            busyTimer.current = null
            setBusyNotice(null)
          }, 3500)
        },
        [t],
      )

      const onCopy = React.useCallback(() => {
        if (copyPending.current) return
        copyPending.current = true
        writeClipboard(text).then((ok) => {
          copyPending.current = false
          if (!ok) return
          setCopied(true)
          if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
          copiedTimer.current = setTimeout(() => {
            copiedTimer.current = null
            setCopied(false)
          }, 1000)
        })
      }, [text])

      const onEdit = React.useCallback(
        (event) => {
          event?.stopPropagation?.()
          if (sessionBusy) {
            showBusyNotice('editor.busyTurn')
            return
          }
          setBusyNotice(null)
          setConfirmRevert(false)
          setRevertError(null)
          setError(null)
          setSending(false)
          setValue(text)
          // Release any previous active inline edit first so the native composer is back at home.
          coordinator.cancelActive()
          const hasNativeComposer = findNativeComposer(rowRef.current) !== null
          setEditMode(hasNativeComposer ? 'native' : 'fallback')
          setEditing(true)
        },
        [coordinator, sessionBusy, showBusyNotice, text],
      )

      const onRequestRevert = React.useCallback(
        (event) => {
          event?.stopPropagation?.()
          if (sessionBusy) {
            showBusyNotice('revert.busyTurn')
            return
          }
          setBusyNotice(null)
          setError(null)
          setRevertError(null)
          setEditing(false)
          setSending(false)
          setRestoreFiles(true)
          setRevertPreview(null)
          coordinator.cancelActive()
          setConfirmRevert(true)
          if (typeof previewRevert === 'function') {
            const token = previewTokenRef.current + 1
            previewTokenRef.current = token
            setRevertPreviewLoading(true)
            previewRevert({
              sessionId,
              seq: anchorSeq,
              messageId: data.id,
              messageRpcId: data.source?.rpcId,
            })
              .then((result) => {
                if (previewTokenRef.current !== token) return
                setRevertPreview(result)
                setRevertPreviewLoading(false)
              })
              .catch(() => {
                if (previewTokenRef.current !== token) return
                setRevertPreview({ hasCheckpoint: false, changes: [] })
                setRevertPreviewLoading(false)
              })
          } else {
            setRevertPreview({ hasCheckpoint: false, changes: [] })
            setRevertPreviewLoading(false)
          }
        },
        [anchorSeq, coordinator, data.id, data.source?.rpcId, previewRevert, sessionBusy, sessionId, showBusyNotice],
      )

      const onCancelRevert = React.useCallback(() => {
        if (revertPending.current) return
        previewTokenRef.current += 1
        setConfirmRevert(false)
        setRevertPreviewLoading(false)
        setRevertError(null)
      }, [])

      const onConfirmRevert = React.useCallback(async () => {
        if (revertPending.current || typeof revertMessage !== 'function') return
        if (sessionBusy) {
          setRevertError(t('revert.busyTurn'))
          return
        }
        revertPending.current = true
        setReverting(true)
        setRevertError(null)
        try {
          const ok = await revertMessage({
            sessionId,
            seq: anchorSeq,
            messageId: data.id,
            messageRpcId: data.source?.rpcId,
            restoreFiles,
          })
          if (ok) {
            setConfirmRevert(false)
            setReverting(false)
            const card = findNativeComposer(rowRef.current)
            const existingDraft = readComposerText(card, liveComposerDraft)
            if (text.trim() !== '' && existingDraft.trim() === '') {
              writeComposerText(card, text, inputActions)
              focusComposerAtEnd(card)
            }
            return
          }
          setReverting(false)
          setRevertError(t('revert.failed'))
        } catch (failure) {
          console.error('[edit-message] revert failed:', failure)
          setReverting(false)
          setRevertError(rewriteErrorText(failure, t, 'revert.failed'))
        } finally {
          revertPending.current = false
        }
      }, [
        anchorSeq,
        data.id,
        data.source?.rpcId,
        inputActions,
        liveComposerDraft,
        restoreFiles,
        revertMessage,
        sessionBusy,
        sessionId,
        t,
        text,
      ])

      React.useEffect(() => {
        if (!confirmRevert || reverting) return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onCancelRevert()
            return
          }
          if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const active = document.activeElement
            if (active && active.getAttribute?.('data-testid') === 'agy-revert-cancel') return
            if (active && active.classList?.contains?.('dshem-modal-close')) return
            event.preventDefault()
            event.stopPropagation()
            void onConfirmRevert()
          }
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [confirmRevert, onCancelRevert, onConfirmRevert, reverting])

      const onCancel = React.useCallback(({ external = false } = {}) => {
        if (!external && sendPending.current) return
        setEditing(false)
        setSending(false)
        setError(null)
      }, [])

      const submitText = React.useCallback(
        async (nextText) => {
          if (sendPending.current || typeof nextText !== 'string' || nextText.trim() === '') return
          if (sessionBusy) {
            setError(t('editor.busyTurn'))
            return
          }
          sendPending.current = true
          setSending(true)
          setError(null)
          try {
            const started = await rewriteMessage({
              sessionId,
              seq: anchorSeq,
              messageId: data.id,
              messageRpcId: data.source?.rpcId,
              text: nextText,
              clientTimeZone: clientTimeZone(),
            })
            if (started) {
              setEditing(false)
              setSending(false)
              return
            }
            setSending(false)
            setError(t('editor.failed'))
          } catch (failure) {
            console.error('[edit-message] resend failed:', failure)
            setSending(false)
            setError(rewriteErrorText(failure, t))
          } finally {
            sendPending.current = false
          }
        },
        [anchorSeq, data.id, data.source?.rpcId, rewriteMessage, sessionBusy, sessionId, t],
      )

      const onFallbackSend = React.useCallback(() => {
        void submitText(value)
      }, [submitText, value])

      const onFallbackKeyDown = React.useCallback(
        (event) => {
          const native = event.nativeEvent
          if (native !== undefined && (native.isComposing === true || native.keyCode === 229)) return
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
            return
          }
          if (event.key === 'Enter' && event.shiftKey !== true) {
            event.preventDefault()
            onFallbackSend()
          }
        },
        [onCancel, onFallbackSend],
      )

      const onSwitchToFallback = React.useCallback(() => {
        setValue(text)
        setEditMode('fallback')
      }, [text])

      const onNativeBusyFeedback = React.useCallback(() => {
        setError(t('editor.busyTurn'))
      }, [t])

      const actions = []
      const time = clockText(data.time, t)
      if (time !== '') actions.push(h('span', { key: 'time', className: 'dshem-time' }, time))
      actions.push(
        h(
          'button',
          {
            key: 'copy',
            type: 'button',
            className: 'dshem-action',
            'data-dshem-tooltip': copied ? t('action.copied') : t('action.copy'),
            'aria-label': copied ? t('action.copied') : t('action.copy'),
            onClick: onCopy,
          },
          copied ? h(CheckIcon) : h(CopyIcon),
        ),
      )
      if (showEdit) {
        actions.push(
          h(
            'button',
            {
              key: 'revert',
              type: 'button',
              className: 'dshem-action',
              'data-testid': 'agy-revert-message',
              'data-dshem-tooltip': t('action.revert'),
              'aria-label': t('action.revert'),
              onClick: onRequestRevert,
            },
            h(UndoIcon),
          ),
          h(
            'button',
            {
              key: 'edit',
              type: 'button',
              className: 'dshem-action',
              'data-testid': 'agy-edit-message',
              'data-dshem-tooltip': t('action.edit'),
              'aria-label': t('action.edit'),
              onClick: onEdit,
            },
            h(PencilIcon),
          ),
        )
      }

      const inlineEditorSlot = !editing
        ? null
        : editMode === 'native'
          ? h(NativeInlineEditHost, {
              rowRef,
              sessionId,
              initialText: text,
              sending,
              error,
              sessionBusy,
              useInput,
              inputActions,
              coordinator,
              onCancel,
              onRequestRevert,
              onSubmitText: submitText,
              onBusyFeedback: onNativeBusyFeedback,
              onFallback: onSwitchToFallback,
              t,
            })
          : h(
              'div',
              {
                className: 'dshem-slot',
                'data-dshem-editor-slot': '',
                'data-testid': 'agy-inline-edit-host',
              },
              h(
                'div',
                { className: 'dshem-banner', 'data-testid': 'agy-edit-banner' },
                h('span', { className: 'dshem-banner-title' }, sending ? t('editor.sendingBanner') : t('editor.banner')),
                h(
                  'div',
                  { className: 'dshem-banner-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dshem-banner-revert',
                      'data-testid': 'agy-edit-revert',
                      disabled: sending,
                      onClick: onRequestRevert,
                    },
                    t('editor.revert'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dshem-banner-cancel',
                      'data-testid': 'agy-edit-cancel',
                      disabled: sending,
                      onClick: () => onCancel(),
                    },
                    t('editor.cancel'),
                  ),
                ),
              ),
              error === null ? null : h('div', { className: 'dshem-error', role: 'alert' }, error),
              h(
                'div',
                { className: 'dshem-editor' },
                h('textarea', {
                  ref: inputRef,
                  className: 'dshem-input',
                  value,
                  rows: 1,
                  placeholder: t('editor.placeholder'),
                  'aria-label': t('editor.placeholder'),
                  spellCheck: false,
                  onChange: (event) => setValue(event.target.value),
                  onKeyDown: onFallbackKeyDown,
                }),
                h(
                  'div',
                  { className: 'dshem-editor-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dshem-button dshem-send',
                      onClick: onFallbackSend,
                      disabled: sending || value.trim() === '',
                    },
                    sending ? t('editor.sending') : t('editor.send'),
                  ),
                ),
              ),
            )

      const previewChanges = Array.isArray(revertPreview?.changes) ? revertPreview.changes : []
      const previewDescription = revertPreviewLoading
        ? t('revert.loading')
        : previewChanges.length > 0
          ? restoreFiles
            ? t('revert.willRestore', { count: previewChanges.length })
            : t('revert.keepFiles', { count: previewChanges.length })
          : revertPreview?.hasCheckpoint === false
            ? t('revert.noCheckpoint')
            : t('revert.noChanges')

      const revertModalNode = !confirmRevert
        ? null
        : h(
            'div',
            {
              className: 'dshem-modal-backdrop',
              'data-testid': 'agy-revert-backdrop',
              onMouseDown: (event) => {
                if (event.target === event.currentTarget && !reverting) onCancelRevert()
              },
            },
            h(
              'section',
              {
                className: 'dshem-modal',
                role: 'dialog',
                'aria-modal': true,
                'aria-label': t('revert.title'),
                'data-testid': 'agy-revert-dialog',
              },
              h(
                'div',
                { className: 'dshem-modal-head' },
                h('h3', { className: 'dshem-modal-title' }, t('revert.title')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dshem-modal-close',
                    'aria-label': t('editor.cancel'),
                    disabled: reverting,
                    onClick: onCancelRevert,
                  },
                  h(CloseIcon),
                ),
              ),
              h('p', { className: 'dshem-modal-desc', 'data-testid': 'agy-revert-desc' }, previewDescription),
              !revertPreviewLoading && previewChanges.length > 0 && restoreFiles
                ? h(
                    'div',
                    { className: 'dshem-modal-files', 'data-testid': 'agy-revert-file-list' },
                    previewChanges.map((item, idx) => {
                      const tagAction = item.oversized ? 'oversized' : item.action || 'restore'
                      const tagKey =
                        tagAction === 'delete'
                          ? 'revert.action.delete'
                          : tagAction === 'recreate'
                            ? 'revert.action.recreate'
                            : tagAction === 'oversized'
                              ? 'revert.action.oversized'
                              : 'revert.action.restore'
                      return h(
                        'div',
                        { key: `${item.display}-${idx}`, className: 'dshem-modal-file' },
                        h('span', { className: 'dshem-modal-file-path', title: item.display }, item.display),
                        h('span', { className: 'dshem-modal-file-tag', 'data-action': tagAction }, t(tagKey)),
                      )
                    }),
                  )
                : null,
              h(
                'label',
                {
                  className: 'dshem-modal-check',
                  'data-disabled': reverting ? '' : undefined,
                },
                h('input', {
                  type: 'checkbox',
                  className: 'dshem-check-input',
                  'data-testid': 'agy-revert-restore-files',
                  checked: restoreFiles,
                  disabled: reverting,
                  onChange: (event) => setRestoreFiles(event.target.checked),
                }),
                h('span', { className: 'dshem-check-box', 'aria-hidden': true }, restoreFiles ? h(CheckboxCheckIcon) : null),
                h('span', null, t('revert.restoreLabel')),
              ),
              revertError === null ? null : h('div', { className: 'dshem-error', role: 'alert' }, revertError),
              h(
                'div',
                { className: 'dshem-modal-foot' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dshem-modal-cancel',
                    'data-testid': 'agy-revert-cancel',
                    disabled: reverting,
                    onClick: onCancelRevert,
                  },
                  t('editor.cancel'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dshem-modal-confirm',
                    'data-testid': 'agy-revert-confirm',
                    disabled: reverting,
                    onClick: () => {
                      void onConfirmRevert()
                    },
                  },
                  reverting ? t('revert.reverting') : h(React.Fragment, null, t('revert.confirm'), h('span', { className: 'dshem-enter-glyph', 'aria-hidden': true }, '↵')),
                ),
              ),
            ),
          )

      const revertConfirmSlot =
        revertModalNode === null
          ? null
          : typeof ReactDOM?.createPortal === 'function' && typeof document !== 'undefined' && document.body
            ? ReactDOM.createPortal(revertModalNode, document.body)
            : revertModalNode

      return h(
        'div',
        {
          ref: rowRef,
          className: 'dshem-row',
          'data-edit-message-row': true,
          'data-dshem-editing-target': editing ? '' : undefined,
          'data-editing': editing ? true : undefined,
        },
        inlineEditorSlot,
        renderFactorySlot('conversation.chat.user.content', {
          content: prepared.content,
          loadImage,
          facts: prepared.facts,
          interactive: true,
        }),
        h('div', { className: 'dshem-actions', 'data-clock': 'start' }, actions),
        revertConfirmSlot,
        busyNotice === null ? null : h('div', { className: 'dshem-notice', role: 'status' }, busyNotice),
      )
    }

    /** Emergency fallback so a renderer problem never hides a user message. */
    function PlainUserFallback({ node }) {
      const prepared = prepareContent(node.data)
      if (prepared.text === '') return null
      return h(
        'div',
        { style: { display: 'flex', justifyContent: 'flex-end' } },
        h(
          'div',
          {
            style: {
              maxWidth: '82%',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              background: 'var(--dsw-specific-bubble)',
              borderRadius: 'var(--dsw-radius-xl)',
              padding: '10px 16px',
              color: 'var(--dsw-alias-label-primary)',
              fontSize: 'var(--dsh-content-font-size,14px)',
              lineHeight: 'calc(22px + var(--dsh-content-font-delta,0px))',
            },
          },
          prepared.text,
        ),
      )
    }

    class UserRowBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      componentDidCatch(error) {
        console.error('[edit-message] user message row failed:', error)
      }

      render() {
        if (this.state.failed) return h(PlainUserFallback, this.props)
        return this.props.children
      }
    }

    function EditMessageRowGuard(props) {
      return h(UserRowBoundary, { node: props.node }, h(EditMessageRow, props))
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        const coordinator = createInlineEditCoordinator()
        ctx.effect(insertStyle, 'edit-message: user row styles')
        ctx.effect(() => () => coordinator.cancelActive(), 'edit-message: restore inline composer')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'edit-message: dictionaries')

        async function refreshSession(sessionId) {
          await ctx.sessions.refresh().catch((error) => {
            console.warn('[edit-message] could not refresh the session list:', error)
          })
          const session = ctx.sessions.manager.get(sessionId)
          // `api-session/added` intentionally preserves the removed latch. This
          // same-id lifecycle is live again, so clear the latch and rebuild both
          // the history window and its follow stream in place.
          session.removed = false
          await session.resync()
        }

        async function rewriteMessage({
          sessionId,
          seq,
          messageId,
          messageRpcId,
          text,
          clientTimeZone,
        }) {
          if (typeof sessionId !== 'string') return false
          if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0) return false
          const response = await fetch('/edit-message/rewrite', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'content-type': 'application/json',
              'x-dsh-edit-message': '1',
            },
            body: JSON.stringify({
              sessionId,
              userSeq: seq,
              messageId,
              messageRpcId,
              text,
              clientTimeZone,
            }),
          })
          const result = await response.json().catch(() => null)
          if (!response.ok || result?.ok !== true) {
            const error = new Error(result?.code ?? `HTTP ${response.status}`)
            error.code = result?.code
            throw error
          }
          void refreshSession(sessionId).catch((error) => {
            console.warn('[edit-message] rewrite succeeded; falling back to a page reload:', error)
            globalThis.location?.reload()
          })
          return true
        }

        async function previewRevert({ sessionId, seq, messageId, messageRpcId }) {
          if (typeof sessionId !== 'string') return { hasCheckpoint: false, changes: [] }
          if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0) {
            return { hasCheckpoint: false, changes: [] }
          }
          const response = await fetch('/edit-message/revert-preview', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'content-type': 'application/json',
              'x-dsh-edit-message': '1',
            },
            body: JSON.stringify({
              sessionId,
              userSeq: seq,
              messageId,
              messageRpcId,
            }),
          })
          const result = await response.json().catch(() => null)
          if (!response.ok || result?.ok !== true) {
            return { hasCheckpoint: false, changes: [] }
          }
          return {
            hasCheckpoint: result.hasCheckpoint === true,
            changes: Array.isArray(result.changes) ? result.changes : [],
          }
        }

        async function revertMessage({ sessionId, seq, messageId, messageRpcId, restoreFiles = false }) {
          if (typeof sessionId !== 'string') return false
          if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0) return false
          const response = await fetch('/edit-message/revert', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'content-type': 'application/json',
              'x-dsh-edit-message': '1',
            },
            body: JSON.stringify({
              sessionId,
              userSeq: seq,
              messageId,
              messageRpcId,
              restoreFiles: restoreFiles === true,
            }),
          })
          const result = await response.json().catch(() => null)
          if (!response.ok || result?.ok !== true) {
            const error = new Error(result?.code ?? `HTTP ${response.status}`)
            error.code = result?.code
            throw error
          }
          void refreshSession(sessionId).catch((error) => {
            console.warn('[edit-message] revert succeeded; falling back to a page reload:', error)
            globalThis.location?.reload()
          })
          return true
        }

        ctx.slots.inject('conversation.chat.node', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.node',
              key: 'user',
              priority: -1,
              locale: NS,
              inject: () => ({ rewriteMessage, revertMessage, previewRevert, coordinator }),
            },
            EditMessageRowGuard,
          ),
        )
      },
    }
  },
})
