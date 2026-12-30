/**
 * new-1 had two behind him at a hatch's wheel for four and a half seconds, far-1 one for five: "I felt it had been told to wait". It comes on and bites there, after its
 * growl; and where that bite would be the end of him it warns him as ever.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachEvent, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { ROOM } from '../../data/room.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, sub } from '../../geom/vec2.ts'
import { groundAt } from '../../ground/world.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'

it('a hunter come up behind one who turns a wheel bites him there within some three seconds, its growl first; not so soon where it would be his death', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level, breach: b } = act, one = b.actors.find((a) => a.pack !== null && a.kind === 'velociraptor')!
  const h = level.rooms!.flatMap((r) => r.pens).find((x) => x.hold === 'out' && x.fence === 'broken')!
  const out = scale(sub(h.gate.inside, h.gate.inside), 1 / distance(h.gate.inside, h.gate.inside)), you = add(h.gate.inside, scale(out, ROOM.wheelStandMetres)), its = add(h.gate.inside, scale(out, 9))
  /** Seconds from its being there to its bite, and from its growl. */
  const bitten = (more: Partial<BreachState>): { readonly after: number; readonly growled: number } => {
    let now: BreachAct = { ...act, breach: { ...b, ...more, player: { ...b.player, at: you, feet: groundAt(level, you), underground: null, inside: null, yaw: Math.atan2(out.x, out.z), stance: 'walk' },
      actors: b.actors.map((a): Actor => (a.id === one.id ? { ...a, at: its, feet: groundAt(level, its), mode: 'stalk', timer: 0 } : { ...a, mode: 'dead' })),
      attention: b.attention.map((x, i) => (i === (one.id as number) ? { state: 'hostile' as const, seconds: 30, by: 'sight' as const, noticed: 5 } : x)),
      prowl: b.prowl!.map((m) => (m.pack === one.pack ? { ...m, knows: 'coming' as const, since: b.tick, sure: 1, hadYou: b.tick, sensed: { ...you, y: groundAt(level, you) } } : m)) } }
    let growled = -1
    for (let i = 0; i < 12 * TICK_HZ; i++) {
      // His wheel is never done, for the measure.
      const held: BreachAct = { ...now, breach: { ...now.breach, rooms: { ...now.breach.rooms!, zones: now.breach.rooms!.zones.map((z) => ({ ...z, wheels: z.wheels.map(() => 0.2) })) } } }
      const r = stepNight(held, { ...IDLE_INPUT, use: true })
      now = r.act
      const events = r.events as BreachEvent[]
      if (growled < 0 && events.some((e) => e.kind === 'tell')) growled = i
      if (events.some((e) => e.kind === 'hurt' || e.kind === 'guardSaves')) return { after: i / TICK_HZ, growled: (i - growled) / TICK_HZ }
    }
    return { after: Infinity, growled: Infinity }
  }
  const well = bitten({ hurt: undefined as never })
  expect(well.after).toBeLessThan(3.6)
  expect(well.growled).toBeGreaterThan(0.9)
  const last = bitten({ hurt: { at: b.tick } as never, withYou: [] })
  expect(last.after).toBeGreaterThan(well.after + 0.8)
}, 60_000)
