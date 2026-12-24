import { BufferGeometry, Float32BufferAttribute } from 'three'
import { cream, gold, ink, paper, random, type Cut, type V } from '../ink.ts'
import { TUNNEL_ART, type Broken, type Side, type TunnelHand, type TunnelInks, type TunnelSpot } from './seam.ts'

const { halfM: half, floorM: floor } = TUNNEL_ART

/** The vault across the tunnel on its right half, from the sill to the crown: metres to the right, and up. */
const wall: readonly (readonly [number, number])[] = [[half, 1.1], [half, 4.6], [half * 0.8, 7.4], [half * 0.42, 9], [0, 9.5]]

const across = ({ at, right }: TunnelSpot, x: number, y: number): V => [at[0] + right[0] * x, at[1] + y, at[2] + right[2] * x]
/** A place of the vault on a side: all of it over the sills goes up with the ride. */
const high = (s: TunnelSpot, side: number, [x, y]: readonly [number, number], out = 1): V => across(s, side * x * out, (y > 1.2 ? y + s.rise : y) * (y > 1.2 ? 0.5 + out / 2 : 1))
const between = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

function frame(m: Cut, spots: readonly TunnelSpot[], ribs: readonly TunnelSpot[], { frame: iron, trim }: TunnelInks): void {
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, b = spots[i]!
    // The bed the ride runs on, and to each side the low stone the panes stand in.
    m.quad(m.night ? '#6e6a5e' : '#cfae7c', across(a, -half, floor - 1.05), across(b, -half, floor - 1.05), across(b, half, floor - 1.05), across(a, half, floor - 1.05))
    for (const s of [-1, 1]) {
      const run = (color: string, x: number, y: number, u: number, v: number): void => { const q = [across(a, s * x, y), across(b, s * x, y), across(b, s * u, v), across(a, s * u, v)] as const; if (s > 0) m.quad(color, q[1], q[0], q[3], q[2]); else m.quad(color, ...q) }
      run(trim, half + 0.6, 0, half + 0.6, 0.75)
      run(paper, half + 0.6, 0.75, half - 0.35, 1.15)
      run(cream, half - 0.35, 1.15, half - 0.35, 0)
    }
  }
  for (const r of ribs) for (const s of [-1, 1]) for (let i = 1; i < wall.length; i++) m.beam(iron, high(r, s, wall[i - 1]!), high(r, s, wall[i]!), 0.42, 0.6)
  for (let i = 1; i < ribs.length; i++) {
    const a = ribs[i - 1]!, b = ribs[i]!
    m.beam(trim, high(a, 1, wall[4]!), high(b, 1, wall[4]!), 0.55)
    for (const s of [-1, 1]) m.beam(iron, high(a, s, wall[1]!), high(b, s, wall[1]!), 0.26)
    // Light lies on the panes in slanting strokes, a broad one and a thin one.
    if (!m.night) for (const s of [-1, 1]) for (const [t, w] of [[0.2, 0.16], [0.44, 0.05]] as const) {
      const low = (k: number): V => between(high(a, s, [half, 1.8], 1.012), high(b, s, [half, 1.8], 1.012), k), mid = (k: number): V => between(high(a, s, wall[1]!, 1.012), high(b, s, wall[1]!, 1.012), k), up = (k: number): V => between(high(a, s, wall[3]!, 1.012), high(b, s, wall[3]!, 1.012), k)
      m.quad('#ffffff', low(t), low(t + w), mid(t + w + 0.1), mid(t + 0.1))
      m.quad('#ffffff', mid(t + 0.1), mid(t + w + 0.1), up(t + w + 0.24), up(t + 0.24))
    }
  }
}

function panes(ribs: readonly TunnelSpot[], gone: (i: number, side: Side) => boolean = () => false): BufferGeometry {
  const p: number[] = [], c: number[] = [], shade = [[0.3, 0.72, 0.82], [0.42, 0.82, 0.88], [0.62, 0.93, 0.95], [0.82, 1, 1]]
  for (let i = 1; i < ribs.length; i++) for (const s of [-1, 1] as const) {
    if (gone(i - 1, s)) continue
    const a = ribs[i - 1]!, b = ribs[i]!
    for (let k = 1; k < wall.length; k++) {
      const q = [high(a, s, wall[k - 1]!), high(b, s, wall[k - 1]!), high(b, s, wall[k]!), high(a, s, wall[k]!)] as const
      for (const j of [0, 1, 2, 0, 2, 3]) { p.push(...q[j]!); c.push(...shade[k - 1]!) }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('color', new Float32BufferAttribute(c, 3))
  return g
}

function gate(m: Cut, { at, ahead, rise }: TunnelSpot, { frame: iron, trim }: TunnelInks): void {
  m.at(at, Math.atan2(ahead[0], ahead[2]), () => {
    const x = half + 1.2, top = 8.6 + rise
    // Two piers and a round head over them, thick enough that the fence dies in it.
    for (const s of [-1, 1]) {
      m.box(paper, s * x, top / 2, 0, 2.8, top, 4)
      m.box(trim, s * x, 0.8, 0, 3.4, 1.6, 4.6)
      m.box(iron, s * x, top + 0.4, 0, 3.6, 0.8, 4.8)
      m.post(gold, s * x, top + 0.8, 0, 0.9, 1.6, 0.15, 8)
    }
    const n = 10, r = half - 0.2, round = (i: number, by: number, z: number): V => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * by, top - 1.6 + Math.sin(a) * by * 0.6, z] }
    for (let i = 0; i < n; i++) {
      const hue = i % 2 ? trim : paper
      m.quad(hue, round(i, r, 2.1), round(i + 1, r, 2.1), round(i + 1, r + 2, 2.1), round(i, r + 2, 2.1))
      m.quad(hue, round(i + 1, r, -2.1), round(i, r, -2.1), round(i, r + 2, -2.1), round(i + 1, r + 2, -2.1))
      m.quad(iron, round(i, r + 2, 2.1), round(i + 1, r + 2, 2.1), round(i + 1, r + 2, -2.1), round(i, r + 2, -2.1))
      m.quad(ink, round(i + 1, r, 2.1), round(i, r, 2.1), round(i, r, -2.1), round(i + 1, r, -2.1))
    }
  })
}

