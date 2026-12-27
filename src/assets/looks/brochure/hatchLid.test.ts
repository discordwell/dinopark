/** 542 (playtest far-11, 2026-12-27: the lid "weighs nothing"): it falls over by its own weight, so it has to come past upright, and its lamp stood in its way there. */
import { expect, it } from 'vitest'
import { Box3, type BufferAttribute, Mesh, type Object3D, Vector3 } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { ROOM_LOOK } from '../../../core/data/room.ts'
import { ROOM_ART } from '../../../core/data/roomArt.ts'
import { getAsset } from '../../registry.ts'
import './index.ts'

it('a hatch\'s lid goes past upright, and clear of its lamp at every angle', () => {
  const { over, height } = ROOM_ART.lid, a = getAsset('zone.hatch', assetSpec('zone.hatch').size, 0, 'breach'), x = ROOM_LOOK.hatchLampAside
  const lamp = new Box3(new Vector3(x - 0.26, 1.53, -1.6), new Vector3(x + 0.26, 2.7, -0.9))
  const inLamp = (root: Object3D): number => {
    let n = 0
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const at = o.geometry.getAttribute('position') as BufferAttribute
      for (let k = 0; k < at.count; k++) if (lamp.containsPoint(new Vector3().fromBufferAttribute(at, k).applyMatrix4(o.matrixWorld))) n++
    })
    return n
  }
  a.setPose('turn', 0)
  a.root.updateMatrixWorld(true)
  // What stands in that box is the lamp, and nothing of the lid's: as many corners of it, however far the lid is.
  const its = inLamp(a.root)
  expect(its).toBeGreaterThan(20)
  let most = 0
  for (let t = 0; t <= over + 1e-9; t += over / 30) {
    a.setPose('open', t)
    a.root.updateMatrixWorld(true)
    expect(inLamp(a.root), `open ${t.toFixed(2)}`).toBe(its)
    a.root.traverse((o) => { most = Math.min(most, o.rotation.x) })
  }
  expect(most).toBeLessThan(-Math.PI / 2 - 0.2)
  a.setPose('open', height)
  let up = 0
  a.root.traverse((o) => { up = Math.min(up, o.rotation.x) })
  expect(up).toBeCloseTo(-Math.PI / 2, 1)
})
