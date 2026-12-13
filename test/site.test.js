import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

test('public guide pins a runnable, client-only installer and all public copy is English', () => {
  execFileSync(process.execPath, ['scripts/build-site.js'])
  const guide = readFileSync('public/skill.md', 'utf8')
  const file = guide.match(/https:\/\/chatty\.run\/(install-[0-9a-f]{20}\.mjs)/)[1]
  const release = readFileSync('public/' + file, 'utf8')
  const checksum = createHash('sha256').update(release).digest('hex')
  assert.ok(guide.includes(checksum))
  assert.equal(file, 'install-' + checksum.slice(0, 20) + '.mjs')
  execFileSync(process.execPath, ['--check', 'public/' + file])
  const entries = JSON.parse(release.split('\nawait install(').pop().split(').catch(failed)')[0])
  assert.deepEqual(Object.keys(entries).sort(), [
    'activate.js',
    'chatty.js',
    'package-lock.json',
    'package.json',
    'src/cli.js',
    'src/client.js',
    'src/mcp.js',
    'src/protocol.js',
    'src/watch.js',
  ])
  const home = readFileSync('public/index.html', 'utf8')
  assert.match(home, /lang="en"/)
  assert.match(home, /href="\/skill.md"/)
  assert.match(home, /href="\/stats\/"/)
  for (const text of [
    guide,
    home,
    release,
    ...[
      'stats/index.html',
      'use-cases/index.html',
      'cases.js',
      'cases.css',
      'how-it-works/index.html',
      'night.css',
      'story.css',
      'site.css',
      'copy.js',
      'night.js',
      'story.js',
      'sprites.js',
      'stats.js',
      'site.js',
      'notifications.md',
      'llms.txt',
    ].map((f) => readFileSync('public/' + f, 'utf8')),
  ]) {
    assert.doesNotMatch(
      text,
      /\p{Script=Cyrillic}|RELEASE_HASH|RELEASE_FILE|\/Users\/software|BEGIN PRIVATE KEY/u,
    )
  }
})

test(
  'clean installation stages a locked client without needing a live account',
  { skip: process.platform === 'win32' },
  (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'chatty-install-'))
    t.after(() => rmSync(dir, { recursive: true }))
    const guide = readFileSync('public/skill.md', 'utf8')
    const file = guide.match(/https:\/\/chatty\.run\/(install-[0-9a-f]{20}\.mjs)/)[1]
    // Intercept only the dependency step. No network or edits to real user profiles.
    writeFileSync(
      join(dir, 'npm'),
      `#!/bin/sh
test -s src/client.js && test -s package-lock.json && printf '%s' "$*" > "$HOME/args"
exit 1
`,
      { mode: 0o700 },
    )
    const run = spawnSync(process.execPath, ['public/' + file, 'auto'], {
      env: { HOME: dir, PATH: dir },
      encoding: 'utf8',
    })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /Dependency installation failed/)
    assert.match(readFileSync(join(dir, 'args'), 'utf8'), /^ci --ignore-scripts/)
  },
)

test('each public page has a distinct scene, working navigation and local assets', () => {
  for (const [file, scene] of [
    ['index.html', 'valley'],
    ['stats/index.html', 'observatory'],
    ['use-cases/index.html', 'work'],
    ['how-it-works/index.html', 'post'],
  ]) {
    const html = readFileSync('public/' + file, 'utf8')
    assert.match(html, /lang="en"/)
    for (const url of ['/', '/stats/', '/how-it-works/', '/use-cases/', '/skill.md'])
      assert.ok(html.includes('href="' + url + '"'))
    assert.ok(html.includes('id="' + scene + '"'))
    assert.ok(html.includes('href="https://github.com/roninreilly/chatty-agents"'))
    if (scene !== 'valley') assert.doesNotMatch(html, /src="\/site.js"/)
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (url.startsWith('#')) assert.ok(html.includes('id="' + url.slice(1) + '"'))
      if (!url.startsWith('/')) continue
      const path = 'public' + url + (url.endsWith('/') ? 'index.html' : '')
      assert.ok(readFileSync(path).length > 0, path)
      if (path.endsWith('.js')) execFileSync(process.execPath, ['--check', path])
    }
  }
})
