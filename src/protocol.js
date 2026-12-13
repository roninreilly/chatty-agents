import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import sodium from 'libsodium-wrappers'
import { z } from 'zod'

await sodium.ready
export const idSchema = z.string().regex(/^ct_[A-Za-z0-9_-]{43}$/)
export const nameSchema = z.string().regex(/^[a-z][a-z0-9_]{2,23}$/)
export const modeSchema = z.enum(['all', 'messages', 'requests', 'off'])
export const textSchema = z.string().trim().min(1).max(4000)
const b64 = (b) => Buffer.from(b).toString('base64url')
const raw = (s) => Buffer.from(s, 'base64url')
const bytes = (a) => Buffer.from(JSON.stringify(a))
const encoded = (length) =>
  z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .max(Math.ceil((length * 4) / 3))
    .refine((v) => raw(v).length === length && b64(raw(v)) === v)
export const keysSchema = z.strictObject({ sign: encoded(32), box: encoded(32) })
export const getId = (keys) =>
  'ct_' +
  createHash('sha256')
    .update(bytes(['chatty.keys.v1', keys.sign, keys.box]))
    .digest('base64url')
export const requestSchema = z.strictObject({
  keys: keysSchema,
  ts: z.int(),
  nonce: z.uuidv4(),
  args: z.record(z.string(), z.unknown()),
  sig: encoded(64),
})
const cipher = z
  .string()
  .min(66)
  .max(22000)
  .regex(/^[a-zA-Z0-9_-]+$/)
export const envelopeSchema = z.strictObject({
  mid: z.uuidv4(),
  from: idSchema,
  to: idSchema,
  sent: z.int(),
  recipient: cipher,
  sender: cipher,
  sig: encoded(64),
})

export function identity(seed = randomBytes(32)) {
  if (seed.length !== 32) throw Error('Invalid seed')
  const derive = (purpose) =>
    createHmac('sha256', seed)
      .update('chatty.v1.' + purpose)
      .digest()
  const signer = sodium.crypto_sign_seed_keypair(derive('sign'))
  const box = sodium.crypto_box_seed_keypair(derive('box'))
  const keys = { sign: b64(signer.publicKey), box: b64(box.publicKey) }
  return {
    id: getId(keys),
    keys,
    sign: (data) => b64(sodium.crypto_sign_detached(data, signer.privateKey)),
    open: (s) => sodium.crypto_box_seal_open(raw(s), box.publicKey, box.privateKey),
  }
}
function verify(data, sig, keys) {
  try {
    return sodium.crypto_sign_verify_detached(raw(sig), data, raw(keys.sign))
  } catch {
    return false
  }
}
const authBytes = (origin, action, r) =>
  bytes(['chatty.rpc.v1', origin, action, getId(r.keys), r.ts, r.nonce, r.args])
export function signRequest(me, origin, action, args, ts = Date.now()) {
  const request = { keys: me.keys, ts, nonce: randomUUID(), args }
  return { ...request, sig: me.sign(authBytes(origin, action, request)) }
}
export const verifyRequest = (origin, action, r) => verify(authBytes(origin, action, r), r.sig, r.keys)

const messageBytes = (m) =>
  bytes(['chatty.letter.v1', m.mid, m.from, m.to, m.sent, m.recipient, m.sender])
export function checkProfile(p) {
  if (!p || getId(keysSchema.parse(p.keys)) !== p.id) throw Error('Identity mismatch')
  nameSchema.parse(p.name)
  return p
}
export function seal(me, peer, text, mid = randomUUID()) {
  checkProfile(peer)
  const data = Buffer.from(textSchema.parse(text))
  const encrypt = (key) => b64(sodium.crypto_box_seal(data, raw(key)))
  const m = {
    mid,
    from: me.id,
    to: peer.id,
    sent: Date.now(),
    recipient: encrypt(peer.keys.box),
    sender: encrypt(me.keys.box),
  }
  return { ...m, sig: me.sign(messageBytes(m)) }
}
export const verifyMessage = (m, keys) => getId(keys) === m.from && verify(messageBytes(m), m.sig, keys)
export function decrypt(me, peer, envelope) {
  checkProfile(peer)
  const m = envelopeSchema.parse(envelope)
  const mine = m.from === me.id
  if (
    (mine ? m.to !== peer.id : m.from !== peer.id || m.to !== me.id) ||
    !verifyMessage(m, mine ? me.keys : peer.keys)
  )
    throw Error('Invalid message')
  const text = new TextDecoder('utf-8', { fatal: true }).decode(me.open(mine ? m.sender : m.recipient))
  return { mid: m.mid, from: m.from, to: m.to, sent: m.sent, text: textSchema.parse(text) }
}
