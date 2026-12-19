const paths = {
  moon: '<path d="M20.4 14A9 9 0 0 1 10 3.6 8.8 8.8 0 1 0 20.4 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  sort: '<path d="M8 5h13M8 10h9M8 15h5M4 4v16l-3-3m3 3 3-3"/>',
  all: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  capture: '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="3.1"/><path d="M3 12h6m6 0h6"/>',
  collection: '<path d="M12 6c-3-2-6-2-10-2v15q6-1 10 1 4-2 10-1V4q-6 0-10 2v14"/>',
  training: '<path d="M12 21v-5C12 7 4 9 3 9c0 5 3 7 9 7Zm0-3c0-9 0-14 9-15 0 6-2 10-9 10"/>',
  interaction: '<path d="M20.4 5.6a5.6 5.6 0 0 0-8.4.6 5.6 5.6 0 0 0-8.4-.6C.8 8.5 2.4 12.3 5 15l7 6 7-6c2.6-2.7 4.2-6.5 1.4-9.4Z"/>',
  battle: '<path d="m3 3 4 1 12 12-3 3L4 7 3 3Zm11 17 6-6m-2 4 3 3M14 7l3-3 4-1-1 4-3 3M9.5 14.5 6 18m-3 3 3-3m-2-4 6 6"/>',
  world: '<path d="m3 21 16-17M7 18l-2-2M18 5l3 3-1 9a3 3 0 1 1-6 0v-1l2 2"/><circle cx="8" cy="13" r="2"/>',
  pc: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>',
  common: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
  pokemon: '<path d="M12 12c-3 0-6 4-6 6s2 3 4 2.5h4c2 .5 4-.5 4-2.5s-3-6-6-6Z"/><ellipse cx="4" cy="10" rx="1.5" ry="2.2"/><ellipse cx="9" cy="6" rx="1.6" ry="2.4"/><ellipse cx="15" cy="6" rx="1.6" ry="2.4"/><ellipse cx="20" cy="10" rx="1.5" ry="2.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>',
  link: '<path d="m9 15 6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2m-3 3-2 2a5 5 0 0 1-7-7l2-2"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18"/>',
  book: '<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 16q0-2 2-2h13M8 7h7m-7 4h4"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
}

export function icon(name, size = 18) {
  return `<svg class="i" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}

const sprites = {
  'ball-hit': 1, 'catch-rate': 2, 'capture-result': 3, starter: 4, 'fossil-revived': 5, release: 15,
  gained: 0, seen: 2, trade: 15, 'egg-collect': 6, 'egg-hatch': 6,
  experience: 2, 'experience-candy': 11, 'hyper-train': 9, 'evolve-pre': 2, 'evolve-post': 2,
  friendship: 10, fullness: 13, faint: 10, heal: 10, 'held-item': 15, 'cosmetic-item': 15,
  sent: 0, recall: 3, 'battle-win': 9, 'battle-fled': 15, terastallization: 2, 'mega-evolution': 2,
  'fishing-cast': 12, 'fishing-reel': 12, 'fishing-spawn': 12, 'loot-drop': 15, 'habitat-settings': 4,
}
const groupSprite = { capture: 0, collection: 7, training: 4, interaction: 10, battle: 8, world: 13, pc: 14 }
export function sprite(event) {
  const cell = sprites[event.id] ?? groupSprite[event.group]
  return `<span class="sprite" aria-hidden="true" style="background-position:${cell % 4 * 100 / 3}% ${Math.floor(cell / 4) * 100 / 3}%"></span>`
}
