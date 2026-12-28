/**
 * What comes down the tunnel after him, and the door he shuts on it: the wheel under his hand (531), and one that fits the tunnel (R446; far-7, 2026-12-26: "raptor in the passage never arrives while the door waits
 * half shut: small cheat").
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachEvent, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { DOGS } from '../data/opening.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint, planPoint } from './opening.ts'

const { park, seed } = referencePark('compact')
const cut: BreachAct = withOneNight(nightOf(park, seed as Seed).act as BreachAct)
const { level } = cut
/** The same night, with one at the shutters that is no wider than the tunnel. */
const slim: BreachAct = { ...cut, level: { ...level, opening: { ...level.opening, pair: { ...level.opening.pair, large: 'velociraptor' } } } }
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
/** To the tunnel's mouth, down it, and use held at the door. */
const out = (act: BreachAct, how: Partial<FirstPersonInput>): FirstPersonInput => {
  const b = act.breach, here = planPoint(level, b.player.at)
  if (b.opening?.beat === 'door') return { ...IDLE_INPUT, use: true }
  return { ...IDLE_INPUT, yawDelta: yawTo(b.player.at, here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 24 }) : level.opening.door) - b.player.yaw, moveZ: 1, ...how }
}

describe('one that fits the tunnel comes down it after him', () => {
  /** He sits till it is all but through and runs; at the door E is held as `at` says, by the seconds since he reached it. */
  const pushes = (at: (sinceDoor: number, act: BreachAct) => boolean) => {
    let act = slim, was: Vec2 | null = null, growl: number | null = null
    const events: { readonly at: number; readonly e: BreachEvent }[] = [], paces = new Set<string>()
    for (let i = 0; i < 70 * TICK_HZ && act.breach.opening !== null && act.breach.opening.beat !== 'outside'; i++) {
      const o = act.breach.opening, r = stepNight(act, o.sinceCut < 32 ? IDLE_INPUT : o.beat === 'door' ? { ...IDLE_INPUT, use: at(o.sinceCut - o.doorAt!, act) } : out(act, { sprint: true }))
      act = r.act
      events.push(...r.events.map((e) => ({ at: i / TICK_HZ, e: e as BreachEvent })))
      const now = act.breach.opening
      if (now?.beat !== 'door' || now.raptor === null || now.bitten !== undefined) { was = null; continue }
      if (was !== null) paces.add((distance(was, now.raptor.at) * TICK_HZ).toFixed(0))
      was = now.raptor.at
      if (growl === null && breachView(act, []).opening?.moments.some((m) => m.cue.sound === 'animal.growl')) growl = i / TICK_HZ
    }
    return { act, growl, paces, bites: events.filter(({ e }) => e.kind === 'doorBites'), slams: events.filter(({ e }) => e.kind === 'doorSlam'), takes: events.filter(({ e }) => e.kind === 'openingTakes') }
  }
  test('pushed as it is seen there is always time, and one who never touches the door has his own arm', () => {
    for (const sees of [0, 0.5, 1, 1.5, 99]) {
      const p = pushes((s) => s >= sees)
      expect([p.slams.length, p.bites.length, p.takes.length], `${sees} s`).toEqual([1, 0, 0])
      expect(p.act.breach.hurt, `${sees} s`).toBeUndefined()
    }
  })
  test('pushed and let go of, the door does not hold it off: it has growled, it comes as fast as it can, and it costs him his arm, once', () => {
    const p = pushes((_s, a) => a.breach.opening!.doorShut < 0.3)
    expect([p.slams.length, p.bites.length, p.takes.length]).toEqual([1, 1, 0])
    expect(p.act.breach.hurt).toBeDefined()
    expect(p.bites[0]!.at - p.growl!).toBeGreaterThan(1.6)
    for (const pace of p.paces) expect(['0', '5']).toContain(pace)
  })
})

// far-11, 2026-12-27, who mends lifts: "the wheel was not turned by me, hand only lay on it; I would have wanted to dog it" (531).
test.each([true, false])('the wheel of the staff door goes round with his hand, to its end before the look is taken from it, E held after it is shut: %s', (held) => {
  let act = cut, shutAt = 0, wound = 0
  const turns: { readonly wheel: number; readonly hand: number | null | undefined; readonly yaw: number }[] = []
  for (let i = 0; i < 40 * TICK_HZ && (act.breach.opening?.dogs ?? 0) < 1; i++) {
    const shut = act.breach.opening?.doorShut === 1
    act = stepNight(act, i < 4.8 * TICK_HZ ? IDLE_INPUT : shut ? { ...IDLE_INPUT, use: held } : out(act, { sprint: true })).act
    const o = act.breach.opening!
    if (o.doorShut === 1 && shutAt === 0) shutAt = i
    if (o.beat !== 'door' && o.beat !== 'outside') continue
    const v = breachView(act, [])
    turns.push({ wheel: v.entities.find((e) => e.key === 'opening:wheel')!.roll! / (2 * Math.PI), hand: v.hands?.reach?.done, yaw: v.camera.yaw })
    wound = (i - shutAt) / TICK_HZ
  }
  expect(wound).toBeCloseTo(held ? DOGS.seconds : DOGS.ownArmSeconds, 1)
  const pulled = turns.filter((t) => t.wheel > 0)
  expect(pulled.at(-1)!.wheel).toBeCloseTo(DOGS.pull + DOGS.turns, 5)
  for (const [i, t] of pulled.entries()) {
    expect(t.wheel).toBeGreaterThanOrEqual(pulled[i - 1]?.wheel ?? 0)
    if (typeof t.hand === 'number') expect(t.hand).toBeCloseTo(t.wheel, 5)
  }
  expect(pulled.filter((t) => typeof t.hand === 'number').length).toBeGreaterThan(pulled.length * 0.9)
  // Till then his face is to it, but for the shake of the slam; and then the look goes off.
  const closed = pulled.filter((t) => t.wheel > DOGS.pull), faces = closed.at(-1)!.yaw, off = (yaw: number): number => Math.abs(Math.atan2(Math.sin(yaw - faces), Math.cos(yaw - faces)))
  for (const t of closed) expect(off(t.yaw)).toBeLessThan(0.1)
  for (let i = 0; i < 3 * TICK_HZ; i++) act = stepNight(act, IDLE_INPUT).act
  expect(off(breachView(act, []).camera.yaw)).toBeGreaterThan(0.5)
})
