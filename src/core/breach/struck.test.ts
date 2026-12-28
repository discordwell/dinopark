/** R445 (the owner, 2026-12-27): "the map *must* match the park. Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once they're close enough to see it." */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { LandHarm } from '../../contract/land.ts'
import { advanceBreach } from '../acts/breach.ts'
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

/** The first island whose first area has a bridge down, something lying over a walk, and a pen broken. */
const isle = isleWith((i) => { const j = startJourney(i), harm = layLeg(i, j).level.land?.harm ?? []; return harm.some((h) => h.what === 'bridge') && harm.some((h) => h.what === 'tree' || h.what === 'wire') && harm.some((h) => h.what === 'pen') })
const journey = startJourney(isle), first = layLeg(isle, journey), harm = first.level.land!.harm!

describe('what an animal has done to his park', () => {
  it('is three to five things an area, with what did it beside each, and shuts nothing off', () => {
    for (const [n, id] of journey.areas.entries()) {
      const { level } = layLeg(isle, { ...journey, seen: journey.areas.slice(0, n + 1), done: journey.areas.slice(0, n), leg: { kind: 'area', area: id } }), land = level.land!, all = land.harm!
      const ways = onWays(all), pens = new Set(all.filter((h) => h.what === 'pen').map((h) => h.pen)), reach = reachOf(level)
      expect(ways.length + pens.size, id).toBeGreaterThanOrEqual(1)
      expect(ways.length, id).toBeLessThanOrEqual(3)
      expect(ways.length + pens.size, id).toBeLessThanOrEqual(Math.max(5, pens.size + 1))
      for (const h of ways) {
        expect(land.things.some((t) => t.id === `${h.id}:marks` && distance(t.at, mid(h)) < 12), h.id).toBe(true)
        if (h.stand !== undefined) expect(land.stands.some((s) => s.id === h.stand), h.id).toBe(true)
        if (h.deck !== undefined) expect(land.crossings.some((c) => c.id === h.deck!.id), h.id).toBe(false)
      }
      for (const [i, h] of ways.entries()) for (const o of ways.slice(i + 1)) expect(distance(mid(h), mid(o)), `${h.id} and ${o.id}`).toBeGreaterThan(20)
      expect(reach.held, id).toEqual([])
      expect(unreached(level, reach), id).toEqual([])
      expect(goalsOf(level).length, id).toBeGreaterThan(2)
    }
    const counts = journey.areas.map((id, n) => { const { level } = layLeg(isle, { ...journey, seen: journey.areas.slice(0, n + 1), done: journey.areas.slice(0, n), leg: { kind: 'area', area: id } }), all = level.land!.harm!; return onWays(all).length + new Set(all.flatMap((h) => (h.pen === undefined ? [] : [h.pen]))).size })
    expect(counts.filter((n) => n >= 3).length, counts.join(' ')).toBeGreaterThanOrEqual(Math.ceil(counts.length / 2))
  })

  it('is the same on the same night', () => expect(layLeg(isle, journey).level.land!.harm).toEqual(harm))
})

/** He before a thing, `metres` from what he can see of it, his eyes on it or turned from it, with nobody about. */
function stands(act: BreachAct, h: LandHarm, metres: number, away = false): BreachAct {
  const at = h.seen[0]!, o = sub(mid(h), at), along = h.what === 'bridge' ? scale(sub(h.a, h.b), 1 / distance(h.a, h.b)) : distance(mid(h), at) > 1 ? scale(o, 1 / distance(mid(h), at)) : { x: (h.b.z - h.a.z) / distance(h.a, h.b), z: (h.a.x - h.b.x) / distance(h.a, h.b) }
  const from = add(at, scale(along, metres)), to = away ? add(from, sub(from, at)) : at, b = act.breach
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
  const night: BreachAct = first, bridge = harm.find((h) => h.what === 'bridge')!

  it('comes out by itself as he has it before his eyes, is heard once, and has struck it out on the sheet', () => {
    const seen = run(stands(night, bridge, 6), 2)
    expect(pencil(seen.events)).toHaveLength(1)
    expect(seen.act.breach.hands!.took).toMatchObject({ what: 'pen', own: true })
    expect(mapNightViewOf(seen.act)!.struck!.map((s) => s.what)).toEqual(['bridge'])
    expect(pencil(run(seen.act, 3).events)).toEqual([])
  })

  it('does not for what is behind him or far off', () => {
    expect(pencil(run(stands(night, bridge, 6, true), 2).events)).toEqual([])
    expect(pencil(run(stands(night, bridge, 34), 1).events).length).toBe(0)
  })

  it('leaves a busy hand alone, and strikes it out all the same', () => {
    const at = stands(night, bridge, 6), busy = run({ ...at, breach: { ...at.breach, hands: { ...at.breach.hands!, roll: true, binding: 1 } } }, 1.5)
    expect(busy.act.breach.mapNight!.struck!.map((s) => s.id)).toEqual([bridge.id])
    expect(busy.act.breach.hands!.took?.what).not.toBe('pen')
    // And one that has it out puts it away at once for the gun at his eye.
    const { act: writes } = run(stands(night, bridge, 6), 1.2), seen = (act: BreachAct) => breachView(act, []).hands?.took?.what
    expect(seen(writes)).toBe('pen')
    expect(seen({ ...writes, breach: { ...writes.breach, hands: { ...writes.breach.hands!, raised: 1 } } })).toBeUndefined()
  })

  it('strikes one side of a pen and its animal’s name, and no other side of it after', () => {
    const pen = harm.filter((h) => h.what === 'pen'), one = { ...night, breach: { ...night.breach, mapNight: { ...night.breach.mapNight!, struck: [{ id: pen[0]!.id, at: 10 as Tick }] } } }, view = mapNightViewOf(one)!.struck!
    expect(view).toHaveLength(1)
    expect(view[0]!.name).toBe(first.level.paper!.pens.find((p) => p.kind === 'pen' && p.id === pen[0]!.pen)!.name ?? undefined)
  })

  it('stands there in a kept night, and is gone in the next area', () => {
    const seen = run(stands(night, bridge, 6), 2).act, kept = encodeNight(seen, 0), again = openNight(kept, layLeg(isle, journeyIn(kept, isle)!))!
    expect(seen.breach.mapNight!.struck).toHaveLength(1)
    expect(again.breach.mapNight!.struck).toEqual(seen.breach.mapNight!.struck)
    const areas = journey.areas.slice(0, 2), next = stepInto(seen, layLeg(isle, { ...journey, seen: areas, done: areas.slice(0, 1), leg: { kind: 'area', area: areas[1]! } }))
    expect(next.breach.mapNight!.struck).toBeUndefined()
  })
})
