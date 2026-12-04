import * as editMessage from './host/edit-message.js'
import * as archivedChats from './host/session-delete.js'

export function apply(ctx) {
  ctx.plugin(editMessage)
  ctx.plugin(archivedChats)
}
