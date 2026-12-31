import { Box3, Mesh, Raycaster, Vector3, type Object3D } from 'three'
import { expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import {
  lanePiece,
  lanePieces,
  penEnds,
  yardPieces,
  lookStock,
  serviceApproaches,
  shadowPass,
  worldLights,
} from './index.ts'

const turns = [0, 1, 2, 3] as const
const centre = { x: 36, z: 36 }
const neighbours = [
  { x: 36, z: 12 },
  { x: 60, z: 36 },
  { x: 36, z: 60 },
  { x: 12, z: 36 },
]
function cost(root: Object3D) {
  let triangles = 0,
    calls = 0
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    calls++
    triangles += o.geometry.getAttribute('position').count / 3
  })
  return { triangles, calls }
}

for (const look of ['builder', 'breach'] as const) {
  const make = (name: AssetName, v = 0) => getAsset(name, assetSpec(name).size, v, look)
  it(look + ' turns both openings together on three square sizes, with a deck looking in', () => {
    for (const span of [72, 96, 120])
      for (const turn of turns) {
        const p = { pen: 103, species: 'stegosaurus' as const, x: 48, z: 72, span }
        const { pieces, front, back } = penEnds(p, turn, look)
        const [guest, deck, keeper] = pieces
        expect(guest).toMatchObject({
          asset: 'gate.pen',
          key: 'pen:103:gate',
          variant: look === 'builder' ? 305 : 105,
          clip: 'closed',
        })
        expect(deck).toMatchObject({ asset: 'platform.viewing', at: front.cell })
        expect(keeper).toMatchObject({ asset: 'gate.keeper', at: back.gate, clip: 'closed' })
        expect(Math.cos(guest!.facing - deck!.facing)).toBeCloseTo(-1)
        expect(Math.cos(guest!.facing - keeper!.facing)).toBeCloseTo(-1)
        expect(front.bit).toBe(1 << ((turn + 2) % 4))
        expect(back.bit).toBe(1 << turn)
        const axis = turn % 2 ? 'x' : 'z',
          cross = turn % 2 ? 'z' : 'x'
        expect(front.gate[cross]).toBe(p[cross] + 12 + 24 * Math.floor(span / 48))
        expect(back.gate[cross]).toBe(front.gate[cross])
        expect(front.gate[axis]).toBe(p[axis] + (turn === 1 || turn === 2 ? span : 0))
        expect(Math.abs(front.cell[axis] - back.cell[axis])).toBe(span + 24)
        const lane = lanePieces([back.cell], [back], [], look)
        expect(lane).toEqual([lanePiece(back.cell, 1 << turn, look)])
        expect(penEnds(p, turn, look, true).pieces.map((e) => e.clip)).toEqual(['open', null, 'open'])
      }
  })
  it(look + ' opens only connected 8 m edges after rotating each of the sixteen masks', () => {
    for (let mask = 0; mask < 16; mask++) {
      const cells = neighbours.filter((_, i) => mask & (1 << i))
      const lane = lanePiece(centre, mask, look)
      const road = lanePieces([...cells, centre, centre], [], [], look)
      expect(road.filter((e) => e.asset === 'ground.service-road')).toHaveLength(cells.length + 1)
      expect(road).toContainEqual(lane)
      expect(serviceApproaches(road)).toEqual(road)
      const a = make(lane.asset, lane.variant)
      a.root.rotation.y = lane.facing
      const g = (a.root as Mesh).geometry
      const edges = [[], [], [], []] as number[][]
      const pos = g.getAttribute('position')
      for (let j = 0; j < pos.count; j++) {
        const v = new Vector3().fromBufferAttribute(pos, j).applyEuler(a.root.rotation)
        for (const [i, u] of [-v.z, v.x, v.z, -v.x].entries()) {
          if (Math.abs(u - 12) < 1e-4) edges[i]!.push(i % 2 ? v.z : v.x)
        }
      }
      for (const [i, edge] of edges.entries()) {
        if (mask & (1 << i)) {
          expect(Math.min(...edge)).toBeCloseTo(-4)
          expect(Math.max(...edge)).toBeCloseTo(4)
        } else expect(edge).toEqual([])
      }
      a.dispose()
    }
  })
  it(look + ' leaves public routes independent beside, under and across the lane', () => {
    const cells = [neighbours[0]!, centre, neighbours[2]!]
    const crossing = lanePieces(cells, [], [neighbours[1]!, centre, neighbours[3]!], look)
    expect(crossing.filter((e) => e.asset === 'fence.service' && !e.variant)).toHaveLength(2)
    const mud = crossing.find((e) => e.variant === 53)!
    const path = {
      ...mud,
      key: 'walk',
      asset: 'ground.path' as const,
      variant: 10,
      at: { ...neighbours[1]!, y: 0.04 },
    }
    expect(serviceApproaches([path, ...crossing])).toEqual([path, ...crossing])
    expect(mud.at.y + 0.016).toBeGreaterThan(look === 'builder' ? 0.04 : 0.01)
    const beside = lanePieces(cells, [], [neighbours[1]!], look)
    expect(beside.filter((e) => e.variant === 1)).toHaveLength(1)
    expect(beside).toContainEqual(lanePiece(centre, 5, look))
    const port = yardPieces(neighbours[0]!, 2, look).back
    const withGate = lanePieces(cells.slice(1), [port], [neighbours[1]!], look)
    expect(withGate.find((e) => e.variant === 1)!.key).not.toBe(beside.find((e) => e.variant === 1)!.key)
  })
  it(look + ' meets all four yard turns and a shared gate cell', () => {
    for (const turn of turns) {
      const { back, pieces } = yardPieces(centre, turn, look)
      expect(back.cell).toEqual(neighbours[turn])
      expect(pieces[0]?.at).toMatchObject(centre)
      expect(pieces.map((e) => e.clip)).toEqual(look === 'builder' ? [null, 'interact'] : [null])
    }
    const ports = turns.map((t) => yardPieces(neighbours[t]!, ((t + 2) % 4) as 0 | 1 | 2 | 3, look).back)
    expect(lanePieces([centre], ports, [], look)).toEqual([lanePiece(centre, 15, look)])
  })
  it(look + ' rolls the shutter clear and closes again on a backwards seek', () => {
    for (const v of [0, 1]) {
      const a = make('gate.keeper', v)
      const ray = new Raycaster(new Vector3(0, 1.65, 6), new Vector3(0, 0, -1))
      for (const clip of ['open', 'closed', 'open', 'closed']) {
        a.setPose(clip, 0.19)
        a.root.updateMatrixWorld()
        let hits = 0
        a.root.traverseVisible((o) => {
          if (o instanceof Mesh) hits += ray.intersectObject(o, false).length
        })
        expect(hits > 0).toBe(clip === 'closed')
      }
      a.dispose()
    }
  })
  it(look + ' holds the pieces inside their contracts without any emitters', () => {
    for (const [name, variants, limit] of [
      ['gate.keeper', [0, 1], 1200],
      ['fence.service', [0, 1, 2], 340],
      ['ground.service-road', [32, 33, 35, 37, 39, 47, 53], 350],
      ['building.yard', [0], 3800],
    ] as const) {
      let triangles = 0,
        calls = 0,
        stencil = 0
      for (const v of variants) {
        const a = make(name, v)
        for (const clip of a.clips.length ? a.clips : ['']) {
          a.setPose(clip, 1)
          const b = new Box3().setFromObject(a.root, true)
          const [w, h, d] = assetSpec(name).size
          expect(Math.max(Math.abs(b.min.x), b.max.x), name).toBeLessThanOrEqual(w / 2 + 0.001)
          expect(Math.max(Math.abs(b.min.z), b.max.z), name).toBeLessThanOrEqual(d / 2 + 0.001)
          expect(b.max.y, name).toBeLessThanOrEqual(h + 0.001)
          expect(b.min.y, name).toBeGreaterThanOrEqual(-0.001)
          expect(worldLights(a.root)).toEqual([])
          a.root.traverseVisible((o) => {
            if (o instanceof Mesh) expect(o.material).toBe(lookStock(look).stock)
          })
          const draw = cost(a.root)
          triangles = Math.max(triangles, draw.triangles)
          calls = Math.max(calls, draw.calls)
          if (look === 'builder') {
            const pass = shadowPass([a.root])
            stencil = Math.max(stencil, cost(pass.mesh).triangles)
            pass.dispose()
          }
        }
        a.dispose()
      }
      if (process.env.LOOK_COSTS) console.log(look, name, { triangles, calls, stencil })
      expect(calls, name).toBe(name === 'gate.keeper' ? 2 : 1)
      expect(triangles, name).toBeLessThanOrEqual(limit)
      expect(stencil, name).toBeLessThanOrEqual(name === 'ground.service-road' ? 0 : 120)
    }
  })
}

