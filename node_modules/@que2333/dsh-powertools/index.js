import * as editMessage from './host/edit-message.js'
import * as archivedChats from './host/session-delete.js'
import * as agentEnhancements from './host/agent-enhancements.js'
import * as telemetry from './host/telemetry.js'

export function apply(ctx) {
  ctx.plugin(editMessage)
  ctx.plugin(archivedChats)
  ctx.plugin(agentEnhancements)
  ctx.plugin(telemetry)
}
