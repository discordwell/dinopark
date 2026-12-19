import { expect, it } from 'vitest'
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { bounds } from './measure.ts'

const herd = ['animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus', 'animal.apex'] as const
const pack = ['animal.velociraptor', 'animal.dilophosaurus'] as const
for (const name of [...herd, ...pack]) {
  const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
  it(name + ' keeps its mark, plants the toes and closes each cycle, even on a seek', () => {
    const a = make()
    const head = a.root.getObjectByName('head') ?? a.root.getObjectByName('skull')!
    const sample = (clip: string, seconds: number) => {
      a.setPose(clip, seconds)
      a.root.updateMatrixWorld(true)
      const frame: number[] = []
      a.root.traverse(o => {
        frame.push(...o.matrixWorld.elements)
        if (o instanceof InstancedMesh) frame.push(...o.instanceMatrix.array)
        if (o instanceof Mesh) frame.push(...o.geometry.getAttribute('position').array)
      })
      return frame
    }
    for (const clip of a.clips.includes('watch') ? ['watch', 'limp', 'limpRun'] : ['flinch', 'limp']) {
      const duration = a.clipLength(clip)
      expect(duration).toBeGreaterThan(0)
      const start = sample(clip, 0)
      const y = head.getWorldPosition(new Vector3()).y
      sample('warn', .67)
      const end = sample(clip, duration)
      expect(Math.max(...end.map((v, i) => Math.abs(v - start[i]!))), clip).toBeLessThan(1e-5)
      if (clip === 'flinch') {
        a.setPose(clip, .08)
        expect(head.getWorldPosition(new Vector3()).y).toBeGreaterThan(y + .42)
      }
      let low = Infinity, high = -Infinity
      for (let i = 0; i < 64; i++) {
        a.setPose(clip, duration * i / 64)
        const box = bounds(a.root)
        low = Math.min(low, box.min.y)
        high = Math.max(high, box.min.y)
        expect(a.root.matrix.equals(new Matrix4())).toBe(true)
      }
      expect(low, clip).toBeGreaterThan(-.018)
      expect(high, clip).toBeLessThan(.036)
    }
    a.dispose()
  })
}

it('keeps the planted foot still at retreat speed, including the longer support on +X', () => {
  for (const name of [...herd, ...pack]) {
    const a = getAsset(name, assetSpec(name).size, 0, 'breach')
    const parts: InstancedMesh[] = []
    a.root.traverse(o => { if (o instanceof InstancedMesh) parts.push(o) })
    const feet = parts[2]!
    const m = new Matrix4()
    for (const clip of ['limp', 'limpRun']) {
      if (!a.clips.includes(clip)) continue
      const run = clip === 'limpRun'
      const speed = run ? name === 'animal.velociraptor' ? 5.25 : 4.5 : 1.5
      const at = (i: number, u: number) => {
        const t = u * a.clipLength(clip)
        a.root.position.z = t * speed
        a.setPose(clip, t)
        a.root.updateMatrixWorld(true)
        feet.getMatrixAt(i, m)
        return new Vector3().setFromMatrixPosition(m.premultiply(feet.matrixWorld))
      }
      expect(at(0, .03).distanceTo(at(0, .26)), name + clip).toBeLessThan(.001)
      expect(at(1, .37).distanceTo(at(1, .85)), name + clip).toBeLessThan(.001)
      expect(at(0, .66).y - at(0, .17).y).toBeGreaterThan(.22)
    }
    a.dispose()
  }
})
