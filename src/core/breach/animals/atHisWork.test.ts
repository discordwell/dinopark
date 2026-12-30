/**
 * new-1 had two behind him at his work for four and a half seconds, far-1 one for five: "I felt it had been told to wait". It comes on and bites there, after its
 * growl; and where that bite would be the end of him it warns him as ever. (Till 2026-12-30 the work was a hatch's wheel.)
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachEvent, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, forward, scale } from '../../geom/vec2.ts'
import { groundAt } from '../../ground/world.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'

it('a hunter come up behind one who stands with E held bites him there within some three seconds, its growl first; not so soon where it would be his death', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level, breach: b } = act, one = b.actors.find((a) => a.pack !== null && a.kind === 'velociraptor')!
  const h = level.rooms!.flatMap((r) => r.pens).find((x) => x.hold === 'out' && x.fence === 'broken')!
  const out = forward(h.gate.facing), you = h.gate.inside, its = add(you, scale(out, -9 + 2.35))
  /** Seconds from its being there to its bite, and from its growl. */
  const bitten = (more: Partial<BreachState>): { readonly after: number; readonly growled: number } => {
    let now: BreachAct = { ...act, breach: { ...b, ...more, player: { ...b.player, at: you, feet: groundAt(level, you), underground: null, inside: null, yaw: h.gate.facing, stance: 'walk' },
      actors: b.actors.map((a): Actor => (a.id === one.id ? { ...a, at: its, feet: groundAt(level, its), mode: 'stalk', timer: 0 } : { ...a, mode: 'dead' })),
      attention: b.attention.map((x, i) => (i === (one.id as number) ? { state: 'hostile' as const, seconds: 30, by: 'sight' as const, noticed: 5 } : x)),
      prowl: b.prowl!.map((m) => (m.pack === one.pack ? { ...m, knows: 'coming' as const, since: b.tick, sure: 1, hadYou: b.tick, sensed: { ...you, y: groundAt(level, you) } } : m)) } }
    let growled = -1
    for (let i = 0; i < 12 * TICK_HZ; i++) {
      const r = stepNight(now, { ...IDLE_INPUT, use: true })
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
