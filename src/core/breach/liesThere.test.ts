/** 499 (playtest far-10, 2026-12-27, 3066): "the raptor I had shot was gone from the lit passage 45 s later." What he has shot lies where it fell for as long as he is in that place. */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { HIT_READ } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { lineReach } from '../ground/sight.ts'
import { groundAt, isEdge } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, onToLeg } from '../journey/legs.ts'
import { breachView } from '../view/firstPersonView.ts'

it('523: shot a step before a wall it is thrown no farther back than there is room, and in the open as far as ever', () => {
  const act = onToLeg(isle, first, 1), { level, breach: b } = act, a = b.actors.find((x) => x.kind === 'velociraptor') ?? b.actors[0]!, high = HIT_READ.bodyHigh
  const room = (p: Vec2, d: Vec2): number => lineReach(level, { ...p, y: groundAt(level, p) + high }, d, 0, 6, (c) => c.blocksMove && !isEdge(c), false)
  const thrown = (p: Vec2, d: Vec2): number => {
    const from = { x: p.x - 5 * d.x, z: p.z - 5 * d.z }, actors = b.actors.map((x) => (x.id === a.id ? { ...x, at: p, feet: groundAt(level, p), mode: 'dead' as const, timer: 0 } : x))
    return breachView({ ...act, breach: { ...b, opening: null, actors, player: { ...b.player, at: from } } }, [{ kind: 'shot', from, to: p, hit: a.id }]).thrown![`actor:${a.id}`]!
  }
  let near = 0, open = 0
  for (let i = 0; i < 4000 && (near < 6 || open < 2); i++) {
    const turn = i * 2.399, p = { x: b.player.at.x + Math.sqrt(i) * 1.7 * Math.cos(turn), z: b.player.at.z + Math.sqrt(i) * 1.7 * Math.sin(turn) }, d = { x: Math.cos(i), z: Math.sin(i) }, free = room(p, d)
    if (free > 0.7 && free < 1.6 && near < 6) { near++; expect(thrown(p, d)).toBeCloseTo(free - HIT_READ.bodyHalf, 1) }
    if (free >= 6 && open < 2) { open++; expect(thrown(p, d)).toBeCloseTo(HIT_READ.throwMetres, 5) }
  }
  expect([near, open]).toEqual([6, 2])
}, 60_000)

it('572: shot on a bank that rises behind it, it comes down on the ground that is there', () => {
  const act = onToLeg(isle, first, 1), { level, breach: b } = act, a = b.actors.find((x) => x.kind === 'velociraptor') ?? b.actors[0]!
  let banks = 0
  for (let i = 0; i < 9000 && banks < 5; i++) {
    const turn = i * 2.399, p = { x: b.player.at.x + Math.sqrt(i) * 1.3 * Math.cos(turn), z: b.player.at.z + Math.sqrt(i) * 1.3 * Math.sin(turn) }, d = { x: Math.cos(i), z: Math.sin(i) }
    const rise = groundAt(level, { x: p.x + 1.2 * d.x, z: p.z + 1.2 * d.z }) - groundAt(level, p)
    if (rise < 0.3 || rise > 0.8) continue
    const from = { x: p.x - 3 * d.x, z: p.z - 3 * d.z }, actors = b.actors.map((x) => (x.id === a.id ? { ...x, at: p, feet: groundAt(level, p), mode: 'dead' as const, timer: 0 } : x))
    const view = breachView({ ...act, breach: { ...b, opening: null, actors, player: { ...b.player, at: from } } }, [{ kind: 'shot', from, to: p, hit: a.id }]), back = view.thrown![`actor:${a.id}`]!, lands = view.lands![`actor:${a.id}`]!
    banks++
    expect(groundAt(level, p) + lands.up).toBeCloseTo(groundAt(level, { x: p.x + back * d.x, z: p.z + back * d.z }), 5)
    if (back > 1) expect(lands.slope.x * d.x + lands.slope.z * d.z).toBeGreaterThan(0)
  }
  expect(banks).toBe(5)
}, 60_000)

const isle = playIsle(3, landingZoo(3), 'sensible', 14, { desk: 'good' }).isle, first = layLeg(isle, startJourney(isle))
it.each([1, 2])('leg %s: one of each pair shot near him lies there and is drawn there two minutes later, with its mate about', (leg) => {
  const act = onToLeg(isle, first, leg), b = act.breach, him = b.player.at, packs = [...new Set(b.actors.flatMap((a) => (a.pack === null ? [] : [a.pack])))]
  const shot = packs.map((p) => b.actors.find((a) => a.pack === p)!), tick = Math.max(b.tick as number, 60 * TICK_HZ) as Tick
  const lies = (a: Actor): { x: number; z: number } => { const k = shot.findIndex((s) => s.id === a.id); return { x: him.x + 6 + 2 * (k % 4), z: him.z - 8 + 4 * Math.floor(k / 4) } }
  let now: BreachAct = { ...act, breach: { ...b, tick, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => (shot.some((s) => s.id === a.id) ? { ...a, at: lies(a), feet: groundAt(act.level, lies(a)), mode: 'dead' as const, timer: 0 } : a)) } }
  const where = new Map(now.breach.actors.filter((a) => a.mode === 'dead').map((a) => [a.id, a.at]))
  for (let i = 0; i < 120 * TICK_HZ; i++) {
    // He is hurt by none of them, for the measure.
    const r = advanceBreach({ ...now, breach: { ...now.breach, player: { ...now.breach.player, at: him } } }, { ...IDLE_INPUT, crouch: true })
    if (!r.ok || r.state.act !== 'breach') break
    now = r.state
    if (i % (10 * TICK_HZ) !== 0) continue
    const drawn = breachView(now, []).entities
    for (const [id, at] of where) {
      const a = now.breach.actors.find((x) => x.id === id), e = drawn.find((x) => x.key === `actor:${id}`)
      expect(a?.mode, `${id} after ${i / TICK_HZ} s`).toBe('dead')
      expect(distance(a!.at, at)).toBeLessThan(0.5)
      expect(e, `${id} drawn after ${i / TICK_HZ} s`).toBeDefined()
      // Thrown back, and slid to where there is room for it (animals/lieDown.ts).
      expect(distance({ x: e!.at.x, z: e!.at.z }, at)).toBeLessThan(2.7)
    }
  }
}, 180_000)
