/** The journey's things by this lane's own hand (./seam.ts). */
import { Cut, blue, cream, gold, ink, mint, paper, PI, red, sea, tile, type V } from '../ink.ts'
import type { JeepLook, JourneyHand } from './seam.ts'

const rubber = '#202738', dark = '#1b2a33', leather = '#5a4030', dial = '#f0dfae', glassEdge = '#9fc4c4'

function tyre(m: Cut): void {
  m.lathe(rubber, [[-0.19, 0.377, 0.377], [-0.124, 0.47, 0.47], [0.123, 0.47, 0.47], [0.189, 0.388, 0.388]], 12)
  m.post(paper, 0, 0.191, 0, 0.29, 0.025, 0.263, 10)
  m.post(sea, 0, 0.21, 0, 0.207, 0.026, 0.178, 8)
  m.post(gold, 0, 0.229, 0, 0.086, 0.03, 0.078, 6)
}

/** One of its doors, hung at its front edge: a painted panel, a frame with nothing in it, the handle. */
function door(m: Cut, s: number, open: boolean, inside: boolean): void {
  m.at([s * 0.87, 0, 0.6], open ? s * 1.15 : 0, () => {
    m.box(blue, 0, 0.94, -0.48, 0.07, 0.62, 0.96)
    m.box(paper, s * 0.002, 0.7, -0.48, 0.076, 0.1, 0.96)
    if (inside) { m.box(leather, -s * 0.045, 0.96, -0.48, 0.03, 0.42, 0.8); m.box(ink, -s * 0.075, 1.08, -0.62, 0.05, 0.05, 0.34) }
    else m.box(ink, s * 0.05, 1.14, -0.82, 0.04, 0.05, 0.16)
    m.beam(ink, [0, 1.25, -0.02], [0, 1.8, -0.3], 0.05)
    m.beam(ink, [0, 1.25, -0.94], [0, 1.8, -0.94], 0.05)
    m.beam(ink, [0, 1.8, -0.3], [0, 1.8, -0.94], 0.05)
    m.box(ink, 0, 1.26, -0.48, 0.09, 0.04, 0.96)
  })
}

