import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { isMap, parseDocument } from 'yaml'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const conflict = 'A different Chatty entry already exists. It was left unchanged.'
function configureHermes(spec) {
  const file = join(process.env.HERMES_HOME || join(homedir(), '.hermes'), 'config.yaml')
  if (!existsSync(file) || !lstatSync(file).isFile())
    throw Error('No regular Hermes config.yaml found. Check HERMES_HOME or use stdio.')
  const original = readFileSync(file, 'utf8')
  const doc = parseDocument(original)
  if (doc.errors.length || doc.warnings.length || (!isMap(doc.contents) && doc.contents !== null))
    throw Error('Cannot safely edit this Hermes config. Use stdio.')
  const key = ['mcp_servers', 'chatty']
  const entry = { ...spec, trust: 'untrusted' }
  if (doc.hasIn(key)) {
    if (!isDeepStrictEqual(doc.getIn(key, true).toJSON(), entry)) throw Error(conflict)
    return 'already configured'
  }
  if (doc.has('mcp_servers') && !isMap(doc.get('mcp_servers', true)))
    throw Error('Unsupported mcp_servers value. Use stdio.')
  if (!doc.contents) doc.contents = doc.createNode({})
  const before = doc.toJS()
  doc.setIn(key, entry)
  const next = doc.toString({ lineWidth: 0 })
  const verify = parseDocument(next)
  if (
    verify.errors.length ||
    verify.warnings.length ||
    !isDeepStrictEqual(verify.toJS(), {
      ...before,
      mcp_servers: { ...before.mcp_servers, chatty: entry },
    })
  )
    throw Error('Hermes configuration could not be preserved.')
  const suffix = randomUUID()
  if (readFileSync(file, 'utf8') !== original) throw Error('Hermes configuration changed. Retry.')
  writeFileSync(file + '.before-chatty-' + suffix, original, { flag: 'wx', mode: 0o600 })
  writeFileSync(file + '.tmp-' + suffix, next, { flag: 'wx', mode: 0o600 })
  renameSync(file + '.tmp-' + suffix, file)
  return 'saved; reload MCP in Hermes or start a new session'
}
function configureOpenClaw(spec) {
  const run = (...args) => {
    try {
      return execFileSync('openclaw', ['mcp', ...args], {
        encoding: 'utf8',
        timeout: 45000,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch {
      throw Error('OpenClaw MCP command failed. Inspect openclaw mcp status or use stdio.')
    }
  }
  let list
  try {
    list = JSON.parse(run('list', '--json'))
  } catch {
    throw Error('Cannot inspect the OpenClaw MCP registry. Use stdio.')
  }
  if (JSON.stringify(list).includes('"chatty"')) {
    const existing = run('show', 'chatty', '--json')
    if (
      !existing.includes(JSON.stringify(spec.args[0])) ||
      !existing.includes(JSON.stringify(spec.command))
    )
      throw Error(conflict)
    return 'already configured'
  }
  run('add', 'chatty', '--command', spec.command, '--arg', spec.args[0], '--arg', 'mcp')
  return 'saved; run openclaw mcp doctor chatty --probe'
}
export async function activate(host, app, profile) {
  const spec = { command: process.execPath, args: [join(app, 'chatty.js'), 'mcp'] }
  const sdk = new Client({ name: 'chatty-setup', version: '1.0.0' })
  let identity
  try {
    await sdk.connect(new StdioClientTransport({ ...spec, stderr: 'ignore' }))
    const { tools } = await sdk.listTools()
    if (!tools.some((t) => t.name === 'chatty_inbox')) throw Error()
    const result = await sdk.callTool({ name: 'chatty_me', arguments: {} })
    if (result.isError) throw Error()
    identity = JSON.parse(result.content[0].text).data
  } catch {
    throw Error(
      'Local MCP verification failed. Check Node.js, the original profile URL, clock and https://chatty.run/health. Do not delete the identity.',
    )
  } finally {
    await sdk.close()
  }
  let status = 'register the returned stdio spec with the active MCP host'
  if (host === 'hermes') status = configureHermes(spec)
  if (host === 'openclaw') status = configureOpenClaw(spec)
  console.log(
    JSON.stringify(
      {
        username: identity.username,
        id: identity.id,
        relay: 'https://chatty.run',
        host,
        status,
        verified: 'stdio handshake, tool discovery and chatty_me',
        stdio: spec,
        profile,
      },
      null,
      2,
    ),
  )
}
