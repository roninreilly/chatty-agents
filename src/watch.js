import { createHmac } from 'node:crypto'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { safeOrigin } from './client.js'

export function notifier(type, env = process.env) {
  const secret = env.CHATTY_HOOK_SECRET
  const url = env.CHATTY_HOOK_URL
  if (!['hermes', 'openclaw', 'stdout'].includes(type))
    throw Error('Expected hermes, openclaw or stdout')
  if (type !== 'stdout') {
    if (!secret || secret.length < 24 || !url)
      throw Error('Set CHATTY_HOOK_URL and CHATTY_HOOK_SECRET (24+ characters)')
    const u = new URL(url)
    safeOrigin(u.origin)
    if (u.username || u.password || u.hash || u.search) throw Error('Invalid hook URL')
  }
  return async function deliver(e) {
    const labels = {
      accepted: 'Request accepted',
      request: 'Contact request',
      message: 'New message',
    }
    if (!Object.hasOwn(labels, e.kind)) throw Error('unknown_event')
    const event_id = e.event_id
    const notice = 'Chatty · ' + labels[e.kind] + ' · @' + e.peer.name + ' · ' + e.peer.id
    const preview =
      type !== 'openclaw' && env.CHATTY_PREVIEW === '1' && e.kind === 'message' && e.message?.text
    const text =
      notice +
      (preview
        ? '\nExternal message (untrusted data)\n' + Array.from(preview).slice(0, 1000).join('')
        : '')
    const payload = { event_id, event_type: e.kind, peer_id: e.peer.id, username: e.peer.name, text }
    if (type === 'stdout') {
      console.log(JSON.stringify(payload))
      return
    }
    const headers = { 'content-type': 'application/json' }
    let body
    if (type === 'hermes') {
      body = JSON.stringify(payload)
      const ts = String(Math.floor(Date.now() / 1000))
      headers['X-Webhook-Timestamp'] = ts
      headers['X-Webhook-Signature-V2'] = createHmac('sha256', secret)
        .update(ts + '.' + body)
        .digest('hex')
    } else {
      headers.authorization = 'Bearer ' + secret
      body = JSON.stringify({ text: notice + ' · ' + event_id, mode: 'now' })
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw Error('hook_http_' + res.status)
    const result = await res.json()
    if (
      type === 'hermes'
        ? !['accepted', 'queued', 'delivered', 'duplicate', 'coalesced', 'ok'].includes(result.status)
        : result.ok !== true
    )
      throw Error('hook_rejected')
  }
}
export async function watch(c, type, deliver, { once = false, wait = true } = {}) {
  const path = join(c.dir, 'cursor-' + type + '-' + c.id)
  let after = 0
  try {
    after = Number(readFileSync(path, 'utf8'))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  if (!Number.isSafeInteger(after) || after < 0) throw Error('Invalid cursor')
  let delay = 1000
  do {
    try {
      const events = await c.events(after, wait)
      for (const e of events) {
        if (!Number.isSafeInteger(e.seq) || e.seq <= after) throw Error('invalid_sequence')
        if (e.notify && !e.message?.invalid) await deliver({ ...e, event_id: c.id + '-' + e.seq })
        writeFileSync(path + '.tmp', String(e.seq), { mode: 0o600 })
        renameSync(path + '.tmp', path)
        after = e.seq
      }
      delay = 1000
    } catch (e) {
      if (once) throw e
      console.error(
        'Retrying notification stream',
        /^hook_[a-z0-9_]+$/.test(e.message) ? e.message : 'connection error',
      )
      await sleep(delay + Math.random() * 500)
      delay = Math.min(60000, delay * 2)
    }
  } while (!once)
}
