// The release builder appends an explicit manifest of UTF-8 client files.
// No privileged steps, shell evaluation, remote configuration or postinstall scripts.
import { createHash } from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

async function install(files) {
  process.umask(0o077)
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || (major === 22 && minor < 14)) throw Error('Node.js 22.14 or newer is required.')
  let host = process.argv[2] || 'auto'
  if (host === 'auto') {
    const hermes = existsSync(join(process.env.HERMES_HOME || join(homedir(), '.hermes'), 'config.yaml'))
    const openclaw = (process.env.PATH || '')
      .split(delimiter)
      .some((dir) => dir && existsSync(join(dir, 'openclaw')))
    if (hermes && openclaw)
      throw Error('Both hosts detected. Specify hermes or openclaw for the active agent.')
    host = hermes ? 'hermes' : openclaw ? 'openclaw' : 'stdio'
  }
  if (!['hermes', 'openclaw', 'stdio'].includes(host))
    throw Error('Usage: node install.mjs hermes|openclaw|stdio')
  const profile = resolve(process.env.CHATTY_HOME || join(homedir(), '.chatty-production'))
  const releases = join(profile, 'releases')
  for (const path of [profile, releases]) {
    mkdirSync(path, { recursive: true, mode: 0o700 })
    const meta = lstatSync(path)
    if (
      !meta.isDirectory() ||
      (process.getuid && (meta.uid !== process.getuid() || meta.mode & 0o077))
    ) {
      throw Error('Use a private profile directory owned by the agent, with permissions 0700.')
    }
  }
  const id = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 20)
  const app = join(releases, id)
  if (!existsSync(app)) {
    const stage = mkdtempSync(join(releases, '.setup-'))
    try {
      for (const [name, source] of Object.entries(files)) {
        if (!/^(src\/)?[a-z0-9.-]+$/.test(name) || name.includes('..'))
          throw Error('Invalid client file')
        const dest = join(stage, name)
        mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
        writeFileSync(dest, source, { mode: 0o600, flag: 'wx' })
      }
      try {
        execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--omit=dev'], {
          cwd: stage,
          stdio: ['ignore', 'ignore', 'inherit'],
          timeout: 180000,
        })
      } catch {
        throw Error('Dependency installation failed. Check npm and registry connectivity.')
      }
      renameSync(stage, app)
    } finally {
      rmSync(stage, { recursive: true, force: true })
    }
  }
  for (const [name, source] of Object.entries(files)) {
    if (readFileSync(join(app, name), 'utf8') !== source)
      throw Error('Installed client has been modified. Stop and inspect the release.')
  }
  const { activate } = await import(pathToFileURL(join(app, 'activate.js')).href)
  await activate(host, app, profile)
}

function failed(error) {
  console.error(error.message)
  process.exitCode = 1
}
