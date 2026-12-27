/** 407 (playtest far-8: "it stands like a statue, no reply to anything"): the young one of the hatchery's hall answers whoever comes to it. */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { TUBS, YOUNG_COMPANY as Y } from '../data/halls.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { hallLife, hallMoments } from '../view/hallView.ts'
import { withOneNight } from './oneNight.ts'
import { clearBelow, hallPoint } from './roomPlace.ts'

const found = referencePark('compact'), laid = withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act), { how: { halls: 1, hall: 'hatchery', late: 0 } }), { level } = laid
const z = level.rooms!.findIndex((r) => r.hall === 'hatchery'), room = level.rooms![z]!, place = hallPoint(room, TUBS.young.hides)
/** Clear floor so far from it, whichever way there is some. */
const off = (metres: number): Vec2 => { for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12, p = add(place, { x: Math.sin(a) * metres, z: Math.cos(a) * metres }); if (clearBelow(room, p) && clearBelow(room, add(place, scale(sub(p, place), 0.6)))) return p } throw new Error('no floor by it') }
const at = (p: Vec2): BreachAct => { const b = laid.breach; return { ...laid, breach: { ...b, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), player: { ...b.player, at: p, yaw: Math.atan2(-(place.x - p.x), -(place.z - p.z)), underground: room.hatches[0]!.pen, inside: null, stance: 'walk' } } as BreachState } }
function goes(from: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}): { readonly act: BreachAct; readonly cries: number; readonly sleeps: boolean } {
  let act = from, cries = 0, sleeps = false
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    act = stepNight(act, { ...IDLE_INPUT, ...input }).act
    for (const m of hallMoments(level, act.breach, room, act.breach.tick / TICK_HZ, 0)) { if (m.key.startsWith('hall:cry')) cries++; if (m.key.startsWith('hall:sleeps')) sleeps = true }
  }
  return { act, cries, sleeps }
}
const drawn = (a: BreachAct) => hallLife(level, a.breach, room, z, 'k', 0).find((e) => e.key === 'k:young')!

it('turns to him as he comes, and goes on crying while he only stands there', () => {
  const p = off(3), { act, cries } = goes(at(p), 12), y = act.breach.young!, to = sub(act.breach.player.at, y.at), d = Math.hypot(to.x, to.z)
  expect((Math.sin(y.facing) * to.x + Math.cos(y.facing) * to.z) / d).toBeGreaterThan(0.98)
  expect(cries).toBeGreaterThan(0)
  expect(y.lies).toBeUndefined()
})
it('is quiet while he is down by it, comes close, and lies down by him when he has stayed', () => {
  const down = goes(at(off(2)), 1, { crouch: true }).act, by = goes(down, Y.lies - 3, { crouch: true }), asleep = goes(by.act, 9, { crouch: true })
  expect(by.cries).toBe(0)
  expect(distance(by.act.breach.young!.at, by.act.breach.player.at)).toBeLessThan(Y.close + 0.3)
  expect(asleep.act.breach.young!.lies).toBeDefined()
  expect(drawn(asleep.act).clip).toBe('stunned')
  // He goes, and it sleeps on.
  const alone = goes({ ...asleep.act, breach: { ...asleep.act.breach, player: { ...asleep.act.breach.player, at: off(6), stance: 'walk' } } }, 12)
  expect([alone.cries, alone.sleeps]).toEqual([0, true])
})
it('goes some steps after him as he goes away, and no farther than it dares', () => {
  const near = goes(at(off(2)), 1).act, away = goes({ ...near, breach: { ...near.breach, player: { ...near.breach.player, at: off(4.5) } } }, 6).act
  expect(distance(away.breach.young!.at, place)).toBeGreaterThan(0.8)
  expect(distance(away.breach.young!.at, place)).toBeLessThanOrEqual(Y.leash + 0.01)
  expect(goes({ ...away, breach: { ...away.breach, player: { ...away.breach.player, at: off(7.5) } } }, 12).cries).toBeGreaterThan(0)
})
