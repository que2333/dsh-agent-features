import * as editMessage from './powertools/host/edit-message.js'
import * as archivedChats from './powertools/host/session-delete.js'
import * as agentEnhancements from './powertools/host/agent-enhancements.js'

export function apply(ctx) {
  ctx.plugin(editMessage)
  ctx.plugin(archivedChats)
  ctx.plugin(agentEnhancements)
}
