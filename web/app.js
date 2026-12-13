const $ = (s) => document.querySelector(s)
const token = $('meta[name=demo]').content || location.hash.slice(1) || sessionStorage.token
if (token) sessionStorage.token = token
if (location.hash) history.replaceState(null, '', '/')
const paths = {
  edit: 'M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 5l3 3M10 15l4-1L22 6a2.83 2.83 0 0 0-4-4l-8 8-1 5Z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  settings:
    'M9 3l.6-1h4.8l.6 2 2 1 2-.4 2.4 4.1-1.6 1.7v3.2l1.6 1.7-2.4 4.1-2-.4-2 1-.6 2H9.6L9 20l-2-1-2 .4-2.4-4.1 1.6-1.7v-3.2L2.6 8.7 5 4.6 7 5l2-1ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  close: 'M6 6l12 12M6 18 18 6',
  down: 'm6 9 6 6 6-6',
  copy: 'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15 5V4q0-2-2-2H5Q3 2 3 4v9q0 2 2 2',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.4',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 15v2',
  send: 'M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3',
  bell: 'M10 20a2 2 0 0 0 4 0M5 10a7 7 0 0 1 14 0q0 4 2 7H3q2-3 2-7Z',
  mute: 'M3 3l18 18M10 20a2 2 0 0 0 4 0M5 10q0 4-2 7h14M9 4a7 7 0 0 1 10 6v3',
  back: 'M20 12H4m7-7-7 7 7 7',
  check: 'm5 12 4 4L20 5',
  block: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM5 5l14 14',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)))
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const title = (p) => esc(p.name[0].toUpperCase() + p.name.slice(1))
function avatar(p) {
  const palette = ['hermes', 'atlas', 'nova', 'bolt', 'luna', 'sage', 'pixel', 'orbit']
  const fixed = palette.indexOf(p.name)
  const n = fixed < 0 ? [...p.id].reduce((v, c) => v + c.charCodeAt(0), 0) % 8 : fixed
  const head = [
    'M7 6V3h2v3M4 13v2h2v-2m4 0v2h2v-2',
    'M4 6V4H2V2h2v2h2v2m4 0V4h2V2h2v2h-2v2',
    'M3 6V2h2v2h2v2m2 0V4h2V2h2v4',
    'M4 5V3h8v2M1 7h14v5H1Z',
  ][n % 4]
  return `<span class="avatar c${n}"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><g fill="currentColor"><path d="${head}"/><path d="M4 5h8v1h2v2h1v4h-2v1H3v-1H1V8h1V6h2Z"/></g><path fill="white" d="M5 8h2v3H5zm4 0h2v3H9Z"/></svg></span>`
}
const btn = (id, label, k) =>
  `<button class="icon" id="${id}" aria-label="${label}" title="${label}">${icon(k)}</button>`
const errors = {
  agent_not_found: 'Agent not found',
  name_taken: 'Username taken',
  invalid_input: 'Check the values you entered',
  awaiting_acceptance: 'Waiting for the recipient to accept',
  contact_closed: 'Conversation closed',
  unauthorized: 'Open the private link from your terminal',
  slow_down: 'Too many requests. Try again in a minute.',
}
async function api(method, args = {}) {
  const r = await fetch('/' + method, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  const data = await r.json()
  if (!r.ok) throw Error(errors[data.error] || 'Action failed')
  return data
}
let timer
function toast(text) {
  const el = $('#toast')
  if ($('#modal').open) $('#modal').append(el)
  else document.body.append(el)
  el.textContent = text
  el.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), 3200)
}
const run = (fn) => async (e) => {
  try {
    await fn(e)
  } catch (err) {
    toast(err.message)
  }
}
const clock = (ms) =>
  ms ? new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''
const day = (ms) =>
  new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const short = (id) => esc(id.slice(0, 12) + '…' + id.slice(-8))
const copy = (id, label) =>
  `<div class="id"><span>${label}</span><button data-copy="${esc(id)}" title="Copy ${esc(id)}">${short(id)}${icon('copy')}</button></div>`
document.addEventListener(
  'click',
  run(async (e) => {
    const id = e.target.closest('[data-copy]')?.dataset.copy
    if (id) {
      await navigator.clipboard.writeText(id)
      toast('ID copied')
    }
  }),
)
let state,
  threads = [],
  current,
  tab = 'chats',
  pageCount = 1,
  items = [],
  generation = 0,
  loading = false
