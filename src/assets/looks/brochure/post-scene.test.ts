import { expect, it, vi } from 'vitest'
import { Box3, Group, InstancedMesh, Matrix4, Mesh, Object3D, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { bounds } from './measure.ts'
import { mapShelter, pencilBearing, pencilMargin, pencilPlace, tile } from './index.ts'
import { gateOf, islandNight } from './island-night/index.ts'
import { stageSave, saveBeats, saveClearance, type SaveClip, type SaveHunter } from './save.ts'

const make = (name: AssetName, i = 0) => getAsset(name, assetSpec(name).size, i, 'breach')
function pose(...roots: Object3D[]) {
  const values: number[] = []
  for (const root of roots) {
    root.updateMatrixWorld()
    root.traverse(node => {
      values.push(...node.matrixWorld.elements, Number(node.visible))
      if (node instanceof InstancedMesh) values.push(...node.instanceMatrix.array)
    })
  }
  return values.map(v => Math.round(v * 1e9) || 0)
}

const clearance: Record<SaveHunter, Partial<Record<SaveClip, readonly number[]>>> = saveClearance
for (const hunter of Object.keys(clearance) as SaveHunter[]) {
  for (const clip of Object.keys(clearance[hunter]) as SaveClip[]) {
    const loop = clip.replace('save', 'struggle')
    it(hunter + ' ' + loop + ' keeps both marks and the bite, including on early release', () => {
      const animal = make(hunter), man = make('person.detail', 12)
      const { meet } = saveBeats[clip]
      const big = hunter === 'animal.apex'
      const pair = [man, animal]
      const roots = pair.map(a => a.root)
      const neck = man.root.getObjectByName('head')!, skull = animal.root.getObjectByName('skull')!
      const at = (t: number) => stageSave(man, animal, hunter, clip, new Vector3(), 0, meet + t)
      at(0)
      const first = pose(...roots)
      const marks = poseRoots()
      function poseRoots() { return roots.flatMap(r => r.matrix.toArray()) }
      const box = new Box3()
      let gap = 0, low = Infinity, high = -Infinity
      for (let i = 0; i <= 36; i++) {
        for (const a of pair) {
          expect(a.clipLength(loop)).toBe(1.2)
          a.setPose(loop, i / 30)
          box.union(bounds(a.root))
        }
        expect(poseRoots()).toEqual(marks)
        if (!i || i === 36) expect(pose(...roots)).toEqual(first)
        const collar = neck.localToWorld(new Vector3(0, -.13, 0))
        const teeth = skull.localToWorld(big ? new Vector3(0, -.55, 2) : new Vector3(0, -.14, .36))
        gap = Math.max(gap, collar.distanceTo(teeth))
        low = Math.min(low, collar.y)
        high = Math.max(high, collar.y)
        if (i === 10) {
          const phase = pose(...roots)
          for (const r of roots) r.userData.struggleSeconds = i / 30
          at(0)
          expect(pose(...roots)).toEqual(phase)
          at(.16)
          const out = pose(...roots)
          for (const r of roots) delete r.userData.struggleSeconds
          at(.16)
          expect(pose(...roots)).toEqual(out)
          at(0)
        }
      }
      expect(gap).toBeLessThan(big ? .47 : .32)
      expect(high - low).toBeGreaterThan(.2)
      const [left, right, ahead, behind] = clearance[hunter][clip]!
      expect(box.min.y).toBeGreaterThan(-.01)
      expect(box.max.y).toBeLessThan(big ? 6.4 : hunter === 'animal.velociraptor' ? 2.1 : 3)
      expect(-box.min.x).toBeLessThan(left!)
      expect(box.max.x).toBeLessThan(right!)
      expect(-box.min.z).toBeLessThan(ahead!)
      expect(box.max.z).toBeLessThan(behind!)
      for (const a of pair) a.dispose()
    })
  }
}

it('brings both bare hands into the exact first frame under the counter', () => {
  const hands = make('fp.hands', 4)
  new Group().add(hands.root)
  expect(hands.clipLength('approach')).toBe(2)
  hands.setPose('takePistol', 0)
  const end = pose(hands.root)
  hands.setPose('approach', .12)
  const left = pose(hands.root)
  hands.setPose('approach', .59)
  expect(pose(hands.root)).not.toEqual(left)
  hands.setPose('approach', 2)
  expect(pose(hands.root)).toEqual(end)
  hands.dispose()
})

it('takes the sockets off the panel, door and distant board in both shelter poses', () => {
  for (const variant of [mapShelter, 0]) {
    const shelter = make('building.strongpoint', variant)
    for (const clip of ['open', 'closed']) {
      shelter.setPose(clip, 0)
      const boards: number[] = []
      let sockets = 0
      shelter.root.traverseVisible(o => {
        if (!(o instanceof Mesh)) return
        const paint = o.geometry.getAttribute('paint'), uv = o.geometry.getAttribute('uv')
        for (let i = 0; i < paint.count; i++) {
          const kind = paint.getW(i)
          if (kind === tile.socket) sockets++
          if (kind === tile.wayOut || (kind === tile.frontage && uv.getX(i) < -1))
            boards.push(Math.round(paint.getX(i) * 255))
        }
      })
      // Look round thirty-one, step 5 (way's hand: the shelter's helicopter sign under the map's night): the map shelter has no board.
      expect(boards.filter((_, i) => i % 6 === 0)).toEqual(variant === mapShelter ? [] : clip === 'closed' ? [2, 0, 2] : [2, 2])
      expect(sockets).toBe(variant === mapShelter ? 0 : 36)
    }
    shelter.dispose()
  }
})

it('aligns both hinges and the missing span with each bay while keeping the platform in bounds', () => {
  const matrix = new Matrix4()
  for (const species of ['velociraptor', 'triceratops', 'diplodocus'] as const) {
    const h = gateOf(species)[2]
    for (let x = 4 - h; x < h; x += 8) {
      expect(gateOf(species, x + 1e-12)).toEqual([x, 0, h])
      const a = islandNight('pen', { species, gate: x })
      const front: number[] = []
      for (const o of a.root.children) if (o instanceof InstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, matrix)
          if (matrix.elements[14] === h) front.push(matrix.elements[12])
        }
      }
      expect(front).toEqual(Array.from({ length: h / 4 }, (_, i) => 4 - h + i * 8).filter(u => u !== x))
      expect(a.root.getObjectByName('left')!.position.x).toBeCloseTo(x - 2.64)
      expect(a.root.getObjectByName('right')!.position.x).toBeCloseTo(x + 2.64)
      const platform = a.root.children.find(o => o.position.z === h + 5)!
      expect(platform.position.x).toBe(x + (x + 26 <= h ? 18 : -18))
      expect(Math.abs(platform.position.x) + 7.95).toBeLessThanOrEqual(h)
      a.dispose()
    }
    for (const wrong of [h, h + 4, NaN]) expect(() => gateOf(species, wrong)).toThrow(RangeError)
  }
})

