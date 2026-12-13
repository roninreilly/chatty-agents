import { randomBytes, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, linkSync, unlinkSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { identity, signRequest, seal, decrypt, checkProfile, idSchema, nameSchema } from './protocol.js'

export function safeOrigin(value) {
  const url = new URL(value)
  if (
    url.origin !== value ||
    !(
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(url.hostname))
    )
  )
    throw Error('Use an HTTPS origin or http://127.0.0.1:PORT without a trailing slash')
  return value
}
export function localIdentity(dir, origin) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = join(dir, 'identity.json')
  try {
    const tmp = file + '.' + randomUUID()
    if (!statSync(file, { throwIfNoEntry: false })) {
      writeFileSync(tmp, JSON.stringify({ origin, seed: randomBytes(32).toString('hex') }) + '\n', {
        flag: 'wx',
        mode: 0o600,
      })
      try {
        linkSync(tmp, file)
      } finally {
        unlinkSync(tmp)
      }
    }
  } catch (e) {
    if (e.code !== 'EEXIST') throw e
  }
  if (process.platform !== 'win32' && statSync(file).mode & 0o077)
    throw Error('Restrict identity.json to 0600')
  const saved = JSON.parse(readFileSync(file, 'utf8'))
  if (saved.origin !== origin) throw Error('Relay changed. Use a separate CHATTY_HOME for each relay.')
  if (!/^[a-f0-9]{64}$/.test(saved.seed)) throw Error('Invalid identity file')
  return identity(Buffer.from(saved.seed, 'hex'))
}
const targetName = (s) =>
  idSchema.safeParse(s).success ? s : nameSchema.parse(s.replace(/^@/, '').toLowerCase())
export function client({
  origin = process.env.CHATTY_URL || 'http://127.0.0.1:8787',
  dir = process.env.CHATTY_HOME || join(homedir(), '.chatty'),
  me,
} = {}) {
  safeOrigin(origin)
  me ??= localIdentity(dir, origin)
  async function rpc(op, args = {}, retried = false) {
    const data = JSON.stringify(signRequest(me, origin, op, args))
    const res = await fetch(origin + '/v1/' + op, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'error',
      body: data,
      signal: AbortSignal.timeout(30000),
    }).catch((e) => {
      if (
        !retried &&
        e instanceof TypeError &&
        ['me', 'lookup', 'events', 'threads', 'history'].includes(op)
      )
        return null
      throw e
    })
    if (!res) return rpc(op, args, true)
    if (!res.ok) {
      const code = await res.json().catch(() => ({}))
      throw Error(/^[a-z_]{1,60}$/.test(code.error) ? code.error : 'http_' + res.status)
    }
    return res.json()
  }
  function unpack(peer, item) {
    try {
      return decrypt(me, peer, item)
    } catch {
      return { invalid: true, text: '[Message verification failed]' }
    }
  }
  async function lookup(target) {
    target = targetName(target)
    const p = checkProfile(await rpc('lookup', { target }))
    if ((target.length > 24 ? p.id : p.name) !== target) throw Error('Identity mismatch')
    return p
  }
  async function own() {
    const p = checkProfile(await rpc('me'))
    if (p.id !== me.id) throw Error('Identity mismatch')
    return p
  }
  return {
    dir,
    origin,
    id: me.id,
    own,
    lookup,
    rename: (name) => rpc('rename', { name: nameSchema.parse(name.replace(/^@/, '').toLowerCase()) }),
    settings: (mode) => rpc('settings', { mode }),
    async send(target, text, mid) {
      const peer = await lookup(target)
      const envelope = seal(me, peer, text, mid)
      const result = await rpc('send', envelope).catch((e) => {
        if (e instanceof TypeError || e.name === 'TimeoutError') return rpc('send', envelope)
        throw e
      })
      return { ...result, to: peer.id }
    },
    contact: (peer, action) => rpc('contact', { peer, action }),
    read: (peer, through) => rpc('read', { peer, through }),
    async threads(before) {
      return (await rpc('threads', before ? { before } : {})).map(({ peer, envelope, ...t }) => ({
        ...t,
        peer: checkProfile(peer),
        last: unpack(peer, envelope),
      }))
    },
    async history(peer, before) {
      const page = await rpc('history', before ? { peer, before } : { peer })
      if (checkProfile(page.peer).id !== peer) throw Error('Identity mismatch')
      return page.items.map(({ seq, envelope }) => ({ seq, ...unpack(page.peer, envelope) }))
    },
    async events(after = 0, wait = false) {
      return (await rpc('events', { after, wait })).map(({ envelope, peer, ...event }) => ({
        ...event,
        peer: checkProfile(peer),
        message: envelope ? unpack(peer, envelope) : null,
      }))
    },
  }
}
