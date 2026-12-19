import {
  events, eventById, groups, baseFields, fieldGroups, fieldById, roleFields, roles, typeNames, sections,
  categoriesOf, constraints, exampleCondition, roleForQuery, taskYaml,
} from './catalog.js'
import { icon, sprite } from './icons.js'
import { breadcrumb, code, copyButton, escape, message, note, search, select } from './ui.js'

const size = 15
const orders = { default: '默认排序', asc: 'ID 升序', desc: 'ID 降序' }
const emptyPath = (route, key) => key ? `${route}/${key}` : route
const badge = count => `<span class="badge">${count}</span>`
const tag = field => `<span class="type ${field.type}">${typeNames[field.type]}</span>`
const placeholder = field => `%${field.id}%`
const searchable = value => value.trim().toLowerCase().replaceAll('%', '')
const matches = (item, q) => [item.id, item.name, item.source, item.description, item.note, item.example]
  .some(v => v != null && String(v).toLowerCase().includes(q))

function url(path, params, changes) {
  const next = new URLSearchParams(params)
  next.delete('page')
  for (const [key, value] of Object.entries(changes)) {
    if (value && (key === 'q' || (value !== 'all' && value !== 1))) next.set(key, value)
    else next.delete(key)
  }
  return `#${path}${next.size ? '?' + next : ''}`
}

function hero(variables, q) {
  const title = variables ? '变量索引' : '事件图鉴'
  const text = variables
    ? `查找 ${baseFields.length} 个基础变量的含义、示例和适用事件。`
    : `探索 ${events.length} 种事件与 ${baseFields.length} 个变量，快速编写你的狩猎任务。`
  return `<section class="hero">
    <div class="edition"><span></span>Cobblemon 1.8.3</div>
    <h1>${title}</h1><p>${text}</p>
    ${search(q, variables ? '搜索变量名、含义或示例值…' : '搜索事件名称、ID 或变量…')}
  </section>`
}

function categories(path, params, choices, selected, items) {
  const counts = items.reduce((totals, item) => {
    for (const group of categoriesOf(item)) totals[group] = (totals[group] ?? 0) + 1
    return totals
  }, { all: items.length })
  return `<aside class="sidebar"><nav aria-label="分类" class="card categories">
    <h2>${path === 'events' ? '事件分类' : '变量分类'}</h2>
    ${Object.entries(choices).map(([key, text]) => `<a href="${url(path, params, { group: key })}" ${selected === key ? 'aria-current="true"' : ''}>
      ${icon(roles[key] ? 'pokemon' : key, 19)}<span>${text}</span><small>${counts[key] ?? 0}</small></a>`).join('')}
    </nav><a href="#guide" class="start card"><span class="sprite bag"></span><span><strong>新建第一个任务</strong><small>教程与 YAML 生成器</small></span>${icon('chevron', 15)}</a></aside>`
}

function identifier(value) {
  return `<div class="id"><code>${value}</code>${copyButton(value, '', `复制 ${value}`)}</div>`
}

function eventRows(items) {
  return `<div class="rows event-rows">
    <div class="row labels"><span>事件名称</span><span>事件 ID</span><span>触发时机</span></div>
    ${items.map(event => `<div class="row">
      <a class="row-link" href="#event/${event.id}">${sprite(event)}<strong>${event.name}</strong></a>
      ${identifier(event.id)}
      <span class="summary">${event.description}</span>${icon('chevron', 16)}
    </div>`).join('')}
  </div>`
}

function variableRows(items) {
  return `<div class="rows var-rows">
    <div class="row labels"><span>变量名</span><span>类型</span><span>含义与示例</span></div>
    ${items.map(field => `<div class="row">
      <div class="id"><a class="row-link" href="#field/${field.id}"><code>${placeholder(field)}</code></a>${copyButton(placeholder(field), '', `复制 ${placeholder(field)}`)}</div>
      ${tag(field)}
      <span class="summary"><strong>${field.name}</strong><small>例如 <code>${escape(field.example)}</code></small></span>${icon('chevron', 16)}
    </div>`).join('')}
  </div>`
}

