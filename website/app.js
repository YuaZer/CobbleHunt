import { eventById, fieldById, roleForQuery } from './catalog.js'
import { reference } from './reference.js'
import { guide, bindGuide, develop } from './guide.js'
import { icon } from './icons.js'

const main = document.querySelector('main')
const theme = document.querySelector('#theme')
const toast = document.querySelector('#toast')
const titles = { events: '事件图鉴', variables: '变量索引', guide: '新建任务', develop: '开发指南' }
let timer

function updateTheme() {
  const dark = document.documentElement.dataset.theme === 'dark'
  theme.innerHTML = icon(dark ? 'sun' : 'moon', 20)
  theme.title = dark ? '切换至浅色' : '切换至深色'
  theme.setAttribute('aria-label', theme.title)
}
theme.onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('ch-theme', root.dataset.theme) } catch {}
  updateTheme()
}
updateTheme()

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast.innerHTML = `${icon('check')}已复制到剪贴板`
    toast.classList.add('show')
    clearTimeout(timer)
    timer = setTimeout(() => toast.classList.remove('show'), 1800)
  } catch {
    const dialog = document.querySelector('#manual')
    const area = dialog.querySelector('textarea')
    area.value = text
    dialog.showModal()
    area.focus()
    area.select()
  }
}

function route() {
  const [name, query] = location.hash.slice(1).split('?')
  const [path, key] = (name || 'events').split('/')
  return { path, key, params: new URLSearchParams(query) }
}

function render() {
  const { path, key, params } = route()
  const tab = path === 'event' ? 'events' : path === 'field' ? 'variables' : path
  document.querySelectorAll('.top nav a').forEach(a => {
    if (a.hash === '#' + tab) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
  main.innerHTML = path === 'guide' ? guide() : path === 'develop' ? develop() : reference(path, key, params)
  if (path === 'guide') bindGuide(params)
  const detail = path === 'event' ? eventById.get(key)?.name : path === 'field' ? fieldById.get(key)?.name : null
  document.title = `${detail || titles[tab] || '文档'} · CobbleHunt`
  if (history.state?.top != null) scrollTo(0, history.state.top)
  else if (params.has('page') || params.has('group')) document.querySelector('#results')?.scrollIntoView()
  else scrollTo(0, 0)
}

function replaceFilter(name, value) {
  const { path, key, params } = route()
  params.delete('page')
  if (path === 'variables' && name === 'group' && roleForQuery(params.get('q') || '')) {
    params.delete('q')
    main.querySelector('#query').value = ''
    main.querySelector('kbd').hidden = false
    main.querySelector('[data-clear]').hidden = true
  }
  if (!value || (name !== 'q' && ['all', 'default'].includes(value))) params.delete(name)
  else params.set(name, value)
  const hash = `#${path}${key ? '/' + key : ''}${params.size ? '?' + params : ''}`
  history.replaceState({ ...history.state, top: scrollY }, '', hash)
  document.querySelector('#results').innerHTML = reference(path, key, params, true)
}

function searchInput(e) {
  if (e.target.id !== 'query' || e.isComposing) return
  const value = e.target.value
  main.querySelector('kbd').hidden = !!value
  main.querySelector('[data-clear]').hidden = !value
  replaceFilter('q', value)
}
main.addEventListener('input', searchInput)
main.addEventListener('compositionend', searchInput)
main.addEventListener('change', e => {
  const param = e.target.dataset.param
  if (!param) return
  replaceFilter(param, e.target.value)
  main.querySelector(`[data-param="${param}"]`)?.focus({ preventScroll: true })
})

function clearSearch() {
  const input = document.querySelector('#query')
  input.value = ''
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.focus()
}

document.addEventListener('keydown', e => {
  if (e.isComposing || document.querySelector('dialog[open]')) return
  const typing = e.target.matches('input,textarea,select')
  if (e.key === 'Escape' && e.target.id === 'query') {
    e.preventDefault()
    if (e.target.value) clearSearch()
    else e.target.blur()
  }
  if ((!typing && e.key === '/') || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
    const input = document.querySelector('#query')
    if (!input) return
    e.preventDefault()
    input.focus({ preventScroll: true })
    input.scrollIntoView({ block: 'center' })
    input.select()
  }
})

document.addEventListener('click', e => {
  const button = e.target.closest('button')
  if (button?.hasAttribute('data-copy')) return copy(button.dataset.copy)
  if (button?.hasAttribute('data-link')) return copy(location.href)
  if (button?.hasAttribute('data-clear')) return clearSearch()
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  if (link.hash === '#main') return main.focus()
  if (link.hasAttribute('data-back') && history.state?.from === link.hash.slice(1)) return history.back()
  const { path } = route()
  history.replaceState({ ...history.state, top: scrollY }, '')
  const sameList = (link.closest('.categories,.tabs') != null)
  const next = { from: path }
  if (sameList) next.top = scrollY
  history.pushState(next, '', link.hash)
  render()
  main.focus({ preventScroll: true })
})
history.scrollRestoration = 'manual'
window.addEventListener('popstate', render)
render()