function blinds(m: Cut, spots: readonly TunnelSpot[], { trim }: TunnelInks): void {
  for (let i = 1; i < spots.length; i++) for (const s of [-1, 1] as const) for (let k = 1; k < wall.length; k++) {
    const a = spots[i - 1]!, b = spots[i]!, q = [high(a, s, wall[k - 1]!, 0.94), high(b, s, wall[k - 1]!, 0.94), high(b, s, wall[k]!, 0.94), high(a, s, wall[k]!, 0.94)] as const, hue = i % 2 ? cream : trim
    if (s > 0) m.quad(hue, q[1], q[0], q[3], q[2])
    else m.quad(hue, ...q)
  }
}

/** A place on the pane between two ribs: `t` of the way on, `u` of the way from the sill to the crown. */
const onPane = (a: TunnelSpot, b: TunnelSpot, side: Side, t: number, u: number, out = 0.99): V => {
  const k = Math.min(wall.length - 2, Math.floor(u * (wall.length - 1))), v = u * (wall.length - 1) - k, at = (s: TunnelSpot): V => between(high(s, side, wall[k]!, out), high(s, side, wall[k + 1]!, out), v)
  return between(at(a), at(b), t)
}
const PALE = '#e9f4f2'
function cracks(m: Cut, a: TunnelSpot, b: TunnelSpot, side: Side, broken: Broken, seed: number): void {
  if (!broken) return
  const r = random(seed * 7919 + (side > 0 ? 3 : 1)), t0 = 0.3 + r() * 0.4, u0 = 0.2 + r() * 0.16
  const line = (t: number, u: number, x: number, y: number, wide: number): void => { const p = onPane(a, b, side, t, u), q = onPane(a, b, side, x, y); m.beam(PALE, p, q, wide) }
  if (broken < 3) {
    const arms = broken === 1 ? 7 : 11, far = broken === 1 ? 0.26 : 0.7
    for (let i = 0; i < arms; i++) {
      const way = (i / arms) * 2 * Math.PI + r() * 0.5
      let [t, u] = [t0, u0]
      for (let k = 0; k < (broken === 1 ? 2 : 4); k++) {
        const l = (far / (broken === 1 ? 2 : 4)) * (0.7 + r() * 0.6), w = way + (r() - 0.5) * 0.7, x = Math.min(0.98, Math.max(0.02, t + Math.cos(w) * l)), y = Math.min(0.97, Math.max(0.02, u + Math.sin(w) * l * 0.6))
        line(t, u, x, y, broken === 1 ? 0.07 : 0.06)
        ;[t, u] = [x, y]
      }
    }
    if (broken === 2) for (const ring of [0.1, 0.24]) for (let i = 0; i < 9; i++) { const p = (k: number): [number, number] => [Math.min(0.98, Math.max(0.02, t0 + Math.cos((k / 9) * 2 * Math.PI) * ring)), Math.min(0.97, Math.max(0.02, u0 + Math.sin((k / 9) * 2 * Math.PI) * ring * 0.6))]; line(...p(i), ...p(i + 1), 0.05) }
    return
  }
  // Teeth all round the frame, and the rest of it on the ground inside.
  const tooth = (t: number, u: number, x: number, y: number, p: number, q: number): void => { const [A, B, C] = [onPane(a, b, side, t, u), onPane(a, b, side, x, y), onPane(a, b, side, p, q)]; m.tri(PALE, A, B, C); m.tri('#9fc4c4', C, B, A) }
  for (let i = 0; i < 9; i++) { const t = i / 9, w = 1 / 9; tooth(t, 0, t + w, 0, t + w * r(), 0.04 + r() * 0.12); if (i % 2) tooth(t + w, 0.97, t, 0.97, t + w * r(), 0.97 - 0.05 - r() * 0.13) }
  for (let i = 0; i < 6; i++) { const u = i / 6.4, w = 1 / 6.4; tooth(0, u + w, 0, u, 0.03 + r() * 0.1, u + w * r()); tooth(1, u, 1, u + w, 0.97 - r() * 0.1, u + w * r()) }
  for (let i = 0; i < 16; i++) {
    const along = between(a.at, b.at, r()), o = side * (half - 1 - r() * 4.4), s = 0.16 + r() * 0.4, w = r() * 6.28, y = floor - 1
    const p = (k: number, by: number): V => [along[0] + a.right[0] * o + Math.cos(w + k) * by, along[1] + y, along[2] + a.right[2] * o + Math.sin(w + k) * by]
    m.tri(i % 3 ? PALE : '#9fc4c4', p(0, s), p(4.1, s * 0.8), p(2.2, s))
  }
}

export const tunnel: TunnelHand = { frame, panes, gate, blinds, cracks }
