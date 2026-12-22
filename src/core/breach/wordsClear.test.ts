/**
 * At the bodies' rejoin (2026-12-21, WORDS_CLEAR in src/core/data/mapNight.ts): nothing drawn for the park's look stands
 * where it can hide a place's name from where the name is read, and the rules do not read a name through a palm's crown.
 * Found on the screen: on exposed a palm 8 m before the AIRFIELD sign, its crown unseen against the night sky, garbled
 * the word from the whole north side, while the rules read it there.
 */
import { describe, expect, it } from 'vitest'
import type { BreachLevel } from '../../contract/level.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { distance } from '../geom/vec2.ts'
import { referenceWayPark, wayParks } from '../testing/wayParks.ts'
import { WALK_LAMP } from '../data/look.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { hidesAName, signRead } from './ringSight.ts'

const PALM = { x: 351.7, z: 27.8 }

describe("nothing drawn for the look hides a place's name (WORDS_CLEAR)", () => {
  it("exposed's palm before the AIRFIELD sign is one that can hide it, and the map's night draws it no more", () => {
    const { act } = referenceWayPark('exposed')
    const way = act.level.way!
    expect(hidesAName(way, 'plant.areca', PALM)).toBe(true)
    // Its crown starts 5.5 m up: 30 m out it is under every sight to the word.
    expect(hidesAName(way, 'plant.areca', { x: PALM.x, z: PALM.z - 30 })).toBe(false)
    const near = breachScenery(act.level, act.park, act.risk).entities.filter((e) => e.asset.startsWith('plant.') && distance(e.at, PALM) < 1)
    expect(near).toEqual([])
  })

  it("over the way parks' map nights, no plant of the verges or the meadow, piece of the walk's life, banner or lamp with a banner stands where it can hide a name", () => {
    const found = wayParks().flatMap(({ name, act }) => {
      const way = act.level.way!
      const scenery = breachScenery(act.level, act.park, act.risk)
      const things = [
        ...scenery.entities.filter((e) => (e.asset.startsWith('plant.') && !e.key.startsWith('tree:') && !e.key.startsWith('under:')) || e.key.startsWith('banner:')),
        ...(scenery.life?.laid ?? []),
      ].filter((e) => hidesAName(way, e.asset, e.at, e.scale))
      // R227 (the coordinating session's, 2026-12-22; night-step-52's 635.jpg): the lamp left burning at a sensor, the one
      // nearest its box, stood with its banner across the sensor's name, let through by this very test; a lamp that must
      // burn there, and a station's own, stands with no banner.
      const lamps = breachView(act, []).entities.filter((e) => e.asset === 'prop.lamp' && e.variant !== WALK_LAMP.bare && hidesAName(way, 'prop.lamp', e.at))
      return [...things.map((e) => `${name}: ${e.key}`), ...lamps.map((l) => `${name}: ${l.key}`)]
    })
    expect(found).toEqual([])
  }, 600_000)

  it("does not read a word through a palm's crown", () => {
    const { act } = referenceWayPark('exposed')
    const way = act.level.way!
    const sign = way.signs!.find((s) => s.place === 'airfield')!
    // From the north side, 26 m out, square on to the face the palm stood before.
    const from = { x: sign.at.x, z: sign.at.z - 26 }
    expect(signRead(act.level, way, sign, from)).toBe(true)
    const trunk = { id: 'body:trunk:palm:test', shape: { kind: 'circle' as const, center: PALM, radius: NIGHT_BODIES.palm }, blocksMove: true, blocksSight: false }
    const planted: BreachLevel = { ...act.level, geometry: { ...act.level.geometry, colliders: [...act.level.geometry.colliders, trunk] } }
    expect(signRead(planted, way, sign, from)).toBe(false)
    // Its crown hides what is behind it from you, no more: the east face, read from the east, is clear of it.
    const east = { x: sign.at.x + 26, z: sign.at.z }
    expect(signRead(act.level, way, sign, east)).toBe(true)
    expect(signRead(planted, way, sign, east)).toBe(true)
  })

  // R218 (the cold check's frames 034, 043, 918, 925 and 128): the rules read each of these, and on the screen a feeding
  // deck's boom and tower, or the solid top band of a wire ground fence 4 m ahead, stood across the word.
  // R227 (the coordinating session's, 2026-12-22; the frames 610, 619 and 632 of the next check: the same words "still broken"
  // behind the same decks, and 658 behind the fence): a deck by a sign carries no boom, and the word is read over its rails
  // from 26 m, though not from under its floor; a ground's fence has two rails where it had a solid band, and it is read
  // between them.
  it('reads a word over a feeding deck and past a wire ground fence, not from under the deck, and reads it round them', () => {
    const at = (park: 'compact' | 'sprawling' | 'exposed', job: number, x: number, z: number): boolean => {
      const { level } = referenceWayPark(park).act
      return signRead(level, level.way!, level.way!.signs!.find((s) => s.job === job)!, { x, z })
    }
    expect([at('compact', 3, 22.4, 430.4), at('compact', 4, 190.4, 238.4), at('sprawling', 4, 587.5, 131.5), at('sprawling', 4, 584.9, 135.4), at('exposed', 4, 402.1, 436.1)]).toEqual([true, true, false, false, true])
    expect(at('sprawling', 4, 577.6, 121.6)).toBe(true)
    // An eighth of a turn round the same signs, the same way out: on the screen the word stands whole.
    expect([at('compact', 3, 30, 412), at('compact', 4, 172, 246), at('compact', 4, 190.4, 201.7)]).toEqual([true, true, true])
  })
})
