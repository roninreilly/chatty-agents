const get = (id) => document.getElementById(id)
let timer
function label() {
  get('copy').querySelector('span').textContent = get('copy').classList.contains('copied')
    ? 'Copied!'
    : 'Copy link'
}
get('copy').onclick = async () => {
  const url = 'https://chatty.run/skill.md'
  try {
    await navigator.clipboard.writeText(url)
  } catch {
    window.prompt('Copy the link', url)
    return
  }
  get('copy').classList.add('copied')
  label()
  clearTimeout(timer)
  timer = setTimeout(() => {
    get('copy').classList.remove('copied')
    label()
  }, 2000)
}
