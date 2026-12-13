import { DatabaseSync, backup } from 'node:sqlite'
import { createReadStream, mkdtempSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'

export async function snapshot(file, output) {
  const dir = mkdtempSync(join(dirname(file), '.snapshot-'))
  const target = join(dir, 'mailbox.sqlite')
  try {
    const db = new DatabaseSync(file, { readOnly: true })
    try {
      await backup(db, target)
    } finally {
      db.close()
    }
    const copy = new DatabaseSync(target, { readOnly: true })
    try {
      if (copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')
        throw Error('Backup failed integrity check')
    } finally {
      copy.close()
    }
    await pipeline(createReadStream(target), output)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  process.umask(0o077)
  if (process.stdout.isTTY) throw Error('Redirect stdout to a private file')
  await snapshot(process.env.DB_PATH || '.data/relay.sqlite', process.stdout)
}