it('certifies the existing station without changing the footprint, doorway, roster or fixture cycle', () => {
  const name = 'station.security'
  const spec = assetSpec(name)
  for (const look of ['builder', 'breach'] as const) {
    let max = 0
    for (const v of look === 'builder' ? [12] : Array.from({ length: 24 }, (_, i) => i)) {
      const plain = getAsset(name, spec.size, v, look),
        a = getAsset(name, spec.size, v + 24, look)
      expect(a.clips).toEqual(spec.clips)
      const ray = new Raycaster(new Vector3(-1.87, 1.65, 5), new Vector3(0, 0, -1), 0, 5)
      for (const clip of a.clips) {
        expect(a.clipLength(clip)).toBe(plain.clipLength(clip))
        for (const t of [1.21, 0.4]) {
          a.setPose(clip, t)
          plain.setPose(clip, t)
          expect(worldLights(a.root)).toEqual(worldLights(plain.root))
        }
        const b = new Box3().setFromObject(a.root, true)
        expect(Math.max(Math.abs(b.min.x), b.max.x)).toBeLessThanOrEqual(spec.size[0] / 2 + 0.001)
        expect(Math.max(Math.abs(b.min.z), b.max.z)).toBeLessThanOrEqual(spec.size[2] / 2 + 0.001)
        expect(b.max.y).toBeLessThanOrEqual(spec.size[1] + 0.001)
        if (look === 'breach') {
          let hits = 0
          a.root.traverseVisible((o) => {
            if (o instanceof Mesh) hits += ray.intersectObject(o, false).length
          })
          // Look, round fourteen: a station without power ('empty') has its door shut, as 'unpowered' has its grille.
          expect(hits > 0).toBe(clip === 'unpowered' || clip === 'empty')
        }
        const c = cost(a.root)
        expect(c.calls).toBe(1)
        max = Math.max(max, c.triangles)
      }
      a.dispose()
      plain.dispose()
    }
    if (process.env.LOOK_COSTS) console.log(look, 'certified station', max)
    // By day twelve corners more than it had, for its words are in the page's own type (2026-12-31).
    expect(max).toBeLessThanOrEqual(look === 'builder' ? 1144 : 1035)
  }
})
