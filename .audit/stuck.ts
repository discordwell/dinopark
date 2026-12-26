// node .audit/stuck.ts <seed>...: every one that is kept in a pen and comes to him: how near its place it gets, and when; what holds it up
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../src/contract/breach.ts'
import type { BreachAct } from '../src/contract/game.ts'
import type { Isle } from '../src/core/areas/state.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { whereIs } from '../src/core/breach/atHome.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { worldOf } from '../src/core/ground/world.ts'
import { tickOf } from '../src/core/ids.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { besideThePen } from '../tools/play/homes.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), { level } = act
    for (const l of level.loved ?? []) {
      const w = whereIs(level, act.breach, l)
      if (w.is !== 'kept' || w.pack !== null) continue
      const at = besideThePen(act, l)
      if (at === null) continue
      let s: BreachAct = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' })), opening: null, phase: 'crossing', armed: true, tick: tickOf(30), player: { ...act.breach.player, at, underground: null, inside: null, stance: 'walk' } } as BreachState }
      let there: number | null = null
      for (let t = 0; t < 60 * 30 && there === null; t++) { const n = advanceBreach(s, IDLE_INPUT); if (n.state.act !== 'breach') break; s = n.state; if (s.breach.homes?.find((x) => x.pen === l.pen)?.does === 'stands') there = t / 30 }
      const n = s.breach.homes?.find((x) => x.pen === l.pen), it = s.breach.actors.find((a) => a.pen === l.pen && a.pack === null)!
      const near = collidersIn(worldOf(level).set, { min: { x: it.at.x - 4, z: it.at.z - 4 }, max: { x: it.at.x + 4, z: it.at.z + 4 } }, (c) => c.blocksMove).map((c) => `${c.id}:${signedDistance(c.shape, it.at).distance.toFixed(1)}`).slice(0, 4)
      console.log(seed, area, l.name, l.species.slice(0, 6), there === null ? `NOT THERE, ${n?.at && distance(it.at, n.at).toFixed(1)} m from its place, ${distance(it.at, at).toFixed(1)} from him, ${n?.does} ${it.mode}/${it.penned} ${near.join(' ')}` : `there after ${there.toFixed(0)} s, ${distance(it.at, at).toFixed(1)} from him`)
    }
  })
}
