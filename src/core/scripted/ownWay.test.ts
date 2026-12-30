/**
 * 2026-12-27: scripted players who go into each hall by the area's own way (R402) stood at the half door of the stall in the stables' barn till the night was given up (islands 1002 and 1015). Their nights are how
 * a place that holds a person is looked for, so they get by whoever sleeps before the way, and go in by a pen where it is awake.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { Journey } from '../../contract/journey.ts'
import type { PenNight } from '../../contract/room.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { firstOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { keptPenOf, onFoot, within } from '../breach/roomPlace.ts'
import { ownWay } from '../breach/wayPlaces.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cutJourney, layingOf, layLeg, onToLeg, stepInto } from '../journey/legs.ts'
import { atTheDoor } from '../testing/cut.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from './breachBot.ts'

/** The stables of an island as he comes to them second, with what he had on the landing. */
function stables(seed: number): BreachAct {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', 14, { desk: 'good' }).isle
  const cut = cutJourney(isle)!, landed = onToLeg(isle, { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }, 0), first = landed.journey!.areas[0]!
  const his = firstOf(isle, 'stables')!.id, j: Journey = { ...landed.journey!, areas: [first, his], seen: [first, his], done: [first], leg: { kind: 'area', area: his } }
  return stepInto({ ...landed, journey: { ...j, seen: [first] } }, layLeg(isle, j))
}
/** The stall that way lies in. */
function stallOf({ level }: BreachAct): PenNight | undefined { const way = ownWay(level); return way === null ? undefined : level.rooms![way.zone]!.pens.find((p) => p.stall !== undefined && within(way.h.door.at, p.stall)) }
/** Somebody sleeps in the stall on half the islands only, and on which of them changes with whatever is bought by day: the first where it does. */
const laid = [10, 11, 12, 13, 14, 15, 16, 17].reduce<BreachAct | null>((found, seed) => {
  if (found) return found
  const l = stables(seed), way = ownWay(l.level)
  return way && l.breach.actors.some((a) => a.mode !== 'dead' && keptPenOf(l.level, a)?.at === stallOf(l)) ? l : null
}, null)!
const { zone, h } = ownWay(laid.level)!
const stall = stallOf(laid)!, n = laid.level.rooms![zone]!.pens.indexOf(stall)

/** Him before the stall's half door, and nobody about but whoever sleeps in it. */
function before(awake: boolean): BreachAct {
  const b = laid.breach, tick = (120 * TICK_HZ) as Tick, zones = b.rooms!.zones.map((z, i) => (i === zone ? { ...z, risen: z.risen.map((r, k) => (k !== n ? r : awake ? tick : null)) } : z))
  const actors = b.actors.map((a) => (keptPenOf(laid.level, a)?.at === stall ? a : { ...a, mode: 'dead' as const }))
  return { ...laid, breach: { ...b, tick, armed: true, rounds: 6, opening: null, phase: 'crossing', actors, headline: { ...b.headline, phase: 'away' }, rooms: { ...b.rooms!, zones }, player: { ...b.player, at: onFoot(stall).outside, inside: null, underground: null, stance: 'walk' } } }
}
/** The way he is down by, and after how many seconds. */
function goesDown(from: BreachAct, seconds: number): { readonly pen: number | null; readonly seconds: number } {
  let act = from, mind: BotMind = { ...FRESH_MIND, waysIn: 'own' }, t = 0
  for (; t < seconds * TICK_HZ && act.breach.player.underground === null; t++) {
    const step = nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind), next = advanceBreach(act, step.input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night is over')
    mind = step.mind
    act = next.state
  }
  return { pen: act.breach.player.underground, seconds: t / TICK_HZ }
}

describe("a scripted player at the stables' own way down", () => {
  it('has somebody asleep in the stall before it', () => expect(laid.breach.actors.some((a) => a.mode !== 'dead' && keptPenOf(laid.level, a)?.at === stall)).toBe(true))
  it('gets by it asleep, and down', () => {
    const went = goesDown(before(false), 45)
    expect(went.pen, `${went.seconds} s`).toBe(h.id)
  }, 120_000)
  it("goes in all the same where it is awake, though it be by the way it lies before", () => {
    const went = goesDown(before(true), 240)
    expect(went.pen, `${went.seconds} s`).not.toBeNull()
  }, 120_000)
})
