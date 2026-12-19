import { Box3, InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { shadowPass } from './index.ts'
import { mammothDisplay, steppeFence, steppeHerd, steppePieces } from './mammoth.ts'
import { gateSign, readGate, signName } from './signs.ts'
import { mammothSeal } from './ui/landing.ts'
import { mammothIcon } from './ui/mammoth.ts'
import { icons } from './ui/icons.ts'

const make = (asset: AssetName, variant: number, night = false) =>
  getAsset(asset, assetSpec(asset).size, variant, night ? 'breach' : 'builder')

function cost(root: Object3D) {
  let faces = 0, calls = 0
  root.traverseVisible(o => {
    if (!(o instanceof Mesh)) return
    faces += o.geometry.getAttribute('position').count / 3 * (o instanceof InstancedMesh ? o.count : 1)
    calls++
  })
  const shadow = shadowPass([root])
  const stencil = shadow.mesh.geometry.getAttribute('position').count / 3
  shadow.dispose()
  return { faces, calls, stencil }
}

for (const variant of [0, 1, 81, 82]) {
  it('keeps the feet down and the trunk clear through all three cycles, variant ' + variant, () => {
    const animal = make('animal.mammoth', variant)
    const { root } = animal
    const far = variant >= 81
    const draw = cost(root)
    const size = new Box3().setFromObject(root, true).getSize(new Vector3())
    if (process.env.LOOK_COSTS) console.log(variant, draw, size)
    expect(draw.calls).toBe(far ? 1 : 7)
    expect(draw.faces).toBeLessThanOrEqual(far ? 900 : 2500)
    expect(draw.stencil).toBeLessThanOrEqual(far ? 128 : 1400)
    expect(size.y).toBeCloseTo(variant === 1 || variant === 82 ? 2.15 : 3.65, 1)
    for (const clip of animal.clips) {
      const sample = (t: number) => {
        animal.setPose(clip, t * animal.clipLength(clip))
        const bounds = new Box3().setFromObject(root, true)
        expect(bounds.min.y, clip + ' at ' + t).toBeCloseTo(0, 3)
        return bounds.max.toArray()
      }
      const first = sample(0)
      const poses = new Set<string>()
      for (let i = 1; i < 48; i++) poses.add(sample(i / 48).map(x => x.toFixed(4)).join(','))
      expect(poses.size).toBeGreaterThan(12)
      sample(1).forEach((v, i) => expect(v).toBeCloseTo(first[i]!, 4))
      expect(sample(0)).toEqual(first)
    }
    const blank = make('animal.mammoth', variant, true)
    expect(cost(blank.root)).toEqual({ faces: 0, calls: 0, stencil: 0 })
    animal.dispose()
    blank.dispose()
  })
}

it('holds the planted rear foot fixed during contact', () => {
  const animal = make('animal.mammoth', 0)
  const feet = animal.root.getObjectByName('feet') as InstancedMesh
  function foot(cycle: number) {
    animal.root.position.z = cycle * 1.12 / 0.66
    animal.setPose('walk', animal.clipLength('walk') * cycle)
    animal.root.updateMatrixWorld(true)
    const m = new Matrix4()
    feet.getMatrixAt(0, m)
    return new Vector3().setFromMatrixPosition(m.premultiply(feet.matrixWorld))
  }
  expect(foot(0.05).distanceTo(foot(0.59))).toBeLessThan(1e-5)
  animal.dispose()
})

it('tiles the seven offset stakes or any full 9 × 3–9 survey without spilling over the fence', () => {
  const costs = Array.from({ length: 12 }, (_, variant) => {
    const a = make('ground.steppe', variant)
    const box = new Box3().setFromObject(a.root, true)
    expect(box.min.toArray()).toEqual([-36, 0, -36])
    expect(box.max.x).toBe(36)
    expect(box.max.z).toBe(36)
    expect(box.max.y).toBeLessThanOrEqual(12)
    const draw = cost(a.root)
    expect(draw.calls).toBe(1)
    const blank = make('ground.steppe', variant, true)
    expect(cost(blank.root).calls).toBe(0)
    blank.dispose()
    a.dispose()
    return draw
  })
  if (process.env.LOOK_COSTS) console.log('steppe', costs)
  for (let h = 3; h <= 9; h++) {
    const plots = [], edges = []
    let j = 0
    for (; j + 3 <= h; j += 3)
      for (let i = 0; i < 9; i += 3) plots.push({ x: i * 24 + 36, z: j * 24 + 36 })
    for (; j < h; j++) for (let i = 0; i < 9; i++) edges.push({ x: i * 24 + 12, z: j * 24 + 12 })
    const pieces = steppePieces(plots, 15, edges)
    expect(pieces.filter(p => p.variant === 8)).toHaveLength(1)
    expect(pieces.reduce((sum, p) => sum + (p.scale * 3) ** 2, 0)).toBe(9 * h)
    expect(pieces.reduce((sum, p) => sum + costs[p.variant!]!.faces, 0)).toBeLessThanOrEqual(8967)
    expect(pieces.reduce((sum, p) => sum + costs[p.variant!]!.stencil, 0)).toBeLessThanOrEqual(324)
  }
  for (const calf of [false, true]) {
    expect(mammothDisplay(134, calf).variant).toBe(Number(calf))
    expect(mammothDisplay(135, calf).variant).toBe(81 + Number(calf))
    expect(mammothDisplay(273, calf, 10).scale * (calf ? 2.3 : 3.7)).toBeLessThanOrEqual(9.35)
  }
})

it('keeps the new profile on its own day board and off the hand', () => {
  expect(Object.values(icons)).not.toContain(mammothIcon)
  expect(Buffer.byteLength(mammothIcon)).toBeLessThan(2048)
  expect(mammothIcon).toContain('class="ic"')
  expect(mammothSeal).toContain('viewBox="0 0 80 80"')
  for (const svg of [mammothIcon, mammothSeal]) expect(svg).not.toMatch(/<(text|image|use|style)|\bid=|href|url\(|font/i)
  for (const name of ['Sorrel', '88888888', '????????', 'Windflower'])
    for (const stars of [0, 1, 2, 3] as const)
      for (const pennant of [true, false]) {
        const v = gateSign('mammoth', name, stars, pennant)
        expect(Number.isSafeInteger(v)).toBe(true)
        expect(readGate(v)).toEqual({ animal: 'mammoth', name: signName(name), stars, pennant })
        const board = make('prop.sign.gate', v)
        board.setPose('earn', 0.14)
        const drawn = cost(board.root)
        expect(drawn.faces).toBeLessThanOrEqual(478)
        expect(drawn.stencil).toBe(0)
        expect(drawn.calls).toBeLessThanOrEqual(2)
        const blank = make('prop.sign.gate', v, true)
        expect(cost(blank.root).calls).toBe(0)
        blank.dispose()
        board.dispose()
      }
})

it('follows the cell perimeter including partial joins, inside corners and a hole', () => {
  // Test each prefix too. In the first survey four overlapping side
  // projections leave an enclosed 1 × 1 pocket in the centre.
  for (const corners of [
    [[0, 0], [3, 1], [2, 4], [-1, 3], [5, 5], [8, 7], [11, 7]],
    [[0, 0], [3, 0], [6, 0], [6, 3], [6, 6], [3, 6], [0, 6]],
  ] as const) {
    for (let n = 1; n <= corners.length; n++) {
      const plots = corners.slice(0, n).map(([i, j]) => ({ x: i * 24 + 36, z: j * 24 + 36 }))
      const tiles = steppePieces(plots, 7)
      expect(tiles).toHaveLength(n)
      expect(tiles.filter(t => t.variant === 8 || t.variant === 11)).toHaveLength(1)
      const cells = new Set<string>()
      for (const p of plots) for (const dx of [-24, 0, 24]) for (const dz of [-24, 0, 24])
        cells.add([p.x + dx, p.z + dz].join())
      expect(cells.size).toBe(9 * n)
      const gates = [{ x: 12, z: 0 }, { x: 0, z: 36 }]
      const bays = new Set<string>()
      for (const c of cells) {
        const [x, z] = c.split(',').map(Number) as [number, number]
        for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
          if (cells.has([x + dx * 24, z + dz * 24].join())) continue
          for (const d of [-8, 0, 8]) bays.add([x + dx * 12 + dz * d, z + dz * 12 + dx * d].join())
        }
      }
      for (const g of gates) expect(bays.delete([g.x, g.z].join())).toBe(true)
      for (const height of [12, 273]) {
        const rails = steppeFence(plots, 7, height, gates)
        const actual = rails.flatMap(r => Array.from({ length: r.length! / 8 }, (_, i) => {
          const d = 8 * i + 4 - r.length! / 2
          return [Math.round(r.at.x + d * Math.cos(r.facing)), Math.round(r.at.z - d * Math.sin(r.facing))].join()
        }))
        expect(actual).toHaveLength(bays.size)
        expect(new Set(actual)).toEqual(bays)
        expect(rails.every(r => r.variant === (height === 273 ? 81 : 0))).toBe(true)
        const herd = steppeHerd(plots, 7, height)
        expect(herd).toHaveLength(n)
        expect(new Set(herd.map(a => a.key)).size).toBe(n)
        expect(herd.filter(a => a.variant === (height === 273 ? 82 : 1))).toHaveLength(n > 1 ? 1 : 0)
        for (const a of herd) {
          const reach = a.scale * (a.variant === 1 || a.variant === 82 ? 2.3 : 3.7)
          expect(plots.some(p => Math.max(Math.abs(a.at.x - p.x), Math.abs(a.at.z - p.z)) + reach < 36)).toBe(true)
        }
      }
      expect(() => steppeFence(plots, 7, 12, [plots[0]!])).toThrow(RangeError)
    }
  }
})
