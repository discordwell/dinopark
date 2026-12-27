// Usage: node tools/feel/late-one-night.ts
// A hand that puts the sight on the breast of a raptor crossing before him, off by up to 0.86 of a degree each way, and presses LATE seconds after: what the round meets, by the old choice of moment
// (any of the last quarter second, the nearest) and by the new (the newest at which it meets anything). R135 (2), on the one night's drawn body.
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import { middleOf, roundMeets, type Met } from '../../src/core/breach/nightBody.ts'
import { yourEye } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { createRng } from '../../src/core/rng.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { drawnActor } from '../../src/core/view/firstPersonView.ts'

const { level, breach: b } = oneNight('exposed'), open = { x: 300, z: 300 }, ground = groundAt(level, open), pack = level.packs.find((p) => p.species === 'velociraptor')!.id, TICK = 9000, N = 400, OFF = (0.86 * Math.PI) / 180
console.log('late  pace  metres | old: falls hurt missed | new: falls hurt missed   (of 100)')
for (const late of [0.1, 0.25]) for (const pace of [0, 3, 4.4, 7]) for (const metres of [5, 10, 20]) {
  const rng = createRng(7).fork(`${late}:${pace}:${metres}`), old = [0, 0, 0], now = [0, 0, 0], ago = Math.round(late * 30)
  const runs = (k: number): Actor => ({ id: 0, kind: 'velociraptor', at: { x: open.x - (k / 30) * pace, z: open.z - metres }, feet: ground, facing: -Math.PI / 2, mode: 'prowl', timer: 0, rounds: 1, pack, pen: null, cause: null, prowl: { does: pace > 4 ? 'runs' : pace > 0 ? 'goes' : 'listens', since: TICK - 90 } }) as unknown as Actor
  const s = { ...b, tick: TICK, opening: null, phase: 'crossing', actors: [runs(0)], shotTrail: Array.from({ length: 8 }, (_, k) => [runs(k + 1)]), prowl: [{ pack, knows: 'searching', since: TICK - 100, sure: 0, along: 0 }], player: { ...b.player, at: open, feet: ground, stance: 'walk', stoop: 0, underground: null, inside: null } } as unknown as BreachState
  const eye = yourEye(level, s.player), mid = middleOf(drawnActor(level, s, runs(ago)), eye), flat = Math.hypot(mid.x - eye.x, mid.z - eye.z)
  for (let i = 0; i < N; i++) {
    const yaw = Math.atan2(mid.x - eye.x, mid.z - eye.z) + (rng.next() * 2 - 1) * OFF, pitch = Math.atan2(mid.y - eye.y, flat) + (rng.next() * 2 - 1) * OFF, way = { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) }
    const all = [s.actors, ...s.shotTrail!].map((m) => roundMeets(drawnActor(level, s, m[0]!), eye, way, 60)), near = all.reduce<Met | null>((x, y) => (y !== null && (x === null || y.metres < x.metres) ? y : x), null), newest = all.find((m) => m !== null) ?? null
    // By the old rule whatever it met, it fell.
    old[near === null ? 2 : 0]!++
    now[newest === null ? 2 : newest.part === 'trunk' ? 0 : 1]!++
  }
  const share = (a: number[]): string => a.map((n) => String(Math.round((100 * n) / N)).padStart(4)).join(' ')
  console.log(`${late}  ${String(pace).padStart(4)}  ${String(metres).padStart(4)}   | ${share(old)}   | ${share(now)}`)
}
