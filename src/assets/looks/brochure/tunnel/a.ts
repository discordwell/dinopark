import { gold, ink, mint, paper, sea, tile, type Cut } from '../ink.ts'
import { TUNNEL_ART, type Side, type TunnelHand, type TunnelInks, type TunnelSpot } from './seam.ts'
import { mix, panes, point, rim, sheet, sides } from './a-vault.ts'
import { gate } from './a-gate.ts'
import { cracks } from './a-break.ts'

const coal = '#192e35', zinc = '#84a9ae'

// A narrow box section all the way up and over. The broader ribs carry
// the ridge at every other joint. Each half has 32 faces and 12 of fittings.
function rib(m: Cut, p: TunnelSpot, i: number, c: TunnelInks) {
  const main = i % 2 === 0, w = main ? 0.3 : 0.115
  const iron = m.night ? '#17202a' : c.frame, face = m.night ? zinc : c.frame
  const trim = m.night ? '#ae8052' : c.trim
  for (const s of sides) {
    const at = (j: number, out: number, u: number) => rim(p, s, j, out, u * w)
    for (let j = 0; j < 4; j++) {
      const k = j + 1
      for (const d of sides) {
        m.quad(iron, at(j, -0.24, d), at(k, -0.24, d), at(k, 0.15, d), at(j, 0.15, d))
      }
      m.quad(face, at(j, 0.15, -1), at(j, 0.15, 1), at(k, 0.15, 1), at(k, 0.15, -1))
      m.quad(m.night ? '#07161c' : ink, at(j, -0.24, -1), at(j, -0.24, 1), at(k, -0.24, 1), at(k, -0.24, -1))
    }
    // Splayed castings above the foot and at the spring of the arch.
    const plate = (x: number, y: number, h: number, bottom: number, top: number, color: string) => {
      const corner = (v: number, u: number) => point(p, x * s, y + v, u)
      m.quad(color, corner(0, -bottom), corner(0, bottom), corner(h, top), corner(h, -top))
    }
    for (const x of m.night ? [5.74] : [5.74, 6.17]) {
      plate(x, 0.88, 0.8, w + 0.38, w, iron)
      plate(x, p.rise + 5.51, 0.59, w, w + 0.29, iron)
      plate(x + (x > 6 ? 0.02 : -0.02), p.rise + 5.83, 0.27, w + 0.2, w + 0.29, trim)
    }
    if (m.night) {
      const y = p.rise + 5.4, w2 = w * 0.51
      m.wash('#0b141d', '#50707c', point(p, s * 5.73, 1.11, -w2), point(p, s * 5.73, 1.11, w2),
        point(p, s * 5.73, y, w2), point(p, s * 5.73, y, -w2))
      plate(5.72, 1.14, 0.14, 0.1, 0.1, zinc)
      plate(5.72, y - 0.14, 0.14, 0.1, 0.1, zinc)
    }
  }
}

// The walk has dry joints and two inset gutters. Its outer lip is the foot
// of the glazing. All of this stays on the ground when the track climbs.
function walk(m: Cut, a: TunnelSpot, b: TunnelSpot, i: number, c: TunnelInks) {
  const run = (color: string, x: number, y: number, u: number, v: number) =>
    m.quad(color, point(a, x, y), point(b, x, y), point(b, u, v), point(a, u, v))
  if (m.night) m.surface = tile.armour
  const floor = m.night ? (i % 2 ? '#24323c' : '#1e2930') : '#10465b'
  run(floor, -5.67, 0.18, 5.67, 0.18)
  if (m.night) {
    const seam = (u: number, v: number) => mix(point(a, u, 0.19), point(b, u, 0.19), v)
    m.quad('#080e12', seam(-5.6, 0), seam(5.6, 0), seam(5.6, 0.038), seam(-5.6, 0.038))
    run('#080e12', -0.04, 0.19, 0.04, 0.19)
  }
  for (const s of sides) {
    if (m.night) m.surface = tile.lip
    const edge = (color: string, x: number, y: number, u: number, v: number) => run(color, x * s, y, u * s, v)
    const frame = m.night ? '#425257' : c.frame
    edge(m.night ? coal : sea, 4.76, 0.2, 5.68, 0.2)
    edge(m.night ? zinc : paper, 4.65, 0.21, 4.8, 0.21)
    edge(ink, 5.6, 0.16, 5.6, 0.85)
    edge(frame, 5.6, 0.85, 6.4, 0.85)
    edge(frame, 6.4, 0.85, 6.4, 0.41)
    edge(ink, 6.4, 0.41, 6.4, 0)
    if (m.night) {
      for (const u of [0.13, 0.63]) {
        const slat = (x: number, t: number) => mix(point(a, s * x, 0.22), point(b, s * x, 0.22), u + t)
        m.quad('#506869', slat(4.94, 0), slat(5.47, 0), slat(5.47, 0.23), slat(4.94, 0.23))
      }
    }
  }
}

