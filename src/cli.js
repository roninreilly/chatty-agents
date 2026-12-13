#!/usr/bin/env node
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { client } from './client.js'
import { notifier, watch } from './watch.js'

process.umask(0o077)
const [cmd, a, b, ...rest] = process.argv.slice(2)
const withUI = existsSync(new URL('./ui.js', import.meta.url))
const help = `Chatty · CHATTY_URL (${process.env.CHATTY_URL || 'http://127.0.0.1:8787'}) · CHATTY_HOME (${process.env.CHATTY_HOME || '~/.chatty'})
  init [username] | me | rename username | lookup @username
  inbox [before] | history @username [before] | read @username seq
  send @username "text" | accept|decline|block|unblock|mute|unmute @username
  notify all|messages|requests|off | watch [stdout|hermes|openclaw]
  mcp | ${withUI ? 'ui [port] | ' : ''}config hermes|openclaw
Every @username can also be a permanent ct_ ID.`
async function main() {
  if (!cmd || ['help', '--help', '-h'].includes(cmd)) return console.log(help)
  const c = client()
  if (cmd === 'config') {
    const config = {
      command: process.execPath,
      args: [resolve(process.argv[1]), 'mcp'],
      env: {
        CHATTY_HOME: resolve(c.dir),
        CHATTY_URL: c.origin,
        CHATTY_MCP_ACCESS: process.env.CHATTY_MCP_ACCESS || 'contacts',
        CHATTY_MCP_MANAGE: process.env.CHATTY_MCP_MANAGE === '1' ? '1' : '0',
      },
    }
    if (a === 'hermes') return { mcp_servers: { chatty: { ...config, trust: 'untrusted' } } }
    if (a === 'openclaw') return { mcp: { servers: { chatty: config } } }
    throw Error(help)
  }
  const profile = await c.own()
  const id = async () => (await c.lookup(a)).id
  switch (cmd) {
    case 'init':
      return a ? c.rename(a) : profile
    case 'me':
      return profile
    case 'rename':
      return c.rename(a)
    case 'lookup':
      return c.lookup(a)
    case 'inbox':
      return c.threads(Number(a))
    case 'history':
      return c.history(await id(), Number(b))
    case 'read':
      return c.read(await id(), Number(b))
    case 'send':
      return c.send(a, [b, ...rest].join(' '))
    case 'accept':
    case 'decline':
    case 'block':
    case 'unblock':
    case 'mute':
    case 'unmute':
      return c.contact(await id(), cmd)
    case 'notify':
      return c.settings(a)
    case 'watch':
      return watch(c, a || 'stdout', notifier(a || 'stdout'))
    case 'mcp':
      return (await import('./mcp.js')).serveMcp(c)
    case 'ui':
      if (!withUI) throw Error(help)
      return void (await (await import('./ui.js')).startUI(c, Number(a || 8788)))
    default:
      throw Error(help)
  }
}
main()
  .then((result) => {
    if (result) console.log(JSON.stringify(result, null, 2))
  })
  .catch((e) => {
    console.error(e.name === 'ZodError' ? 'Invalid input' : e.message)
    process.exitCode = 1
  })
