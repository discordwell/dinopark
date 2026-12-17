import { describe, expect, it } from 'vitest'
import { InstancedMesh, Matrix4, Mesh, Object3D, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { shadowPass, lookStock } from './index.ts'
import { batchPack } from './index.ts'

const names = ['animal.triceratops', 'animal.stegosaurus', 'animal.gallimimus', 'animal.diplodocus'] as const
function cost(root: Object3D) {
  let triangles = 0,
    draws = 0
  root.traverseVisible((n) => {
    if (!(n instanceof Mesh)) return
    triangles += (n.geometry.attributes.position.count / 3) * (n instanceof InstancedMesh ? n.count : 1)
    draws++
  })
  return { triangles, draws }
}

// A rotated instanced bounding box overestimates toe depth. Use actual
// vertices, including both sides of each limb and the deforming neck.
function clearance(root: Object3D) {
  const matrix = new Matrix4(),
    v = new Vector3()
  let low = Infinity
  root.traverse((n) => {
    if (!(n instanceof Mesh)) return
    const pos = n.geometry.getAttribute('position')
    for (let i = 0; i < (n instanceof InstancedMesh ? n.count : 1); i++) {
      if (n instanceof InstancedMesh) {
        n.getMatrixAt(i, matrix)
        matrix.premultiply(n.matrixWorld)
      } else matrix.copy(n.matrixWorld)
      for (let j = 0; j < pos.count; j++)
        low = Math.min(low, v.fromBufferAttribute(pos, j).applyMatrix4(matrix).y)
    }
  })
  return low
}

for (const look of ['builder', 'breach'] as const) {
  describe(look, () => {
    const make = (name: AssetName) => getAsset(name, assetSpec(name).size, 0, look)
    for (const name of names) {
      it('budgets ' + name, () => {
        const a = make(name)
        const { triangles, draws } = cost(a.root)
        const pass = look === 'builder' ? shadowPass([a.root]) : undefined
        const extra = pass ? cost(pass.mesh).triangles : 0
        expect(triangles).toBeLessThanOrEqual(name === 'animal.gallimimus' ? 900 : 2500)
        expect(draws).toBe(7)
        expect(extra).toBeLessThanOrEqual(name === 'animal.gallimimus' ? 400 : 1400)
        a.root.traverse((o) => {
          if (o instanceof Mesh) expect(o.material).toBe(lookStock(look).stock)
        })
        pass?.dispose()
        a.dispose()
      })
      it('grounds and articulates every pose of ' + name, () => {
        const a = make(name)
        const head = a.root.getObjectByName('head')!,
          tail = a.root.getObjectByName('tail')!
        const signatures = new Set<string>()
        for (const clip of a.clips) {
          const poses = new Set<string>()
          for (let i = 0; i <= 24; i++) {
            a.setPose(clip, (a.clipLength(clip) * i) / 24)
            a.root.updateMatrixWorld(true)
            const bottom = clearance(a.root)
            expect(bottom, clip + ' ' + i).toBeGreaterThan(-0.008)
            expect(bottom, clip + ' ' + i).toBeLessThan(0.075)
            const sample = [...head.matrixWorld.elements, ...tail.matrixWorld.elements]
              .map((x) => x.toFixed(4))
              .join(',')
            poses.add(sample)
            if (i === 9) signatures.add(sample)
          }
          expect(poses.size, clip).toBeGreaterThan(7)
        }
        expect(signatures.size).toBe(a.clips.length)
        a.dispose()
      })
      it('plants a foot in world space on ' + name, () => {
        const a = make(name)
        const feet = a.root.getObjectByName('feet') as InstancedMesh
        const matrix = new Matrix4()
        for (const clip of ['walk', 'run', 'charge']) {
          if (!a.clips.includes(clip)) continue
          const speed =
            clip === 'walk'
              ? look === 'breach'
                ? 1.5
                : 2.2
              : name === 'animal.stegosaurus'
                ? 3.5
                : name === 'animal.diplodocus'
                  ? 4.3
                  : 8
          function foot(fraction: number) {
            const t = a.clipLength(clip) * fraction
            a.root.position.z = t * speed
            a.setPose(clip, clip === 'charge' ? a.clipLength(clip) - t : t)
            a.root.updateMatrixWorld(true)
            feet.getMatrixAt(0, matrix)
            return new Vector3().setFromMatrixPosition(matrix.premultiply(feet.matrixWorld))
          }
          expect(foot(0.03).distanceTo(foot(0.3))).toBeLessThan(1e-5)
        }
        a.dispose()
      })
    }
    it('draws eight independent runners in seven calls, including all sixteen feet', () => {
      const birds = Array.from({ length: 8 }, () => make('animal.gallimimus'))
      const group = batchPack(birds)
      birds.forEach((b, i) => {
        b.root.position.x = i * 1.58
        b.root.rotation.y = i * 0.27
        b.setPose('run', i * 0.117)
      })
      group.update()
      expect(cost(group.root)).toEqual({ triangles: cost(birds[0]!.root).triangles * 8, draws: 7 })
      const feet = birds[7]!.root.getObjectByName('feet') as InstancedMesh
      const merged = group.root.getObjectByName('feet') as InstancedMesh
      expect(merged.count).toBe(16)
      const expected = new Matrix4(),
        actual = new Matrix4()
      feet.getMatrixAt(1, expected)
      merged.getMatrixAt(15, actual)
      expected
        .premultiply(feet.matrixWorld)
        .elements.forEach((v, i) => expect(actual.elements[i]).toBeCloseTo(v, 5))
      group.dispose()
      birds.forEach((b) => b.dispose())
    })
  })
}

it('brings the muzzle to the raised hand over the viewing rail', () => {
  const a = getAsset('animal.diplodocus', assetSpec('animal.diplodocus').size)
  a.root.position.set(-13.44, 0.025, -0.632)
  a.root.rotation.y = -Math.PI / 2
  const head = a.root.getObjectByName('head') as Mesh
  const skin = head.geometry.getAttribute('position')
  const v = new Vector3()
  // The platform eave starts at x -24.85 and hangs 7.24 m above the ground.
  let clearance = Infinity
  for (let j = 0; j < 104; j++) {
    a.setPose('eat', j / 20)
    a.root.updateMatrixWorld(true)
    for (let i = 0; i < skin.count; i++) {
      v.fromBufferAttribute(skin, i).applyMatrix4(head.matrixWorld)
      clearance = Math.min(clearance, Math.max(v.x + 24.85, 7.24 - v.y))
    }
  }
  expect(clearance).toBeGreaterThan(0.1)
  a.setPose('eat', 2.6)
  const mouth = a.root.getObjectByName('head')!.localToWorld(new Vector3(0, -0.26, 1.32))
  const guest = getAsset('person.guest', assetSpec('person.guest').size)
  guest.root.position.set(-25.33, 4.77, 0)
  guest.root.rotation.y = Math.PI / 2
  guest.setPose('wave', 2.6)
  const hands = guest.root
    .getObjectsByProperty('name', 'arm')
    .map((n) => n.localToWorld(new Vector3(0, -0.53, 0)))
  expect(mouth.x).toBeLessThan(-24)
  expect(Math.min(...hands.map((p) => p.distanceTo(mouth)))).toBeLessThan(0.05)
  a.dispose()
  guest.dispose()
})

it('sweeps the spikes towards the player as the swing timer expires', () => {
  const a = getAsset('animal.stegosaurus', assetSpec('animal.stegosaurus').size, 0, 'breach')
  const spikes = () => a.root.getObjectByName('tail')!.localToWorld(new Vector3(0, -0.25, -2.77))
  a.setPose('attack', 0.6)
  expect(spikes().z).toBeLessThan(-3)
  a.setPose('attack', 0)
  expect(spikes().z).toBeGreaterThan(2)
  a.dispose()
})
