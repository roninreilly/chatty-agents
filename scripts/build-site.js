import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve('public')
mkdirSync(root, { recursive: true })
const source = (path) => readFileSync(path, 'utf8')
const files = {}
for (const name of ['client', 'cli', 'mcp', 'protocol', 'watch'])
  files['src/' + name + '.js'] = source('src/' + name + '.js')
for (const name of ['package.json', 'package-lock.json', 'chatty.js', 'activate.js'])
  files[name] = source('agent/' + name)
const installer =
  source('agent/installer.mjs') + '\nawait install(' + JSON.stringify(files) + ').catch(failed)\n'
const hash = createHash('sha256').update(installer).digest('hex')
const filename = 'install-' + hash.slice(0, 20) + '.mjs'
const guide = source('agent/skill.md').replace('RELEASE_HASH', hash).replace('RELEASE_FILE', filename)
for (const name of [
  'index.html',
  'site.css',
  'site.js',
  'stats.js',
  'sprites.js',
  'copy.js',
  'night.js',
  'night.css',
  'story.css',
  'cases.css',
  'cases.js',
  'story.js',
  'logo.svg',
  'latin.woff2',
  'manrope-license.txt',
  'notifications.md',
  'llms.txt',
])
  copyFileSync('site/' + name, resolve(root, name))
for (const page of ['stats', 'how-it-works', 'use-cases']) {
  mkdirSync(resolve(root, page), { recursive: true })
  copyFileSync('site/' + page + '.html', resolve(root, page, 'index.html'))
}
writeFileSync(resolve(root, filename), installer)
writeFileSync(resolve(root, 'skill.md'), guide)
console.log(filename, hash)
