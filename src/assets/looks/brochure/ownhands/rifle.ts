import { Group, type BufferAttribute, type Mesh } from 'three'
import { Cut, loft, PI, tile, type Press, type V } from '../ink.ts'

export const RIFLE = { sightLine: 0.122, muzzle: [0, 0.061, -0.7] as V, well: [0, -0.042, -0.156] as V, high: 0.128 } as const

const steel = '#26323a', dark = '#121a20', black = '#070b0e', edge = '#6d838c', cold = '#43555e'
const wood = '#3c2118', worn = '#613925', grain = '#28140d', brass = '#c9953f'

function rub(m: Cut, a: V, b: V, c: V, d: V, low: string, high: string) {
  const point = (along: number, across: number): V => {
    const mix = (u: number, v: number) => u + along * (v - u)
    return a.map((x, i) => (1 - across) * mix(x, b[i]!) + across * mix(d[i]!, c[i]!)) as V
  }
  const e = point(0.13, 0.48), f = point(0.7, 0.36), g = point(0.94, 0.43), h = point(0.25, 0.69)
  m.wash(low, wood, a, b, f, e)
  m.wash(wood, high, b, c, g, f)
  m.wash(high, wood, c, d, h, g)
  m.wash(wood, low, d, a, e, h)
  m.wash('#301910', '#67402a', e, f, g, h)
}

function stock(m: Cut) {
  // From the nose cap to the comb and heel, in millimetres.
  const sections = [
    [-420, 48, 19, 22], [-400, 46, 24, 27], [-368, 45.5, 24.4, 27.5],
    [-366, 45.5, 25.3, 28.45], [-349, 45.2, 25.5, 28.7], [-347, 45.2, 24.6, 27.8],
    [-210, 43, 26, 30], [-100, 42, 25, 30], [30, 40, 22, 26],
    [100, 18, 19, 24], [120, 15.6, 19.2, 26], [134, 13, 20, 30],
    [158, 22, 20, 33], [285, -5, 23, 58], [290, -5, 23, 58], [300, -5, 22, 57],
  ] as const
  const loops = sections.map(([z, y, w, h]) => Array.from({ length: 8 }, (_, i): V => {
    const a = i * PI / 4
    const band = z === -366 || z === -349
    const top = band && i === 0 ? 74.9 : y + h * Math.cos(a)
    return [w * Math.sin(a), top, z]
  }))
  for (let j = 1; j < loops.length; j++) for (let i = 0; i < 8; i++) {
    const p = loops[j - 1]!, q = loops[j]!, n = (i + 1) % 8
    const side = Math.min(i, 7 - i)
    const metal = j === 1 || (j >= 3 && j <= 5) || j >= 14
    const ink = metal ? [cold, steel, dark, black] : [worn, '#4b2a1c', wood, grain]
    const a = ink[side]!, b = ink[Math.min(side + 1, 3)]!
    const from = i < 4 ? a : b, to = i < 4 ? b : a
    if ((side === 1 && (j === 6 || j === 13)) || (i === 7 && j === 9) || (i === 2 && j === 8)) {
      rub(m, p[i]!, q[i]!, q[n]!, p[n]!, from, to)
    } else if (j === 14) {
      m.quad(cold, p[i]!, q[i]!, q[n]!, p[n]!)
    } else m.wash(from, to, p[i]!, q[i]!, q[n]!, p[n]!)
  }
  const nose = loops[0]!, heel = loops.at(-1)!
  for (let i = 1; i < 7; i++) {
    m.tri(dark, nose[0]!, nose[i]!, nose[i + 1]!)
    m.tri(black, heel[0]!, heel[i + 1]!, heel[i]!)
  }
}

