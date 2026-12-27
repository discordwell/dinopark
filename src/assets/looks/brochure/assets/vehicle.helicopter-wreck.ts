import { Euler, Vector3 } from 'three'
import { airframe } from '../airframe.ts'
import { Cut, define, flat, instance, loft, nightOnly, PI, tile, type V } from '../kit.ts'

const soot = '#0c191e',
  metal = '#788985',
  rib = '#9db0a7',
  paint = '#345760',
  stripe = '#dddabb',
  glass = '#62868b'

// The two pads took different hits. Work in the aircraft's undamaged
// coordinates, then buckle each hard point as it strikes the tarmac.
function hull(m: Cut, nose: boolean) {
  const rotation = new Euler(nose ? 0.43 : 0.15, nose ? -0.15 : 0.09, nose ? -0.33 : 0.72, 'YXZ')
  const place = (x: number, y: number, z: number): V => {
    const p = new Vector3(x, y - 1.75, z).applyEuler(rotation)
    return [p.x, Math.max(0.08, p.y + (nose ? 1.76 : 1.3)), p.z]
  }
  function shell(i: number, j: number): V {
    const [z, y, w, h] = airframe[i]!,
      a = (j * PI) / 8
    const edge = i === 2 ? 0.39 * Math.sin(j * PI * 0.75) : 0
    const dent = i === 8 && (j + 16) % 16 > 8 ? 0.62 : 1
    return place(w * Math.sin(a) * dent, y + h * Math.cos(a) * dent, z + edge)
  }
  m.surface = tile.aircraft
  for (let i = 2; i < 10; i++) {
    for (let j = 0; j < 16; j++) {
      const a = Math.min(j, 15 - j)
      const windscreen = i >= 6 && i <= 8 && a >= 1 && a <= 3
      const side = i >= 4 && i <= 5 && a >= 2 && a <= 3
      const c = a === 4 ? stripe : a === 0 ? metal : a > 4 ? paint : '#223c42'
      const p = shell(i, j),
        q = shell(i + 1, j),
        r = shell(i + 1, j + 1),
        s = shell(i, j + 1)
      if (windscreen || side) {
        const broken = (i + j + (nose ? 1 : 0)) % 3 === 0
        m.tri(broken || (i === 7 && a === 2) ? glass : soot, p, q, s)
        m.tri(!broken && a === 2 ? '#314f59' : soot, q, r, s)
      } else m.quad(i === 2 ? soot : c, p, q, r, s)
      if (i === 2) m.tri(soot, p, s, place(0, 2, -2))
    }
  }
  for (const i of [4, 6, 8])
    for (let j = -4; j < 4; j++) {
      if (i === 8 && j === -2) continue
      m.beam(rib, shell(i, j), shell(i, j + 1), 0.059)
    }
  for (const s of [-1, 1]) {
    // Jagged glass and rubber glazing bars stay legible under the bent spar.
    for (let j = 4; j <= 7; j++) m.beam(rib, shell(j, s * 2), shell(j + 1, s * 2), 0.065)
    m.beam(metal, shell(5, s * 2), shell(5, s * 4), 0.064)
    m.beam(stripe, shell(6, s * 2), shell(7, s * 3), 0.03)
    m.beam(metal, shell(4, s * 4), shell(6, s * 4), 0.073)
    m.beam(rib, shell(6, s), shell(8, s), 0.061)
    // Twin engine shrouds, with the cowl burned through on the struck side.
    m.beam(s === 1 ? soot : metal, place(s * 0.43, 2.94, -1.36), place(s * 0.43, 2.97, 0.84), 0.66, 0.71)
    m.beam(rib, place(s * 0.44, 3.27, -0.9), place(s * 0.44, 3.29, 0.68), 0.095)
    // The far skid is still recognisable, the other folds under the cabin.
    const x = s * 1.43
    const skid = (z: number) => place(x, 0.12, z)
    m.beam(metal, skid(-1.95), skid(2.59), 0.16)
    m.beam(stripe, skid(2.59), place(x, 0.41, 2.98), 0.14)
    for (const z of [-1.12, 1.82]) m.beam(metal, place(s * 0.74, 0.98, z), skid(z + 0.13), 0.13)
    m.beam(soot, place(s * 0.25, 2.21, -2.01), place(s * 0.16, 1.94, -2.95), 0.076)
  }
  // Ruptured stripe, blackened edges and the two exposed mounts.
  for (const s of [-1, 1]) {
    const a = shell(5, s * 4),
      b = shell(5, s * 5)
    m.tri(soot, place(1.27 * s, 1.74, 0.33), place(1.27 * s, 1.74, 1.21), place(1.21 * s, 1.18, 0.7))
    m.beam(soot, a, b, 0.073)
    m.beam(metal, shell(7, s * 2), shell(7, s * 4), 0.06)
    for (const z of [-1.16, -0.86, -0.56]) {
      m.beam(soot, place(s * 0.79, 2.87, z), place(s * 0.79, 3.19, z + 0.09), 0.104)
    }
  }
  // The severed controls hang from the torn boom joint.
  for (const s of [-1, 1]) {
    const a = place(0.27 * s, 2.22, -2.31)
    const b: V = [a[0] + 0.4 * s, 0.19, -2.63]
    m.beam(s === 1 ? soot : '#aa7951', a, b, 0.065)
    m.beam(soot, b, [b[0] + 0.55 * s, 0.1, -2.86], 0.06)
  }
  // Rotor hub torn sideways. One tip has struck the ground. The second
  // blade has folded back on its root. Both show the original pale ends.
  const hub = place(0.19, 3.89, 0.64)
  m.beam(metal, place(0, 2.66, 0.36), hub, 0.23)
  m.post(rib, ...hub, 0.34, 0.19, 0.34, 6)
  function blade(a: V, b: V, c: V) {
    m.beam(metal, hub, a, 0.31, 0.122)
    m.beam('#576965', a, b, 0.32, 0.1)
    m.beam(stripe, b, c, 0.335, 0.106)
  }
  if (nose) {
    blade(place(-0.6, 3.86, -0.89), [0.31, 1.89, -3.75], [0.29, 1.51, -4.19])
    blade(place(0.31, 3.94, 2.09), [1.61, 0.64, 4.56], [1.59, 0.11, 4.89])
    m.beam(metal, hub, [2.95, 3.67, -0.43], 0.27, 0.11)
  } else {
    blade([-2.34, 2.85, 1.42], [-3.22, 0.54, 3.51], [-3.41, 0.08, 3.97])
    blade([-2.28, 2.53, -1.09], [-1.98, 1.28, -3.54], [-2.01, 0.97, -4.02])
    m.beam(rib, hub, [-2.76, 3.49, -0.25], 0.28, 0.12)
  }
}

