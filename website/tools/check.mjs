import assert from 'node:assert/strict'
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { events, eventById, fieldById, groups, roles, sections, taskYaml, typeNames } from '../catalog.js'
import { fields } from '../data/fields.js'
import { reference } from '../reference.js'
import { guide, develop } from '../guide.js'

const site = fileURLToPath(new URL('../', import.meta.url))
const kotlin = resolve(site, '../src/main/kotlin/io/github/yuazer/cobblehunt')
const read = file => readFileSync(resolve(kotlin, file), 'utf8')
const collect = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1])
const api = read('api/TaskApi.kt')
const variables = read('utils/EventVariables.kt')
const listeners = readdirSync(resolve(kotlin, 'listen'))
  .filter(file => file.endsWith('Events.kt')).map(file => read(`listen/${file}`)).join('\n')

// Original IDs use TaskApi constants. New IDs are declared directly on TaskEvent.
const constants = new Map([...api.matchAll(/const val (\w+_PROGRESS_PREFIX_KEY) = "([^"]+)"/g)]
  .map(([, name, value]) => [name, value]))
const ids = new Map([...read('enums/TaskEvent.kt').matchAll(/^\s+(\w+)\((?:"([^"]+)"|TaskApi\.(\w+))\)/gm)]
  .map(([, name, literal, key]) => [name, literal ?? constants.get(key)]))
assert.ok(ids.size && [...ids.values()].every(Boolean), 'Unresolved ID in TaskEvent')
assert.equal(ids.size, eventById.size, 'Duplicate or missing event IDs in Kotlin')
assert.equal(events.length, eventById.size, 'Duplicate event IDs in the handbook')
assert.deepEqual(new Set(eventById.keys()), new Set(ids.values()), 'Event IDs differ from TaskEvent')
assert.deepEqual(new Set(collect(listeners, /TaskEvent\.(\w+)/g)), new Set(ids.keys()), 'Unregistered event IDs')
const sources = collect(listeners, /watch\(Events\.(\w+)\)/g)
assert.deepEqual(new Set(events.map(e => e.source)), new Set(sources), 'Upstream events differ from watch()')
assert.equal(sources.length, new Set(sources).size, 'Duplicate subscription')

// Only literal keys are exported directly. Expand the same four move slots and six stats as putPokemon.
const keys = new Set(collect([api, variables, listeners].join('\n'), /put\("%(\w+)%"/g))
for (const suffix of collect(variables, /field\("(\w+)"/g)) keys.add(`pokemon_${suffix}`)
for (let i = 1; i <= 4; i++) keys.add(`pokemon_move_${i}`)
for (const prefix of collect(variables, /field\("(\w+)_\$key"/g)) {
  for (const stat of ['hp', 'attack', 'defence', 'special_attack', 'special_defence', 'speed']) {
    keys.add(`pokemon_${prefix}_${stat}`)
  }
}
assert.deepEqual(new Set(Object.keys(fields)), keys, 'Variable names differ from Kotlin')
assert.deepEqual(new Set(collect(listeners, /putPokemon\([^,\n]+, "(\w+)"\)/g)), new Set(Object.keys(roles)))
for (const [id, field] of Object.entries(fields)) {
  assert.ok(field.name && field.description && fieldById.has(id), `Incomplete or unused field: ${id}`)
  assert.ok(Object.hasOwn(typeNames, field.type) && typeof field.example === field.type, `Invalid example: ${id}`)
}

const params = new URLSearchParams()
for (const event of events) {
  assert.ok(event.name && event.description && Object.hasOwn(groups, event.group), event.id)
  assert.ok([true, false, 'wild', 'loot'].includes(event.pokemon), event.id)
  for (const prefix of event.prefixes ?? []) assert.ok(Object.hasOwn(roles, prefix), prefix)
  const available = sections(event).flatMap(([, , keys]) => keys)
  assert.equal(available.length, new Set(available).size, `Duplicate variables: ${event.id}`)
  for (const condition of event.conditions) {
    const tokens = collect(condition, /%([^%]+)%/g)
    assert.ok(tokens.length && tokens.every(id => available.includes(id)), `${event.id}: ${condition}`)
  }
  const yaml = taskYaml(event)
  assert.ok(yaml.includes(`type: "${event.id}"`) && yaml.includes(`%progress% >= ${event.target ?? 3}`), event.id)
  assert.ok(reference('event', event.id, params).includes(`#guide?event=${event.id}`))
}
for (const [id, field] of fieldById) {
  assert.ok(field.events.length && reference('field', id, params).includes(`%${id}%`), id)
}
assert.ok(guide().includes('id="builder"') && develop().includes('level-milestone'))
console.log(`Checked ${events.length} events, ${sources.length} subscriptions, ${keys.size} base variables, ${fieldById.size} including role variants.`)

if (process.argv.includes('--build')) {
  const output = resolve(site, '../build/pages')
  rmSync(output, { recursive: true, force: true })
  mkdirSync(output, { recursive: true })
  const scripts = readdirSync(site).filter(file => file.endsWith('.js'))
  for (const file of ['index.html', 'style.css', 'assets', 'data', ...scripts]) {
    cpSync(resolve(site, file), resolve(output, file), { recursive: true })
  }
  console.log(`Published files staged in ${output}`)
}
