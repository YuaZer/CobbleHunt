import { icon } from './icons.js'

export const repo = 'https://github.com/YuaZer/CobbleHunt'
export const src = `${repo}/blob/master/src/main/kotlin/io/github/yuazer/cobblehunt`
export const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export function copyButton(value, label = '', title = '复制') {
  return `<button type="button" class="copy ${label ? 'button' : 'icon-btn'}" data-copy="${escape(value)}" aria-label="${escape(title)}" title="${escape(title)}">${icon('copy', 16)}${label}</button>`
}

export function code(value, language = 'YAML') {
  // Highlight tokens, never interpret example or user-entered values as markup.
  const text = value.split('\n').map(line => {
    const [key] = line.match(/^\s*[^:#]+:(?=\s|$)/) ?? ['']
    return (key ? `<span class="key">${escape(key)}</span>` : '') +
      escape(line.slice(key.length)).replace(/%[\w]+%/g, match => `<span class="token">${match}</span>`)
  }).join('\n')
  return `<div class="code"><div><span>${language}</span>${copyButton(value, '复制', `复制 ${language}`)}</div><pre tabindex="0"><code>${text}</code></pre></div>`
}

export function note(text) {
  return `<aside class="note">${icon('info')}<span>${text}</span></aside>`
}

export function breadcrumb(link, title, name) {
  return `<div class="crumb"><a href="#${link}" data-back>${icon('back', 16)}${title}</a>${icon('chevron', 13)}<span>${escape(name)}</span>
    <button type="button" class="share" data-link>${icon('link', 16)}复制链接</button></div>`
}

export function select(name, value, options, label, symbol = '') {
  return `<label class="select">${symbol ? icon(symbol, 16) : ''}
    <select aria-label="${label}" data-param="${name}">${Object.entries(options).map(([key, text]) =>
      `<option value="${key}"${key === value ? ' selected' : ''}>${escape(text)}</option>`).join('')}</select>${icon('down', 14)}</label>`
}

export function search(value, title) {
  return `<div class="search" role="search">${icon('search', 21)}
    <input id="query" type="search" maxlength="100" placeholder="${title}" aria-label="${title}" value="${escape(value)}" autocomplete="off" spellcheck="false">
    <kbd ${value ? 'hidden' : ''}>/</kbd><button type="button" data-clear aria-label="清空搜索" class="icon-btn" ${!value ? 'hidden' : ''}>${icon('x')}</button></div>`
}

export function message(title, hint, url, action) {
  return `<section class="message">${icon('search', 32)}<h2>${title}</h2><p>${hint}</p><a class="button" href="${url}">${action}</a></section>`
}
