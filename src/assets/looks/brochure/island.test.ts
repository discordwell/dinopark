import { Box3, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { lookStock } from './press.ts'
import {
  islandPiece,
  terrains,
  type IslandPiece,
  type IslandVariant,
  sign,
  headIcon,
  settingIcon,
  settings,
  zoneEdge,
  rating,
  keep,
} from './island/index.ts'

const species = [
  'gallimimus',
  'velociraptor',
  'triceratops',
  'tyrannosaurus',
  'dilophosaurus',
  'stegosaurus',
  'diplodocus',
] as const
const examples: [IslandPiece, IslandVariant?][] = [
  ['sea'],
  ['town'],
  ['airstrip'],
  ['runway'],
  ['plane'],
  ['plane', { runway: true }],
  ['control'],
  ['crate', { name: 'Juno' }],
  ['resort'],
  ['resort', { full: true }],
  ['locked'],
  ['track'],
  ['roam'],
  ['shed'],
  ['jeep'],
  ['lodge'],
  ['fuel'],
  ['station'],
  ['armoury'],
  ['fence'],
  ['moat'],
  ['guestShelter'],
  ['guestEscape'],
  ['guestEscape', { boat: true }],
  ['stable'],
  ['restaurant'],
  ['field'],
  ['field', { grown: true }],
  ['walker'],
]
for (const kind of species) {
  examples.push(
    ['pen', { species: kind, terrain: 'forest' }],
    ['pen', { species: kind, terrain: 'forest', coat: 'sand' }],
    ['animal', { species: kind }],
  )
}
for (const terrain of terrains) examples.push(['ground', { terrain, zone: 19 }])

// Use emitted vertices rather than the eight corners of an axis aligned
// box. Measurements include the native mount, rail instances and crown.
function measure(name: IslandPiece, v: IslandVariant, far: boolean) {
  const a = islandPiece(name, { ...v, far })
  a.setPose(name === 'crate' ? 'closed' : name === 'station' || name === 'armoury' ? 'staffed' : 'idle', 0)
  if (name === 'plane') a.root.rotation.y = Math.PI / 2
  a.root.updateMatrixWorld()
  const box = new Box3(),
    pixels = new Box3(),
    p = new Vector3(),
    s = new Vector3(),
    m = new Matrix4()
  const px = far ? 0.4 : 2
  let calls = 0,
    faces = 0
  a.root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    expect(o.material).toBe(lookStock('builder').stock)
    calls++
    const pos = o.geometry.getAttribute('position')
    for (let k = 0; k < (o instanceof InstancedMesh ? o.count : 1); k++) {
      if (o instanceof InstancedMesh) {
        o.getMatrixAt(k, m)
        m.premultiply(o.matrixWorld)
      } else m.copy(o.matrixWorld)
      faces += pos.count / 3
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(m)
        box.expandByPoint(p)
        pixels.expandByPoint(
          s.set((p.x - p.z) * Math.SQRT1_2 * px, (((p.x + p.z) * Math.SQRT1_2 - Math.sqrt(3) * p.y) * px) / 2, 0),
        )
      }
    }
  })
  const dims = box.getSize(p).toArray()
  expect(dims.every(Number.isFinite) && dims[0] > 0 && dims[2] > 0, name).toBe(true)
  if (name === 'ground') {
    expect(calls).toBe(1)
    if (far) expect(faces).toBeLessThan(5800)
  }
  a.dispose()
  return [
    dims.map((n) => +n.toFixed(2)).join('×'),
    pixels.getSize(s).toArray().slice(0, 2).map(Math.ceil).join('×'),
    faces,
  ]
}

