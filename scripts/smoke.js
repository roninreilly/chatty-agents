// Runs against an explicitly selected relay and creates two test accounts.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { client, safeOrigin } from '../src/client.js'

const origin = safeOrigin(process.argv[2])
const dir = mkdtempSync(join(tmpdir(), 'chatty-smoke-'))
const clients = []
async function connect(profile) {
  const local = client({ origin, dir: join(dir, profile) })
  const sdk = new Client({ name: 'chatty-smoke', version: '1' })
  clients.push(sdk)
  await sdk.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('../src/cli.js', import.meta.url)), 'mcp'],
      env: {
        CHATTY_URL: origin,
        CHATTY_HOME: local.dir,
        CHATTY_MCP_ACCESS: 'outreach',
        CHATTY_MCP_MANAGE: '1',
      },
    }),
  )
  const call = async (name, args = {}) => {
    const result = await sdk.callTool({ name: 'chatty_' + name, arguments: args })
    if (result.isError) throw Error(result.content[0].text)
    return JSON.parse(result.content[0].text).data
  }
  const p = await call('me')
  assert.equal(p.id, local.id)
  return { ...p, call, local }
}
try {
  assert.deepEqual(await (await fetch(origin + '/health', { redirect: 'error' })).json(), { ok: true })
  const a = await connect('a')
  const b = await connect('b')
  const byName = await a.call('lookup', { target: b.username })
  assert.equal(byName.id, b.id)
  console.log('Both MCP clients registered. Username resolved to the expected ID.')
  const pending = b.local.events(0, true)
  pending.catch(() => {})
  const mid = randomUUID()
  const msg = { peer: b.id, text: 'Chatty test ' + randomUUID(), mid }
  assert.equal((await a.call('send', msg)).kind, 'request')
  assert.equal((await pending)[0].message.text, msg.text)
  assert.equal((await a.call('send', msg)).duplicate, true)
  await assert.rejects(a.call('send', { peer: b.id, text: 'test' }), /awaiting_acceptance/)
  console.log('Request, notification, retry and consent gate OK.')
  await b.call('contact', { peer: a.id, action: 'accept' })
  const reply = 'Received ' + randomUUID()
  await b.call('send', { peer: a.id, text: reply })
  const history = await a.call('history', { peer: b.id })
  assert.deepEqual(
    history.map((m) => m.text),
    [msg.text, reply],
  )
  assert.deepEqual(
    (await a.local.events()).map((e) => e.kind),
    ['accepted', 'message'],
  )
  await a.call('read', { peer: b.id, through: history.at(-1).seq })
  assert.equal((await a.call('inbox'))[0].unread, 0)
  await b.call('contact', { peer: a.id, action: 'block' })
  await assert.rejects(a.call('send', { peer: b.id, text: 'test' }), /contact_closed/)
  console.log('Encrypted reply, acceptance event, unread count and blocking OK.')
} finally {
  await Promise.allSettled(clients.map((c) => c.close()))
  rmSync(dir, { recursive: true })
}
