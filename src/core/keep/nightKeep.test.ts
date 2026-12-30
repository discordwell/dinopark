/** R267, R313, R337: a night left in the browser is small, is the same to the bit on the ground it was left on, and on another ground keeps what he did in it. */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { FRESH_SNEAK, nextSneakStep } from '../scripted/sneakBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { encodeNight, openNight } from './nightKeep.ts'

const { park, seed } = referencePark('compact')
const cut = atTheDoor(nightOf(park, seed as Seed).act)
let mind = FRESH_SNEAK
const on = (from: BreachAct, seconds: number): BreachAct => {
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const step = nextSneakStep(from, NIGHT_PLAYERS.firstTimer, mind)
    mind = step.mind
    const next = advanceBreach(from, step.input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night was over')
    from = next.state
  }
  return from
}

describe('a night left in the middle', () => {
  let laid: BreachAct, left: BreachAct, kept: typeof mind
  beforeAll(() => {
    laid = withOneNight(cut, { built: park })
    left = on(laid, 150)
    kept = mind
  }, 120_000)

  // R313: it came back at the door whatever had been done in it, twenty minutes into a night too.
  it('goes on as it was left: the same to the bit, and the same a minute later', () => {
    const text = encodeNight(left, 0)
    // Written whole it was 3.2 MB; a browser keeps about 5 for everything.
    expect(text.length).toBeLessThan(200_000)
    const back = openNight(text, withOneNight(cut, { built: park }))!
    expect(back.breach).toStrictEqual(left.breach)
    expect(back.level).toEqual(left.level)
    mind = kept
    const stayed = on(left, 60).breach
    mind = kept
    expect(on(back, 60).breach).toStrictEqual(stayed)
  }, 240_000)

  it('on another ground stands near where it stood, with all he had and had done, and plays on', () => {
    const thrown = { ...left, breach: { ...left.breach, relaysOn: left.breach.relaysOn.map((r, i) => r || i === 0), rooms: { ...left.breach.rooms!, zones: left.breach.rooms!.zones.map((z, i) => (i === 0 ? { ...z, thrownAt: 900 as Tick } : z)) } } }
    // The same park with one pen more: other houses, other hatches, other animals.
    const other = referencePark('sprawling')
    for (const ground of [withOneNight(cut, { built: park, heart: null }), withOneNight(atTheDoor(nightOf(other.park, other.seed as Seed).act), { built: other.park })]) {
      const back = openNight(encodeNight(thrown, 0), { ...ground, ground: 'another' })!
      const { breach: was } = thrown, { breach: is } = back
      expect([is.tick, is.rounds, is.reloads, is.hands?.loose, is.hands?.chambers, is.mapNight?.gun]).toEqual([was.tick, was.rounds, was.reloads, was.hands?.loose, was.hands?.chambers, was.mapNight?.gun])
      expect(is.relaysOn[0]).toBe(true)
      expect(is.rooms!.zones[0]!.thrownAt).toBe(900)
      expect(is.rooms!.zones.length).toBe(ground.level.rooms!.length)
      expect(is.relaysOn.length).toBe(ground.level.relays.length)
      expect(distance(is.player.at, was.player.at)).toBeLessThan(30)
      mind = FRESH_SNEAK
      expect(on(back, 60).breach.tick).toBe(was.tick + 60 * TICK_HZ)
    }
  }, 240_000)

  // Playtest far-11, 2026-12-27 (553): "opened again it stood at the foot of the ladder and not under the lid": a new version had opened it.
  it('one left looking out from under a lid is under it still, on the same ground and on another version\'s', () => {
    const zone = laid.level.rooms!.findIndex((r) => r.pens.length > 1), hatch = 1, h = laid.level.rooms![zone]!.pens[hatch]!, rooms = left.breach.rooms!
    const zones = rooms.zones.map((z, i) => (i === zone ? { ...z, hatches: z.pens.map((x, k) => (k === hatch ? { state: 'ajar' as const, since: left.breach.tick } : x)) } : z))
    const { feet: _f, ...you } = left.breach.player, under = { ...left, breach: { ...left.breach, player: { ...you, at: h.gate.inside, underground: h.pen, inside: null }, rooms: { ...rooms, zones, peek: { zone, hatch, since: left.breach.tick } } } } as BreachAct
    for (const ground of [laid, { ...laid, ground: 'another' }]) {
      const back = openNight(encodeNight(under, 0), ground)!.breach
      expect(back.rooms!.peek).toEqual({ zone, hatch, since: left.breach.tick })
      expect([back.player.at, back.player.underground, back.rooms!.zones[zone]!.pens[hatch]!.state]).toEqual([h.gate.inside, h.pen, 'ajar'])
    }
  }, 240_000)

  it('one from before a field was there has the fresh night\'s', () => {
    const file = JSON.parse(encodeNight(left, 0)) as { breach: { stirs?: unknown; hands: { stir?: unknown }; actors: { rounds?: unknown }[] } }
    delete file.breach.stirs
    delete file.breach.hands.stir
    delete file.breach.actors[1]!.rounds
    const back = openNight(JSON.stringify(file), laid)!
    expect(back.breach.stirs).toEqual(laid.breach.stirs)
    expect(back.breach.hands!.stir).toBe(laid.breach.hands!.stir)
    expect(back.breach.actors[1]!.rounds).toBe(laid.breach.actors[1]!.rounds)
    expect(back.breach.player).toEqual(left.breach.player)
  })

  it('what is no night is refused, and throws nothing', () => {
    for (const text of ['', '{', '{"night":1}', '{"night":1,"breach":{}}', JSON.stringify({ night: 1, breach: { ...left.breach, player: null } })]) expect(openNight(text, laid)).toBeNull()
  })
})
