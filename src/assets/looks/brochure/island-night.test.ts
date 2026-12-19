import { Box3, InstancedMesh, Mesh, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { isAssetName } from '../../../contract/asset-names.ts'
import { listAssets } from '../../registry.ts'
import { tile } from './ink.ts'
import { worldLights } from './lights.ts'
import { bounds } from './measure.ts'
import { JOB_LAMP_INK, wayOutPicture } from './wayout.ts'
import { terrains } from './island/land.ts'
import {
  islandNight as night,
  gateOf,
  planePicture,
  planeSockets,
  workPoints,
  type IslandNightPiece,
  type NightVariant,
} from './island-night/index.ts'

const cases: [IslandNightPiece, NightVariant?][] = [
  ['airstrip'],
  ['runway'],
  ['plane', { plane: 'whole' }],
  ['plane', { plane: 'wrecked' }],
  ['plane'],
  ['plane', { runway: true }],
  ['control'],
  ['pen'],
  ['pen', { species: 'triceratops', pen: 'out' }],
  ['pen', { species: 'diplodocus', pen: 'den' }],
  ['shed', { job: 'ready' }],
  ['fuel', { job: 'ready' }],
  ['stable', { job: 'ready' }],
  ['cargo', { job: 'ready' }],
  ['resort', { job: 'ready' }],
  ['resort', { full: true }],
  ['track'],
  ['roam'],
  ['locked'],
  ['jeep'],
  ['station'],
  ['armoury'],
  ['guestShelter'],
  ['guestEscape'],
  ['guestEscape', { boat: true }],
  ['fence'],
  ['moat'],
  ['restaurant'],
  ['lodge'],
  ['field'],
  ['field', { grown: true }],
  ['townRoad'],
  ['town'],
]
for (const terrain of terrains) cases.push(['ground', { zone: 19, terrain, coast: terrain === 'beach' }])

it('leaves the eager catalogue alone and builds finite night pieces', () => {
  const eager = new Set<string>(listAssets().map((a) => a.name))
  for (const [name, v] of cases) {
    expect(isAssetName(name) || eager.has(name)).toBe(false)
    const a = night(name, v)
    // Exclude sign vertices measured in screen pixels from physical bounds.
    const sign = a.root.getObjectByName('destination')
    if (sign) sign.visible = false
    const b = bounds(a.root)
    expect(b.isEmpty()).toBe(false)
    expect([...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite)).toBe(true)
    const fixtures = worldLights(a.root)
    expect(fixtures.every((l) => l.slice(0, 4).every(Number.isFinite))).toBe(true)
    if (process.env.ISLAND_MEASURE) {
      const show = (vec: Vector3) =>
        vec
          .toArray()
          .map((x) => x.toFixed(2))
          .join(',')
      console.log(
        name,
        JSON.stringify(v ?? {}),
        show(b.getSize(new Vector3())),
        show(b.min),
        show(b.max),
        fixtures.length,
      )
    }
    a.dispose()
  }
})

describe('one lamp per pull', () => {
  it('agrees between the fixed sockets, aircraft board and HUD at every count', () => {
    for (let k = 2; k <= 6; k++)
      for (let n = 0; n <= k; n++) {
        const a = night('plane', { sockets: k, filled: n })
        const board = a.root.getObjectByName('destination') as Mesh
        const code = board.geometry.getAttribute('paint')
        expect(board.frustumCulled).toBe(false)
        expect(Math.round(code.getX(0) * 255)).toBe(k)
        expect(Math.round(code.getY(0) * 255)).toBe(n)
        const picture = planePicture(k, n)
        expect(picture.svg).not.toEqual(wayOutPicture(k, n).svg)
        // Look round twenty-eight: a job not done is JOB_LAMP_INK.todo (teal since look round twenty-four, R157 (1)), not '#fa3820'.
        expect(picture.svg.split(JOB_LAMP_INK.todo.bezel).length - 1).toBe(k - n)
        const lamps = planeSockets(k)
        let found = 0
        a.root.traverseVisible((o) => {
          if (!(o instanceof Mesh)) return
          const colour = o.geometry.getAttribute('paint')
          const p = o.geometry.getAttribute('position')
          for (let i = 0; i < colour.count; i += 6) {
            if (colour.getW(i) !== tile.socket) continue
            const [x, y, z] = lamps[found]!
            expect(p.getX(i) + 0.361).toBeCloseTo(x)
            expect(p.getY(i) + 0.361).toBeCloseTo(y)
            expect(p.getZ(i)).toBeCloseTo(z + (found < n ? 0.08 : -0.28))
            expect(Math.round(colour.getY(i) * 255)).toBe(Number(found < n))
            found++
          }
        })
        expect(found).toBe(k)
        a.dispose()
      }
    for (const sockets of [0, 1, 3.5, 7]) expect(() => planeSockets(sockets)).toThrow()
    expect(() => night('plane', { filled: 5 })).toThrow()
  })
  it('keeps the work on the matching fixture through a turn, release and restore', () => {
    for (const [name, [x, y, z]] of Object.entries({ ...workPoints, pen: [-5.71, 0, 37.36] as const })) {
      const make = (job?: 'ready' | 'taken') => night(name as IslandNightPiece, { job })
      const a = make('ready'),
        b = make('taken'),
        c = make()
      const handle = a.root.getObjectByName('job-grip')!
      a.root.position.set(7, 0, 12)
      a.root.rotation.y = Math.PI / 2
      for (const t of [0, 0.71, 0.12, 1, 0]) {
        a.setPose(t ? 'hold' : 'dead', t)
        const p = handle.getWorldPosition(new Vector3())
        expect(p.x).toBeCloseTo(7 + z)
        expect(p.y).toBeCloseTo(y + 1.82 - t)
        expect(p.z).toBeCloseTo(12 - x)
        expect(worldLights(a.root).some((l) => l[4] === (t ? 'holding' : 'fault'))).toBe(true)
      }
      expect(worldLights(b.root).some((l) => l[4] === 'live')).toBe(true)
      expect(c.root.getObjectByName('job-grip')).toBeUndefined()
      for (const model of [a, b, c]) model.dispose()
    }
  })
})

it('preserves the day gate position and all four runs of wire, with room to cross', () => {
  for (const [species, span] of [
    ['gallimimus', 72],
    ['triceratops', 96],
    ['diplodocus', 120],
  ] as const) {
    const [x, , z] = gateOf(species)
    expect([x, z]).toEqual([span === 96 ? -4 : 0, span / 2])
    for (const pen of ['held', 'out', 'den'] as const) {
      const a = night('pen', { species, pen })
      const wire = a.root.children.filter((o) => o instanceof InstancedMesh)
      expect(wire.reduce((n, f) => n + f.count, 0)).toBe(span / 2 - 1)
      if (pen === 'held') {
        const left = a.root.getObjectByName('left')!
        for (const c of ['in', 'out', 'closed']) {
          a.setPose(c, 0)
          const b = new Box3().setFromObject(left, true)
          if (c === 'closed') expect(b.max.x).toBeCloseTo(x, 1)
          else {
            expect(b.max.x).toBeLessThan(x - 1.95)
            expect(c === 'in' ? b.min.z < z - 2 : b.max.z > z + 2).toBe(true)
          }
        }
      } else expect(a.clips).not.toContain('closed')
      a.dispose()
    }
  }
})

it('keeps a complete soil sheet after clearing every plot and spends no lamp on the town', () => {
  const a = night('ground', { terrain: 'forest', clear: [[0, 0, 360, 240]] })
  expect(a.root.children).toHaveLength(1)
  expect(bounds(a.root).getSize(new Vector3()).toArray()).toEqual([360, 0, 240])
  const b = night('town')
  expect(worldLights(b.root)).toEqual([])
  expect((b.root as Mesh).geometry.getAttribute('position').count / 3).toBeLessThan(150)
  a.dispose()
  b.dispose()
})

it('fits the sea to each actual edge without turning the land or stretching a zone', () => {
  for (const [coast, minX, maxX, minZ, maxZ] of [
    ['north', -180, 180, -168, 120],
    ['east', -180, 228, -120, 120],
    ['south', -180, 180, -120, 168],
    ['west', -228, 180, -120, 120],
    [true, -180, 180, -120, 168],
  ] as const) {
    const a = night('ground', { terrain: 'beach', coast, clear: [[0, 0, 360, 240]] })
    const { min, max } = bounds(a.root)
    expect([min.x, max.x, min.z, max.z]).toEqual([minX, maxX, minZ, maxZ])
    a.dispose()
  }
})
