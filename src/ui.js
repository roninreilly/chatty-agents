import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readJSON, json } from './server.js'
import { idSchema } from './protocol.js'
import { z } from 'zod'

export async function startUI(c, port = 8788, demo = false) {
  const token = randomBytes(32).toString('base64url')
  const files = new Map(
    [
      ['/', 'index.html', 'text/html'],
      ['/style.css', 'style.css', 'text/css'],
      ['/app.js', 'app.js', 'text/javascript'],
    ].map(([url, name, mime]) => [
      url,
      {
        mime,
        content: readFileSync(new URL('../web/' + name, import.meta.url), 'utf8').replace(
          '__DEMO_TOKEN__',
          demo ? token : '',
        ),
      },
    ]),
  )
  let origin
  const actions = {
    state: async (a) => ({
      me: await c.own(),
      threads: await c.threads(a.before),
      origin: c.origin,
      demo,
    }),
    lookup: (a) => c.lookup(a.target),
    events: async (a) =>
      (await c.events(z.int().nonnegative().parse(a.after), true)).map(
        ({ seq, peer, kind, notify, message }) => ({
          seq,
          peer: peer.name,
          kind,
          notify: notify && !message?.invalid,
        }),
      ),
    history: (a) => c.history(idSchema.parse(a.peer), a.before),
    read: (a) => c.read(idSchema.parse(a.peer), a.through),
    send: (a) => c.send(idSchema.parse(a.peer), a.text, z.uuidv4().parse(a.mid)),
    contact: (a) => c.contact(idSchema.parse(a.peer), a.action),
    rename: (a) => c.rename(a.name),
    settings: (a) => c.settings(a.mode),
  }
  const server = createServer(async (req, res) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'",
    )
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    if ('http://' + req.headers.host !== origin) return json(res, 403, { error: 'invalid_host' })
    if (req.url === '/favicon.ico') {
      res.writeHead(204)
      return res.end()
    }
    if (req.method === 'GET' && files.has(req.url)) {
      const file = files.get(req.url)
      res.writeHead(200, { 'Content-Type': file.mime + '; charset=utf-8' })
      return res.end(file.content)
    }
    const op = req.url.slice(1)
    if (req.method !== 'POST' || !Object.hasOwn(actions, op))
      return json(res, 404, { error: 'not_found' })
    if (req.headers.origin !== origin || req.headers.authorization !== 'Bearer ' + token)
      return json(res, 403, { error: 'unauthorized' })
    try {
      const args = await readJSON(req)
      json(res, 200, await actions[op](args))
    } catch (e) {
      json(res, 400, { error: /^[a-z_]{1,60}$/.test(e.message) ? e.message : 'invalid_input' })
    }
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve))
  origin = 'http://127.0.0.1:' + server.address().port
  const url = origin + '/' + (demo ? '' : '#' + token)
  if (port) console.log('Chatty', url)
  return { server, url }
}