it('keeps the same bite across the roster when staged on the opposite shoulder', () => {
  const origin = new Vector3(13, .35, 27)
  for (const hunter of Object.keys(clearance) as SaveHunter[]) {
    const animal = make(hunter)
    const big = hunter === 'animal.apex'
    const skull = animal.root.getObjectByName('skull')!
    for (const clip of Object.keys(clearance[hunter]) as SaveClip[]) {
      for (let member = 12; member < 18; member++) {
        const guard = make('person.detail', member)
        const head = guard.root.getObjectByName('head')!
        for (const f of [0, 5, 10, 13, 18, 22, 27, 30, 36]) {
          guard.root.userData.struggleSeconds = animal.root.userData.struggleSeconds = f / 30
          stageSave(guard, animal, hunter, clip, origin, 1.14, saveBeats[clip].meet, true)
          const teeth = skull.localToWorld(big ? new Vector3(0, -.55, 2) : new Vector3(0, -.14, .36))
          const neck = head.localToWorld(new Vector3(0, -.13, 0))
          expect(teeth.distanceTo(neck), [hunter, member, clip, f].join(' ')).toBeLessThan(big ? .47 : .32)
        }
        guard.dispose()
      }
    }
    animal.dispose()
  }
})

// Edited by look (map night round three, the coordinating session's ruling L, R205: "Old pencil loops stayed on the map";
// "I could not tell which part was me or which way the arrow pointed"): your mark is drawn in one pass, no stroke laid
// twice, its circle shaded inside one edge and never smaller than a shape, its fan one solid band.
it('draws your mark once: a shaded circle no smaller than a shape, and one band for the fan', () => {
  const strokes: { points: number[][]; width: number; dashed: boolean; ink: string }[] = []
  const fills: number[][][] = []
  class Path {
    points: number[][] = []
    lineTo(...p: number[]) { this.points.push(p) }
    moveTo(...p: number[]) { this.points.push(p) }
    closePath() {}
  }
  let dashed = false
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, clip() {},
    lineWidth: 0, globalAlpha: 1, strokeStyle: '',
    setLineDash(pattern: number[]) { dashed = pattern.length > 0 },
    stroke(path: Path) { strokes.push({ points: path.points, width: this.lineWidth, dashed, ink: this.strokeStyle }) },
    fill(path: Path) { fills.push(path.points) },
  }
  const c = ctx as unknown as CanvasRenderingContext2D
  vi.stubGlobal('Path2D', Path)
  try {
    const at = (x: number, z: number) => [.16 * x, .08 * z] as const
    const bearing = { x: 0, z: 0, radius: 60, yaw: .05, halfAngle: 90 }
    pencilBearing(c, at, bearing)
    // The band's halo and the band; the circle's shading and its edge: nothing dashed, nothing a second time.
    expect(fills).toHaveLength(1)
    expect(strokes.every(s => !s.dashed)).toBe(true)
    // Map night round four (the coordinating session's ruling Q, R210: blue on the blue river, lost under a ring's cross):
    // the edge laid on a wider paper halo first, as the band is, so it stands off water and lead alike.
    const edges = strokes.filter(s => s.points.length === 65)
    expect(edges.map(e => e.ink)).toEqual(['#fffbed', '#6398e9'])
    expect(edges[0]!.width).toBeGreaterThanOrEqual(edges[1]!.width + 2)
    strokes.length = fills.length = 0
    pencilBearing(c, at, { ...bearing, radius: 3, halfAngle: 8, sure: 1 })
    const [, edge] = strokes.filter(s => s.points.length === 65)
    // A tight circle stays a shape: its half height on the paper no less than the kit's least (3 pixels).
    expect(Math.max(...edge!.points.map(p => Math.abs(p[1]!)))).toBeGreaterThanOrEqual(3 - 1e-9)
    strokes.length = 0
    pencilPlace(c, 0, 0, 'go', 16, 0)
    expect(strokes).toHaveLength(0)
    pencilPlace(c, 0, 0, 'go', 16, .5)
    pencilPlace(c, 0, 0, 'go')
    const half = strokes[1]!.points, full = strokes[3]!.points
    expect(half.length).toBeLessThan(full.length)
    expect(full.slice(0, half.length)).toEqual(half)
    for (const mark of ['circle', 'fan'] as const) expect(pencilMargin(mark)).not.toContain('<text')
  } finally {
    vi.unstubAllGlobals()
  }
})
