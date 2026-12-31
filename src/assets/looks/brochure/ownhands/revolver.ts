import { Group, type BufferAttribute, type Mesh } from 'three'
import type { Chamber } from '../../../../contract/ownHands.ts'
import { Cut, loft, PI, tau, tile, type Press, type V } from '../ink.ts'

// In the gun's frame the barrel runs along -z and the sights lie above it.
export const SIGHT_LINE = 0.0995
export const FRONT_SIGHT = -0.262
export const REAR_SIGHT = 0.004
export const MUZZLE: V = [0, 0.063, -0.276]
export const CYLINDER = { at: [0, 0.041, -0.056] as V, half: 0.0295, radius: 0.0295, ring: 0.0178, chamber: 0.0078 } as const
export const CRANE = { x: -0.012, y: 0.0135 } as const
export const OPENS = 2.05
export const HAMMER = { at: [0, 0.028, 0.017] as V, falls: 0.86 } as const
// The first chamber comes up next. The last is under the hammer.
export const chamberAt = (k: number): number => (tau * (k + 1)) / 6
export const ROD = { long: 0.072, stroke: 0.025 } as const
export const TRIGGER = { at: [0, 0.012, -0.045] as V, draws: 0.5 } as const
export const GRIP = { top: [0, -0.004, 0.017] as V, foot: [0, -0.104, 0.052] as V, half: 0.0175 } as const

const steel = '#2f3e47', dark = '#17212a', black = '#070b0e', edge = '#7f969f', cold = '#526771', bright = '#a9bec4', faint = '#24323a'
const wood = '#41241a', worn = '#5f3826', grain = '#2c170f'
const red = '#e2452c'

const tube = (m: Cut, colour: (i: number) => string, a: number, b: number, y: number, r: number, end = r): void =>
  loft(m, [[b, y, end, end], [a, y, r, r]], (_, i) => colour(i), 8)

// The bevels stay straight either side of the cuts across the rib.
function rib(m: Cut, front: number, back: number, width: number, cuts: number) {
  const steps = [front]
  for (let i = 0; i < cuts; i++) steps.push(-0.224 + i * 0.023, -0.218 + i * 0.023)
  steps.push(back)
  const sections = steps.map((z, i): V[] => {
    const y = i > 0 && i % 2 === 0 ? 0.0845 : 0.0854
    return [[-width, 0.083, z], [0.002 - width, y, z], [width - 0.002, y, z], [width, 0.083, z]]
  })
  const base = cuts ? 0.074 : 0.072
  const a: V = [-width, base, front], b: V = [width, base, front]
  const c: V = [-width, base, back], d: V = [width, base, back]
  for (let j = 1; j < sections.length; j++) {
    const p = sections[j - 1]!, q = sections[j]!
    m.tri(steel, a, q[0]!, p[0]!)
    m.tri(steel, b, p[3]!, q[3]!)
    m.surface = tile.lens
    m.quad(faint, p[0]!, q[0]!, q[1]!, p[1]!)
    m.quad(faint, p[2]!, q[2]!, q[3]!, p[3]!)
    m.surface = tile.enamel
    m.wash(j % 2 ? steel : black, j % 2 ? cold : dark, p[2]!, p[1]!, q[1]!, q[2]!)
  }
  const p = sections[0]!, q = sections.at(-1)!
  m.tri(steel, a, c, q[0]!)
  m.tri(steel, d, b, q[3]!)
  m.quad(dark, a, b, d, c)
  m.quad(steel, a, p[0]!, p[3]!, b)
  m.quad(cold, p[0]!, p[1]!, p[2]!, p[3]!)
  m.quad(steel, c, d, q[3]!, q[0]!)
  m.quad(cold, q[3]!, q[2]!, q[1]!, q[0]!)
}

export interface RevolverParts {
  readonly gun: Group
  readonly cylinder: Group
  readonly crane: Group
  readonly hammer: Mesh
  readonly trigger: Mesh
  readonly rod: Mesh
  show(chambers: readonly Chamber[]): void
}

