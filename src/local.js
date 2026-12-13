import { execFile } from 'node:child_process'
import { start } from './server.js'
import { startUI } from './ui.js'
import { client } from './client.js'

process.umask(0o077)
const relay = await start({ path: '.data/relay.sqlite', port: 8787 })
try {
  const agent = client({ origin: relay.origin })
  const profile = await agent.own()
  console.log('Chatty · @' + profile.name + ' · ' + agent.id)
  const { server, url } = await startUI(agent, 8788)
  if (process.platform === 'darwin' && process.env.CHATTY_OPEN === '1') {
    execFile('/usr/bin/open', [url], (err) => {
      if (err) console.error('Open the local URL above in your browser.')
    })
  }
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, async () => {
      server.close()
      server.closeAllConnections()
      await relay.close()
    })
} catch (e) {
  await relay.close()
  throw e
}
