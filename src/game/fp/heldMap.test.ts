/**
 * Regression (look round twenty-four, stranger S, docs/play/breach-s frame 171: "held M, and my hands came up empty,
 * with no map in them"): a map knocked down by a warning (R81) was drawn at the start of fp.map's clip, its sheet
 * lowered 0.58 m under the eye and out of the frame, while the hands' open palm stood in it holding nothing. R81 has it
 * hang at the bottom of the frame, in your hands.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { seedOf } from '../../core/ids.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { getAsset } from '../../assets/registry.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'

const level = corridorLevel()
const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }

/** The share of the frame's height the held map's printed face covers, as drawn in the eye's group. */
function faceShare(map: NonNullable<BreachAct['breach']['map']>, aspect: number): number {
  const held = breachView({ ...act, breach: { ...act.breach, map } }, []).entities.find((e) => e.key === 'held:map')
  expect(held).toBeDefined()
  const a = getAsset('fp.map', assetSpec('fp.map').size, 0, 'breach')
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
  const [low, high] = [Math.max(-1, Math.min(...ys)), Math.min(1, Math.max(...ys))]
  return Math.max(0, high - low) / 2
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
