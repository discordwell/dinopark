/** 2026-12-23: the night's animals are drawn as they are (playtests one-1, one-2 and one-4). */
import { describe, expect, it } from 'vitest'
import type { Actor } from '../../contract/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward } from '../geom/vec2.ts'
import { groundAt, isEdge } from '../ground/world.ts'
import { lineReach } from '../ground/sight.ts'
import { yawOf } from '../breach/animals/prowlRounds.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachView, noseClear } from './firstPersonView.ts'

// One-2, 354, 364, 660: two raptors shot at 237 s stood in mid step, an eye shining, for the rest of the night. They fell before they were sure of him.
it('a hunter shot on its round lies dead, then and a minute after', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  for (let i = 0; i < TICK_HZ; i++) act = stepNight(act).act
  const pack = act.level.prowl!.rounds.find((r) => r.habit === 'rounds')!.pack
  const pair = act.breach.actors.filter((a) => a.pack === pack)
  expect(pair.every((a) => a.prowl !== undefined)).toBe(true)
  const shot = new Set(pair.map((a) => a.id))
  act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a): Actor => (shot.has(a.id) ? { ...a, mode: 'dead', timer: 0 } : a)) } }
  for (const seconds of [0, 60]) {
    for (let i = 0; i < seconds * TICK_HZ; i++) act = stepNight(act).act
    const drawn = breachView(act, []).entities.filter((e) => pair.some((a) => e.key === `actor:${a.id}`))
    expect(drawn.map((e) => e.clip)).toEqual(pair.map(() => 'death'))
  }
}, 60_000)

// Day-3, 7032 to 7038: one kept beside him behind a gate and trod on the spot for many seconds, "like a machine stuck".
it('one that means to walk and is held where it stands is heard and drawn standing, and walking once it gets on', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  for (let i = 0; i < TICK_HZ; i++) act = stepNight(act).act
  const pack = act.level.prowl!.rounds.find((r) => r.habit === 'rounds')!.pack, { id, at } = act.breach.actors.find((a) => a.pack === pack)!
  const him = { ...act.breach.player, at: { x: at.x + 4, z: at.z } }, actors = act.breach.actors.map((a): Actor => (a.id === id ? { ...a, mode: 'prowl', prowl: { ...a.prowl!, does: 'walks' } } : a))
  const over = (moved: number): { readonly steps: number; readonly clips: ReadonlySet<string | null> } => {
    const was = actors.map((a): Actor => (a.id === id ? { ...a, at: { x: at.x - moved, z: at.z } } : a)), clips = new Set<string | null>(), steps = new Set<string>()
    for (let t = 0; t < 4 * TICK_HZ; t++) {
      const view = breachView({ ...act, breach: { ...act.breach, tick: (act.breach.tick + t) as never, player: him, actors, shotTrail: Array.from({ length: 8 }, () => was) } }, [])
      for (const m of view.moments) if (m.key.startsWith(`step:actor:${id}:`)) steps.add(m.key)
      clips.add(view.entities.find((e) => e.key === `actor:${id}`)?.clip ?? null)
    }
    return { steps: steps.size, clips }
  }
  const [held, on] = [over(0), over(0.4)]
  expect(held.steps).toBe(0)
  expect(on.steps).toBeGreaterThan(2)
  expect([...held.clips].some((c) => on.clips.has(c))).toBe(false)
}, 60_000)

// One-4, 496: a raptor's head in front of the gate its body stood behind.
describe.each(['compact', 'sprawling', 'exposed'] as const)('%s', (park) => {
  it('a raptor at a shut gate or a pen\'s wall keeps its head on its own side', () => {
    const { level } = oneNight(park)
    let asked = 0
    for (const { gate } of level.rooms!.flatMap((z) => z.hatches)) {
      for (const [from, to] of [[gate.outside, gate.at], [gate.inside, gate.at]] as const) {
        const far = distance(from, to)
        const at = { x: to.x + ((from.x - to.x) / far) * 0.5, z: to.z + ((from.z - to.z) / far) * 0.5 }
        const a = { at, feet: groundAt(level, at), facing: yawOf(at, to), kind: 'velociraptor', mode: 'prowl' } as const
        const drawn = noseClear(level, a, at)
        const reach = lineReach(level, { ...drawn, y: a.feet + 1.2 }, forward(a.facing), 0, 3, (c) => c.blocksMove && !isEdge(c), false)
        if (reach < 3) asked++
        expect(reach).toBeGreaterThan(1.2)
      }
    }
    expect(asked).toBeGreaterThan(0)
  })
})