function action(m: Cut) {
  // The bridge and front ring leave the bolt exposed between them.
  const blued = (_: number, i: number) => [cold, steel, dark, dark, black, black, dark, dark, steel, cold][i]!
  loft(m, [[-246, 71, 16, 18], [-236, 72, 20, 21], [-188, 72, 20, 21]], blued, 10)
  loft(m, [[-189, 75, 14, 13.5], [-91, 75, 14, 13.5], [-65, 75, 15, 15]],
    (j, i) => j === 1 ? steel : [cold, steel, dark, black, black, dark, steel, '#596d76'][i]!)
  m.box(steel, -18.5, 73, -47, 6, 10, 31)
  m.box(dark, -14.5, 68, -125, 8, 21, 132)
  m.box(steel, 15, 63, -125, 7, 17, 132)
  loft(m, [[-69, 72, 19.5, 21], [-15, 72, 19.5, 21], [-10, 72, 16, 17]], blued, 10)
  loft(m, [[-12, 75, 15, 15], [3, 75, 17, 16], [27, 74, 14, 13], [32, 74, 10, 9]],
    (row, i) => row === 0 ? dark : row === 2 ? steel : i === 0 || i === 7 ? cold : dark)
  loft(m, [[30, 75, 6, 6], [36, 75, 5, 5]], cold, 6)
  m.beam(steel, [12, 78, -9], [39, 75, -7], 12, 15)
  m.lathe((i) => i < 2 ? cold : steel, [[43, 5, 6, 52, 4], [66, 6, 6, 43, -3], [79, 8, 8, 34, -7]], 6)
  const ball = [[29, 7.6], [36, 12.4], [44, 12.4], [51, 7.6]] as const
  const rings = ball.map(([y, r]) => Array.from({ length: 8 }, (_, i): V =>
    [54 + r * Math.sin(PI * i / 4), y, 5 + r * Math.cos(PI * i / 4)]))
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8
    const sheen = [black, dark, steel, i === 6 ? edge : cold]
    m.tri(dark, [54, 27, 5], rings[0]![n]!, rings[0]![i]!)
    for (let j = 1; j < rings.length; j++) {
      const p = rings[j - 1]!, q = rings[j]!
      m.wash(sheen[j - 1]!, sheen[j]!, p[i]!, p[n]!, q[n]!, q[i]!)
    }
    m.tri(cold, [54, 53, 5], rings[3]![i]!, rings[3]![n]!)
  }
}

// Each bend has two edges in profile and a half width.
function strip(m: Cut, bends: [number, number, number, number, number][], colour: string) {
  const rows = bends.map(([y, z, u, v, w]): V[] => [[-w, y, z], [w, y, z], [w, u, v], [-w, u, v]])
  const a = rows[0]!, b = rows.at(-1)!
  m.quad(dark, a[0]!, a[1]!, a[2]!, a[3]!)
  m.quad(colour, b[3]!, b[2]!, b[1]!, b[0]!)
  for (let j = 1; j < rows.length; j++) {
    const p = rows[j - 1]!, q = rows[j]!
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4
      m.wash(i === 2 ? dark : colour, i === 0 ? colour : steel, p[i]!, q[i]!, q[n]!, p[n]!)
    }
  }
}

function sights(m: Cut) {
  const line = RIFLE.sightLine * 1000
  strip(m, [[88, -31, 88, -11, 12], [107, -24, 107, -16, 6]], steel)
  const hoop = Array.from({ length: 12 }, (_, i) => {
    const point = (r: number, z: number): V => [Math.sin(PI * i / 6) * r, line + Math.cos(PI * i / 6) * r, z]
    return [point(17.5, -17), point(11.8, -16), point(11.8, -24), point(17.5, -23)] as const
  })
  for (let i = 0; i < hoop.length; i++) {
    const [a, b, c, d] = hoop[i]!, [e, f, g, h] = hoop[(i + 1) % hoop.length]!
    m.surface = tile.lens
    m.wash(i === 0 || i === 11 ? cold : '#23313a', '#0b1015', e, a, b, f)
    m.surface = tile.enamel
    m.quad(black, b, c, g, f)
    m.quad(dark, c, d, h, g)
    m.quad(steel, d, a, e, h)
  }
  strip(m, [[66, -683, 66, -632, 8], [94, -672, 94, -655, 5], [line, -669, line, -661, 3]], dark)
  m.surface = tile.lens
  m.box('#e2452c', 0, line - 4.5, -660, 9.5, 9, 4)
  m.surface = tile.enamel
}

