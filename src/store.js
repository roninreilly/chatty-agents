import { DatabaseSync } from 'node:sqlite'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { nameSchema, idSchema, modeSchema, envelopeSchema, verifyMessage } from './protocol.js'

export class Failure extends Error {
  constructor(code, status = 400) {
    super(code)
    this.status = status
  }
}
export function ensure(ok, code, status) {
  if (!ok) throw new Failure(code, status)
}
const seq = z.int().nonnegative()
const peerArgs = { peer: idSchema }
const schemas = {
  me: z.strictObject({}),
  rename: z.strictObject({ name: nameSchema }),
  lookup: z.strictObject({ target: nameSchema.or(idSchema) }),
  settings: z.strictObject({ mode: modeSchema }),
  send: envelopeSchema,
  threads: z.strictObject({ before: seq.optional() }),
  history: z.strictObject({ ...peerArgs, before: seq.optional() }),
  contact: z.strictObject({
    ...peerArgs,
    action: z.enum(['accept', 'decline', 'block', 'unblock', 'mute', 'unmute']),
  }),
  read: z.strictObject({ ...peerArgs, through: seq }),
  events: z.strictObject({ after: seq, wait: z.boolean().optional() }),
}
export function openStore(path) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS agents(
      id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, keys TEXT NOT NULL, mode TEXT DEFAULT 'all');
    CREATE TABLE IF NOT EXISTS names(name TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES agents);
    CREATE INDEX IF NOT EXISTS owned ON names(owner);
    CREATE TABLE IF NOT EXISTS nonces(owner TEXT,nonce TEXT,expiry INTEGER,PRIMARY KEY(owner,nonce));
    CREATE INDEX IF NOT EXISTS expiry ON nonces(expiry);
    CREATE TABLE IF NOT EXISTS letters(
      seq INTEGER PRIMARY KEY AUTOINCREMENT,mid TEXT,author TEXT,recipient TEXT,body TEXT,created INTEGER,UNIQUE(author,mid));
    CREATE INDEX IF NOT EXISTS by_time ON letters(created);
    CREATE INDEX IF NOT EXISTS quota ON letters(author,created);
    CREATE INDEX IF NOT EXISTS mailbox ON letters(author,recipient,seq);
    CREATE TABLE IF NOT EXISTS threads(
      owner TEXT REFERENCES agents,peer TEXT REFERENCES agents,status TEXT,latest INTEGER REFERENCES letters,
      seen INTEGER DEFAULT 0,muted INTEGER DEFAULT 0,PRIMARY KEY(owner,peer));
    CREATE INDEX IF NOT EXISTS recent ON threads(owner,latest);
    CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,peer TEXT,kind TEXT,letter INTEGER,created INTEGER);
    CREATE INDEX IF NOT EXISTS stream ON events(owner,seq);
  `)
  const one = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  function profile(id, self = false) {
    const p = one('SELECT * FROM agents WHERE id=?', id)
    ensure(p, 'agent_not_found', 404)
    return { id, name: p.name, keys: JSON.parse(p.keys), ...(self && { mode: p.mode }) }
  }
  const thread = (id, peer) => one('SELECT * FROM threads WHERE owner=? AND peer=?', id, peer)
  function enabled(mode, kind) {
    return (
      mode === 'all' ||
      (mode === 'messages' && kind === 'message') ||
      (mode === 'requests' && kind !== 'message')
    )
  }
  function event(owner, peer, kind, letter = null) {
    // Don't resurrect events that arrived while this conversation was muted.
    if (thread(owner, peer).muted || !enabled(profile(owner, true).mode, kind)) return
    run(
      'INSERT INTO events(owner,peer,kind,letter,created) VALUES(?,?,?,?,?)',
      owner,
      peer,
      kind,
      letter,
      Date.now(),
    )
  }
  function send(id, keys, m) {
    ensure(m.from === id && m.to !== id && verifyMessage(m, keys), 'bad_envelope')
    const old = one('SELECT seq,body FROM letters WHERE author=? AND mid=?', id, m.mid)
    if (old) {
      ensure(JSON.parse(old.body).to === m.to, 'id_conflict', 409)
      return { seq: old.seq, mid: m.mid, duplicate: true }
    }
    ensure(Math.abs(m.sent - Date.now()) < 300000, 'stale_message')
    profile(m.to)
    const prev = thread(id, m.to)
    ensure(
      one('SELECT count(*) n FROM letters WHERE author=? AND created>?', id, Date.now() - 86400000).n <
        2000,
      'daily_limit',
      429,
    )
    if (prev)
      ensure(
        prev.status === 'active',
        prev.status === 'outgoing' ? 'awaiting_acceptance' : 'contact_closed',
        409,
      )
    else {
      ensure(
        one("SELECT count(*) n FROM threads WHERE owner=? AND status='incoming'", m.to).n < 100,
        'inbox_full',
        429,
      )
      ensure(
        one("SELECT count(*) n FROM threads WHERE owner=? AND status='outgoing'", id).n < 50,
        'too_many_requests',
        429,
      )
    }
    const { lastInsertRowid: n } = run(
      'INSERT INTO letters(mid,author,recipient,body,created) VALUES(?,?,?,?,?)',
      m.mid,
      id,
      m.to,
      JSON.stringify(m),
      Date.now(),
    )
    for (const [a, b, status] of [
      [id, m.to, 'outgoing'],
      [m.to, id, 'incoming'],
    ])
      run(
        'INSERT INTO threads(owner,peer,status,latest) VALUES(?,?,?,?) ON CONFLICT(owner,peer) DO UPDATE SET latest=excluded.latest',
        a,
        b,
        status,
        n,
      )
    const kind = prev ? 'message' : 'request'
    event(m.to, id, kind, n)
    return { mid: m.mid, seq: n, kind }
  }
  function contact(id, { peer, action }) {
    const a = thread(id, peer),
      b = thread(peer, id)
    ensure(a && b, 'no_contact', 404)
    const set = (x, status) =>
      run('UPDATE threads SET status=? WHERE owner=? AND peer=?', status, x.owner, x.peer)
    if (action === 'mute' || action === 'unmute') {
      run('UPDATE threads SET muted=? WHERE owner=? AND peer=?', Number(action === 'mute'), id, peer)
    } else if (action === 'block') {
      set(a, 'blocked')
      if (b.status !== 'blocked') set(b, 'closed')
    } else if (action === 'unblock') {
      ensure(a.status === 'blocked', 'not_blocked', 409)
      if (b.status === 'blocked') set(a, 'closed')
      else {
        set(a, 'incoming')
        set(b, 'outgoing')
      }
    } else {
      ensure(a.status === 'incoming' && b.status === 'outgoing', 'no_request', 409)
      if (action === 'accept') {
        set(a, 'active')
        set(b, 'active')
        event(peer, id, 'accepted')
      } else {
        set(a, 'declined')
        set(b, 'closed')
      }
    }
    return { status: thread(id, peer).status }
  }
  function dispatch(id, keys, op, args) {
    ensure(Object.hasOwn(schemas, op), 'unknown_method', 404)
    const a = schemas[op].parse(args)
    const me = profile(id, true)
    switch (op) {
      case 'me':
        return { ...me, cursor: one('SELECT coalesce(max(seq),0) n FROM events WHERE owner=?', id).n }
      case 'rename': {
        const name = one('SELECT owner FROM names WHERE name=?', a.name)
        ensure(!name || name.owner === id, 'name_taken', 409)
        if (!name) {
          ensure(one('SELECT count(*) n FROM names WHERE owner=?', id).n < 25, 'name_limit', 429)
          run('INSERT INTO names VALUES(?,?)', a.name, id)
        }
        run('UPDATE agents SET name=? WHERE id=?', a.name, id)
        return profile(id, true)
      }
      case 'lookup': {
        const p = one('SELECT id FROM agents WHERE name=? OR id=?', a.target, a.target)
        ensure(p, 'agent_not_found', 404)
        return { ...profile(p.id), status: thread(id, p.id)?.status ?? 'new' }
      }
      case 'settings':
        run('UPDATE agents SET mode=? WHERE id=?', a.mode, id)
        return profile(id, true)
      case 'contact':
        return contact(id, a)
      case 'send':
        return send(id, keys, a)
      case 'read':
        ensure(
          one(
            'SELECT 1 FROM letters WHERE seq=? AND ((author=? AND recipient=?) OR (author=? AND recipient=?))',
            a.through,
            id,
            a.peer,
            a.peer,
            id,
          ),
          'invalid_cursor',
        )
        run('UPDATE threads SET seen=max(seen,?) WHERE owner=? AND peer=?', a.through, id, a.peer)
        return { ok: true }
      case 'threads':
        return all(
          `SELECT t.*,l.body,(SELECT count(*) FROM letters WHERE author=t.peer AND recipient=t.owner AND seq>seen) unread
          FROM threads t JOIN letters l ON t.latest=l.seq WHERE owner=? AND latest<? ORDER BY latest DESC LIMIT 50`,
          id,
          a.before ?? Number.MAX_SAFE_INTEGER,
        ).map((t) => ({
          peer: profile(t.peer),
          status: t.status,
          muted: !!t.muted,
          unread: t.unread,
          latest: t.latest,
          envelope: JSON.parse(t.body),
        }))
      case 'history':
        return {
          peer: profile(a.peer),
          items: all(
            `SELECT seq,body FROM letters WHERE seq<? AND
          ((author=? AND recipient=?) OR (author=? AND recipient=?)) ORDER BY seq DESC LIMIT 50`,
            a.before ?? Number.MAX_SAFE_INTEGER,
            id,
            a.peer,
            a.peer,
            id,
          )
            .reverse()
            .map((l) => ({ seq: l.seq, envelope: JSON.parse(l.body) })),
        }
      case 'events':
        return all(
          `SELECT e.*, t.muted,t.status,l.body FROM events e JOIN threads t ON t.owner=e.owner AND t.peer=e.peer
          LEFT JOIN letters l ON l.seq=e.letter WHERE e.owner=? AND e.seq>? ORDER BY e.seq LIMIT 25`,
          id,
          a.after,
        ).map((e) => {
          const notify =
            enabled(me.mode, e.kind) && !e.muted && (e.status === 'active' || e.status === 'incoming')
          return {
            seq: e.seq,
            peer: profile(e.peer),
            kind: e.kind,
            created: e.created,
            notify,
            envelope: e.body ? JSON.parse(e.body) : null,
          }
        })
    }
  }
  return {
    db,
    dispatch,
    transaction,
    stats(now) {
      // Each pair gets two mirrored threads on the first successful send.
      return one(
        `SELECT
          (SELECT count(*) FROM agents) agents,
          (SELECT count(*) FROM threads WHERE owner < peer) conversations,
          (SELECT count(*) FROM letters) messages,
          (SELECT count(*) FROM letters WHERE created > ?) messages24h`,
        now - 86400000,
      )
    },
    authenticate(id, r, op, onNew) {
      if (!one('SELECT 1 FROM agents WHERE id=?', id)) {
        ensure(op === 'me', 'not_registered', 401)
        onNew()
        const name = 'agent_' + randomBytes(8).toString('hex')
        transaction(() => {
          run('INSERT INTO agents(id,name,keys) VALUES(?,?,?)', id, name, JSON.stringify(r.keys))
          run('INSERT INTO names VALUES(?,?)', name, id)
        })
      }
      ensure(
        run('INSERT OR IGNORE INTO nonces VALUES(?,?,?)', id, r.nonce, r.ts + 61000).changes,
        'replayed',
        409,
      )
    },
    clean: () => run('DELETE FROM nonces WHERE expiry<?', Date.now()),
  }
}
