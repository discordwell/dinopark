// A night kept as it stood (journey.ts --stuck=DIR, noWayOut.ts --states=DIR), opened and asked why it does not go on: where he is, what stands about him, how far his own body gets in sixteen directions standing and
// crouched, whether the ground there leads home by the net, and what of the whole night is not come to or holds him.
//   node tools/play/askStuck.ts FILE.v8|FILE.json ...
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { shutOff, walksOf } from '../../src/core/breach/wayThrough.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { feetOf, groundAt, isEdge, spotOf, worldOf } from '../../src/core/ground/world.ts'
import { getsAway, getsOff, goesOn, stoodAt } from './getsOff.ts'

const f = (n: number): string => n.toFixed(1)
for (const file of process.argv.slice(2)) {
  const raw = readFileSync(file), act = (file.endsWith('.json') ? JSON.parse(raw.toString()) : deserialize(raw)) as BreachAct, { level, breach: b } = act, p = b.player, y = feetOf(level, p)
  console.log(`=== ${file}: ${act.journey === undefined ? '' : JSON.stringify(act.journey.leg).slice(0, 80)} tick ${b.tick} (${(b.tick / TICK_HZ / 60).toFixed(1)} min on this leg) phase ${b.phase}`)
  console.log(`he: ${f(p.at.x)},${f(p.at.z)} feet ${f(y)} ground ${f(groundAt(level, p.at))} ${p.underground === null ? 'above ground' : `below, pen ${p.underground}`} ${p.stance} ${p.inside === null ? '' : `inside ${JSON.stringify(p.inside)}`} ${p.up === undefined ? '' : 'up on something'} ${p.jeep === undefined ? '' : 'in a jeep'} hurt ${JSON.stringify(b.hurt ?? null)}`)
  console.log(`jobs done ${JSON.stringify(b.relaysOn)} rooms ${JSON.stringify(b.rooms?.zones.map((z) => ({ thrown: z.thrownAt, bolted: z.bolted })))} rounds ${b.rounds}`)
  const near = collidersIn(worldOf(level).set, { min: { x: p.at.x - 3, z: p.at.z - 3 }, max: { x: p.at.x + 3, z: p.at.z + 3 } }, (c) => c.blocksMove).map((c) => ({ c, d: signedDistance(c.shape, p.at).distance })).filter((q) => q.d < 2.5).sort((q, r) => q.d - r.d).slice(0, 14)
  console.log(`about him: ${near.map(({ c, d }) => `${c.id}${isEdge(c) ? ' (an edge)' : ''} ${f(d)} m${c.band === undefined ? '' : ` ${f(c.band.from)}..${f(c.band.to)}`}`).join('; ')}`)
  if (p.underground === null) {
    for (const crouch of [false, true]) console.log(`${crouch ? 'crouched' : 'standing'}: ${Array.from({ length: 16 }, (_, k) => { const yaw = (k * Math.PI) / 8, went = goesOn({ ...stoodAt(act, p.at, yaw, y) }, 8 * TICK_HZ, () => ({ moveZ: 1, crouch })); return went.over ? 'over' : f(distance(went.act.breach.player.at, p.at)) }).join(' ')} m in 8 s, by sixteen ways`)
    const n = nodeNear(netOf(level), 'person', spotOf(level, p), 1.5), w = walksOf(level)
    console.log(`by the net: ${n === -1 ? 'no node near' : `come to ${w.seen[n]}, leads back on his feet ${w.back[n]}, by the keepers' gates too ${w.home[n]}`}; gets ten metres away ${getsAway(stoodAt(act, p.at, p.yaw, y), null)}`)
  }
  const s = shutOff(level)
  console.log(`not come to: ${s.lost.map((g) => `${g.name}: ${g.through()}`).join('; ') || 'nothing'}`)
  for (const h of s.held) {
    const about = collidersIn(worldOf(level).set, { min: { x: h.at.x - 9, z: h.at.z - 9 }, max: { x: h.at.x + 9, z: h.at.z + 9 } }, (c) => c.blocksMove).map((c) => c.id.replace(/#.*/, ''))
    console.log(`holds him: ${f(h.square)} m2 at ${f(h.at.x)},${f(h.at.z)} at height ${f(h.at.y)}${h.pen === undefined ? '' : ` in pen ${h.pen}`}, gets off by himself ${getsOff(act, h)}: ${h.through()}; within nine metres: ${[...new Set(about)].slice(0, 24).join(' ')}`)
  }
}