function paginate(items, path, params, isField) {
  if (!items.length) return message('没有找到匹配项', '试试其他关键词，或清除当前筛选条件。', `#${path}`, '清除筛选')
  const total = Math.ceil(items.length / size)
  const current = Math.min(Math.max(Number.parseInt(params.get('page')) || 1, 1), total)
  const part = items.slice((current - 1) * size, current * size)
  const links = []
  for (let page = 1; page <= total; page++) {
    if (page === 1 || page === total || Math.abs(page - current) < 2) {
      links.push(`<a data-page href="${url(path, params, { page })}" ${page === current ? 'aria-current="page"' : ''} aria-label="第 ${page} 页">${page}</a>`)
    } else if (links.at(-1) !== '<span>…</span>') links.push('<span>…</span>')
  }
  return (isField ? variableRows(part) : eventRows(part)) + (total <= 1 ? '' :
    `<nav class="pages" aria-label="翻页">${current > 1 ? `<a data-page href="${url(path, params, { page: current - 1 })}" aria-label="上一页">${icon('back', 16)}</a>` : ''}
    ${links.join('')}${current < total ? `<a data-page href="${url(path, params, { page: current + 1 })}" aria-label="下一页">${icon('arrow', 16)}</a>` : ''}</nav>`)
}

function sorted(items, order) {
  if (!['asc', 'desc'].includes(order)) return items
  return [...items].sort((a, b) => (order === 'asc' ? 1 : -1) * a.id.localeCompare(b.id, 'en'))
}

function results(path, params, items, title, isField, extra = '') {
  const order = params.get('sort') || 'default'
  return `<div class="results-head"><h2 aria-live="polite">${title} ${badge(items.length)}</h2>
    <div class="controls">${isField ? select('type', params.get('type'), { all: '全部类型', ...typeNames }, '按变量类型筛选') : ''}
      ${select('sort', order, orders, '排序方式', 'sort')}</div></div>
    ${extra}${paginate(sorted(items, order), path, params, isField)}`
}

function indexResults(path, params) {
  const isField = path === 'variables'
  const q = searchable(params.get('q') || '')
  const role = roleForQuery(q)
  const all = isField ? '全部变量' : '全部事件'
  const choices = { all, ...isField ? fieldGroups : groups }
  let group = params.get('group')
  if (!Object.hasOwn(choices, group)) group = 'all'
  const matchGroup = item => group === 'all' || categoriesOf(item).includes(group)
  let items, bridge = ''
  const source = isField ? baseFields : events
  if (isField) {
    const type = Object.hasOwn(typeNames, params.get('type')) ? params.get('type') : ''
    const pool = role ? roleFields.filter(f => f.role === role) : baseFields
    items = pool.filter(f => (role || matchGroup(f)) && (!type || f.type === type) && matches(f, q))
    if (role) {
      group = 'all'
      bridge = `<p class="bridge">${roles[role]}的变量，沿用宝可梦属性。<a href="#variables">返回基础变量</a></p>`
    } else if (!q && ['all', 'pokemon'].includes(group)) {
      bridge = `<p class="bridge">宝可梦角色：${Object.entries(roles).map(([key, text]) => `<a href="${url(path, params, { q: `${key}_`, group: 'all' })}">${text}</a>`).join(' · ')}</p>`
    }
  } else {
    const matched = q ? (role ? roleFields.filter(f => f.role === role) : baseFields)
      .filter(f => f.id.includes(q) || f.name.toLowerCase().includes(q)) : []
    const related = new Set(matched.flatMap(f => f.events))
    items = events.filter(e => matchGroup(e) && (matches(e, q) || related.has(e)))
    if (matched.length) {
      const exact = fieldById.get(q)
      bridge = `<p class="bridge">${icon('code', 17)}${exact ? `使用 <a href="#field/${q}">%${q}%</a> 的事件`
        : `<a href="${url('variables', new URLSearchParams(), { q })}">查看匹配的 ${matched.length} 个变量 →</a>`}</p>`
      if (exact) items = exact.events.filter(matchGroup)
    }
  }
  const extra = `<div class="mobile-category">${select('group', group, choices, '按分类筛选')}</div>`
  return `${categories(path, role && isField ? new URLSearchParams() : params, choices, group, source)}
    <section class="card results">${extra}${results(path, params, items, q ? '搜索结果' : choices[group], isField, bridge)}</section>`
}

function eventResults(event, params) {
  const path = emptyPath('event', event.id)
  const groups = sections(event)
  const q = searchable(params.get('q') || '')
  const visible = groups.map(([key, label, keys]) => [key, label, keys.map(id => fieldById.get(id)).filter(f => matches(f, q))])
  const active = visible.some(([key]) => key === params.get('group')) ? params.get('group') : 'all'
  const items = visible.flatMap(([key, , items]) => active === 'all' || active === key ? items : [])
  const tabs = [['all', '全部', visible.flatMap(([, , items]) => items)], ...visible]
  return `<div class="tabs">${tabs.map(([key, label, items]) => `<a href="${url(path, params, { group: key })}" ${active === key ? 'aria-current="true"' : ''}>${label} ${items.length}</a>`).join('')}</div>
    ${paginate(items, path, params, true)}`
}

