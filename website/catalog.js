import { events } from './data/events.js'
import { fields } from './data/fields.js'

export { events }
export const groups = {
  capture: '捕捉与放生', collection: '图鉴与交换', training: '成长与培育', interaction: '日常互动',
  battle: '对战与胜负', world: '采集与钓鱼', pc: '仓储与栖息地',
}
export const fieldGroups = { common: '玩家与世界', pokemon: '宝可梦属性', ...groups }
export const typeNames = { string: '文本', number: '数值', boolean: '布尔' }
export const roles = { given: '送出的宝可梦', before: '进化前的宝可梦', father: '父方', mother: '母方', source: '倒下原因的来源' }
export const constraints = {
  wild: '仅当对战另一侧是单只野生宝可梦时，才提供 pokemon_ 变量。',
  loot: '仅当掉落来源是宝可梦时，才提供 pokemon_ 变量。',
}
export const eventById = new Map(events.map(event => [event.id, event]))

const common = ['event_type', 'player_name', 'player_uuid', 'player_world', 'player_dimension', 'player_biome',
  'player_x', 'player_y', 'player_z', 'player_level', 'world_time', 'world_raining', 'world_thundering',
  'left_shoulder_name', 'right_shoulder_name']
const pokemon = Object.keys(fields).filter(id => id.startsWith('pokemon_'))

// One source of truth for both directions of lookup, including contextual Pokémon aliases.
export function sections(event) {
  const result = [['event', '事件专属', event.fields]]
  if (event.pokemon) result.push(['pokemon', '宝可梦属性', pokemon])
  for (const prefix of event.prefixes ?? []) {
    result.push([prefix, roles[prefix], pokemon.map(id => id.replace('pokemon_', `${prefix}_`))])
  }
  result.push(['common', '玩家与世界', common])
  return result.filter(([, , keys]) => keys.length)
}

export const fieldById = new Map()
for (const event of events) {
  for (const [section, , keys] of sections(event)) {
    for (const id of keys) {
      const role = roles[section] && section
      const original = role ? id.replace(`${role}_`, 'pokemon_') : id
      if (!Object.hasOwn(fields, original)) throw Error(`Unknown ${event.id} field: ${id}`)
      if (!fieldById.has(id)) {
        const meta = fields[original]
        const name = role ? `${roles[role]} · ${meta.name}` : meta.name
        fieldById.set(id, {
          ...meta, name, id, original, role, group: section === 'event' ? event.group : section, events: [],
        })
      }
      fieldById.get(id).events.push(event)
    }
  }
}
export const baseFields = [...fieldById.values()].filter(field => !field.role)
  .sort((a, b) => Object.keys(fieldGroups).indexOf(a.group) - Object.keys(fieldGroups).indexOf(b.group))
export const roleFields = [...fieldById.values()].filter(field => field.role)

// A few event fields (e.g. in_battle, block_x) span multiple categories.
export function categoriesOf(item) {
  if (!item.events || !Object.hasOwn(groups, item.group)) return [item.group]
  return [...new Set(item.events.map(event => event.group))]
}

export function roleForQuery(query) {
  const q = query.trim().toLowerCase().replaceAll('%', '')
  return Object.keys(roles).find(key => q.startsWith(`${key}_`) || q === roles[key])
}

export function exampleCondition(field, op = '==', value = field.example) {
  const variable = `%${field.id}%`
  return field.type === 'number' ? `${variable} ${op} ${value}` :
    `'${variable}' ${op} '${String(value).replaceAll(' ', '#')}'`
}

export function taskId(event) {
  return event.id.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('') + 'Hunt'
}

export function taskYaml(event, { name = taskId(event), target = event.target ?? 3, conditions = event.conditions } = {}) {
  const filters = conditions.length ? '\n' + conditions.map(c => `        - ${JSON.stringify(c)}`).join('\n') : ' []'
  return `${JSON.stringify(name)}:
  star: 1
  countConditions:
    progress:
      type: "${event.id}"
      conditions:${filters}
  submitConditions:
    - "%progress% >= ${target}"
  rewards: |-
    command inline "minecraft:give {{ sender }} minecraft:emerald 1" as op`
}
