/** The owner, 2026-12-27: "Fix clipping." Where a hunter that is shot dead comes to lie (lieDown.ts). Counted over whole nights by tools/play/clips.ts. */
import { describe, expect, it } from 'vitest'
import type { Actor, BreachState } from '../../../contract/breach.ts'
import { FALLEN } from '../../data/animals.ts'
import { add, distance, scale, type Vec2 } from '../../geom/vec2.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { groundAt, worldOf } from '../../ground/world.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { breachView } from '../../view/firstPersonView.ts'
import { inThings, onStrip, restOf } from './lieDown.ts'
import { standClear } from './standClear.ts'

const night = oneNight('compact'), { level, breach } = night, solids = worldOf(level).set.colliders.filter((c) => c.blocksMove)
const raptor = breach.actors.find((a) => a.kind === 'velociraptor')!, dilo = { ...raptor, kind: 'dilophosaurus' as const }
const dead = (at: Vec2, facing: number, of: Actor = raptor): Actor => ({ ...of, id: 0 as Actor['id'], mode: 'dead', at, feet: groundAt(level, at), facing, lies: undefined })
const none: Pick<BreachState, 'jeeps' | 'actors'> = { jeeps: undefined, actors: [] }
const { min, max } = level.geometry.bounds
const open = Array.from({ length: 4000 }, (_, i) => ({ x: min.x + 20 + ((i * 7) % (max.x - min.x - 40)), z: min.z + 20 + ((i * 3.7) % (max.z - min.z - 40)) }))
  .find((p) => solids.every((c) => signedDistance(c.shape, p).distance > 8) && [-6, 0, 6].every((x) => [-6, 0, 6].every((z) => Math.abs(groundAt(level, add(p, { x, z })) - groundAt(level, p)) < 0.15)))!

describe('a hunter shot dead', () => {
  it('in the open lies as it faced, thrown back along the shot', () => {
    for (const a of [dead(open, 1), dead(open, 1, dilo)]) {
      const rests = restOf(level, none, a, add(open, { x: 0, z: 8 }))!
      expect(rests.facing).toBeCloseTo(1, 6)
      expect(rests.at.x).toBeCloseTo(open.x, 6)
      expect(open.z - rests.at.z).toBeCloseTo(1.2, 6)
    }
  })
  it('beside wire, gates, pillars, walls and at the foot and the lip of a cut lies in none of it and on its own ground', () => {
    // A metre from every so many of them, on each side, shot from four sides and turned any way; not on the stairs out of the lanes, which are narrower between their rails than it is long.
    const onAStair = (p: Vec2): boolean => solids.some((q) => q.id.startsWith('rails:steps:') && signedDistance(q.shape, p).distance < 2.2)
    let [all, bad, worst, were] = [0, 0, 0, 0]
    solids.forEach((c, n) => {
      if (n % 23 !== 0 || c.shape.kind !== 'wall') return
      const { a: from, b: to } = c.shape, long = distance(from, to)
      if (long < 0.5) return
      const mid = scale(add(from, to), 0.5), out = { x: (to.z - from.z) / long, z: (from.x - to.x) / long }
      for (const side of [1, -1]) {
        const at = add(mid, scale(out, side * 1))
        if (solids.some((q) => signedDistance(q.shape, at).distance < 0.45) || onAStair(at)) continue
        const a = dead(at, n * 1.7 + side), shot = add(at, scale(add(scale(out, side), { x: Math.sin(n), z: Math.cos(n) }), 5)), rests = restOf(level, none, a, shot)!
        const left = inThings(level, a, rests, shot)
        all++
        were += inThings(level, a, { at, feet: groundAt(level, at), facing: a.facing, rises: { x: 0, z: 0 } }, shot) > 0 ? 1 : 0
        // One or two of the sixty or so places of its strip: a tail's end in a hedge.
        if (left > 2) bad++
        worst = Math.max(worst, left)
      }
    })
    expect(all).toBeGreaterThan(60)
    // As it fell until now, most of them lay in something.
    expect(were / all).toBeGreaterThan(0.5)
    expect(bad / all, `${bad} of ${all}, before ${were}; at worst ${worst} places of its strip`).toBeLessThan(0.08)
  }, 60_000)
  it('lies clear of another that lies there, and not at his feet', () => {
    const first = { ...dead(open, 0), id: 1 as Actor['id'] }, you = add(open, { x: 0, z: 2 }), lain = { ...first, rests: restOf(level, none, first, you)! }
    const second = restOf(level, { jeeps: undefined, actors: [lain] }, dead(open, 0), you)!, strip = [-2.2, -1, 0, 1.4].flatMap((ahead) => [0.1, 0.8, 1.5].map((right) => ({ ahead, right })))
    const [a, b] = [lain.rests, second].map((r) => strip.map((p) => onStrip(r.at, r.facing, p))) as [Vec2[], Vec2[]]
    expect(Math.min(...a.flatMap((p) => b.map((q) => distance(p, q))))).toBeGreaterThan(0.3)
    expect(Math.min(...[...a, ...b].map((p) => distance(p, you)))).toBeGreaterThan(FALLEN.fromYou - 0.1)
  })
  it('is laid once, by the rules, and drawn there on the slope of it', () => {
    const b = { ...breach, opening: null, player: { ...breach.player, at: add(open, { x: 0, z: 8 }), underground: null } }, a = { ...dead(open, 1), id: raptor.id }
    const put = (x: Actor): BreachState => ({ ...b, actors: b.actors.map((o) => (o.id === raptor.id ? x : o)) }), once = standClear(level, put(a), b.player, put(a).actors)[raptor.id]!
    expect(once.rests).toBeDefined()
    expect(standClear(level, put(once), { ...b.player, at: add(open, { x: 5, z: 0 }) }, put(once).actors)[raptor.id]!.rests).toBe(once.rests)
    const e = breachView({ ...night, breach: put({ ...once, rests: { ...once.rests!, rises: { x: 0.3, z: 0 }, facing: 0 } }) }, []).entities.find((x) => x.key === `actor:${raptor.id}`)!
    expect([e.at.x, e.at.z]).toEqual([once.rests!.at.x, once.rests!.at.z])
    // Facing north its right side is to the east, and that is up.
    expect(e.tilt).toBeCloseTo(0, 6)
    expect(e.roll).toBeCloseTo(-Math.atan(0.3), 6)
  })
})
