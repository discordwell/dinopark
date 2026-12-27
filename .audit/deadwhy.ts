// node .audit/deadwhy.ts <seed>...: each deck one cannot climb and what stops him; each crate by a road that does not answer and its bodies
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../src/contract/breach.ts'
import type { Isle } from '../src/core/areas/state.ts'
import { DECK } from '../src/core/breach/decks.ts'
import { movePlayer } from '../src/core/breach/player.ts'
import { usableOf } from '../src/core/breach/usable.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { fitsAt, groundAt, worldOf } from '../src/core/ground/world.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../src/core/journey/legs.ts'
import { breachScenery } from '../src/core/view/firstPersonView.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j, act = layLeg(isle, at), { level, park, breach } = act
    for (const e of breachScenery(level, park).entities.filter((x) => x.asset === 'platform.deck')) {
      const to = ([x, z]: readonly [number, number]): { x: number; z: number } => ({ x: e.at.x + x * Math.cos(e.facing) + z * Math.sin(e.facing), z: e.at.z - x * Math.sin(e.facing) + z * Math.cos(e.facing) }), w = worldOf(level)
      const from = to([6.6, -1.56]), head = to([0, -1.56]), base = groundAt(level, e.at)
      const near = (p: { x: number; z: number }): string => collidersIn(w.set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => c.blocksMove && signedDistance(c.shape, p).distance < 0.5).map((c) => `${c.id}[${c.band?.from.toFixed(1)},${c.band?.to.toFixed(1)}]`).join(' ')
      let p = { ...breach.player, at: from, feet: groundAt(level, from), yaw: Math.atan2(-(head.x - from.x), -(head.z - from.z)), underground: null, inside: null, stance: 'walk' as const }
      if (!fitsAt(w, from, p.feet, 0.35, 1.8)) { console.log(seed, area, e.key, 'foot taken:', near(from)); continue }
      let top = 0
      for (let t = 0; t < 180; t++) { p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1 }, 1 / 30).player as typeof p; top = Math.max(top, (p.feet ?? 0) - base) }
      if (top < DECK.high - 0.4) console.log(seed, area, e.key, `stopped at ${top.toFixed(1)} of ${DECK.high}, ground at foot ${(groundAt(level, to(DECK.stair.foot)) - base).toFixed(2)}, feet ${((p.feet ?? 0) - base).toFixed(2)}, ${Math.hypot(p.at.x - from.x, p.at.z - from.z).toFixed(1)} m on:`, near(p.at))
    }
    const road = layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))
    for (const e of breachScenery(road.level, road.park).entities.filter((x) => x.asset === 'prop.crate')) {
      let any = false
      for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, p = { x: e.at.x + Math.cos(a) * 1.3, z: e.at.z + Math.sin(a) * 1.3 }; if (usableOf(road.level, { ...road.breach, opening: null, player: { ...road.breach.player, at: p, feet: groundAt(road.level, p), yaw: Math.atan2(-(e.at.x - p.x), -(e.at.z - p.z)), underground: null, inside: null } } as BreachState) !== null) any = true }
      if (!any) console.log(seed, 'road', e.key, collidersIn(worldOf(road.level).set, { min: { x: e.at.x - 0.5, z: e.at.z - 0.5 }, max: { x: e.at.x + 0.5, z: e.at.z + 0.5 } }, () => true).map((c) => c.id).slice(0, 3).join(' '))
    }
  })
}
