/** new-2, 19:45: bitten through a pen's shut gate. A hunter bites over what is lower than its jaws, and through nothing. */
import { expect, it } from 'vitest'
import type { Actor, BreachEvent } from '../../../contract/breach.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, sub } from '../../geom/vec2.ts'
import { groundAt } from '../../ground/world.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'

it('nothing bites through a shut gate', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level, breach: b } = act, one = b.actors.find((a) => a.pack !== null && a.kind === 'velociraptor')!
  for (const { gate, fence, hold } of level.rooms!.flatMap((r) => r.hatches)) {
    if (fence !== 'whole' || hold === 'out') continue
    const n = scale(sub(gate.outside, gate.inside), 1 / distance(gate.outside, gate.inside)), you = add(gate.at, scale(n, -0.6)), its = add(gate.at, scale(n, 1.2))
    let now = { ...act, breach: { ...b, player: { ...b.player, at: you, feet: groundAt(level, you), underground: null, inside: null, yaw: Math.atan2(-n.x, -n.z) }, actors: b.actors.map((a): Actor => (a.id === one.id ? { ...a, at: its, feet: groundAt(level, its), mode: 'stalk', timer: 0 } : { ...a, mode: 'dead' })),
      attention: b.attention.map((x, i) => (i === (one.id as number) ? { state: 'hostile' as const, seconds: 30, by: 'sight' as const, noticed: 5 } : x)), prowl: b.prowl!.map((m) => (m.pack === one.pack ? { ...m, knows: 'coming' as const, since: b.tick, sure: 1, hadYou: b.tick, sensed: { ...you, y: groundAt(level, you) } } : m)) } }
    for (let i = 0; i < 6 * TICK_HZ; i++) {
      const r = stepNight(now)
      now = r.act as typeof now
      const a = now.breach.actors[one.id as number]!
      // Where it still stands outside.
      if ((a.at.x - gate.at.x) * n.x + (a.at.z - gate.at.z) * n.z > 0) expect((r.events as BreachEvent[]).filter((e) => e.kind === 'hurt' || e.kind === 'guardSaves'), `${gate.at.x},${gate.at.z} at ${i}`).toEqual([])
    }
  }
}, 60_000)