function eventPage(event, params) {
  const tips = [event.note, constraints[event.pokemon],
    event.cancellable && '这是可取消通知。插件在最低优先级读取，先前已取消的通知不计数，后续操作不一定完成。']
    .filter(Boolean)
  return `${breadcrumb('events', '事件图鉴', event.name)}
    <div class="detail-grid">
      <div class="detail-content">
        <div class="card intro">
          <span class="eyebrow">${icon(event.group)}${groups[event.group]}</span>
          <h1>${sprite(event)}${event.name}</h1>${identifier(event.id)}
          <p>${event.description}</p>
          ${tips.length ? note(tips.join(' ')) : ''}
          <small class="source">上游事件 <code>${event.source}</code></small>
        </div>
        <section class="card results detail-fields">
          <div class="results-head"><h2>可用变量</h2>${search(params.get('q') || '', '查找本事件的变量…')}</div>
          <div id="results">${eventResults(event, params)}</div>
        </section>
      </div>
      <aside class="card example">
        <h2>${icon('code', 21)}任务示例</h2>
        <p>每次满足条件计 1 次，累计 ${event.target ?? 3} 次后可提交。</p>
        ${code(taskYaml(event))}
        <a class="primary" href="#guide?event=${event.id}">用此事件新建任务 ${icon('arrow')}</a>
      </aside>
    </div>`
}

function fieldPage(field, params) {
  const path = emptyPath('field', field.id)
  const conditional = field.group === 'pokemon'
  const roleTip = field.role ? `${roles[field.role]}，与 <a href="#field/${field.original}">%${field.original}%</a> 使用同一项属性。${field.role === 'source' ? '仅能追溯到来源时可用。' : ''}` : ''
  const event = field.events.find(e => (field.id === 'event_type' && e.id === field.example) ||
    (field.id === 'ev_amount' && e.id === 'ev-loss')) ?? field.events[0]
  return `${breadcrumb('variables', '变量索引', field.name)}
    <div class="detail-grid">
      <div class="detail-content">
        <div class="card intro">
          <span class="eyebrow">${roles[field.role] ?? categoriesOf(field).map(key => fieldGroups[key]).join(' · ')}${tag(field)}</span>
          <h1>${field.name}</h1>${identifier(placeholder(field))}
          <p>${field.description}</p>
          <p>示例值：<code>${escape(field.example)}</code></p>
          ${roleTip ? note(roleTip) : ''}
          ${conditional ? note(`对战起止、胜负和逃跑事件仅在对手为单只野生宝可梦时提供此变量。掉落事件要求来源为宝可梦。切换角色：<br>${Object.entries(roles).map(([prefix, name]) => `<a href="#field/${field.id.replace('pokemon_', prefix + '_')}">${name}</a>`).join(' · ')}`) : ''}
        </div>
        <section class="card results detail-fields">
          <div class="results-head"><h2>适用事件 ${badge(field.events.length)}</h2>${search(params.get('q') || '', '筛选适用事件…')}</div>
          <div id="results">${fieldResults(field, params)}</div>
        </section>
      </div>
      <aside class="card example">
        <h2>${icon('code', 21)}条件示例</h2>
        <p>将这一行放入计数器的 <code>conditions</code> 列表。</p>
        ${code(`- ${JSON.stringify(exampleCondition(field))}`)}
        <p>${field.type === 'number' ? '数值可以直接比较大小。' : '文本和布尔值用单引号包裹，值区分大小写。'}不要在提交条件中使用事件变量。</p>
        <a class="primary" href="#guide?event=${event.id}&field=${field.id}">用此变量新建任务 ${icon('arrow')}</a>
      </aside>
    </div>`
}

function fieldResults(field, params) {
  const q = searchable(params.get('q') || '')
  return paginate(field.events.filter(e => matches(e, q)), `field/${field.id}`, params, false)
}

export function reference(path, key, params, partial = false) {
  if (path === 'events' || path === 'variables') {
    const content = indexResults(path, params)
    return partial ? content : `${hero(path === 'variables', params.get('q') || '')}<div class="layout" id="results">${content}</div>`
  }
  if (path === 'event' && eventById.has(key)) return (partial ? eventResults : eventPage)(eventById.get(key), params)
  if (path === 'field' && fieldById.has(key)) return (partial ? fieldResults : fieldPage)(fieldById.get(key), params)
  return message('找不到这个条目', '链接可能有误或已变更，请返回图鉴查找。', '#events', '返回事件图鉴')
}