function brokenTail(m: Cut, nose: boolean) {
  m.at([nose ? 1.45 : -1.94, 0.06, -2.16], nose ? -0.17 : 0.24, () => {
    loft(
      m,
      [
        [-3.75, 0.4, 0.12, 0.14],
        [-2.04, 0.42, 0.23, 0.24],
        [0, 0.45, 0.42, 0.42],
      ],
      (i, j) => (j === 2 || j === 5 ? stripe : i === 0 ? metal : paint),
    )
    m.box(metal, 0, 0.4, -2.22, 2.82, 0.135, 0.62)
    for (const s of [-1, 1]) {
      const x = s * 0.09
      m.quad(paint, [x, 0.34, -2.91], [x, 0.34, -4.02], [x, 2.04, -4.17], [x, 2.04, -3.63])
      m.quad(stripe, [x * 1.1, 1.08, -3.28], [x * 1.1, 1.08, -4.13], [x * 1.1, 1.34, -4.14], [x * 1.1, 1.34, -3.44])
    }
    m.beam(metal, [-0.38, 0.48, -3.63], [0.38, 0.48, -3.63], 0.21)
    const x = nose ? 0.39 : -0.39
    m.beam(stripe, [x, 0.08, -3.19], [x, 1.19, -4.16], 0.114)
    m.beam(stripe, [x, 0.07, -4.06], [x, 1.04, -3.02], 0.114)
    m.beam(soot, [0, 0.58, -0.12], [0.15, 0.89, 0.47], 0.11)
  })
}

/** 0 rolled, 1 nose down; and by day, where it lies there still the morning after (R409), 2 and 3 the same two. */
export default define('vehicle.helicopter-wreck', (press, variant) => {
  if (!press.night && variant < 2) return nightOnly(press)
  const m = new Cut(press),
    nose = variant % 2 === 1
  m.surface = tile.aircraft
  m.disc('#19211c', 0, 0.01, 0, 7, 7, 32)
  // Hardstand paint under the skid marks.
  const rim = (j: number, r: number): V => [r * Math.sin((PI * j) / 16), 0.019, r * Math.cos((PI * j) / 16)]
  for (let i = 0; i < 32; i++) m.quad(rib, rim(i, 5.74), rim(i, 6.16), rim(i + 1, 6.16), rim(i + 1, 5.74))
  for (const x of [-1.53, 1.53]) flat(m, metal, x, 0.023, 0, 0.57, 5.4)
  flat(m, metal, 0, 0.023, 0, 2.5, 0.63)
  m.disc('#10191a', 0, 0.032, -0.8, 2.14, 3.4, 24, 0.13)
  hull(m, nose)
  brokenTail(m, nose)
  m.beam(metal, [1.46, 0.09, 2.14], [3.68, 0.09, -1.92], 0.31, 0.094)
  m.beam(stripe, [3.68, 0.09, -1.92], [3.94, 0.09, -2.42], 0.32, 0.11)
  return instance(m.finish(false))
})