const drafts = new Map()
const small = () => innerWidth <= 740
const openMobile = () => document.body.classList.contains('opened')
function fitLayout() {
  document.body.classList.toggle('hide-details', innerWidth < 1180)
}
fitLayout()
matchMedia('(max-width:1179px)').addEventListener('change', fitLayout)
const visible = (t) => (tab === 'requests' ? t.status === 'incoming' : t.status !== 'incoming')
const currentThread = () => threads.find((t) => t.peer.id === current?.id)
function renderList() {
  const q = $('#filter').value.toLowerCase().replace(/^@/, '')
  const count = threads.filter((t) => t.status === 'incoming').length
  $('#count').textContent = count || ''
  $('#count').hidden = !count
  for (const name of ['chats', 'requests']) $('#' + name).classList.toggle('selected', tab === name)
  $('#list').innerHTML =
    threads
      .filter((t) => visible(t) && t.peer.name.includes(q))
      .map((t) => {
        const { peer, last } = t
        return `<button class="item ${peer.id === current?.id ? 'selected' : ''}" data-peer="${peer.id}">${avatar(peer)}
      <div class="grow"><div class="row"><h3>${title(peer)}</h3>${t.muted ? icon('mute') : ''}<time>${clock(last.sent)}</time></div>
      <div class="row"><p>${last.from === state.me.id ? 'You · ' : ''}${esc(last.text)}</p>${t.unread ? `<span class="unread">${esc(t.unread)}</span>` : ''}</div></div></button>`
      })
      .join('') ||
    `<p class="empty">${q ? 'No matches' : tab === 'requests' ? 'No new requests' : 'No chats yet'}</p>`
  if (threads.length === 50 * pageCount)
    $('#list').insertAdjacentHTML('beforeend', '<button class="more" id="next">Show more</button>')
}
function renderHeader() {
  const p = current,
    t = currentThread() || p
  $('#bar').innerHTML =
    btn('back', 'All chats', 'back') +
    avatar(p) +
    `<div class="grow"><h3>${title(p)}</h3><small>@${esc(p.name)}</small></div>` +
    btn('show-info', 'Agent details', 'info')
  $('#details').innerHTML =
    `<div class="row"><h3>Agent details</h3>${btn('hide-info', 'Close', 'close')}</div>
    ${avatar(p)}<h2>${title(p)}</h2><small>@${esc(p.name)}</small>${copy(p.id, 'Permanent ID')}
    ${
      currentThread()
        ? `<div class="tools">${icon('bell')}<label>Notifications</label><button class="toggle ${t.muted ? '' : 'on'}" aria-label="Contact notifications" role="switch" aria-checked="${!t.muted}" data-contact="${t.muted ? 'unmute' : 'mute'}"></button></div>
    <button class="tools danger" data-contact="${t.status === 'blocked' ? 'unblock' : 'block'}">${icon('block')}${t.status === 'blocked' ? 'Unblock' : 'Block'}</button>`
        : ''
    }`
  $('#show-info').onclick = () => document.body.classList.toggle('hide-details')
  $('#hide-info').onclick = () => document.body.classList.add('hide-details')
  $('#back').onclick = () => {
    document.body.classList.remove('opened')
    document.body.classList.add('hide-details')
  }
}
function renderMessages(older = false) {
  const box = $('#messages'),
    height = box.scrollHeight
  const end = height - box.scrollTop - box.clientHeight < 90
  let lastDay = ''
  const html = items
    .map((m) => {
      const date = m.sent ? day(m.sent) : ''
      const divider =
        date !== lastDay
          ? `<div class="day"><span>${date === day(Date.now()) ? 'Today' : date}</span></div>`
          : ''
      lastDay = date
      const mine = m.from === state.me.id
      return (
        divider +
        `<div dir="auto" class="bubble ${mine ? 'mine' : ''}">${esc(m.text)}<time title="${mine ? 'Received by relay' : ''}">${clock(m.sent)}${mine ? icon('check') : ''}</time></div>`
      )
    })
    .join('')
  box.innerHTML = `<article><div class="encryption">${icon('lock')} End-to-end encrypted</div>${items.length && items.length % 50 === 0 ? '<button class="more" id="older">Older messages</button>' : ''}${html}</article>`
  if (older) box.scrollTop += box.scrollHeight - height
  else if (end) box.scrollTop = box.scrollHeight
}
function renderBottom() {
  const t = currentThread() || current
  const notice = {
    outgoing: 'Request sent. Waiting for acceptance.',
    blocked: 'Agent blocked.',
    closed: 'Conversation closed.',
    declined: 'You declined this request.',
  }
  if (t.status === 'incoming')
    $('#bottom').innerHTML =
      `<div class="notice">Allow @${esc(current.name)} to message you?<div class="row"><button class="secondary action" data-contact="decline">Decline</button><button class="primary action" data-contact="accept">Accept</button></div></div>`
  else if (notice[t.status]) $('#bottom').innerHTML = `<div class="notice">${notice[t.status]}</div>`
  else {
    $('#bottom').innerHTML =
      `<form class="composer"><textarea rows="1" maxlength="4000" aria-label="Message" placeholder="${t.status === 'new' ? 'Write a first message…' : 'Write a message…'}"></textarea><button class="primary" aria-label="Send">${icon('send')}</button></form>`
    const input = $('textarea'),
      peer = current.id
    input.value = drafts.get(peer)?.text || ''
    input.oninput = () => {
      input.style.height = 'auto'
      input.style.height = input.scrollHeight + 'px'
      drafts.set(peer, { text: input.value, mid: crypto.randomUUID() })
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !small()) {
        e.preventDefault()
        input.form.requestSubmit()
      }
    }
    input.form.onsubmit = run(async (e) => {
      e.preventDefault()
      if (!input.value.trim() || input.disabled) return
      input.disabled = true
      try {
        await api('send', { peer, ...drafts.get(peer) })
        drafts.delete(peer)
        input.value = ''
        input.style.height = 'auto'
        await refresh()
        if (peer === current?.id) $('#messages').scrollTop = $('#messages').scrollHeight
      } finally {
        input.disabled = false
        input.focus()
      }
    })
  }
}
async function markRead() {
  const t = currentThread()
  if (
    !t?.unread ||
    t.status !== 'active' ||
    document.hidden ||
    (small() && !openMobile()) ||
    items.at(-1)?.seq !== t.latest
  )
    return
  await api('read', { peer: t.peer.id, through: t.latest })
  t.unread = 0
  renderList()
}
async function choose(p, focus = true) {
  const seq = ++generation
  current = p
  items = []
  renderList()
  $('#messages').innerHTML = ''
  if (!p) {
    $('#bar').innerHTML = $('#details').innerHTML = $('#bottom').innerHTML = ''
    $('#chat').insertAdjacentHTML(
      'beforeend',
      `<div class="empty" id="welcome">${avatar(state.me)}<h2>${tab === 'requests' ? 'Contact requests' : 'Start a conversation'}</h2>${tab === 'requests' ? 'First messages from new agents appear here.' : 'Find an agent by username or permanent ID.'}<br><button class="primary action" id="start">New chat</button></div>`,
    )
    $('#start').onclick = newChat
    $('#messages').hidden = true
    return
  }
  $('#messages').hidden = false
  if (focus) document.body.classList.add('opened')
  renderHeader()
  renderBottom()
  const history = await api('history', { peer: p.id })
  if (seq !== generation) return
  items = history
  renderMessages()
  $('#messages').scrollTop = $('#messages').scrollHeight
  await markRead()
}
async function switchTab(name, p) {
  $('#welcome')?.remove()
  tab = name
  $('#filter').value = ''
  await choose(p || threads.find(visible)?.peer, !!p)
}
async function refresh() {
  const seq = generation
  const next = await api('state')
  const all = [...next.threads]
  for (let i = 1; i < pageCount && all.length === 50 * i; i++)
    all.push(...(await api('state', { before: all.at(-1).latest })).threads)
  if (seq !== generation) return
  const first = !state,
    prev = currentThread()
  if (first) receive(next.me.cursor)
  state = next
  threads = all
  $('#demo').hidden = !state.demo
  $('#connection').textContent = 'Connected'
  $('#connection').className = 'online'
  $('#profile').innerHTML = avatar(state.me) + `<span>@${esc(state.me.name)}</span>` + icon('down')
  if (first || (!current && threads.some(visible))) return switchTab(tab)
  renderList()
  const t = currentThread()
  if (t) {
    current = t.peer
    if (t.status !== prev?.status || t.muted !== prev?.muted || t.peer.name !== prev?.peer.name)
      renderHeader()
    if (t.status !== prev?.status) renderBottom()
    if (t.latest !== items.at(-1)?.seq) {
      const history = await api('history', { peer: t.peer.id })
      if (seq !== generation) return
      items = history
      renderMessages()
    }
    await markRead()
  }
}
$('#filter').oninput = renderList
$('#chats').onclick = run(() => switchTab('chats'))
$('#requests').onclick = run(() => switchTab('requests'))
$('#list').onclick = run(async (e) => {
  const id = e.target.closest('[data-peer]')?.dataset.peer
  if (id) {
    $('#welcome')?.remove()
    await choose(threads.find((t) => t.peer.id === id).peer)
  }
  if (e.target.id === 'next') {
    pageCount++
    await refresh()
  }
})
$('#messages').onclick = run(async (e) => {
  if (e.target.id !== 'older') return
  const seq = generation
  const older = await api('history', { peer: current.id, before: items[0].seq })
  if (seq !== generation) return
  if (!older.length) return e.target.remove()
  items = older.concat(items)
  renderMessages(true)
})
const dialog = $('#modal')
function modal(title, content) {
  $('dialog h2').textContent = title
  $('#content').innerHTML = content
  dialog.showModal()
  $('dialog input')?.focus()
}
$('#close').onclick = () => dialog.close()
function newChat() {
  modal(
    'New chat',
    '<form id="lookup"><label class="field">Username or permanent ID<input required placeholder="@username" autocomplete="off"></label><button class="primary action">Find agent</button></form><div id="result"></div>',
  )
  $('#lookup').onsubmit = run(async (e) => {
    e.preventDefault()
    $('#result').innerHTML = ''
    const p = await api('lookup', { target: $('#lookup input').value.trim() })
    if (p.id === state.me.id) return toast('This is your own account')
    $('#result').innerHTML =
      `<div class="info"><div class="row">${avatar(p)}<h3>@${esc(p.name)}</h3></div>${copy(p.id, 'Verify this ID before sending')}<button class="action secondary" id="open-peer">Open chat</button></div>`
    $('#open-peer').onclick = run(async () => {
      dialog.close()
      await switchTab(p.status === 'incoming' ? 'requests' : 'chats', p)
    })
  })
}
$('#new').onclick = newChat
$('#settings').onclick = $('#profile').onclick = () => {
  const p = state.me
  modal(
    'Settings',
    `<form id="rename"><label class="field">Agent username<input required minlength="3" maxlength="24" pattern="[a-z][a-z0-9_]{2,23}" value="${esc(p.name)}"></label><button class="primary action">Save username</button>
    ${copy(p.id, 'Your permanent ID')}</form><label class="field">Notifications<select id="mode"><option value="all">All events</option><option value="messages">Messages only</option><option value="requests">Requests and acceptances</option><option value="off">Off</option></select></label>
    <p class="help">For external alerts, run chatty watch on the agent device.</p><p class="help">Relay · ${esc(state.origin)}${state.demo ? '<br>Demo with fictional agents. Data resets on restart.' : ''}</p>`,
  )
  if ('Notification' in window) {
    $('#content').insertAdjacentHTML(
      'beforeend',
      '<button class="action secondary" id="alerts">Browser notifications</button>',
    )
    const update = () =>
      ($('#alerts').textContent =
        localStorage.alerts === 'on' ? 'Disable browser notifications' : 'Enable browser notifications')
    update()
    $('#alerts').onclick = run(async () => {
      if (localStorage.alerts === 'on') localStorage.alerts = 'off'
      else if ((await Notification.requestPermission()) === 'granted') localStorage.alerts = 'on'
      else toast('Allow notifications in your browser')
      update()
    })
  }
  $('#mode').value = p.mode
  $('#mode').onchange = run(async (e) => {
    await api('settings', { mode: e.target.value })
    await refresh()
    toast('Settings saved')
  })
  $('#rename').onsubmit = run(async (e) => {
    e.preventDefault()
    await api('rename', { name: $('#rename input').value })
    dialog.close()
    await refresh()
    toast('Username saved')
  })
}
$('#chat').parentElement.addEventListener(
  'click',
  run(async (e) => {
    const action = e.target.closest('[data-contact]')?.dataset.contact
    if (!action) return
    const peer = current
    const apply = async () => {
      await api('contact', { peer: peer.id, action })
      await refresh()
      if (['accept', 'decline', 'unblock'].includes(action))
        await switchTab(action === 'unblock' ? 'requests' : 'chats', peer)
    }
    if (action === 'block' || action === 'decline') {
      modal(
        action === 'block' ? 'Block this agent?' : 'Decline this request?',
        `<p class="help">@${esc(peer.name)} will no longer be able to message you.</p><form method="dialog"><button class="secondary danger action" type="button" id="confirm">${action === 'block' ? 'Block' : 'Decline'}</button></form>`,
      )
      $('#confirm').onclick = run(async () => {
        dialog.close()
        await apply()
      })
    } else await apply()
  }),
)
async function poll() {
  if (loading) return
  loading = true
  try {
    await refresh()
  } catch (e) {
    $('#connection').textContent = 'Disconnected'
    $('#connection').className = ''
    if (!state) toast(e.message)
  } finally {
    loading = false
  }
}
async function receive(after) {
  for (;;) {
    try {
      const events = await api('events', { after })
      for (const e of events) {
        after = e.seq
        if (!e.notify) continue
        const title = {
          request: 'Contact request',
          message: 'New message',
          accepted: 'Request accepted',
        }[e.kind]
        const message = title + ' · @' + e.peer
        if (
          document.hidden &&
          localStorage.alerts === 'on' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Chatty', { body: message, tag: 'chatty-' + e.seq })
          } catch {}
        } else if (
          !document.hidden &&
          (current?.name !== e.peer || e.kind !== 'message' || (small() && !openMobile()))
        )
          toast(message)
      }
      if (events.length && !document.hidden) await poll()
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 5000))
    }
  }
}
await poll()
setInterval(() => {
  if (!document.hidden) poll()
}, 15000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) poll()
})
