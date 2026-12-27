import { describe, expect, it } from 'vitest'
import { Box3, Matrix4, InstancedMesh, Mesh, Object3D, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { shadowPass, lookStock } from './index.ts'
import { batchPack } from './index.ts'

function cost(root: Object3D) {
  let triangles = 0,
    draws = 0
  root.traverseVisible((o) => {
    if (o instanceof Mesh) {
      draws++
      triangles +=
        (o.geometry.getAttribute('position').count * (o instanceof InstancedMesh ? o.count : 1)) / 3
    }
  })
  return { triangles, draws }
}

const budgets = [
  ['animal.velociraptor', 2350, 7, 1100],
  ['animal.dilophosaurus', 2350, 7, 1100],
  ['animal.compy', 400, 7, 270],
  ['person.detail', 1360, 8, 80],
  ['person.keeper', 1200, 7, 70],
] as const
it('whoever lies dead by night wears a jacket, and nothing a keeper wears by day (R413)', () => {
  const paints = (look: 'builder' | 'breach', variant: number): Set<string> => {
    const a = getAsset('person.keeper', assetSpec('person.keeper').size, variant, look), seen = new Set<string>()
    a.root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const paint = o.geometry.getAttribute('paint')
      for (let i = 0; i < paint.count; i++) seen.add('#' + [paint.getX(i), paint.getY(i), paint.getZ(i)].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join(''))
    })
    a.dispose()
    return seen
  }
  const shirt = '#ffb928', leather = '#5f4331'
  expect(paints('builder', 0)).toContain(shirt)
  for (const variant of [0, 1]) {
    expect(paints('breach', variant)).toContain(leather)
    expect(paints('breach', variant)).not.toContain(shirt)
  }
})

for (const look of ['builder', 'breach'] as const)
  describe(look + ' pack', () => {
    const make = (name: AssetName, i = 0) => getAsset(name, assetSpec(name).size, i, look)
    for (const [name, max, draws, stencil] of budgets)
      it(name + ' fits the contract and opaque and stencil budgets', () => {
        for (let i = 0; i < (name === 'person.detail' ? 6 : 1); i++) {
          const a = make(name, i)
          const bounds = new Box3().setFromObject(a.root, true)
          const size = bounds.getSize(new Vector3()).toArray()
          const opaque = cost(a.root)
          const shadow = look === 'builder' ? shadowPass([a.root]) : undefined
          expect(opaque.draws).toBe(draws)
          expect(opaque.triangles).toBeLessThanOrEqual(max)
          if (shadow) {
            expect(cost(shadow.mesh).triangles).toBeLessThanOrEqual(stencil)
            shadow.dispose()
          }
          size.forEach((v, j) => expect(v).toBeLessThanOrEqual(assetSpec(name).size[j]! + 0.005))
          a.root.traverse((o) => {
            if (o instanceof Mesh) expect(o.material).toBe(lookStock(look).stock)
          })
          a.dispose()
        }
      })
    it('draws twenty compys with independent leg poses in seven calls', () => {
      const pack = Array.from({ length: 20 }, () => make('animal.compy'))
      const batch = batchPack(pack)
      pack.forEach((animal, i) => {
        animal.setPose(i % 2 ? 'walk' : 'eat', i * 0.113)
        animal.root.position.set(i - 10, 0, 1)
        animal.root.rotation.y = i * 0.27
      })
      batch.update()
      expect(cost(batch.root)).toEqual({ draws: 7, triangles: 20 * cost(pack[0]!.root).triangles })
      expect(batch.root.children.map((m) => (m as InstancedMesh).count)).toEqual([20, 20, 20, 20, 40, 40, 40])
      const whole = new Box3()
      for (const animal of pack) whole.expandByObject(animal.root)
      const actual = new Box3().setFromObject(batch.root)
      expect(actual.max.distanceTo(whole.max)).toBeLessThan(0.05)
      expect(actual.min.distanceTo(whole.min)).toBeLessThan(0.05)
      batch.dispose()
      for (const a of pack) a.dispose()
    })
  })

// Box3 rounds an InstancedMesh out to rotated boxes. Inspect the actual
// vertices to distinguish a planted boot from a corner of its bounds.
function lowest(root: Object3D) {
  root.updateMatrixWorld(true)
  let y = Infinity
  const m = new Matrix4(),
    v = new Vector3()
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const p = o.geometry.getAttribute('position')
    const count = o instanceof InstancedMesh ? o.count : 1
    for (let i = 0; i < count; i++) {
      if (o instanceof InstancedMesh) {
        o.getMatrixAt(i, m)
        m.premultiply(o.matrixWorld)
      } else m.copy(o.matrixWorld)
      for (let j = 0; j < p.count; j++) y = Math.min(y, v.fromBufferAttribute(p, j).applyMatrix4(m).y)
    }
  })
  return y
}

for (const [name] of budgets)
  describe(name + ' movement', () => {
    const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
    it('poses every clip and respects the floor during contact, flight and collapse', () => {
      const a = make()
      function sample(clip: string, u: number) {
        a.setPose(clip, a.clipLength(clip) * u)
        const y = lowest(a.root)
        expect(y, clip).toBeGreaterThan(-0.018)
        if (clip === 'leap' && u === 0.5) expect(y).toBeGreaterThan(0.16)
        if (!['leap', 'run', 'death'].includes(clip)) expect(y, clip).toBeLessThan(0.036)
        const joints: number[] = []
        a.root.traverse((o) => {
          joints.push(...o.matrixWorld.elements)
          if (o instanceof InstancedMesh) joints.push(...o.instanceMatrix.array)
        })
        return joints
      }
      for (const clip of a.clips) {
        const pose = sample(clip, 0)
        expect(sample(clip, 0.29), clip).not.toEqual(pose)
        for (let i = 1; i <= 8; i++) sample(clip, i / 8)
      }
      if (name.startsWith('animal.')) {
        // firstPersonView counts the windup down, then starts the flight
        // at 10 / 16 seconds. Both clips must meet at the same crouch.
        expect(a.clipLength('attack')).toBe(0.8)
        expect(a.clipLength('leap')).toBe(0.625)
        const load = sample('attack', 0),
          launch = sample('leap', 1)
        expect(Math.max(...launch.map((v, i) => Math.abs(v - load[i]!)))).toBeLessThan(0.00001)
        sample('death', 0)
      } else {
        const atRest = sample('death', 1)
        expect(sample('death', 60)).toEqual(atRest)
      }
      expect(Math.abs(lowest(a.root))).toBeLessThan(0.015)
      expect(new Box3().setFromObject(a.root, true).max.y).toBeLessThan(assetSpec(name).size[1] * 0.56)
      a.dispose()
    })
    if (name.startsWith('animal.'))
      it('plants the front foot at the game stalk speed', () => {
        const a = make()
        const legs: InstancedMesh[] = []
        a.root.traverse((o) => {
          if (o instanceof InstancedMesh) legs.push(o)
        })
        function ankle(phase: number) {
          const t = phase * a.clipLength('walk')
          a.setPose('walk', t)
          a.root.position.z = t * (name === 'animal.velociraptor' ? 7 : 6)
          a.root.updateMatrixWorld(true)
          const matrix = new Matrix4(),
            feet = legs[2]!
          feet.getMatrixAt(0, matrix)
          return new Vector3().setFromMatrixPosition(matrix.premultiply(feet.matrixWorld))
        }
        expect(ankle(0.02).distanceTo(ankle(0.18))).toBeLessThan(0.001)
        a.dispose()
      })
  })
