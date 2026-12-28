/** new-2, 1356: a raptor stood three metres before him, come off the top of a yard's wall without a sound. */
import { expect, it } from 'vitest'
import type { Actor, BreachEvent } from '../../../contract/breach.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { collidersIn } from '../../geom/colliders.ts'
import { worldOf } from '../../ground/world.ts'
import { groundOf, intoTheCut, openBrink, sampleAt, surfaceAt } from '../../land/ground.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { breachView } from '../../view/firstPersonView.ts'

it('a hunter that takes an edge in a bound is heard as it leaves the stone, once', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level, breach: b } = act, g = groundOf(level.land!), free = new Set(level.prowl!.rounds.filter((r) => r.pen === undefined).map((r) => r.pack)), one = b.actors.find((a) => a.pack !== null && free.has(a.pack) && a.kind === 'velociraptor')!
  const bounded: { readonly from: string; readonly heard: readonly Extract<BreachEvent, { kind: 'bounds' }>[] }[] = []
  for (const e of g.edges.filter((x) => x.pen === undefined && x.high - x.low > 1.9).filter((_, i) => i % 41 === 0)) {
    if (bounded.length >= 2) break
    const mid = { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }, n = intoTheCut(g, e), off = (m: number) => ({ x: mid.x + n.x * m, z: mid.z + n.z * m })
    // Where a fence's bent rail or a stair's stands at the brink too it is pushed about there, and goes over in two.
    const rails = collidersIn(worldOf(level).set, { min: { x: mid.x - 1, z: mid.z - 1 }, max: { x: mid.x + 1, z: mid.z + 1 } }, (c) => c.blocksMove && !/^(edge|bollard):/.test(c.id))
    if (rails.length > 0 || !openBrink(level.land!, mid, e.pen) || ![-1, -2, -3].every((m) => sampleAt(g, off(m).x, off(m).z).out > 0.5) || ![1, 2.5, 3.5].every((m) => sampleAt(g, off(m).x, off(m).z).out < -0.8)) continue
    const you = off(3.5), its = off(-2.5), floor = surfaceAt(g, you.x, you.z)
    let now = { ...act, breach: { ...b, player: { ...b.player, at: you, feet: floor, underground: null, inside: null, yaw: Math.atan2(n.x, n.z) }, actors: b.actors.map((a): Actor => (a.id === one.id ? { ...a, at: its, feet: surfaceAt(g, its.x, its.z), mode: 'stalk', timer: 0 } : { ...a, mode: 'dead' })),
      attention: b.attention.map((x, i) => (i === (one.id as number) ? { state: 'hostile' as const, seconds: 30, by: 'sight' as const, noticed: 5 } : x)), prowl: b.prowl!.map((m) => (m.pack === one.pack ? { ...m, knows: 'coming' as const, since: b.tick, sure: 1, hadYou: b.tick, sensed: { ...you, y: floor } } : m)) } }
    const heard: Extract<BreachEvent, { kind: 'bounds' }>[] = []
    let down = false
    for (let i = 0; i < 5.5 * TICK_HZ && !down; i++) {
      const r = stepNight(now)
      now = r.act as typeof now
      for (const x of r.events as BreachEvent[]) if (x.kind === 'bounds') { heard.push(x); expect(breachView(now, r.events).sounds.map((s) => s.sound)).toContain('animal.bounds') }
      down = (now.breach.actors[one.id as number]!.feet ?? 0) < floor + 0.3 && i > 3
    }
    // One that went straight over the brink: along it, or by a ledge, it is another thing.
    const at = now.breach.actors[one.id as number]!.at, along = Math.abs((at.x - mid.x) * n.z - (at.z - mid.z) * n.x)
    if (down && along < 1.2) bounded.push({ from: `${mid.x},${mid.z}`, heard })
  }
  expect(bounded.length).toBeGreaterThan(0)
  for (const x of bounded) {
    expect(x.heard.length, x.from).toBe(1)
    expect(x.heard[0]!.metres).toBeGreaterThan(1.5)
  }
}, 60_000)
