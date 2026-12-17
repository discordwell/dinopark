import { Box3, Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { assetLights, getAsset } from '../../registry.ts'
import { arrivalPieces, arrivals, shadowPass, siteGateZ } from './index.ts'

// Count every variant used at the opening, including the skewed sign and the
// parking and tyre marks on opposite sides of the join.
const budgets = [
  ['gate.site', 1800, 110, 1],
  ['ground.forecourt', 650, 0, 1],
  ['ground.drive', 460, 0, 2],
  ['vehicle.shuttle', 950, 12, 1],
  ['vehicle.car', 650, 24, 3],
  ['prop.welcome', 180, 8, 1],
  ['prop.balloons', 250, 8, 2],
] as const

for (const look of ['builder', 'breach'] as const) {
  it(`keeps the ${look} entrance within its footprint on one stock draw without a fixture`, () => {
    for (const [name, triangles, stencil, variants] of budgets) {
      const { size, pivot } = assetSpec(name)
      const [w, h, d] = size
      expect(assetLights(name)).toEqual([])
      for (let i = 0; i < variants; i++) {
        const a = getAsset(name, size, i, look)
        const box = new Box3().setFromObject(a.root, true)
        expect(Math.max(-box.min.x, box.max.x), name).toBeLessThanOrEqual(w / 2 + 0.001)
        expect(Math.max(-box.min.z, box.max.z), name).toBeLessThanOrEqual(d / 2 + 0.001)
        expect(box.max.y - box.min.y, name).toBeLessThanOrEqual(h + 0.001)
        expect(pivot === 'tile' ? box.max.y : box.min.y, name).toBeCloseTo(0, 2)
        const draws: number[] = []
        a.root.traverseVisible(node => {
          if (node instanceof Mesh) draws.push(node.geometry.getAttribute('position').count / 3)
        })
        expect(draws, name).toHaveLength(1)
        expect(draws[0], name).toBeLessThanOrEqual(triangles)
        if (look === 'builder') {
          const pass = shadowPass([a.root])
          expect(pass.mesh.geometry.getAttribute('position').count / 3, name).toBeLessThanOrEqual(stencil)
          pass.dispose()
        }
        a.dispose()
      }
    }
  })

  it(`butts the ${look} road against the turnaround and fits the 22 m opening`, () => {
    const pieces = arrivalPieces(264, 480, look)
    expect(new Set(pieces.map(p => p.key)).size).toBe(pieces.length)
    expect(pieces.every(p => p.scale === 1 && p.clip === null)).toBe(true)
    let edge = 480
    for (const piece of pieces.filter(p => p.asset === 'ground.forecourt' || p.asset === 'ground.drive')) {
      const a = getAsset(piece.asset, assetSpec(piece.asset).size, piece.variant, look)
      a.root.position.copy(piece.at)
      const box = new Box3().setFromObject(a.root, true)
      expect(box.min.z).toBeCloseTo(edge)
      edge = box.max.z
      expect(box.min.x).toBeGreaterThanOrEqual(264 - 24)
      expect(box.max.x).toBeLessThanOrEqual(264 + 24)
      expect(box.max.y).toBeLessThan(0.074)
      a.dispose()
    }
    expect(edge).toBe(480 + 48 + 4 * 240)
    expect(pieces.find(p => p.asset === 'gate.site')).toMatchObject({ at: { x: 264, z: 480 + siteGateZ }, facing: 0 })
  })
}

it('starts on the open shuttle step and feeds all four lanes on a repeatable clock', () => {
  const coach = arrivalPieces(0, 0, 'builder').find(p => p.asset === 'vehicle.shuttle')!
  expect(coach.facing).toBe(Math.PI / 2)
  const party = arrivals(0, 0, 0)
  expect(party[0]!.x).toBeCloseTo(coach.at.x + 4.09)
  expect(party[0]!.z).toBeCloseTo(coach.at.z - 1.4)
  expect(party[0]!.y).toBeCloseTo(0.365)
  const lanes = new Set<number>()
  for (const [i, person] of party.entries()) {
    const atGate = (person.z - siteGateZ) / 1.22
    const sample = arrivals(0, 0, (atGate + 31.28) % 31.28)[i]!
    expect(sample.z).toBeCloseTo(siteGateZ)
    lanes.add(Number(sample.x.toFixed(2)))
  }
  expect([...lanes].sort((a, b) => a - b)).toEqual([-3.36, -1, 1, 3.36])
  expect(arrivals(0, 0, 0)).toEqual(party)
})