function jeep(m: Cut, { door: ajar, within, lamps, struck }: JeepLook): void {
  const dent = struck === 0 ? 0 : struck === 1 ? 0.05 : 0.12
  // Its frame, sills and bumpers.
  m.box(rubber, 0, 0.483, 0.025, 1.76, 0.294, 3.68)
  m.box(ink, 0, 0.608, 0.051, 1.88, 0.122, 3.94)
  m.at([0, 0.504, 2.086], 0, () => { m.box(ink, 0, 0, 0, 2.276, 0.216, 0.274); m.panel(cream, 0, 0, 0.141, 2.19, 0.12) }, 1, -dent)
  m.box(ink, 0, 0.483, -1.939, 2.268, 0.21, 0.225)
  for (const s of [-1, 1]) {
    m.box(ink, s * 1.01, 0.434, 0.019, 0.305, 0.086, 1.338)
    for (const z of [-1.272, 1.368]) {
      m.at([s * 1.013, 0.47 - (struck === 2 && s > 0 && z > 0 ? 0.13 : 0), z], struck === 2 && s > 0 && z > 0 ? 0.35 : 0, () => tyre(m), 1, (-s * PI) / 2)
      m.box(sea, s * 1.02, 0.999, z, 0.476, 0.106, 1.007)
      for (const f of [-1, 1]) m.beam(sea, [s * 1.015, 0.997, z + f * 0.475], [s * 1.015, 0.778, z + f * 0.611], 0.435, 0.098)
    }
  }
  // The bonnet, a ridge down its middle that the eye drives along, its lamps and its grille.
  m.box(blue, 0, 0.924, 1.354, 1.834, 0.61, 1.409)
  m.at([0, 1.235, 0.69], 0, () => {
    m.box(paper, 0, 0, 0.695, 1.88, 0.09, 1.39)
    m.box(red, 0, 0.055, 0.695, 0.42, 0.03, 1.38)
    m.box(ink, 0, 0.085, 1.3, 0.1, 0.09, 0.14)
    if (struck > 0) for (const x of [-0.5, -0.3, -0.1]) m.tri(rubber, [x, 0.075, 0.1], [x + 0.1, 0.075, 0.1], [x + 0.45, 0.075, 1.2])
  }, 1, dent, -dent * 1.6)
  m.box(ink, 0, 0.907, 2.062, 1.894, 0.48, 0.103)
  for (let j = -3; j <= 3; j++) m.panel(paper, 0.114 * j, 0.904, 2.122, 0.043, 0.287)
  for (const s of [-1, 1]) m.at([s * 0.674, 0.948, 2.11], 0, () => {
    const burns = lamps === 2 || (lamps === 1 && s > 0)
    m.post(sea, 0, 0, 0, 0.197, 0.069, 0.208, 10)
    if (burns) m.surface = tile.lit
    m.post(burns ? paper : dark, 0, 0.045, 0, 0.17, 0.042, 0.15, 10)
    m.surface = tile.enamel
  }, 1, 0, PI / 2)
  // The body behind the seats, open above its sides to the canopy.
  m.box(blue, 0, 0.8, -1.86, 1.82, 0.42, 0.08)
  for (const s of [-1, 1]) { m.box(blue, s * 0.88, 0.95, -1.09, 0.07, 0.69, 1.5); m.box(paper, s * 0.885, 0.74, -1.09, 0.076, 0.1, 1.5) }
  m.box(dark, 0, 0.66, -0.45, 1.72, 0.05, 2.7)
  m.at([0, 1.106, -2.021], 0, () => tyre(m), 0.91, 0, -PI / 2)
  m.box(dark, 0, 0.86, -1.35, 0.9, 0.36, 0.6)
  // Two seats, a roll bar, and the canopy on its four posts.
  for (const s of [-1, 1]) {
    m.box(leather, s * 0.44, 0.84, -0.14, 0.56, 0.16, 0.52)
    m.at([s * 0.44, 0.9, -0.42], 0, () => m.box(leather, 0, 0.3, 0, 0.54, 0.62, 0.13), 1, 0, -0.14)
    m.beam(ink, [s * 0.86, 1.25, -0.5], [s * 0.86, 1.84, -0.5], 0.07)
    m.beam(ink, [s * 0.86, 1.25, -1.8], [s * 0.86, 1.84, -1.8], 0.06)
    m.beam(ink, [s * 0.86, 1.2, 0.68], [s * 0.82, 1.84, 0.4], 0.075)
  }
  m.beam(ink, [-0.86, 1.82, -0.5], [0.86, 1.82, -0.5], 0.07)
  m.at([0, 1.87, -0.68], 0, () => {
    if (struck < 2) { m.box(paper, 0, 0, 0, 1.92, 0.05, 2.45); m.box(red, 0, 0.03, 0, 1.8, 0.03, 2.3) }
    else for (const [x, z, w] of [[-0.62, 0.2, 0.6], [0.66, -0.5, 0.5]] as const) m.box(paper, x, -0.03, z, w, 0.04, 1.4)
    if (within) for (let i = 0; i < 4; i++) m.beam(ink, [-0.9, -0.05, -1 + i * 0.7], [0.9, -0.05, -1 + i * 0.7], 0.035)
  }, 1, dent)
  door(m, 1, ajar === 1, within)
  if (struck < 2) door(m, -1, false, within)
  // The windscreen: a frame, a bar in its middle, a wiper; no glass is drawn that he would look at in place of the road.
  const foot: V = [0, 1.24, 0.66], head: V = [0, 1.82, 0.4]
  m.box(ink, 0, 1.2, 0.68, 1.74, 0.09, 0.1)
  m.box(ink, 0, 1.83, 0.4, 1.74, 0.07, 0.08)
  m.beam(ink, foot, head, 0.045)
  for (const x of [0.3, -0.5]) m.beam(rubber, [x, 1.25, 0.69], [x + 0.36, 1.5, 0.58], 0.022)
  if (struck > 0) for (const [x, y] of [[0.2, 0.5], [0.62, 0.38], [0.74, 0.1], [0.3, 0.06]] as const) m.tri(glassEdge, [0.44, 1.52, 0.55], [0.47, 1.55, 0.54], [0.44 + (x - 0.44) * 1.2, 1.3 + y, 0.64 - y * 0.42])
  else m.beam(glassEdge, [-0.8, 1.27, 0.65], [0.8, 1.27, 0.65], 0.012)
  // The dash: a shelf, two dials that glow once it runs, the key, a handle to hold, a wireless that says nothing.
  m.box(dark, 0, 1.1, 0.54, 1.7, 0.2, 0.22)
  m.box(sea, 0, 1.205, 0.52, 1.72, 0.03, 0.28)
  if (lamps > 0 && within) m.surface = tile.lit
  for (const [x, r] of [[0.58, 0.062], [0.4, 0.05]] as const) m.at([x, 1.12, 0.428], 0, () => m.post(dial, 0, 0, 0, r, 0.014, r, 12), 1, 0, PI / 2)
  m.surface = tile.enamel
  for (const [x, r, a] of [[0.58, 0.05, 0.7], [0.4, 0.04, -0.5]] as const) m.beam(red, [x, 1.12, 0.418], [x + r * Math.sin(a), 1.12 + r * Math.cos(a), 0.418], 0.008)
  m.box(gold, 0.16, 1.08, 0.425, 0.05, 0.035, 0.03)
  m.box(mint, -0.1, 1.1, 0.425, 0.22, 0.09, 0.02)
  m.beam(ink, [-0.62, 1.12, 0.4], [-0.3, 1.12, 0.4], 0.03)
  // The lever between the seats, and the column the wheel stands on.
  m.beam(ink, [0.02, 0.7, 0.1], [0.06, 1.02, 0.02], 0.028)
  m.post(red, 0.06, 1.05, 0.02, 0.035, 0.06, 0.03, 8)
  m.beam(ink, [0.44, 1.0, 0.52], [0.44, 1.19, 0.375], 0.05)
}

