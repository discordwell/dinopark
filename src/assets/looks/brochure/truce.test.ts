import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchPack, tile } from './index.ts'

const make = (name: AssetName) => getAsset(name, assetSpec(name).size, 0, 'breach')

it('keeps a mixed compy pack in seven draws when the leading animal stops warning', () => {
  const pack = Array.from({ length: 4 }, () => make('animal.compy'))
  const batch = batchPack(pack)
  const marks = batch.root.children.filter((m): m is InstancedMesh => m instanceof InstancedMesh && !!m.instanceColor)
  expect(marks).toHaveLength(2) // jaw and throat
  for (const first of [true, false]) {
    pack.forEach((a, i) => a.setPose((i === 0) === first ? 'warn' : 'eat', 0.35))
    batch.update()
    expect(batch.root.children).toHaveLength(7)
    for (const mesh of marks) {
      const colors = mesh.instanceColor!
      expect(pack.map((_, i) => colors.getX(i))).toEqual(first ? [1, 0, 0, 0] : [0, 1, 1, 1])
    }
  }
  batch.dispose()
  pack.forEach(a => a.dispose())
})

// Sample the pin on the right of the skull, including the full neck
// articulation. These are also the coordinates for the game's glints.
function eye(head: Mesh) {
  const skin = head.geometry.getAttribute('paint'), p = head.geometry.getAttribute('position')
  const point = new Vector3(), centre = new Vector3()
  let count = 0
  for (let i = 0; i < p.count; i++) {
    if (skin.getW(i) !== tile.pin || p.getX(i) < 0) continue
    centre.add(point.fromBufferAttribute(p, i))
    count++
  }
  return head.localToWorld(centre.divideScalar(count))
}

for (const name of ['animal.compy', 'animal.gallimimus', 'animal.stegosaurus',
  'animal.triceratops', 'animal.diplodocus', 'animal.velociraptor'] as const) {
  it(name + ' holds its display and folds it away on a backward seek', () => {
    const a = make(name)
    const head = (a.root.getObjectByName('head') ?? a.root.getObjectByName('skull')) as Mesh
    function flushed() {
      let count = 0
      a.root.traverse(n => {
        if (!(n instanceof Mesh)) return
        const paint = n.geometry.getAttribute('paint')
        for (let i = 0; i < paint.count; i++) if (paint.getW(i) === tile.flushed) count++
      })
      return count
    }
    a.setPose('eat', 0.35)
    const feed = eye(head)
    expect(flushed()).toBe(0)
    for (const t of [0, 0.31, 1, 2.7, 5.8]) {
      a.setPose('warn', t)
      const y = eye(head).y
      expect(flushed()).toBeGreaterThan(0)
      if (name === 'animal.compy') expect(y).toBeGreaterThan(0.59)
      if (name === 'animal.gallimimus') expect(y).toBeGreaterThan(3.3)
      if (name === 'animal.triceratops') expect(y).toBeLessThan(1.45)
      if (name === 'animal.stegosaurus') {
        const tip = a.root.getObjectByName('tail')!.localToWorld(new Vector3(0, -0.73, -2.81))
        expect(tip.y).toBeGreaterThan(3.3)
      }
      if (name === 'animal.diplodocus' && t >= 1) expect(Math.abs(y - 1.65)).toBeLessThan(0.1)
    }
    a.setPose('eat', 0.35)
    expect(flushed()).toBe(0)
    expect(eye(head)).toEqual(feed)
    a.dispose()
  })
}