// Reflections are on the outside of the panes, away from the line of
// sight through the shoulder of the arch to the tops of the cars.
function reflections(m: Cut, a: TunnelSpot, b: TunnelSpot, s: Side, i: number) {
  const x = (i * 3 + s + 1) % 5 * 0.08 + 0.08
  if (i % 4 !== 2) {
    const sky = sheet(a, b, s, 2, 0.044), k = i % 3 === 2 ? 0.27 : 0.13
    m.wash('#baffff', '#ffffff', sky(x, 0.08), sky(x + k, 0.08), sky(x + k + 0.29, 0.94), sky(x + 0.32, 0.94))
    m.tri('#eeffff', sky(x + k + 0.07, 0.12), sky(x + k + 0.13, 0.12), sky(x + k + 0.31, 0.86))
  } else {
    const high = sheet(a, b, s, 3, 0.04)
    if (s > 0) {
      for (const d of sides) {
        m.tri('#ffffff', high(0.42, 0.41), high(0.56, 0.57), high(0.49 - 0.2 * d, 0.49 + 0.39 * d))
        m.tri('#ffffff', high(0.44, 0.6), high(0.54, 0.38), high(0.49 + 0.16 * d, 0.49 + 0.23 * d))
      }
    } else {
      m.quad('#dfffff', high(0.28, 0.23), high(0.44, 0.23), high(0.68, 0.69), high(0.59, 0.69))
    }
  }
  if (i % 3 !== 1) {
    const wall = sheet(a, b, s, 0, 0.042)
    const y = i % 3 ? 0.35 : 0.55
    m.wash(mint, '#eaffff', wall(x, 0.08), wall(x + 0.07, 0.08), wall(x + 0.6 * y, y), wall(x + 0.39 * y, y))
    m.tri(mint, wall(x + 0.12, 0.13), wall(x + 0.12 + 0.6 * y, y), wall(x + 0.06 + 0.6 * y, y))
  }
}

function footlight(m: Cut, a: TunnelSpot, b: TunnelSpot, s: Side) {
  const on = (u: number, y: number, x = 5.56) => mix(point(a, s * x, y), point(b, s * x, y), u)
  const surface = m.surface
  m.surface = tile.lens
  m.quad('#d7974c', on(0.34, 0.42), on(0.66, 0.42), on(0.66, 0.66), on(0.34, 0.66))
  // Three small catches of the slit lamp on the wet stone.
  for (const [u, v, end] of [[0.37, 0.41, 4.08], [0.46, 0.54, 3.01], [0.6, 0.63, 3.88]] as const) {
    m.wash('#a76d36', '#2c3030', on(u, 0.24, 4.64), on(v, 0.24, 4.64), on(v - 0.012, 0.24, end), on(u + 0.012, 0.24, end))
  }
  m.surface = surface
}

