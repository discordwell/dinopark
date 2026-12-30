/** R445 (the owner, 2026-12-27): "the map *must* match the park. Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once they're close enough to see it." */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { LandHarm } from '../../contract/land.ts'
import { advanceBreach } from '../acts/breach.ts'
import { ESCAPE, HARM } from '../data/land.ts'
import { TICK_HZ } from '../data/scale.ts'
import { atan2 } from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, stepInto } from '../journey/legs.ts'
import { encodeNight, journeyIn, openNight } from '../keep/nightKeep.ts'
import { goalsOf, reachOf, unreached } from '../testing/landReach.ts'
import { isleWith } from '../testing/isleWith.ts'
import { breachView } from '../view/firstPersonView.ts'
import { mapNightViewOf } from '../view/wayView.ts'
import { pickUpMap } from './map.ts'

const onWays = (harm: readonly LandHarm[]): LandHarm[] => harm.filter((h) => h.what !== 'pen')
const mid = (h: LandHarm): Vec2 => scale(add(h.a, h.b), 0.5)

/** The first island whose first area has something lying over a walk and a pen broken. (A bridge down too till 2026-12-30: there are bridges over the river alone since.) */
const isle = isleWith((i) => { const j = startJourney(i), harm = layLeg(i, j).level.land?.harm ?? []; return harm.some((h) => h.what === 'tree' || h.what === 'wire') && harm.some((h) => h.what === 'pen') }, 14, 6)
const journey = startJourney(isle), first = layLeg(isle, journey), harm = first.level.land!.harm!

/** Each area of the night as he comes to it, laid once. */
const kept = new Map<number, BreachAct>()
function areaOf(n: number): BreachAct {
  const was = kept.get(n)
  if (was !== undefined) return was
  const act = layLeg(isle, { ...journey, seen: journey.areas.slice(0, n + 1), done: journey.areas.slice(0, n), leg: { kind: 'area', area: journey.areas[n]! } })
  kept.set(n, act)
  return act
}
const pensOf = (all: readonly LandHarm[]): number => new Set(all.flatMap((h) => (h.pen === undefined ? [] : [h.pen]))).size

describe('what an animal has done to his park', () => {
  it.each(journey.areas.map((id, n) => [id, n] as const))('%s: each with what did it beside it, apart from one another, and nothing shut off', (_, n) => {
    const { level } = areaOf(n), land = level.land!, ways = onWays(land.harm!), reach = reachOf(level)
    expect(ways.length).toBeLessThanOrEqual(3)
    for (const h of ways) {
      expect(land.things.some((t) => t.id === `${h.id}:marks` && distance(t.at, mid(h)) < 12), h.id).toBe(true)
      if (h.stand !== undefined) expect(land.stands.some((s) => s.id === h.stand), h.id).toBe(true)
      if (h.deck !== undefined) expect(land.crossings.some((c) => c.id === h.deck!.id), h.id).toBe(false)
    }
    for (const [i, h] of ways.entries()) for (const o of ways.slice(i + 1)) expect(distance(mid(h), mid(o)), `${h.id} and ${o.id}`).toBeGreaterThan(HARM.apart - 1)
    // Nor does anything the escape has left lie before the gate he leaves by.
    expect(land.things.filter((t) => t.id.startsWith('escape:') && t.asset !== 'prop.ices' && distance(t.at, level.way!.town.at) < ESCAPE.offGate).map((t) => t.id)).toEqual([])
    expect(reach.held).toEqual([])
    expect(unreached(level, reach)).toEqual([])
    expect(goalsOf(level).length).toBeGreaterThan(2)
  })

  it('is three to five things in most areas', () => {
    const counts = journey.areas.map((_, n) => { const all = areaOf(n).level.land!.harm!; return onWays(all).length + pensOf(all) })
    expect(counts.filter((n) => n >= 3 && n <= 5).length, counts.join(' ')).toBeGreaterThanOrEqual(Math.ceil(counts.length / 2))
  })

  it('is the same on the same night', () => expect(layLeg(isle, journey).level.land!.harm).toEqual(harm))
})

