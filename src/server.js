import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { isIP } from 'node:net'
import { ZodError } from 'zod'
import { getId, requestSchema, verifyRequest } from './protocol.js'
import { openStore, ensure, Failure } from './store.js'

export async function readJSON(req, max = 52000) {
  ensure(req.headers['content-type'] === 'application/json', 'json_required', 415)
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    ensure(size <= max, 'too_large', 413)
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new Failure('invalid_json')
  }
}
export function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(JSON.stringify(body))
}
function limits() {
  const counts = new Map()
  return {
    clean() {
      for (const [k, v] of counts) if (v.end <= Date.now()) counts.delete(k)
    },
    take(key, max, interval = 60000) {
      let bucket = counts.get(key)
      if (!bucket || bucket.end <= Date.now()) {
        bucket = { n: 0, end: Date.now() + interval }
        counts.set(key, bucket)
      }
      ensure(++bucket.n <= max, 'slow_down', 429)
    },
  }
}
export async function start({
  path = ':memory:',
  host = '127.0.0.1',
  port = 0,
  origin,
  proxy = false,
} = {}) {
  if (host !== '127.0.0.1' && !origin?.startsWith('https://'))
    throw Error('Set PUBLIC_ORIGIN to an HTTPS origin')
  if (origin && new URL(origin).origin !== origin) throw Error('Invalid PUBLIC_ORIGIN')
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const store = openStore(path)
  const buckets = limits()
  let snapshot,
    refreshAt = 0
  const pending = new Map()
  const timer = setInterval(() => {
    buckets.clean()
    try {
      store.clean()
    } catch (e) {
      console.error('Nonce cleanup failed', e.code)
    }
  }, 60000).unref()
  function wait(id, res) {
    const listeners = pending.get(id) ?? new Set()
    ensure(listeners.size < 5, 'too_many_watchers', 429)
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timeout)
        listeners.delete(finish)
        if (!listeners.size) pending.delete(id)
        res.off('close', finish)
        resolve()
      }
      const timeout = setTimeout(finish, 20000)
      res.once('close', finish)
      listeners.add(finish)
      pending.set(id, listeners)
    })
  }
  const server = createServer({ requestTimeout: 12000, headersTimeout: 8000 }, async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/health')
        return json(res, 200, { ok: store.db.prepare('SELECT 1 ok').get().ok === 1 })
      if (req.method === 'GET' && req.url === '/v1/stats') {
        const ip = proxy ? req.headers['x-chatty-ip'] : req.socket.remoteAddress
        ensure(isIP(ip), 'missing_ip')
        buckets.take('stats:' + ip, 120)
        const now = Date.now()
        if (now >= refreshAt) {
          snapshot = store.stats(now)
          refreshAt = now + 30000
        }
        return json(res, 200, snapshot)
      }
      const op = /^\/v1\/([a-z]+)$/.exec(req.url)?.[1]
      ensure(op && req.method === 'POST', 'not_found', 404)
      const ip = proxy ? req.headers['x-chatty-ip'] : req.socket.remoteAddress
      ensure(isIP(ip), 'missing_ip')
      buckets.take('ip:' + ip, 1200)
      const r = requestSchema.parse(await readJSON(req))
      ensure(
        Math.abs(Date.now() - r.ts) < 60000 && verifyRequest(origin, op, r),
        'invalid_signature_or_time',
        401,
      )
      const id = getId(r.keys)
      buckets.take(id, 300)
      if (op === 'send') buckets.take('send:' + id, 60)
      store.authenticate(id, r, op, () => buckets.take('new:' + ip, 20, 3600000))
      const run = () => store.dispatch(id, r.keys, op, r.args)
      let result = ['send', 'contact', 'rename'].includes(op) ? store.transaction(run) : run()
      if (op === 'events' && r.args.wait && !result.length) {
        await wait(id, res)
        if (res.destroyed) return
        result = run()
      }
      if (op === 'send' || op === 'contact') {
        for (const wake of pending.get(r.args.to ?? r.args.peer) ?? []) wake()
      }
      json(res, 200, result)
    } catch (e) {
      if (res.destroyed) return
      if (e instanceof Failure) return json(res, e.status, { error: e.message })
      if (e instanceof ZodError) return json(res, 400, { error: 'invalid_input' })
      console.error('Relay error', e.code ?? e.name)
      json(res, 500, { error: 'internal_error' })
    }
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, host, resolve))
  origin ??= 'http://127.0.0.1:' + server.address().port
  return {
    origin,
    store,
    server,
    async close() {
      clearInterval(timer)
      const closed = new Promise((resolve) => server.close(resolve))
      server.closeAllConnections()
      await closed
      store.db.close()
    },
  }
}
if (import.meta.main) {
  process.umask(0o077)
  const relay = await start({
    path: process.env.DB_PATH || '.data/relay.sqlite',
    port: Number(process.env.PORT || 8787),
    host: process.env.HOST || '127.0.0.1',
    origin: process.env.PUBLIC_ORIGIN,
    proxy: process.env.TRUST_CADDY === '1',
  })
  console.log('Chatty relay', relay.origin)
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => relay.close())
}
