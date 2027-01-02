/**
 * Regression (look round twenty-four, stranger S, notes/play/breach-s frame 171: "held M, and my hands came up empty,
 * with no map in them"): a map knocked down by a warning (R81) was drawn at the start of fp.map's clip, its sheet
 * lowered 0.58 m under the eye and out of the frame, while the hands' open palm stood in it holding nothing. R81 has it
 * hang at the bottom of the frame, in your hands.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { MAP_FACE, NIGHT_PRINT } from '../../core/data/look.ts'
import { memberId, seedOf } from '../../core/ids.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { getAsset } from '../../assets/registry.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import type { Seed } from '../../contract/ids.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { printedSheet } from '../../testing/heldSheet.ts'

const level = corridorLevel()
const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }

/** The share of the frame's height the held map's printed face covers, as drawn in the eye's group. */
function faceShare(map: NonNullable<BreachAct['breach']['map']>, aspect: number, from: BreachAct = act): number {
  const [top, bottom] = faceSpan(map, aspect, from)
  return Math.max(0, Math.min(1, bottom) - Math.max(0, top))
}

/** Where the held map's printed face spans the frame's height, as shares from its top (0) to its bottom (1). */
function faceSpan(map: NonNullable<BreachAct['breach']['map']>, aspect: number, from: BreachAct = act): [number, number] {
  const held = breachView({ ...from, breach: { ...from.breach, map } }, []).entities.find((e) => e.key === 'held:map')
  expect(held).toBeDefined()
  const a = getAsset('fp.map', assetSpec('fp.map').size, held!.variant ?? 0, 'breach')
  // Mounted on the eye, the kit's display stand comes off (equipment.ts).
  new T.Group().add(a.root)
  a.root.position.set(held!.at.x, held!.at.y, held!.at.z)
  a.setPose(held!.clip ?? 'idle', held!.clipTime)
  a.root.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, aspect, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.updateMatrixWorld(true)
  const face = a.root.getObjectByName('face') as T.Mesh
  const box = new T.Box3().setFromObject(face)
  const ys = [box.min, box.max].flatMap((p) => [box.min, box.max].map((q) => new T.Vector3(0, p.y, q.z).project(camera).y))
  a.dispose()
  return [(1 - Math.max(...ys)) / 2, (1 - Math.min(...ys)) / 2]
}

describe('the held map', () => {
  for (const aspect of [16 / 9, 16 / 10])
    it(`knocked down, it hangs in the bottom of the frame, not under it (aspect ${aspect.toFixed(2)})`, () => {
      const up = faceShare({ raisedSeconds: 2, circle: null, notes: [] }, aspect)
      const knocked = faceShare({ raisedSeconds: 0, circle: null, notes: [], knocked: true }, aspect)
      expect(up).toBeGreaterThan(0.6)
      expect(knocked).toBeGreaterThan(0.1)
      expect(knocked).toBeLessThan(up)
    })
})

// Look round twenty-nine (08 section 2.2: "The map fills the lower two thirds of the view. The top third still shows the world").
describe('the held map under the map night', () => {
  // The map's night as the rules make it (withWay), not an empty `way`: the view reads its places (look round thirty: the radio).
  const night: BreachAct = withWay(act, 'map')
  for (const aspect of [16 / 9, 16 / 10])
    it(`raised, it fills the lower two thirds and leaves the top third to the world (aspect ${aspect.toFixed(2)})`, () => {
      const [top, bottom] = faceSpan({ raisedSeconds: 2, circle: null, notes: [] }, aspect, night)
      expect(top).toBeGreaterThan(1 / 3 - 0.01)
      expect(top).toBeLessThan(1 / 3 + 0.01)
      expect(bottom).toBeGreaterThan(0.97)
      expect(bottom).toBeLessThanOrEqual(1)
      // Today's night holds it where it was.
      expect(faceSpan({ raisedSeconds: 2, circle: null, notes: [] }, aspect)[0]).toBeLessThan(0.25)
    })
})

// Regression (lane/mapfix, 2026-12-20): knocked down under the map's night the night sheet dropped today's 0.3 m from its
// own lower pose and its face sank to 98.6% of the frame's height, with no gun in hand: the player saw nothing in their
// hands. From the map's night played out of the tunnel on compact, the state the rules leave on a knock.
describe('the held map under the map night, knocked down', () => {
  const found = referencePark('compact')
  let played = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (played.breach.opening !== null) {
    const next = advanceBreach(played, nextOpeningInput(played))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    played = next.state
  }
  // Past the opening's own three seconds of the map held up out of the door (view/opening.ts SET.mapRaisedSeconds).
  for (let i = 0; i < 4 * TICK_HZ; i++) {
    const next = advanceBreach(played, IDLE_INPUT)
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    played = next.state
  }
  const notes = played.breach.map?.notes ?? []
  for (const aspect of [16 / 9, 16 / 10])
    it(`it hangs in the bottom of the frame, not under it (aspect ${aspect.toFixed(2)})`, () => {
      const up = faceShare({ raisedSeconds: 2, circle: null, notes }, aspect, played)
      const knocked = faceShare({ raisedSeconds: 0, circle: null, notes, knocked: true }, aspect, played)
      expect(knocked).toBeGreaterThan(0.1)
      expect(knocked).toBeLessThan(up)
    })

  // Regression (look round thirty-one, step 2; mapfix's .audit/hand2/004-tap2-down.jpg): with the map up through a man's
  // scene (R123) under the map's night, the view fell to today's branch and hung today's sheet in fp.hands.
  it('held up through a man\'s scene, the night sheet hangs in its own grips, not today\'s sheet in the hands', () => {
    const b = { ...played.breach, hits: [...played.breach.hits, { tick: played.breach.tick, cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true }], map: { raisedSeconds: 2, circle: null, notes } }
    const held = breachView({ ...played, breach: b as typeof played.breach }, []).entities.filter((e) => e.key.startsWith('held:'))
    expect(held.map((e) => e.key)).toEqual(['held:map'])
    expect(held[0]!.variant).toBe(MAP_FACE.way.variant)
    const [top] = faceSpan({ raisedSeconds: 2, circle: null, notes }, 16 / 9, { ...played, breach: b as typeof played.breach })
    expect(top).toBeGreaterThan(0.8)
  })
})

// Regression (map night round five; the cold check of round four, frames 278 and 538: on sprawling the westernmost
// "Sensor" printed "Sanenr", its letters' lower part gone, in every raise after the lockdown). The raised paper's face
// spans 186.9 by 118.6 of the night print's pixels, and its sheet (192 by 122) was printed on it nearest: sheet rows 9,
// 45, 80 and 116 and six columns fell between the print's pixels and never showed, and that plate's letters stood on
// row 45. Every row and every column of the sheet is printed now, at both shapes of the window.
describe('the held map under the map night prints its whole sheet', () => {
  const night: BreachAct = withWay(act, 'map')
  for (const aspect of [16 / 9, 16 / 10])
    it(`no row or column of the sheet falls between the print's pixels (aspect ${aspect.toFixed(2)})`, () => {
      const { rows, cols } = printedSheet(night, aspect)
      const [w, h] = MAP_FACE.sheet
      expect(Array.from({ length: h }, (_, k) => k).filter((k) => !rows.has(k))).toEqual([])
      expect(Array.from({ length: w }, (_, k) => k).filter((k) => !cols.has(k))).toEqual([])
    })
})
