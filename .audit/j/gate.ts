// How far one gets beyond each gate of a night: node .audit/j/gate.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { gateFrame } from '../../src/core/breach/gateWay.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { forward, add, scale } from '../../src/core/geom/vec2.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { worldOf, groundAt } from '../../src/core/ground/world.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
for (;;) {
  const act = layLeg(isle, j), { level } = act, gates = level.road === undefined ? [{ to: 'road', ...level.way!.town.gate }] : level.road.ends.filter((e) => e.to !== null && e.to !== 'town')
  for (const g of gates) {
    const way = { town: { cell: 0 as never, at: g.at, gate: { at: g.at, yaw: g.yaw } } }
    let p: any = { ...act.breach.player, at: add(g.at, scale(forward(g.yaw), -1.2)), yaw: g.yaw + Math.PI, pitch: 0, underground: null, inside: null, feet: undefined }
    for (let i = 0; i < 300; i++) p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1 }, 1 / 30).player
    const f = gateFrame(way, p.at), q = p.at
    console.log(seed, days, j.leg.kind, j.seen.at(-1), '->', g.to, 'from 1.2 past in ten seconds he is', f.out.toFixed(1), 'across', f.across.toFixed(1), collidersIn(worldOf(level).set, { min: { x: q.x - 0.7, z: q.z - 0.7 }, max: { x: q.x + 0.7, z: q.z + 0.7 } }, (c) => c.blocksMove).map((c) => c.id).slice(0, 5).join(' '), 'ground', groundAt(level, q).toFixed(1))
  }
  if (j.leg.kind === 'road') { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) } else j = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
}
