import { describe, expect, it } from 'vitest'
import { BufferAttribute, InstancedMesh, Matrix4, Vector3 } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, lookStock, shadowPass } from './index.ts'
import { Cut } from './ink.ts'

describe('the moving shadow pass', () => {
  // Round five wrote the pass's arithmetic out by hand for the crowd's frame cost: it must stay what three.js gives, to the bit.
  it('places every caster vertex and bounds the pass as Vector3.applyMatrix4 and computeBoundingSphere would', () => {
    const copies = Array.from({ length: 24 }, (_, i) => ({ key: 'person.guest', asset: getAsset('person.guest', assetSpec('person.guest').size, i % 4, 'builder') }))
    const crowd = batchCopies(copies)
    const pass = shadowPass([crowd.root])
    copies.forEach(({ asset }, i) => {
      asset.root.position.set(i * 1.7 - 9, 0, -i * 0.9)
      asset.root.rotation.set(0, i * 0.61, 0)
      asset.setPose('walk', 0.5 + i / 30)
    })
    crowd.update()
    pass.update()
    const drawn = pass.mesh.geometry
    const reference = drawn.clone()
    const at = reference.getAttribute('position') as BufferAttribute
    const p = new Vector3(), m = new Matrix4()
    let next = 0
    for (const mesh of crowd.root.children as InstancedMesh[]) {
      const casts: number = mesh.geometry.userData.casts ?? 0
      const from = mesh.geometry.userData.silhouette ?? mesh.geometry.getAttribute('position')
      for (let i = 0; casts > 0 && i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        m.premultiply(mesh.matrixWorld)
        for (let j = 0; j < casts; j++) {
          p.fromBufferAttribute(from, j).applyMatrix4(m)
          at.setXYZ(next++, p.x, p.y, p.z)
        }
      }
    }
    expect(next).toBeGreaterThan(0)
    expect(next).toBe(at.count)
    reference.computeBoundingSphere()
    const bytes = (g: typeof drawn) => Buffer.from((g.getAttribute('position').array as Float32Array).buffer)
    expect(bytes(drawn).equals(bytes(reference))).toBe(true)
    expect(drawn.boundingSphere!.center).toEqual(reference.boundingSphere!.center)
    expect(drawn.boundingSphere!.radius).toBe(reference.boundingSphere!.radius + 16)
    pass.dispose()
    crowd.dispose()
    copies.forEach(({ asset }) => asset.dispose())
  })
})

// Two posts drawn into one cut cast one shadow, at the corner of the park (a gondola's stations; a taxi stand's cars).
it('casts a shape given for a shadow where the piece it stands for is drawn, and every one of them', () => {
  const m = new Cut(lookStock('builder'))
  const post = (): void => m.shadowShape((p) => p.box('#123849', 0, 5, 0, 2, 10, 2))
  m.at([100, 0, 40], 0, post)
  m.at([20, 0, 60], Math.PI / 2, post)
  const shape = m.finish().geometry.userData.silhouette as BufferAttribute
  const xs = Array.from({ length: shape.count }, (_, i) => shape.getX(i))
  expect(Math.max(...xs)).toBeCloseTo(101)
  expect(Math.min(...xs)).toBeCloseTo(19)
})
