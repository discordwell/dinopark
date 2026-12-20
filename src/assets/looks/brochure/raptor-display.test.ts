import { expect, it } from 'vitest'
import { Mesh, PerspectiveCamera, Triangle, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { FAR_SHAPES, NIGHT_PRINT } from '../../../core/data/look.ts'
import { tile } from './ink.ts'
import { poseShadow } from './motion.ts'

// Rasterise the head display alone. Including the feet would let the old
// horizontal cheek fan pass on a rearing animal. Sample the print's pixel
// centres, snapping only before the far material replaces the night stock.
function printDisplay(skull: Mesh, metres: number) {
  const { rows, fovDegrees, near, far, snap } = NIGHT_PRINT
  const camera = new PerspectiveCamera(fovDegrees, 320 / rows, near, far)
  camera.position.set(0, 1.65, metres)
  camera.updateMatrixWorld()
  skull.updateWorldMatrix(true, false)
  const pos = skull.geometry.getAttribute('position'), paint = skull.geometry.getAttribute('paint')
  const distant = camera.position.length() > FAR_SHAPES.fromMetres
  const screen = (v: number) => distant ? v : Math.round(v * snap.perPixel) / snap.perPixel
  const stamp = new Set<number>()
  const tri = new Triangle(), sample = new Vector3()
  function vertex(v: Vector3, i: number) {
    v.fromBufferAttribute(pos, i).applyMatrix4(skull.matrixWorld).project(camera)
    v.set(screen(160 * (1 + v.x)), screen(rows / 2 * (1 + v.y)), 0)
  }
  for (let i = 0; i < pos.count; i += 3) {
    if (paint.getW(i) !== tile.flushed) continue
    const { a, b, c } = tri
    vertex(a, i)
    vertex(b, i + 1)
    vertex(c, i + 2)
    if (distant && tri.getNormal(sample).z <= 0) continue
    for (let y = Math.floor(Math.min(a.y, b.y, c.y)); y < Math.max(a.y, b.y, c.y); y++) {
      for (let x = Math.floor(Math.min(a.x, b.x, c.x)); x < Math.max(a.x, b.x, c.x); x++) {
        if (tri.containsPoint(sample.set(x + .5, y + .5, 0))) stamp.add(y * 320 + x)
      }
    }
  }
  const span = (values: number[]) => Math.max(...values) - Math.min(...values) + 1
  return { width: span([...stamp].map(i => i % 320)), height: span([...stamp].map(i => Math.floor(i / 320))), area: stamp.size }
}

for (const name of ['animal.velociraptor', 'animal.dilophosaurus'] as const) {
  const quills = name === 'animal.velociraptor'
  const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
  it(name + ' prints a distinct frontal warning from the path to the far shape', () => {
    const a = make()
    const head = a.root.getObjectByName('skull') as Mesh
    for (const stance of [0, 1, 2]) {
      a.root.userData.stance = stance
      for (const t of [0, .45, 1, 1.7]) {
        a.setPose('warn', t)
        for (const d of [7, 15, 24, 36]) {
          const { width, height, area } = printDisplay(head, d)
          const reason = `${d} m, stance ${stance}, ${t} s, ${width} × ${height} px`
          expect(area, reason).toBeGreaterThan(0)
          expect(quills ? height : width, reason).toBeGreaterThan(quills ? width : height)
          if (d === 15 && !stance && !t) expect(area, reason).toBeGreaterThanOrEqual(quills ? 24 : 200)
        }
      }
    }
    a.dispose()
  })

  it(name + ' uses the same crown on the cry, coil, mantle, saves and shadow step', () => {
    const a = make()
    const head = a.root.getObjectByName('skull') as Mesh
    const tail = a.root.getObjectByName('tail')!
    const shape = () => head.geometry.getAttribute('position').array.slice()
    const folded = shape()
    a.setPose('warn', 0)
    const raised = shape()
    expect(raised).not.toEqual(folded)
    // A save tucks the tips for clearance. Even at full extension no
    // quill vertex travels sideways in the frame of the skull.
    if (quills) {
      for (let i = 0; i < raised.length; i += 3) expect(raised[i]).toBe(folded[i])
    }
    a.setPose('saveShoulder', .4)
    const bite = shape()
    expect(bite).not.toEqual(folded)
    if (!quills) {
      expect(bite).toEqual(raised)
      // Only the side rescue folds the sail against the turning skull.
      // Check every vertex at the first shot and halfway through the snap.
      for (const [seconds, share] of [[.5, .23], [.57, .115], [.64, 0], [1.03, 0]] as const) {
        a.setPose('saveSide', seconds)
        const now = shape()
        let error = 0
        for (let i = 0; i < now.length; i++)
          error = Math.max(error, Math.abs(now[i]! - (folded[i]! + share * (raised[i]! - folded[i]!))))
        expect(error).toBeLessThan(1e-6)
        expect(head.userData.flushed).toBe(share > 0)
      }
    }
    const poses: [string, number][] = [
      ['rise', 10/30], ['mourn', 25/30], ['attack', 2], ['attack', 1.375], ['attack', 1], ['attack', 0],
      ['eat', .8], ['saveShoulder', .4], ['saveAhead', .4],
    ]
    if (quills) poses.push(['stunFall', .4], ['saveSide', .4])
    for (const [clip, t] of poses) {
      a.root.userData.mantle = clip === 'eat'
      a.setPose(clip, t)
      expect(head.userData.flushed, clip).toBe(true)
      if (quills) expect(tail.userData.flushed, clip).toBe(true)
      expect(shape(), clip).toEqual(clip.startsWith('save') ? bite : raised)
      a.root.userData.mantle = false
      a.setPose('eat', .8)
      expect(head.userData.flushed).toBe(false)
      if (quills) expect(tail.userData.flushed).toBe(false)
      expect(shape()).toEqual(folded)
    }
    poseShadow(a, .75, .2)
    expect(shape()).toEqual(raised)
    a.dispose()
  })
}