/** He before a thing, so many metres from it on one side of it, his eyes on it or turned from it, with nobody about. */
function stands(act: BreachAct, h: LandHarm, metres: number, { side = 1, away = false }: { readonly side?: 1 | -1; readonly away?: boolean } = {}): BreachAct {
  const l = distance(h.a, h.b), u = scale(sub(h.a, h.b), side / l), out = h.what === 'bridge' ? u : { x: u.z, z: -u.x }, at = mid(h)
  const from = add(at, scale(out, metres + (h.what === 'bridge' ? l / 2 : 0))), to = away ? add(from, sub(from, at)) : at, b = act.breach
  return { ...act, breach: { ...b, tick: 3000 as Tick, opening: null, armed: true, phase: 'crossing', map: b.map ?? pickUpMap(act.level, b.tick), actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: from, feet: groundAt(act.level, from), yaw: atan2(from.x - to.x, from.z - to.z), pitch: 0, inside: null, underground: null } } }
}
function run(act: BreachAct, seconds: number): { readonly act: BreachAct; readonly events: readonly GameEvent[] } {
  let now = act
  const events: GameEvent[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) { const n = advanceBreach(now, IDLE_INPUT); if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over'); now = n.state; events.push(...n.events) }
  return { act: now, events }
}
const pencil = (events: readonly GameEvent[]): GameEvent[] => events.filter((e) => e.kind === 'rings' && e.why === 'struck')

describe('his pen', () => {
  const night: BreachAct = first, lies = harm.find((h) => h.what !== 'pen')!

  it('comes out by itself as he has it before his eyes, is heard once, and has struck it out on the sheet', () => {
    const seen = run(stands(night, lies, 6), 2)
    expect(pencil(seen.events)).toHaveLength(1)
    expect(seen.act.breach.hands!.took).toMatchObject({ what: 'pen', own: true })
    expect(mapNightViewOf(seen.act)!.struck!.map((s) => s.what)).toEqual([lies.what])
    expect(pencil(run(seen.act, 3).events)).toEqual([])
  })

  it.each(journey.areas.map((id, n) => [id, n] as const))('%s: strikes out each thing there from one side of it or the other, and a pen by one of its fences', (_, n) => {
    const act = areaOf(n), all = act.level.land!.harm!, struck = (h: LandHarm): boolean => ([1, -1] as const).some((side) => run(stands(act, h, 9, { side }), 1).act.breach.mapNight!.struck?.some((s) => s.id === h.id || (h.pen !== undefined && s.id.startsWith(`pen:${h.pen}:`))) === true)
    expect(onWays(all).filter((h) => !struck(h)).map((h) => h.id)).toEqual([])
    for (const pen of new Set(all.flatMap((h) => (h.pen === undefined ? [] : [h.pen])))) expect(all.filter((h) => h.pen === pen).some(struck), String(pen)).toBe(true)
  })

  it('does not for what is behind him or far off', () => {
    expect(pencil(run(stands(night, lies, 6, { away: true }), 2).events)).toEqual([])
    expect(pencil(run(stands(night, lies, 34), 1).events).length).toBe(0)
  })

  it('leaves a busy hand alone, and strikes it out all the same', () => {
    const at = stands(night, lies, 6), busy = run({ ...at, breach: { ...at.breach, hands: { ...at.breach.hands!, roll: true, binding: 1 } } }, 1.5)
    expect(busy.act.breach.mapNight!.struck!.map((s) => s.id)).toEqual([bridge.id])
    expect(busy.act.breach.hands!.took?.what).not.toBe('pen')
    // And one that has it out puts it away at once for the gun at his eye.
    const { act: writes } = run(stands(night, lies, 6), 1.2), seen = (act: BreachAct) => breachView(act, []).hands?.took?.what
    expect(seen(writes)).toBe('pen')
    expect(seen({ ...writes, breach: { ...writes.breach, hands: { ...writes.breach.hands!, raised: 1 } } })).toBeUndefined()
  })

  it('strikes one side of a pen and its animal’s name, and no other side of it after', () => {
    const pen = harm.filter((h) => h.what === 'pen'), one = { ...night, breach: { ...night.breach, mapNight: { ...night.breach.mapNight!, struck: [{ id: pen[0]!.id, at: 10 as Tick }] } } }, view = mapNightViewOf(one)!.struck!
    expect(view).toHaveLength(1)
    expect(view[0]!.name).toBe(first.level.paper!.pens.find((p) => p.kind === 'pen' && p.id === pen[0]!.pen)!.name ?? undefined)
  })

  it('stands there in a kept night, and is gone in the next area', () => {
    const seen = run(stands(night, lies, 6), 2).act, kept = encodeNight(seen, 0), again = openNight(kept, layLeg(isle, journeyIn(kept, isle)!))!
    expect(seen.breach.mapNight!.struck).toHaveLength(1)
    expect(again.breach.mapNight!.struck).toEqual(seen.breach.mapNight!.struck)
    const areas = journey.areas.slice(0, 2), next = stepInto(seen, layLeg(isle, { ...journey, seen: areas, done: areas.slice(0, 1), leg: { kind: 'area', area: areas[1]! } }))
    expect(next.breach.mapNight!.struck).toBeUndefined()
  })
})