function wheel(m: Cut): void {
  const R = 0.205, n = 14
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI
    m.beam(rubber, [R * Math.sin(a), R * Math.cos(a), 0], [R * Math.sin(b), R * Math.cos(b), 0], 0.032)
  }
  for (const a of [PI / 2, -PI / 2, PI]) m.beam(ink, [0, 0, 0.02], [R * Math.sin(a), R * Math.cos(a), 0], 0.028, 0.016)
  m.at([0, 0, 0.012], 0, () => m.post(red, 0, 0, 0, 0.045, 0.03, 0.05, 10), 1, 0, PI / 2)
}

/** Puffs one over another, each a flat many-sided disc a little nearer than the one below it. */
function smoke(m: Cut, strength: 1 | 2 | 3): void {
  const wide = [16, 30, 52][strength - 1]!, high = [110, 165, 190][strength - 1]!, n = 9 + strength * 4
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), y = 4 + high * t, r = wide * (0.24 + 0.76 * t ** 0.8) * (0.8 + 0.2 * Math.sin(i * 2.4)), x = high * 0.32 * t * t + wide * 0.16 * Math.sin(i * 1.9)
    const [cr, cg, cb] = t < 0.12 ? [0xb8, 0x4a, 0x24] : t < 0.24 ? [0x6e, 0x38, 0x2c] : t < 0.4 ? [0x3a, 0x34, 0x38] : [0x22, 0x2a, 0x32]
    const ink2 = `#${[cr, cg, cb].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    const sides = 9
    for (let k = 0; k < sides; k++) {
      const p = (j: number): V => { const a = (j / sides) * 2 * PI; return [x + r * Math.sin(a) * (1 + 0.16 * Math.sin(j * 2.7 + i)), y + r * 0.72 * Math.cos(a) * (1 + 0.12 * Math.cos(j * 3.1 + i)), 0.4 * (n - i)] }
      m.tri(ink2, [x, y, 0.4 * (n - i)], p(k), p(k + 1))
    }
  }
}

function bridge(m: Cut): void {
  const plank = ['#8b6a44', '#7a5b3a', '#94744d'], beam = '#54402c'
  const deck = (from: number, to: number, drop: (z: number) => number, lean: number): void => {
    for (let i = 0, z = from; z < to - 0.01; z += 0.42, i++) if ((i * 7) % 11 !== 3) m.at([0, drop(z), z + 0.2], 0, () => m.box(plank[i % 3]!, ((i * 5) % 3 - 1) * 0.09, -0.06, 0, 6.2, 0.1, 0.38), 1, lean * ((i * 3) % 5 - 2) * 0.02)
    for (const x of [-2.6, 0, 2.6]) m.beam(beam, [x, drop(from) - 0.25, from], [x, drop(to) - 0.25, to], 0.3)
  }
  const sag = (z: number): number => (z < -2.2 ? 0 : (z + 2.2) * -0.55)
  deck(-8.5, -2.2, () => 0, 0)
  deck(-2.2, -0.6, sag, 3)
  deck(3.4, 8.5, (z) => (z < 5 ? (5 - z) * -0.7 : 0), 1)
  for (const z of [-7.9, -5.2, 5.6, 7.9]) for (const x of [-2.9, 2.9]) m.beam(beam, [x, 1.05, z], [x, -2.7, z], 0.24)
  for (const s of [-1, 1]) {
    m.beam(plank[0]!, [s * 2.95, 0.98, -8.4], [s * 2.95, 0.98, -4], 0.12, 0.16)
    m.beam(plank[1]!, [s * 2.95, 0.98, -4], [s * 3.3, -0.9, -0.4], 0.1, 0.14)
    m.beam(plank[0]!, [s * 2.95, 0.98, 5.2], [s * 2.95, 0.98, 8.4], 0.12, 0.16)
  }
  // What fell lies in the water.
  for (const [x, z, a] of [[-1.4, 0.8, 0.5], [0.8, 1.6, -0.7], [1.9, 0.2, 0.2]] as const) m.at([x, -2.3, z], a, () => m.box(plank[1]!, 0, 0, 0, 3.4, 0.1, 0.36), 1, 0.12)
  // Boards across its mouth, somebody's warning.
  m.at([0, 0.55, -7.4], 0.12, () => { m.box(red, 0, 0.3, 0, 3.4, 0.24, 0.07); m.box(paper, -0.6, 0.3, 0.04, 0.5, 0.24, 0.02); m.box(paper, 0.7, 0.3, 0.04, 0.5, 0.24, 0.02); for (const x of [-1.3, 1.3]) m.beam(beam, [x, -0.55, 0.3], [x, 0.5, 0], 0.09) })
}

export const own: JourneyHand = { jeep, wheel, smoke, bridge }