describe('the day island', () => {
  it('prints the kit in builder stock and fits one far mesh per zone', () => {
    for (const [name, v = {}] of examples) {
      const a = measure(name, v, true),
        b = measure(name, v, false)
      if (process.env.ISLAND_MEASURE) console.log(name, JSON.stringify(v), a.join(' '), b.join(' '))
    }
  })
  it('shares both sides of the displaced survey even between different lands', () => {
    function grid(zone: number, terrain: IslandVariant['terrain']) {
      const a = islandPiece('ground', { far: true, terrain, zone })
      const pos = (a.root as Mesh).geometry.getAttribute('position')
      const p = (i: number) =>
        [pos.getX(i) + (zone % 8) * 360, pos.getZ(i) + Math.floor(zone / 8) * 240].map((v) => v.toFixed(4))
      const east = [],
        west = [],
        north = [],
        south = []
      for (let j = 0; j < 10; j++)
        for (let i = 0; i < 15; i++) {
          const n = (15 * j + i) * 6
          if (i === 0) west.push(p(n), p(n + 5))
          if (i === 14) east.push(p(n + 1), p(n + 2))
          if (j === 0) north.push(p(n + 5), p(n + 2))
          if (j === 9) south.push(p(n), p(n + 1))
        }
      a.dispose()
      return { east, west, north, south }
    }
    const a = grid(18, 'forest')
    expect(a.south).toEqual(grid(26, 'high').north)
    expect(a.east).toEqual(grid(19, 'beach').west)
  })
  it('restores the moving marks and the lid on a backwards seek', () => {
    for (const name of ['crate', 'animal'] as const) {
      const a = islandPiece(name, { far: true })
      const pose = (t: number) => {
        a.setPose(name === 'crate' ? 'open' : 'walk', t)
        a.root.updateMatrixWorld()
        const matrices: number[] = []
        a.root.traverse((o) => matrices.push(...o.matrixWorld.elements, Number(o.visible)))
        return matrices
      }
      const frame = pose(0.21)
      expect(pose(0.63)).not.toEqual(frame)
      expect(pose(0.21)).toEqual(frame)
      a.dispose()
    }
  })
  it('keeps the count, overflow and chip within the asymmetric zone at 0.4 px/m', () => {
    const counts = [0, 1, 6, 7, 12, 13, 18, 19, 24, 25, 38, 112]
    for (const p of counts)
      for (const r of counts) {
        const parts = sign(
          { kind: 'gallimimus', n: p, delta: -1 },
          { kind: 'velociraptor', n: r, delta: 1, red: 3 },
          10,
        )
        const rows = Math.ceil(p / 6) + Math.ceil(r / 6)
        expect(parts.length).toEqual(Math.min(4, rows) + 1 + Number(rows > 4))
        const html = parts.map((s) => s.art).join('')
        if (r) expect(html).toContain('#ac1420')
        if (rows > 4) expect(html).toContain('+' + (rows - 4) + '</text>')
        for (const [i, a] of parts.entries()) {
          for (const x of [a.x, a.x + a.w])
            for (const y of [a.y, a.y + a.h]) {
              expect(Math.abs(y + x / 2)).toBeLessThan((360 * 0.4 * Math.SQRT1_2) / 2)
              expect(Math.abs(y - x / 2)).toBeLessThan((240 * 0.4 * Math.SQRT1_2) / 2)
            }
          for (const b of parts.slice(i + 1)) {
            expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)
          }
        }
      }
  })
  it('keeps prints independent and off explicit, with a quiet comfort band', () => {
    expect(new Set(species.map((k) => headIcon(k))).size).toBe(species.length)
    for (const k of settings) expect(settingIcon(k, true)).not.toBe(settingIcon(k))
    expect(keep(null, 8)).toContain('>off<')
    expect(keep(8, 8)).not.toContain('>off<')
    for (let i = 0; i <= 10; i++) {
      expect(rating(i).includes('#a1f4c6')).toBe(i >= 3 && i <= 7)
      expect(rating(i, true)).toContain('stroke-dasharray')
    }
    expect(zoneEdge(0.4, 'wild').art).toContain('stroke-dasharray')
    expect(zoneEdge(0.4, 'ours').art).not.toContain('stroke-dasharray')
  })
})
