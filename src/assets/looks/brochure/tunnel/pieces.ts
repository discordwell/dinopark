import { BufferGeometry, Float32BufferAttribute } from 'three'
import { cream, gold, ink, paper, type Cut, type V } from '../ink.ts'
import { TUNNEL_ART, type TunnelHand, type TunnelSpot } from './seam.ts'

const { halfM: half, topM: top, floorM: floor } = TUNNEL_ART

/** The vault across the tunnel, from the left sill over the crown to the right one: metres to the right, and up. */
const vault: readonly (readonly [number, number])[] = [[-half, 0.5], [-half, 4.4], [-half * 0.76, 7.5], [-half * 0.32, 9.1], [half * 0.32, 9.1], [half * 0.76, 7.5], [half, 4.4], [half, 0.5]]

const across = ({ at, right }: TunnelSpot, x: number, y: number): V => [at[0] + right[0] * x, at[1] + y, at[2] + right[2] * x]
/** A place of the vault: all of it over the sills goes up with the ride. */
const high = (s: TunnelSpot, [x, y]: readonly [number, number]): V => across(s, x, y > 1 ? y + s.rise : y)
const between = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** The places a rib stands at: the ends, and about every rib's length between. */
function ribsOf(spots: readonly TunnelSpot[]): TunnelSpot[] {
  const out: TunnelSpot[] = [], n = spots.length
  let gone = Infinity
  spots.forEach((s, i) => {
    const was = spots[i - 1]
    if (was) gone += Math.hypot(s.at[0] - was.at[0], s.at[2] - was.at[2])
    if (gone >= TUNNEL_ART.ribM || i === n - 1) { out.push(s); gone = 0 }
  })
  return out
}

/** A bar of a square section along the vault, or along the tunnel. */
const bar = (m: Cut, color: string, a: V, b: V, wide: number): void => m.beam(color, a, b, wide)

function frame(m: Cut, spots: readonly TunnelSpot[], { frame: iron, trim }: { frame: string; trim: string }): void {
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, b = spots[i]!
    // The bed the ride runs on, a kerb to each side of it, and the stone the panes stand in.
    m.quad('#d9b98a', across(a, -half, floor - 1), across(b, -half, floor - 1), across(b, half, floor - 1), across(a, half, floor - 1))
    for (const s of [-1, 1]) {
      const run = (color: string, x: number, y: number, u: number, v: number): void => m.quad(color, across(a, s * x, y), across(b, s * x, y), across(b, s * u, v), across(a, s * u, v))
      run(paper, half + 0.7, 0, half + 0.7, 1.1)
      run('#fffdf2', half + 0.7, 1.1, half - 0.5, 1.1)
      run(cream, half - 0.5, 1.1, half - 0.5, 0)
      run(trim, half + 0.72, 0.62, half + 0.72, 0.95)
    }
  }
  const ribs = ribsOf(spots)
  for (const r of ribs) for (let i = 1; i < vault.length; i++) bar(m, iron, high(r, vault[i - 1]!), high(r, vault[i]!), 0.5)
  // Three bars along it: the shoulders and the crown.
  for (let i = 1; i < ribs.length; i++) for (const [x, y] of [vault[1]!, [0, 9.1] as const, vault[6]!]) bar(m, y > 9 ? trim : iron, high(ribs[i - 1]!, [x, y]), high(ribs[i]!, [x, y]), y > 9 ? 0.6 : 0.34)
  // Light lies on the panes in slanting strokes.
  for (let i = 1; i < ribs.length; i++) for (const [k, l] of [[1, 2], [5, 6]] as const) {
    const a = ribs[i - 1]!, b = ribs[i]!, low = (t: number): V => between(high(a, vault[k]!), high(b, vault[k]!), t), up = (t: number): V => between(high(a, vault[l]!), high(b, vault[l]!), t)
    for (const [t, w] of [[0.24, 0.12], [0.44, 0.05]] as const) m.quad('#fffdf2', low(t), low(t + w), up(t + w + 0.16), up(t + 0.16))
  }
}

function panes(spots: readonly TunnelSpot[]): BufferGeometry {
  const p: number[] = [], c: number[] = []
  const shade = [[0.62, 0.9, 0.93], [0.72, 0.94, 0.95], [0.86, 0.98, 0.98], [0.95, 1, 1], [0.86, 0.98, 0.98], [0.72, 0.94, 0.95], [0.62, 0.9, 0.93]]
  for (let i = 1; i < spots.length; i++) for (let k = 1; k < vault.length; k++) {
    const a = spots[i - 1]!, b = spots[i]!, q = [high(a, vault[k - 1]!), high(b, vault[k - 1]!), high(b, vault[k]!), high(a, vault[k]!)] as const
    for (const j of [0, 1, 2, 0, 2, 3]) { p.push(...q[j]!); c.push(...shade[k - 1]!) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('color', new Float32BufferAttribute(c, 3))
  g.computeVertexNormals()
  return g
}

function gate(m: Cut, { at, ahead, rise }: TunnelSpot, { frame: iron, trim }: { frame: string; trim: string }): void {
  m.at(at, Math.atan2(ahead[0], ahead[2]), () => {
    // Two piers and a round head over them, thick enough that the fence dies in it.
    for (const s of [-1, 1]) {
      m.box(paper, s * (half + 1.1), (9.2 + rise) / 2, 0, 3, 9.2 + rise, 4)
      m.box(iron, s * (half + 1.1), 9.6 + rise, 0, 3.6, 0.9, 4.6)
      m.box(cream, s * (half + 1.1), 0.7, 0, 3.7, 1.4, 4.7)
      m.post(trim, s * (half + 1.1), 11.2 + rise, 0, 1.1, 2.2, 0.2, 8)
    }
    const n = 10, r = half - 0.4, round = (i: number, by: number, z: number): V => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * by, 7 + rise + Math.sin(a) * by * 0.62, z] }
    for (let i = 0; i < n; i++) for (const z of [-2, 2]) {
      const [a, b, c, d] = [round(i, r, z), round(i + 1, r, z), round(i + 1, r + 2.2, z), round(i, r + 2.2, z)]
      if (z > 0) m.quad(i % 2 ? trim : paper, a, b, c, d)
      else m.quad(i % 2 ? trim : paper, d, c, b, a)
    }
    for (let i = 0; i < n; i++) {
      m.quad(iron, round(i, r + 2.2, -2), round(i, r + 2.2, 2), round(i + 1, r + 2.2, 2), round(i + 1, r + 2.2, -2))
      m.quad(ink, round(i + 1, r, -2), round(i + 1, r, 2), round(i, r, 2), round(i, r, -2))
    }
    m.box(gold, 0, 12 + rise, 0, 1.6, 1.6, 4.4)
  })
}

function blinds(m: Cut, spots: readonly TunnelSpot[], { trim }: { trim: string }): void {
  const inner = vault.map(([x, y]) => [x * 0.95, y - 0.2] as const)
  for (let i = 1; i < spots.length; i++) for (let k = 1; k < inner.length; k++) {
    const a = spots[i - 1]!, b = spots[i]!
    m.quad((i + k) % 2 ? cream : trim, high(a, inner[k - 1]!), high(b, inner[k - 1]!), high(b, inner[k]!), high(a, inner[k]!))
  }
}

/** The height of its crown, for what goes over it. */
export const CROWN = top
export const tunnel: TunnelHand = { frame, panes, gate, blinds }
