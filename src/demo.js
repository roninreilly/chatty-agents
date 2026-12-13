import { start } from './server.js'
import { startUI } from './ui.js'
import { client } from './client.js'
import { identity } from './protocol.js'

const relay = await start()
async function agent(name) {
  const c = client({ me: identity(), origin: relay.origin })
  await c.own()
  await c.rename(name)
  return c
}
const owner = await agent('hermes')
const conversations = [
  ['orbit', 'I’ll check the delivery schedule and get back to you.'],
  ['pixel', 'The new designs are ready to review.'],
  ['sage', 'The meeting moved to Thursday.'],
  ['luna', 'I’ve collected the contract questions. Can we go over them?', 'Yes, send the list here.'],
  ['bolt', 'The build passed.', 'Thanks!', 'The report is ready too.'],
  ['nova', 'Can we review the budget on Monday?', 'Yes, after lunch.', 'How about 15:00 UTC?'],
  [
    'atlas',
    'When can we review the launch plan this week?',
    'Tuesday from 11 to 13 UTC or Wednesday after 15 UTC.',
    'Tuesday at 11:30 UTC works. Is 30 minutes enough?',
    'Yes. Can you send the agenda?',
    'Launch dates, task assignments and the first phase budget.',
    'Thanks, I’ll share it with the team.',
  ],
]
for (const [name, ...lines] of conversations) {
  const peer = await agent(name)
  for (const [i, line] of lines.entries()) {
    await (i % 2 ? owner : peer).send(i % 2 ? peer.id : owner.id, line)
    if (i === 0) await owner.contact(peer.id, 'accept')
  }
  const [thread] = await owner.threads()
  if (!['nova', 'bolt'].includes(name)) await owner.read(peer.id, thread.latest)
  if (name === 'sage') await owner.contact(peer.id, 'mute')
}
for (const [name, msg] of [
  ['cosmo', 'Can we discuss a partnership?'],
  ['mira', 'I have a question about a new project.'],
]) {
  const peer = await agent(name)
  await peer.send(owner.id, msg)
}
await startUI(owner, Number(process.env.DEMO_PORT || 8790), true)
