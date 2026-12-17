import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchPack, poseShadow, tile } from './index.ts'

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
      if (name === 'animal.velociraptor') expect(y).toBeGreaterThan(1.92)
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

it('rears onto two fixed hind feet, then stamps on the final tick and holds', () => {
  const a = make('animal.diplodocus')
  const feet = a.root.getObjectByName('feet') as InstancedMesh
  const sole = feet.geometry.getAttribute('position')
  function sample(t: number) {
    a.setPose('attack', t)
    a.root.updateMatrixWorld(true)
    return Array.from({ length: 4 }, (_, i) => {
      const matrix = new Matrix4(), p = new Vector3()
      feet.getMatrixAt(i, matrix)
      matrix.premultiply(feet.matrixWorld)
      let y = Infinity
      for (let j = 0; j < sole.count; j++) y = Math.min(y, p.fromBufferAttribute(sole, j).applyMatrix4(matrix).y)
      return { matrix, y }
    })
  }
  expect(a.clipLength('attack')).toBe(0.6)
  const start = sample(0)
  for (let tick = 0; tick <= 18; tick++) {
    const feet = sample(tick / 30)
    expect(feet.slice(0, 2)).toEqual(start.slice(0, 2))
    for (const foot of feet.slice(2)) {
      if (tick >= 8 && tick <= 10) expect(foot.y).toBeGreaterThan(1.65)
      if (tick >= 2 && tick < 18) expect(foot.y).toBeGreaterThan(0)
      if (tick === 18) expect(foot.y).toBeCloseTo(0, 5)
    }
  }
  expect(sample(3)).toEqual(start)
  expect(sample(0.3)[2]!.y).toBeGreaterThan(1.65)
  a.dispose()
})

for (const name of ['animal.compy', 'animal.velociraptor', 'animal.dilophosaurus', 'animal.apex',
  'animal.gallimimus', 'animal.stegosaurus', 'animal.triceratops', 'animal.diplodocus'] as const) {
  it('plants the foot while shadowing and settles without dropping the display on ' + name, () => {
    const a = make(name)
    const limbs: InstancedMesh[] = []
    a.root.traverse(n => { if (n instanceof InstancedMesh) limbs.push(n) })
    const feet = limbs[2]!
    const head = (a.root.getObjectByName('head') ?? a.root.getObjectByName('skull')) as Mesh
    function sample(z: number, lift: number, t: number) {
      a.root.position.z = z
      poseShadow(a, t, z, lift)
      a.root.updateMatrixWorld(true)
      const matrix = new Matrix4()
      feet.getMatrixAt(0, matrix)
      return new Vector3().setFromMatrixPosition(matrix.premultiply(feet.matrixWorld))
    }
    const planted = sample(0.04, 1, 1.1)
    expect(sample(0.18, 1, 1.2).distanceTo(planted)).toBeLessThan(1e-5)
    expect(sample(0.18, 0, 1.4).distanceTo(planted)).toBeLessThan(1e-5)
    const watching = eye(head)
    a.setPose('warn', 1.4)
    expect(eye(head)).toEqual(watching)
    a.dispose()
  })
}
