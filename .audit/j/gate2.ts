// Whether one walks through an area's own gate once it stands open, and what stops him if not: node .audit/j/gate2.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutJourney, layLeg } from '../../src/core/journey/legs.ts'
import { gateFrame } from '../../src/core/breach/gateWay.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { underHisFeet } from '../../src/core/journey/gates.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { forward, add, scale } from '../../src/core/geom/vec2.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { worldOf } from '../../src/core/ground/world.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
const act = layLeg(isle, cutJourney(isle)!.act.journey!), { level } = act, g = level.way!.town.gate
const b: any = { ...act.breach, tick: 5000, mapNight: { ...act.breach.mapNight, gateOpens: 0 } }
movePlayer(level, { ...act.breach.player, at: add(g.at, scale(forward(g.yaw), 6)), yaw: 0, pitch: 0, underground: null, inside: null } as any, { ...IDLE_INPUT, moveZ: 1 }, 1 / 30)
const t = performance.now(), open = underHisFeet(level, b)
console.log('onward', level.onward, 'road', level.road !== undefined, 'same', open === level, level.geometry.colliders.filter((c) => c.id.includes('gate')).map((c) => c.id).slice(0, 12).join(' '))
let p: any = { ...act.breach.player, at: add(g.at, scale(forward(g.yaw), 4)), yaw: g.yaw + Math.PI, pitch: 0, underground: null, inside: null, feet: undefined }
p = movePlayer(open, p, IDLE_INPUT, 1 / 30).player
console.log('first step', (performance.now() - t).toFixed(1), 'ms')
for (let i = 0; i < 120; i++) p = movePlayer(open, p, { ...IDLE_INPUT, moveZ: 1 }, 1 / 30).player
const f = gateFrame(level.way!, p.at), q = p.at
console.log('out', f.out.toFixed(2), 'across', f.across.toFixed(2), collidersIn(worldOf(open).set, { min: { x: q.x - 0.7, z: q.z - 0.7 }, max: { x: q.x + 0.7, z: q.z + 0.7 } }, (c) => c.blocksMove).map((c) => c.id).join(' '))
import { insideOf } from '../../src/core/breach/player.ts'
import { footingOf } from '../../src/core/ground/ways.ts'
import { zoneBelow } from '../../src/core/breach/roomPlace.ts'
import { aloft } from '../../src/core/breach/aloft.ts'
const time = (n: string, f: () => unknown): void => { const a = performance.now(); f(); console.log(n, (performance.now() - a).toFixed(2)) }
for (let k = 0; k < 2; k++) {
  const fresh: any = { ...open }
  time('underHisFeet', () => underHisFeet({ ...level } as any, b))
  time('worldOf', () => worldOf(fresh)); time('insideOf', () => insideOf(fresh, p.at)); time('footing', () => footingOf(fresh, p.at, p.feet)); time('zone', () => zoneBelow(fresh, p)); time('aloft', () => aloft(fresh, p))
  time('move', () => movePlayer({ ...open } as any, p, { ...IDLE_INPUT, moveZ: 1 }, 1 / 30))
}
