// The way of a tow from the airfield: node .audit/tow.ts SEED
import { litterNow, withLitter } from '../src/core/areas/litter.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { LITTER, areaSpec } from '../src/core/data/areas.ts'
import { ISLE_HALTS, ISLE_ROADS } from '../src/core/data/isleRoads.ts'
import { KIND, W, xOf, yOf } from '../src/core/frontback/park.ts'

const seed = Number(process.argv[2]), isle = playIsle(seed, landingZoo(seed), 'sensible', 9).isle, site = isle.areas[0]!.site, s = areaSpec('landing')
const name = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k]))
console.log('landing', s.x, s.z, 'halt', ISLE_HALTS.landing, 'roads that begin there', JSON.stringify(ISLE_ROADS.map((r) => r.slice(0, 3))))
for (let y = 0; y < 20; y++) console.log(Array.from({ length: W }, (_, x) => ({ free: '.', lane: '=', pen: 'P', building: 'B', path: 'o' } as Record<string, string>)[name[site.kind[y * W + x]!]!] ?? name[site.kind[y * W + x]!]![0]).join(''))
const cell = [...site.kind.keys()].filter((c) => site.kind[c] === KIND.free && yOf(c) < 5 && xOf(c) > 12)[4]!
const last = { ...withLitter(isle, [{ what: 'helicopter', x: s.x + (xOf(cell) + 0.5) * 24, z: s.z + (yOf(cell) + 0.5) * 24, turn: 0 }], isle.day), day: isle.day + LITTER.lies.helicopter }
const seen: string[] = []
for (let h = LITTER.from; h < 21; h += 0.05) for (const l of litterNow(last, h)) { const t = `${Math.floor((l.at.x - s.x) / 24)},${Math.floor((l.at.z - s.z) / 24)}`; if (seen.at(-1) !== t) seen.push(t) }
console.log(seen.join(' '))