export function createRevolver(press: Press): RevolverParts {
  const gun = new Group()
  gun.name = 'revolver'
  const m = new Cut(press)
  m.surface = tile.enamel
  // Start inside the muzzle and turn back over the crown.
  loft(m, [[-0.266, 0.063, 0.0083, 0.0083], [-0.276, 0.063, 0.0083, 0.0083],
    [-0.276, 0.063, 0.0142, 0.0142], [-0.09, 0.063, 0.0148, 0.0148]],
    (j, i) => j === 0 ? black : j === 1 ? cold : [cold, steel, steel, dark, black, black, dark, steel, steel, cold][i]!, 10)
  rib(m, -0.275, -0.094, 0.0078, 5)
  loft(m, [[-0.183, 0.0405, 0.0084, 0.0086], [-0.176, 0.0405, 0.0102, 0.0112], [-0.09, 0.0405, 0.0108, 0.0125]], (_, i) => (i === 2 || i === 5 ? cold : i > 2 && i < 5 ? black : dark), 8)
  // The blade carries a red insert between two narrow edges.
  m.box(dark, 0, 0.0868, -0.25, 0.0125, 0.0042, 0.05)
  const blade = (x: number): V[] => [
    [x, 0.088, -0.226], [x, 0.088, -0.268], [x, SIGHT_LINE, -0.268],
    [x, SIGHT_LINE, -0.259], [x, 0.091, -0.234],
  ]
  const rails = [-0.0058, -0.0038, 0.0038, 0.0058].map(blade)
  for (let i = 1; i < rails.length; i++) {
    const p = rails[i - 1]!, q = rails[i]!
    for (let j = 0; j < p.length; j++) {
      const n = (j + 1) % p.length
      m.surface = j === 3 || j === 2 ? tile.lens : tile.enamel
      m.quad(j === 3 && i === 2 ? red : j === 3 || j === 2 ? '#394d5b' : black, p[j]!, p[n]!, q[n]!, q[j]!)
    }
  }
  m.surface = tile.enamel
  const l = rails[0]!, r = rails.at(-1)!
  for (let i = 1; i < l.length - 1; i++) {
    m.tri(dark, l[0]!, l[i + 1]!, l[i]!)
    m.tri(dark, r[0]!, r[i]!, r[i + 1]!)
  }
  rib(m, -0.101, -0.004, 0.01025, 0)
  m.box(dark, 0, 0.0085, -0.05, 0.0265, 0.0125, 0.1)
  m.box(steel, 0, 0.044, -0.0945, 0.027, 0.07, 0.013)
  loft(m, [[-0.0245, 0.042, 0.0262, 0.034], [-0.017, 0.041, 0.0285, 0.037], [0.002, 0.036, 0.0215, 0.04], [0.02, 0.018, 0.0155, 0.028], [0.03, 0.006, 0.0125, 0.016]], (row, i) => (i === 0 || i === 7 ? (row === 0 ? edge : cold) : i === 2 || i === 5 ? steel : dark), 8)
  m.at([-0.023, 0.036, -0.004], -PI / 2, () => {
    loft(m, [[-5, 0, 12, 8], [5, 0, 11, 7], [7, 0, 8, 6, 2]], (row, i) => row === 0 ? dark : i < 4 ? steel : cold, 6)
  }, 0.001)
  // A pale U on the face of the leaf, with a dimmer edge above it.
  m.box(dark, 0, 0.082, -0.003, 0.025, 0.011, 0.031)
  m.at([0, SIGHT_LINE, REAR_SIGHT], 0, () => {
    m.box(black, 0, -12, 0, 35.2, 5, 6)
    for (const s of [-1, 1]) {
      m.box(black, s * 12.2, -5.1, 0, 10.8, 10, 6)
      m.surface = tile.lens
      m.box('#394d5b', s * 12.4, -0.85, 0.2, 10.6, 1.7, 6.2)
      m.box('#99a99e', s * 7.9, -5.3, 3.2, 2.2, 10.6, 1)
      m.surface = tile.enamel
    }
    m.surface = tile.lens
    m.box('#99a99e', 0, -10.6, 3.25, 17.9, 2.2, 0.8)
    m.surface = tile.enamel
  }, 0.001)
  // The bow is a single strip with mitred bends.
  const bow = [[4, -84], [-12, -84.5], [-20, -80], [-25.5, -73], [-29.5, -53],
    [-26.5, -33], [-22, -26], [-15.5, -20.5], [3, -15.5]] as const
  const bends = bow.map(([y, z], i) => {
    const a = bow[Math.max(i - 1, 0)]!, b = bow[Math.min(i + 1, bow.length - 1)]!
    const dy = b[0] - a[0], dz = b[1] - a[1], s = 2.1 / Math.hypot(dy, dz)
    const at = (x: number, d: number): V => [x * 0.00525, (y + dz * d) * 0.001, (z - dy * d) * 0.001]
    return [at(-1, s), at(1, s), at(1, -s), at(-1, -s)]
  })
  for (let j = 1; j < bends.length; j++) for (let i = 0; i < 4; i++) {
    const p = bends[j - 1]!, q = bends[j]!, n = (i + 1) % 4
    m.wash(i === 2 ? dark : cold, i === 0 ? steel : dark, p[i]!, q[i]!, q[n]!, p[n]!)
  }
  const front = bends[0]!, rear = bends.at(-1)!
  m.quad(dark, front[0]!, front[1]!, front[2]!, front[3]!)
  m.quad(dark, rear[3]!, rear[2]!, rear[1]!, rear[0]!)
  // Walnut panels with the straps of the frame between them.
  const sections = [
    [-0.06, 13.5, 21, 0], [0.16, 16.2, 20.5, 0], [0.3, 17.2, 21, 0.9],
    [0.42, 17.8, 21.5, 1.35], [0.72, 19.2, 25, 0], [0.88, 20, 27.8, -1.2],
    [0.95, 20.5, 29, 0], [1.02, 18, 26, 0],
  ] as const
  const rings = sections.map(([k, w, d, offset]) => {
    const y = GRIP.top[1] + (GRIP.foot[1] - GRIP.top[1]) * k
    const z = GRIP.top[2] + (GRIP.foot[2] - GRIP.top[2]) * k
    return Array.from({ length: 8 }, (_, i): V => {
      const a = (tau * (i + 0.5)) / 8, depth = Math.cos(a) * d
      return [Math.sin(a) * w * 0.00106, y + 0.00012 * depth, z + 0.001 * (depth + offset)]
    })
  })
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < 8; i++) {
    const p = rings[j - 1]!, q = rings[j]!, n = (i + 1) % 8
    const panel = j > 2 && j < 6
    const shade = [worn, panel ? grain : wood, panel ? '#351b12' : worn, wood, worn, panel ? '#351b12' : worn, panel ? grain : wood, worn]
    if (i === 3 || i === 7) m.wash(steel, cold, p[i]!, q[i]!, q[n]!, p[n]!)
    else m.wash(shade[i]!, shade[n]!, p[i]!, q[i]!, q[n]!, p[n]!)
  }
  const top = rings[0]!, foot = rings.at(-1)!
  for (let i = 1; i < 7; i++) {
    m.tri(grain, top[0]!, top[i]!, top[i + 1]!)
    m.tri(grain, foot[0]!, foot[i + 1]!, foot[i]!)
  }
  for (const s of [-1, 1]) m.at([s * 0.01555, -0.026, 0.025], s * PI / 2, () => {
    const point = (i: number, r: number, z: number): V => [Math.sin(PI * i / 4) * r, Math.cos(PI * i / 4) * r, z]
    for (let i = 0; i < 8; i++) {
      const n = (i + 1) % 8
      const a = point(i, 7.4, -1), b = point(i, 7.4, 1.35), c = point(i, 5, 1.15)
      const d = point(n, 7.4, -1), e = point(n, 7.4, 1.35), f = point(n, 5, 1.15)
      m.tri(grain, [0, 0, -1], a, d)
      m.quad(grain, a, b, e, d)
      m.wash('#ba8d4b', '#75491f', e, b, c, f)
      m.tri('#93622d', [0, 0, 1.5], f, c)
    }
  }, 0.001, 0, -0.065)
  m.at([0, -0.06, 0.038], PI / 2, () => {
    loft(m, [[-18.9, 0, 3.6, 3.6], [18.9, 0, 3.6, 3.6]], (_, i) => i < 3 ? cold : steel, 6)
  }, 0.001)
  const body = m.finish(false)
  body.name = 'frame'

  const h = new Cut(press)
  h.at([0, 0, 0], 0, () => {
    h.lathe((i) => i === 0 || i === 5 ? cold : steel, [
      [-2, 6, 9], [27, 6, 10], [39, 5.5, 7, 0, 3], [46, 5, 4, 0, 13],
    ], 6)
    loft(h, [[10, 43, 5, 4], [19, 47, 9, 5], [32, 46, 8, 3]],
      (_, i) => i === 0 || i === 5 ? edge : i === 1 || i === 4 ? cold : dark, 6)
    for (let i = 0; i < 3; i++) h.at([0, 51 - i * 0.95, 19 + i * 5], PI / 2, () => {
      loft(h, [[-6.5, 0, 1.9, 2.1], [6.5, 0, 1.9, 2.1]], (_, j) => j === 2 ? steel : dark, 3)
    })
  }, 0.001)
  const hammer = h.finish(false)
  hammer.name = 'hammer'
  hammer.position.set(...HAMMER.at)

  const t = new Cut(press)
  t.surface = tile.enamel
  t.lathe((i) => i === 2 || i === 3 ? bright : edge, [
    [-0.0305, 0.0034, 0.0016, 0, -0.007], [-0.026, 0.0046, 0.003, 0, -0.001],
    [-0.019, 0.0048, 0.0035, 0, 0.002], [-0.012, 0.0048, 0.004, 0, 0.0008],
    [0, 0.005, 0.006, 0, -0.005],
  ], 6)
  const trigger = t.finish(false)
  trigger.name = 'trigger'
  trigger.position.set(...TRIGGER.at)

  const crane = new Group()
  crane.name = 'crane'
  crane.position.set(CRANE.x, CRANE.y, 0)
  const arm = new Cut(press)
  arm.surface = tile.enamel
  arm.box(cold, 0.002, 0.014, -0.0895, 0.0135, 0.034, 0.0065)
  const yoke = arm.finish(false)
  yoke.name = 'yoke'
  const rodCut = new Cut(press)
  rodCut.surface = tile.enamel
  tube(rodCut, (i) => (i < 2 ? bright : edge), 0.0, 0.006 - ROD.long, 0, 0.0036)
  tube(rodCut, () => bright, 0.012 - ROD.long, -ROD.long, 0, 0.0052)
  const rod = rodCut.finish(false)
  rod.name = 'rod'
  const cylinder = new Group()
  cylinder.name = 'cylinder'
  const c = new Cut(press)
  c.surface = tile.enamel
  const { half, radius, ring, chamber } = CYLINDER
  // The hollows run between the chambers and round out short of the back rim.
  const wall = (row: number): V[] => Array.from({ length: 36 }, (_, i) => {
    const j = i % 6
    const a = (tau / 6) * (Math.floor(i / 6) + [0, 0.21, 0.33, 0.5, 0.67, 0.79][j]!)
    const d = [0, 0, 0.0042, 0.006, 0.0042, 0][j]!
    const r = radius - (row < 2 ? d : row === 4 ? 0.0014 : 0)
    const z = [-half, 0.005 + d, 0.009 + d, half - 0.003, half][row]!
    return [Math.sin(a) * r, Math.cos(a) * r, z]
  })
  const loops = [0, 1, 2, 3, 4].map(wall)
  for (let j = 1; j < loops.length; j++) for (let i = 0; i < 36; i++) {
    const n = (i + 1) % 36, p = loops[j - 1]!, q = loops[j]!
    const s = i % 6
    if (j <= 2 && s > 0 && s < 5) {
      c.wash([cold, dark, black, dark][s - 1]!, [dark, black, dark, cold][s - 1]!, p[i]!, q[i]!, q[n]!, p[n]!)
    } else {
      c.wash(j === 4 ? dark : steel, j === 3 ? steel : cold, p[n]!, p[i]!, q[i]!, q[n]!)
    }
  }
  const faces: { rim: [number, number]; face: [number, number]; primer: [number, number] }[] = []
  for (const back of [false, true]) {
    const z = back ? half : -half, end = back ? loops[4]! : loops[0]!
    const hub = Array.from({ length: 6 }, (_, k): V => {
      const a = chamberAt(k) + PI / 6
      return [Math.sin(a) * 0.008, Math.cos(a) * 0.008, z]
    })
    for (let k = 0; k < 6; k++) {
      const a = chamberAt(k), cx = Math.sin(a) * ring, cy = Math.cos(a) * ring
      const flank = (i: number) => end[(6 * (k + 1) + i) % 36]!
      const left = hub[(k + 5) % 6]!, right = hub[k]!
      const sector = [flank(0), flank(1), flank(2), flank(3), right, left, flank(-3), flank(-2), flank(-1)]
      if (back) c.tri(edge, [0, 0, z + 0.001], right, left)
      else c.tri(dark, [0, 0, z], left, right)
      const circle = (r: number, h: number) => [0, 35, 64, 90, 145, 215, 270, 296, 325].map((deg): V => {
        const t = a + PI * deg / 180
        return [cx + Math.sin(t) * chamber * r, cy + Math.cos(t) * chamber * r, z + h]
      })
      const annulus = (colour: string, outer: V[], inner: V[]) => {
        for (let i = 0; i < outer.length; i++) {
          const n = (i + 1) % outer.length
          if (back) c.quad(colour, outer[i]!, inner[i]!, inner[n]!, outer[n]!)
          else c.quad(colour, outer[i]!, outer[n]!, inner[n]!, inner[i]!)
        }
      }
      const lip = circle(back ? 1.1 : 0.9, 0)
      annulus(back ? cold : steel, sector, lip)
      if (!back) {
        for (let i = 0; i < lip.length; i++) c.tri(black, [cx, cy, z + 0.003], lip[i]!, lip[(i + 1) % lip.length]!)
        continue
      }
      c.surface = tile.lens
      const face = circle(0.86, 0.0016), primer = circle(0.4, 0.0019)
      const from = c.vertexCount
      annulus(black, lip, face)
      const rim = c.vertexCount
      annulus(black, face, primer)
      const middle = c.vertexCount
      for (let i = 0; i < primer.length; i++) c.tri(black, [cx, cy, z + 0.0024], primer[(i + 1) % primer.length]!, primer[i]!)
      faces.push({ rim: [from, rim], face: [rim, middle], primer: [middle, c.vertexCount] })
      c.surface = tile.enamel
    }
  }
  const drum = c.finish(false)
  drum.name = 'drum'
  const paint = drum.geometry.getAttribute('paint') as BufferAttribute
  const INK = {
    live: ['#c9953f', '#8f6424', '#e9d3a0'],
    spent: ['#6b5531', '#3f3422', '#050505'],
    empty: ['#2b363c', '#030405', '#030405'],
  } as const
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  let shown = ''
  const place = new Group()
  place.position.set(CYLINDER.at[0] - CRANE.x, CYLINDER.at[1] - CRANE.y, CYLINDER.at[2])
  rod.position.set(0, 0, -half)
  cylinder.add(drum)
  place.add(cylinder, rod)
  crane.add(yoke, place)
  gun.add(body, hammer, trigger, crane)
  return {
    gun, cylinder, crane, hammer, trigger, rod,
    show(chambers) {
      const key = chambers.join()
      if (key === shown) return
      shown = key
      faces.forEach((f, k) => {
        const [rim, face, primer] = INK[chambers[k] ?? 'empty']
        for (const [[a, z], hex] of [[f.rim, rim], [f.face, face], [f.primer, primer]] as const) {
          const [r2, g, b2] = rgb(hex)
          for (let i = a; i < z; i++) paint.setXYZ(i, r2, g, b2)
        }
      })
      paint.needsUpdate = true
    },
  }
}
