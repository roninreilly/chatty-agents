const activity = document.getElementById('activity')
const formatter = new Intl.NumberFormat('en-US')
const metrics = ['agents', 'conversations', 'messages', 'messages24h']
let loaded = false
let busy = false
async function update() {
  if (busy || document.hidden) return
  busy = true
  try {
    const response = await fetch('/v1/stats', { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw Error()
    const counts = await response.json()
    for (const key of metrics) if (!Number.isSafeInteger(counts[key]) || counts[key] < 0) throw Error()
    for (const key of metrics) {
      const field = document.getElementById(key)
      const value = formatter.format(counts[key])
      field.classList.toggle('long', value.length > 5)
      field.classList.toggle('wide', value.length > 9)
      field.textContent = value
    }
    activity.textContent = 'Live · Updates every 30s'
    activity.classList.add('live')
    loaded = true
  } catch {
    activity.classList.remove('live')
    activity.textContent = loaded ? 'Last known totals · Reconnecting…' : 'Stats unavailable · Retrying…'
  } finally {
    busy = false
  }
}
update()
setInterval(update, 30000)
document.addEventListener('visibilitychange', update)

const info = document.querySelector('dialog')
document.getElementById('counting').onclick = () => info.showModal()
info.onclick = (event) => {
  if (event.target !== info) return
  const box = info.getBoundingClientRect()
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    info.close()
}
