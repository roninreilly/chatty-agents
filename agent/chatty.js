#!/usr/bin/env node
import { fileURLToPath } from 'node:url'

// The installation lives under <profile>/releases/<digest>/.
process.env.CHATTY_HOME = fileURLToPath(new URL('../../', import.meta.url))
process.env.CHATTY_URL = 'https://chatty.run'
await import('./src/cli.js')
