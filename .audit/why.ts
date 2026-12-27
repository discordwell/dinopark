// node .audit/why.ts <seed> <area> <name>: why the large one, or the pack, has no way to its own pen
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachState } from '../src/contract/breach.ts'
import type { Isle } from '../src/core/areas/state.ts'
import { whereIs } from '../src/core/breach/atHome.ts'
import { bigComesTo, bigStands } from '../src/core/breach/animals/bigWay.ts'
import { homeward } from '../src/core/breach/animals/bigOneNight.ts'
import { comesHome } from '../src/core/breach/animals/prowl.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { tickOf } from '../src/core/ids.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { besideThePen } from '../tools/play/homes.ts'
const [seed, area, name] = process.argv.slice(2)
const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle), k = j.areas.indexOf(area as never)
const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: area as never } }), { level } = act
const l = level.loved!.find((x) => x.name === name)!, at = besideThePen(act, l)!
let s = { ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, tick: tickOf(30), player: { ...act.breach.player, at, underground: null, inside: null, stance: 'walk' } } as BreachState }
for (let t = 0; t < 60; t++) { const n = advanceBreach(s, IDLE_INPUT); if (n.state.act === 'breach') s = n.state as never }
const b = s.breach, w = whereIs(level, b, l)
console.log(w.is, 'at' in w && distance(w.at, at))
if (w.is === 'big') for (const far of [19, 23, 27, 31, 35, 40]) for (let i = 0; i < 12; i++) {
  const p = { x: at.x + Math.cos(i * Math.PI / 6) * far, z: at.z + Math.sin(i * Math.PI / 6) * far }, c = bigComesTo(level, p), st = bigStands(level, p)
  if (st !== null) console.log(far, i * 30, 'stands', distance(st, at).toFixed(0), 'way', c !== null, 'home', c !== null && homeward(level, b, c) !== null)
}
if (w.is === 'pair') for (const off of [0, 6, 11, 20, 40]) for (let i = 0; i < 8; i++) {
  const p = { x: at.x + Math.cos(i * Math.PI / 4) * off, z: at.z + Math.sin(i * Math.PI / 4) * off }
  console.log(off, i * 45, comesHome(level, b, w.pack.id, p, 40) !== null, b.prowl!.find((m) => m.pack === w.pack.id)!.knows, b.prowl!.find((m) => m.pack === w.pack.id)!.visits)
}
