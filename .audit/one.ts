// node .audit/one.ts <seed> <area> <name> [seconds]: one pen he stands by, second by second
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../src/contract/breach.ts'
import type { BreachAct } from '../src/contract/game.ts'
import type { Isle } from '../src/core/areas/state.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { whereIs } from '../src/core/breach/atHome.ts'
import { penSquare } from '../src/core/breach/roomPlace.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { tickOf } from '../src/core/ids.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { besideThePen } from '../tools/play/homes.ts'
const [seed, area, name, long = '40'] = process.argv.slice(2)
const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle), k = j.areas.indexOf(area as never)
const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: area as never } }), { level } = act
const l = level.loved!.find((x) => x.name === name)!, at = besideThePen(act, l)!, sq = penSquare(level.animals.find((x) => x.pen === l.pen)!.cells, level.cellWorldMetres)
console.log(l, at, sq)
let s: BreachAct = { ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, tick: tickOf(30), player: { ...act.breach.player, at, underground: null, inside: null, stance: 'walk' } } as BreachState }
for (let t = 0; t < Number(long) * 30; t++) {
  const n = advanceBreach(s, IDLE_INPUT)
  if (n.state.act !== 'breach') break
  s = n.state
  const b = s.breach, h = b.homes?.find((x) => x.pen === l.pen), w = whereIs(level, b, l), p = 'at' in w ? w.at : h?.at
  if (t % 30 === 0) console.log(t / 30, w.is, p && distance(p, b.player.at).toFixed(1), h?.does, h?.still.toFixed(1), h?.to && distance(h.to, at).toFixed(1), b.headline.hunt?.leg, b.actors.filter((a) => a.pen === l.pen || ('pack' in w && w.pack !== null && a.pack === w.pack.id)).map((a) => `${a.mode}/${a.penned ?? a.prowl?.does ?? ''}@${distance(a.at, b.player.at).toFixed(0)}`).join(' '), b.prowl?.filter((m) => m.knows !== 'unaware').map((m) => `${m.pack}:${m.knows}`).join(' '))
}