function roof(m: Cut, a: TunnelSpot, b: TunnelSpot, i: number, c: TunnelInks) {
  const trim = m.night ? '#525b58' : c.trim
  const strip = (color: string, x: number, y: number, u: number, v: number) =>
    m.quad(color, point(a, x, y + a.rise), point(b, x, y + b.rise), point(b, u, v + b.rise), point(a, u, v + a.rise))
  strip(m.night ? coal : ink, -0.39, 9.46, 0.39, 9.46)
  for (const s of sides) {
    strip(trim, 0.39 * s, 9.46, 0, 9.81)
    strip(m.night ? coal : ink, 3.17 * s, 8.98, 2.94 * s, 9.07)
    strip(m.night ? zinc : c.frame, 3.17 * s, 8.98, 2.94 * s, 9.16)
    if (!m.night) reflections(m, a, b, s, i)
    else if ((i + s) % 4 === 0) footlight(m, a, b, s)
  }
  // A low gilded lozenge at the broad ribs. Leave the spine smooth
  // enough to take a running foot.
  if (!m.night && i % 2 === 0) {
    const cap = (x: number, y: number, z: number) => point(b, x, b.rise + y, z)
    for (const s of sides) for (const d of sides) {
      const a = cap(0, 9.8, d * 1.17), tip = cap(s * 1.08, 9.48, 0)
      m.tri(s === d ? gold : '#ffe470', a, tip, cap(0, 10.18, 0))
      m.tri(ink, a, tip, cap(0, 9.45, 0))
    }
  }
}

const frame: TunnelHand['frame'] = (m, spots, ribs, c) => {
  const surface = m.surface
  for (let i = 1; i < spots.length; i++) {
    walk(m, spots[i - 1]!, spots[i]!, i, c)
  }
  if (m.night) m.surface = tile.armour
  for (const [i, p] of ribs.entries()) {
    rib(m, p, i, c)
    if (i) roof(m, ribs[i - 1]!, p, i, c)
  }
  m.surface = surface
}

// The blind gets only the centreline. Divide the bolt of cloth by the
// same walking distance as the ribs so no narrow stripes collect on a bend.
function bolt(spots: readonly TunnelSpot[]) {
  const distance = [0]
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!.at, b = spots[i]!.at
    distance.push(distance[i - 1]! + Math.hypot(b[0] - a[0], b[2] - a[2]))
  }
  const length = distance.at(-1)!, count = Math.max(1, Math.round(length / TUNNEL_ART.ribM))
  let j = 1
  return Array.from({ length: count + 1 }, (_, i): TunnelSpot => {
    const x = length * i / count
    while (j < spots.length - 1 && x > distance[j]!) j++
    const a = spots[j - 1]!, b = spots[j]!
    const t = (x - distance[j - 1]!) / (distance[j]! - distance[j - 1]! || 1)
    return { at: mix(a.at, b.at, t), right: mix(a.right, b.right, t), ahead: mix(a.ahead, b.ahead, t), rise: a.rise + t * (b.rise - a.rise) }
  })
}

const blinds: TunnelHand['blinds'] = (m, spots, c) => {
  if (spots.length < 2) return
  const folds = bolt(spots), contrast = c.trim === paper || c.trim === mint ? sea : paper
  for (let i = 1; i < folds.length; i++) for (const s of sides) {
    const a = folds[i - 1]!, b = folds[i]!
    const fabric = i % 2 ? contrast : c.trim
    for (let j = 1; j < 4; j++) {
      const cloth = sheet(a, b, s, j, -0.15)
      m.quad(fabric, cloth(0, 0), cloth(1, 0), cloth(1, 1), cloth(0, 1))
    }
    const wall = sheet(a, b, s, 0, -0.15)
    m.quad(fabric, wall(0, 0), wall(1, 0), wall(1, 1), wall(0, 1))
    const hem = sheet(a, b, s, 0, -0.1)
    const heights = [0.82, 0.65, 0.59, 0.65, 0.82]
    for (let k = 0; k < 4; k++) {
      const l = k / 4, r = (k + 1) / 4, y = heights[k]!, v = heights[k + 1]!
      m.quad(i % 2 ? c.trim : contrast, hem(l, y), hem(r, v), hem(r, 1), hem(l, 1))
      m.quad(ink, hem(l, y), hem(r, v), hem(r, v - 0.05), hem(l, y - 0.05))
    }
    m.quad(gold, hem(0, 0.05), hem(1, 0.05), hem(1, 0.12), hem(0, 0.12))
  }
}

export const handA: TunnelHand = { frame, panes, blinds, gate, cracks }
