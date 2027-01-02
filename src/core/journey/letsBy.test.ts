/** A large one of the road's that has let a jeep by (jeep.ts `crossing`, inTheRoad.ts). */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { untilSeen } from '../testing/isleWith.ts'
import { atItsWheel, deadCarOf, sitting } from '../testing/deadCar.ts'
import { goesOnFrom } from './inTheRoad.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

const play = (act: BreachAct, seconds: number, each: (a: BreachAct) => void, moveZ = 0): BreachAct => { for (let t = 0; t < seconds * TICK_HZ; t++) { act = sitting(act, 1, () => ({ moveZ })).act; each(act) } return act }

// Newcomer B, 2027-01-02: the triceratops that had crossed before his first jeep was back on the road twelve seconds later; and one that had let a jeep by ran on the spot for the rest of the night.
it('goes on away from the road, and does not run on the spot', () => {
  let crossed = 0
  untilSeen(3, (seed) => {
    let act = atItsWheel(seed)
    for (let t = 0; t < 90 * TICK_HZ && deadCarOf(act).met?.gone !== true && deadCarOf(act).dead === undefined; t++) act = sitting(act, 1, () => ({ moveZ: 1 })).act
    const id = deadCarOf(act).met?.actor
    if (deadCarOf(act).met?.gone !== true || id == null) return
    crossed++
    const from = act.breach.actors[id as number]!.at, arms = act.level.road!.lines
    play(act, 15, ({ breach: b }) => { const { at } = b.actors[id as number]!; expect(Math.min(...arms.map((l) => offLine(l, at).d)), `road ${seed}: metres off the road's middle`).toBeGreaterThan(ROAD_LIES.half) })
    const later = play(act, 4, () => {}).breach.actors[id as number]!
    expect(distance(later.at, from), `road ${seed}: metres it has gone`).toBeGreaterThan(3)
  }, () => crossed > 0, 'a large one that crosses', 8)
  // Wherever beside a road it stands, by its fork as well, and however it is turned.
  const { breach: b, level: { road } } = atItsWheel(3), one = b.actors.find((a) => a.pack === null && a.mode !== 'dead')!, off = (p: Vec2): number => Math.min(...road!.lines.map((l) => offLine(l, p).d))
  let asked = 0
  for (const line of road!.lines) for (let m = 20; m < metresOf(line) - 20; m += 7) for (const hand of [1, -1]) for (const facing of [0, 2, 4]) {
    const q = pointAlong(line, m), at = add(q.at, scale({ x: -q.along.z, z: q.along.x }, 8 * hand))
    if (off(at) < 7.5) continue
    asked++
    const on = goesOnFrom({ ...b, actors: b.actors.map((a) => (a === one ? { ...a, at, facing } : a)) }, road!, one.id).actors.find((a) => a.id === one.id)!
    for (let far = 2; far <= 40; far += 2) expect(off(add(at, scale(forward(on.facing), far))), `${m} m along, hand ${hand}, turned ${facing}: off the road ${far} m on`).toBeGreaterThan(ROAD_LIES.half)
  }
  expect(asked).toBeGreaterThan(50)
  // Once its time is up it is about its own business again.
  const act = atItsWheel(3), id = act.breach.actors.findIndex((a) => a.pack === null && a.mode !== 'dead'), after = play({ ...act, breach: goesOnFrom(act.breach, act.level.road!, act.breach.actors[id]!.id) }, 8, () => {})
  expect(after.breach.actors[id]!.mode).not.toBe('flee')
}, 120_000)
