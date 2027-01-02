/**
 * Look round thirty, step 1 (stranger A, notes/play/nights-a: "Nothing is said in words: I found e for ammo, hold E for a
 * bolt, pressing right into the box ... all by guessing"; the owner: "tutorials should only be as intrusive as
 * necessary"): each thing done with a key shows its key at the thing the first time it can be done, and never once it
 * has been done (notes/design/words.md, "The night's verbs").
 */
import { describe, expect, test } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { advanceGame } from '../game.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { rackAt, rackPoint, refugeDark } from '../breach/power.ts'
import { AMMO, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { foldedMapOf, keycapLine, keycapsOf } from './keycaps.ts'

const door = (name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct => atTheDoor(cutAt(buildReferencePark(name)).act)
const out = (act: BreachAct, b: Partial<BreachState>): BreachAct => ({ ...act, breach: { ...act.breach, phase: 'crossing', opening: null, ...b, player: { ...act.breach.player, walkedMetres: 100, inside: null, underground: null, ...b.player } } })
const standing = (act: BreachAct, at: { x: number; z: number }, b: Partial<BreachState> = {}): BreachAct => out(act, { ...b, player: { ...act.breach.player, at } })

describe.each(REFERENCE_PARK_NAMES)('on %s, a key shows at its thing the first time and never once done', (name) => {
  const start = door(name)
  const { level } = start

  test('a job: E HOLD at the first lever from within reach, nothing from beyond it; after one is pulled, none at the next', () => {
    const [first, second] = level.relays
    const near = (r: typeof first) => ({ x: r!.box.x, z: r!.box.z })
    expect(keycapsOf(standing(start, near(first)))).toEqual([{ keys: ['E'], at: expect.objectContaining({ x: first!.box.x, z: first!.box.z }), hold: true }])
    expect(keycapLine(standing(start, { x: first!.box.x + PLAYER.relayReachMetres + 3, z: first!.box.z }))).toBe('')
    const pulled = start.breach.relaysOn.map((_, i) => i === first!.id)
    expect(keycapsOf(standing(start, near(second), { relaysOn: pulled }))).toEqual([])
    // A lost night keeps what was pulled (R131), and so keeps the lesson.
    expect(keycapsOf(standing(start, near(first), { relaysOn: start.breach.relaysOn.map((_, i) => i === second!.id) }))).toEqual([])
  })

  test('a rack: E +N at its locker the first time, none once a rack has been taken from', () => {
    const station = level.stations.find((s) => s.cell !== level.strongpoint && !refugeDark(level, start.breach.relaysOn, s.cell) && rackAt(level, start.breach, s.cell) > 0)
    if (station === undefined) return
    const p = rackPoint(level, station.cell)
    const at = { x: p.x - 1, z: p.z }
    const rounds = AMMO.doorRifle.holds - 1
    expect(keycapLine(standing(start, at, { rounds }))).toBe('Press E')
    expect(keycapsOf(standing(start, at, { rounds, racksLeft: [{ station: station.cell, rounds: 1 }] }))).toEqual([])
    expect(keycapsOf(standing(start, at, { rounds, racksTaken: [station.cell] }))).toEqual([])
  })

  test('the map: the folded map with its key from the opening\'s end until it is first raised', () => {
    const map = start.breach.map!
    const later = (start.breach.tick + 30 * TICK_HZ) as Tick
    expect(foldedMapOf(out(start, { tick: later, map: { ...map, heldOnce: undefined, raisedSeconds: 0 } as BreachState['map'] }))).toBe(true)
    expect(foldedMapOf(out(start, { tick: later, map: { ...map, heldOnce: true, raisedSeconds: 0 } }))).toBe(false)
    // Not while the paper is up: just picked up at the opening's end, or raised.
    let picked: BreachAct = start
    while (picked.breach.opening !== null) {
      const next = advanceGame(picked, { act: 'breach', input: nextOpeningInput(picked) })
      if (!next.ok || next.state.act !== 'breach') throw new Error('the opening did not end in the breach')
      picked = next.state
    }
    expect(foldedMapOf(picked)).toBe(false)
    expect(foldedMapOf(out(start, { tick: later, map: { ...map, heldOnce: undefined, raisedSeconds: 0.5 } as BreachState['map'] }))).toBe(false)
    // Not in the opening, where the map comes to hand with no key (R151).
    expect(foldedMapOf(start)).toBe(false)
  })

  test("under the map's night, the folded map while the paper has news, and never over the raised paper", () => {
    // Look round thirty's frames (pistol-before/compact-aim.png): the fold sat in the corner over the raised paper.
    let picked: BreachAct = withWay(start, 'map')
    while (picked.breach.opening !== null) {
      const next = advanceGame(picked, { act: 'breach', input: nextOpeningInput(picked) })
      if (!next.ok || next.state.act !== 'breach') throw new Error('the opening did not end in the breach')
      picked = next.state
    }
    const map = picked.breach.map!
    const down: BreachAct = { ...picked, breach: { ...picked.breach, map: { ...map, raisedSeconds: 0 } } }
    const lowered = down.breach.tick + 10 * TICK_HZ
    const news = { ...down, breach: { ...down.breach, tick: lowered as Tick } }
    expect(foldedMapOf(news)).toBe(true)
    expect(foldedMapOf({ ...news, breach: { ...news.breach, map: { ...map, raisedSeconds: 0.5 } } })).toBe(false)
  })

  test('under the map\'s night, the radio: E at it within reach until it has answered once', () => {
    const way = withWay(start, 'map')
    const radio = way.level.way!.airfield.radio
    const at = { x: radio.x + 1, z: radio.z }
    expect(keycapLine(standing(way, at))).toBe('Press E')
    expect(keycapLine(standing(way, { x: radio.x + PLAYER.useRangeMetres + 1, z: radio.z }))).toBe('')
    const answered = { ...way.breach.mapNight!, radioAt: 1 as Tick }
    expect(keycapsOf(standing(way, at, { mapNight: answered }))).toEqual([])
  })
})