function fittings(m: Cut) {
  m.box(dark, 0, 4, -156, 38, 30, 75)
  m.box(steel, 0, 12, -65, 20, 10, 120)
  strip(m, [
    [11, -104, 11, -112, 7], [-9, -104, -11, -109, 5], [-19, -97, -23, -100, 5],
    [-24, -84, -28, -85, 5], [-25, -64, -29, -63, 5], [-21, -46, -25, -44, 5],
    [-12, -36, -14, -31, 5], [10, -29, 10, -20, 7],
  ], cold)
  strip(m, [
    [12, -62, 12, -75, 4.5], [1, -66, 1, -73, 4], [-7, -66, -7, -71, 4],
    [-13, -69, -12, -73, 4], [-18, -77, -16, -78, 3.5],
  ], edge)
  for (const [y, z] of [[14, -358], [-51, 247]] as const) {
    m.box(dark, 0, y + 3, z, 10, 14, 10)
    m.at([0, y - 3, z], 0, () => {
      m.box(steel, 0, 0, 0, 24, 3.6, 4)
      m.box(cold, 0, -14, 0, 32, 3.6, 4)
      for (const s of [-1, 1]) m.beam(steel, [s * 10, 0, 0], [s * 14, -14, 0], 4)
    }, 1, 0, 0.55)
  }
}

export interface RifleParts {
  readonly gun: Group
  /** In the well or in the left hand. */
  readonly magazine: Mesh
  /** The brass in its slot, `rounds` of `holds`. */
  show(rounds: number, holds: number): void
}

export function createRifle(press: Press): RifleParts {
  const gun = new Group()
  gun.name = 'rifle'
  const m = new Cut(press)
  m.surface = tile.enamel
  m.at([0, 0, 0], 0, () => {
    stock(m)
    action(m)
    sights(m)
    fittings(m)
    loft(m, [[-687, 61, 5.6, 5.6], [-700, 61, 5.6, 5.6], [-700, 61, 10, 10],
      [-230, 60, 15.2, 15.2]],
      (j, i) => j === 0 ? black : j === 1 ? steel : [cold, steel, dark, black, black, dark, steel, cold][i]!)
  }, 0.001)
  const body = m.finish(false)
  body.name = 'stock and barrel'
  const g = new Cut(press)
  g.surface = tile.enamel
  const marks: [number, number][] = []
  g.at([0, 0, 0], 0, () => {
    const high = RIFLE.high * 1000
    g.box(steel, 0, 0, 0, 23.5, high, 58)
    g.box(dark, 0, -high / 2 - 4, 0, 28, 9, 64)
    g.box(cold, 0, -high / 2 - 1, 0, 28.5, 3.5, 64.5)
    for (const s of [-1, 1]) g.at([s * 11.7, 0, 0], s * PI / 2, () => {
      for (const x of [-12, 12]) {
        g.at([x, 0, 0], 0, () => strip(g, [[-57, -1, -57, 0.25, 2], [-52, -1, -52, 1, 4.5],
          [39, -1, 39, 1, 4.5], [44, -1, 44, 0.25, 2]], cold))
      }
    })
    g.box(black, 0, 0, 28.9, 17, high * 0.9, 1.2)
    g.surface = tile.lens
    for (let i = 0; i < 12; i++) {
      const y = (i - 5.5) * high * 0.07
      const from = g.vertexCount
      const a: V = [-5.3, y - 3.7, 29.7], b: V = [5.3, y - 3.7, 29.7]
      const c: V = [7.5, y + 0.7, 30.5], d: V = [5.3, y + 3.7, 29.7]
      const e: V = [-5.3, y + 3.7, 29.7], f: V = [-7.5, y + 0.7, 30.5]
      g.wash('#572b0e', brass, a, b, c, f)
      g.wash('#edbb5f', '#976020', f, c, d, e)
      const outline = [a, b, c, d, e, f]
      for (let n = 0; n < outline.length; n++) g.tri('#694213', outline[n]!, [0, y, 28], outline[(n + 1) % outline.length]!)
      marks.push([from, g.vertexCount])
    }
  }, 0.001)
  const magazine = g.finish(false)
  magazine.name = 'magazine'
  const paint = magazine.geometry.getAttribute('paint') as BufferAttribute
  const loaded = paint.array.slice()
  magazine.frustumCulled = false
  gun.add(body)
  let shown = -1
  return {
    gun,
    magazine,
    show(rounds, holds) {
      const n = Math.round((12 * rounds) / Math.max(1, holds))
      if (n === shown) return
      shown = n
      // The spring holds the remaining rounds at the top.
      marks.forEach(([a, z], i) => {
        const full = i >= 12 - n
        for (let k = a; k < z; k++) {
          if (full) paint.setXYZ(k, loaded[4 * k]!, loaded[4 * k + 1]!, loaded[4 * k + 2]!)
          else paint.setXYZ(k, 0.012, 0.016, 0.02)
        }
      })
      paint.needsUpdate = true
    },
  }
}
