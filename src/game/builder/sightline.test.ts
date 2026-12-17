import { describe, expect, it } from 'vitest'
import type { AssetName } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { SCREEN_RIGHT, SCREEN_UP } from '../../gfx/rigs/iso.ts'
import { hides } from './sightline.ts'

const clear = { across: 3, tallerThan: 3 }
const animal = { x: 100, z: 100 }
/** An entity `toward` metres down the screen from the animal (toward the camera) and `side` metres across. */
const at = (asset: AssetName, toward: number, side: number, scale = 1.6): EntityView => ({
  key: asset,
  asset,
  at: { x: animal.x - SCREEN_UP.x * toward + SCREEN_RIGHT.x * side, y: 0, z: animal.z - SCREEN_UP.z * toward + SCREEN_RIGHT.z * side },
  facing: 0,
  clip: null,
  clipTime: 0,
  scale,
  length: null,
  tint: 'none',
})

describe('what hides an animal from the plan camera', () => {
  // Seen playing: the arrival beat glided to the tyrannosaurus and a tree in its pen covered all but its feet.
  it('is a tree standing between it and the camera', () => {
    expect(hides(at('plant.sea-almond', 8, 0), animal, clear)).toBe(true)
    expect(hides(at('plant.areca', 14, 4), animal, clear)).toBe(true)
  })

  it('is not a tree behind it, beside it, or too far in front to reach over it', () => {
    expect(hides(at('plant.sea-almond', -12, 0), animal, clear)).toBe(false)
    expect(hides(at('plant.sea-almond', 2, 20), animal, clear)).toBe(false)
    expect(hides(at('plant.sea-almond', 40, 0), animal, clear)).toBe(false)
  })

  it('is not a flower at its feet', () => {
    expect(hides(at('plant.rosette', 2, 0, 1.25), animal, clear)).toBe(false)
  })
})
