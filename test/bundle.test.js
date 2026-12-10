import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
test('existing installs upgrade to a single Powertools component', async () => {
 const manifest = JSON.parse(await readFile(path.join(root, 'package.json')))
 assert.equal(manifest.name, '@que2333/dsh-agent-features')
 assert.equal(manifest.version, '2.1.28')
 assert.deepEqual(manifest.bundleDependencies, ['@que2333/dsh-powertools'])
 assert.equal(manifest.dsh.client.platform, 'web')
 assert.equal(manifest.dsh.client.immediately, true)
 assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-primitives'))
 assert.ok(!manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-context-menu'))
 assert.ok(!manifest.dsh.client.inject.includes('@deepseek-ai/dsh-api-session-controller'))
 assert.ok(manifest.files.includes('client.js'))
 assert.equal(manifest.exports['./client'], './client.js')
 const patch = await readFile(path.join(root, 'cordis.patch.yml'), 'utf8')
 assert.ok(patch.includes("name: '@que2333/dsh-agent-features'"))
 const client = await readFile(path.join(root, 'client.js'), 'utf8')
 assert.ok(client.includes("id: '@que2333/dsh-agent-features'"))
 assert.ok(!patch.includes("name: '@que2333/dsh-edit-message'"))
 const rootEntry = await readFile(path.join(root, 'index.js'), 'utf8')
 assert.ok(rootEntry.includes('./powertools/host/telemetry.js'))
 assert.ok(rootEntry.includes('ctx.plugin(telemetry)'))
 const component = JSON.parse(await readFile(path.join(root, 'powertools/package.json')))
 assert.equal(component.dsh?.client, undefined)
 for (const file of ['index.js','client.js','package.json','locale/zh.json','host/edit-message.js','host/session-delete.js','host/agent-enhancements.js','host/telemetry.js','THIRD_PARTY_NOTICES.md']) {
  assert.deepEqual(await readFile(path.join(root,'powertools',file)),await readFile(path.join(root,'node_modules/@que2333/dsh-powertools',file)))
 }
})
