// Houses cut to the line of the folded shutters. Local +Z is out of the street door.
import type { TownHouse, TownPane } from '../../../../core/data/townEnd.ts'
import { random, tile, type Cut, type V } from '../ink.ts'
import { roof, fittings, oars } from './a-roofs.ts'
import { about, wall } from './a-shore.ts'
import type { TownHand } from './seam.ts'

const tar = '#101415', iron = '#1b2122', edge = '#716f60'
const boards = [
  ['#454a47', '#51544e', '#373936', '#303434', '#646255'],
  ['#414f50', '#283738', '#4a5652', '#303735', '#5e635c'],
  ['#603f32', '#664b3d', '#47352d', '#342825', '#735347'],
] as const

// Draw a course in one or two lengths, leaving the door clear even in the foundation.
function face(m: Cut, h: TownHouse, r: () => number, seed: number, sunk: number, half: number, front: boolean) {
  const { eaves, door: d } = h
  const wood = boards[Math.abs(seed) % boards.length]!
  const stone = h.make === 'steps' ? 1.26 : h.make === 'shop' ? 0.43 : 0.57
  const span = (bottom: number, top: number, draw: (x: number, end: number) => void) => {
    if (front && top > d.y - d.h && bottom < d.y + d.h) {
      draw(-half, d.x - d.w)
      draw(d.x + d.w, half)
    } else draw(-half, half)
  }
  m.surface = tile.outcrop
  span(-sunk, stone, (a, b) => {
    m.wash('#101315', '#333739', [a, -sunk, 0], [b, -sunk, 0], [b, stone, 0], [a, stone, 0])
    if (!front) return
    for (let y = stone; y > 0; y -= 0.31) {
      for (let x = a; x < b - 0.06;) {
        const end = Math.min(b, x + 0.4 + r() * 0.8)
        const z = 0.02 + r() * 0.02
        m.quad(r() < 0.38 ? '#202424' : '#393a34', [x + 0.04, y - 0.29, z], [end - 0.03, y - 0.31, z],
          [end, y - 0.03, z], [x + 0.015, y, z])
        x = end
      }
    }
  })
  // Each length is dark in the lap and salt-grey on the exposed lip.
  const count = front ? Math.round((eaves - stone) / 0.265) : 7
  const cuts = Array.from({ length: count + 1 }, (_, i) => stone + (eaves - stone) * i / count)
  if (front) {
    for (const y of [d.y - d.h, d.y + d.h]) if (y > stone) cuts.push(y)
    cuts.sort((a, b) => a - b)
  }
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1]!, t = cuts[i]!
    if (t <= y) continue
    // Below shoulder height the cladding print has metal plates. Keep the timber there.
    m.surface = y < 2.04 && t > 1.24 ? tile.enamel : tile.cladding
    span(y, t, (a, b) => {
      const run = (left: number, right: number) => {
        const colour = wood[Math.floor(r() * wood.length)]!
        const shade = y < stone + 0.35 || t > eaves - 0.28
        m.wash(shade ? '#333733' : colour, shade ? '#141919' : front ? '#252928' : '#22282a',
          [left, y, 0], [right, y, 0], [right, t, 0], [left, t, 0])
      }
      if (front && b - a > 3 && r() < 0.73) {
        const joint = a + (b - a) * (0.18 + 0.64 * r())
        run(a, joint)
        run(joint, b)
      } else run(a, b)
    })
  }
  m.surface = tile.enamel
  span(stone, stone + 0.12, (a, b) => m.panel('#1a1a17', (a + b) / 2, stone + 0.06, 0.012, b - a, 0.12))
  m.panel(tar, 0, eaves - 0.075, 0.015, 2 * half, 0.15)
  if (!front) return
  for (const x of [0.1 - half, half - 0.1]) {
    m.panel(iron, x, (stone + eaves) / 2, 0.019, 0.2, eaves - stone)
    m.panel(edge, x - 0.05, (stone + eaves) / 2, 0.026, 0.08, eaves - stone)
  }
}

function shutter(m: Cut, p: TownPane, r: () => number) {
  const { x, y, w, h } = p
  // Black rebate, two nailed leaves, rust from the dogs down the boards.
  m.panel('#090f10', x, y, 0.022, 2 * w + 0.17, 2 * h + 0.15)
  for (const hand of [-1, 1]) {
    const mid = x + hand * w / 2
    m.panel(hand < 0 ? '#1a2120' : '#242925', mid, y, 0.03, w - 0.046, 2 * h - 0.055)
    for (const sign of [-1, 1]) {
      m.panel('#343931', mid, y + sign * h * 0.64, 0.038, w - 0.06, 0.105)
      m.panel(tar, mid + hand * w * 0.29, y + sign * h * 0.64, 0.044, w * 0.58, 0.06)
    }
    const a = x + hand * (w - 0.05), k = y - h
    const length = Math.min(k, 0.31 + r() * 0.63)
    m.tri('#1a201f', [a - 0.14, k, 0.014], [a, k - length, 0.014], [a + 0.09, k, 0.014])
    m.panel('#24221e', a + 0.12, k - length * 0.32, 0.016, 0.052, 0.64 * length)
  }
  m.panel(edge, x, y - h - 0.087, 0.04, 2 * w + 0.31, 0.11)
  m.panel('#1d201e', x, y + h + 0.093, 0.04, 2 * w + 0.32, 0.12)
  m.panel('#5e5a4d', x, y + h + 0.142, 0.044, 2 * w + 0.28, 0.047)
}

// One or two high blind openings in the return, the side seen first from the hill.
function side(m: Cut, h: TownHouse, seed: number) {
  const y = h.eaves - 1.16
  for (const x of [-1.5, 1.5]) {
    if (x < 0 && seed % 2 === 1) continue
    m.panel(tar, x, y, 0.03, 1.14, 1.46)
    m.panel('#393e3c', x, y, 0.04, 0.93, 1.26)
    m.panel('#65645a', x, y - 0.73, 0.06, 1.42, 0.13)
    m.panel(iron, x, y, 0.05, 0.085, 1.28)
  }
  if (h.eaves > 4.5) {
    m.panel('#171e1d', 0, 1.33, 0.02, 2.27, 1.2)
    for (const x of [-0.51, 0.51]) m.panel('#434c47', x, 1.33, 0.036, 0.92, 1)
    m.panel(iron, 0, 1.29, 0.05, 2.62, 0.16)
  }
}

// A seine put away wet. Cork floats on the head rope, dark folds below it.
function seine(m: Cut, half: number) {
  let last: V = [-half, 2.28, 0.12]
  for (let i = 1; i <= 9; i++) {
    const x = half * (2 * i / 9 - 1), y = 2.28 - 0.68 * Math.sin(i * Math.PI / 9)
    const end: V = [x, y, i % 2 ? 0.18 : 0.12]
    m.quad(i % 2 ? '#343635' : '#192123', last, end, [x, 0.29 + y * 0.32, 0.085], [last[0], 0.29 + last[1] * 0.32, 0.085])
    m.quad(i % 3 ? '#aea280' : '#8e4634', last, end, [x, y + 0.165, end[2]], [last[0], last[1] + 0.165, last[2]])
    m.panel(tar, x, y + 0.056, 0.185, 0.066, 0.18)
    last = end
  }
}

function house(m: Cut, h: TownHouse, sunk: number, seed: number) {
  const old = m.surface
  const { half: { x, z }, eaves, door: d } = h
  const r = random(7919 * seed + 405)
  m.at([0, 0, z], 0, () => {
    face(m, h, r, seed, sunk, x, true)
    for (const w of h.windows) shutter(m, w, r)
    // At the shop even the door trim has to clear a shutter laid flat beside it.
    const recess = h.make === 'shop' ? -0.062 : 0
    for (const hand of [-1, 1]) {
      const at = d.x + hand * (d.w + 0.07)
      m.box(iron, at, d.y, recess, 0.14, 2 * d.h, 0.15)
      m.panel('#666759', at, d.y, recess + 0.08, 0.08, 2 * d.h)
    }
    m.box(tar, d.x, d.y + d.h + 0.09, recess, 2 * d.w + 0.43, 0.18, 0.21)
    if (h.make !== 'steps') m.box('#353634', d.x, d.y - d.h - 0.065, 0.13, 2 * d.w + 0.36, 0.13, 0.57)
    fittings(m, h, seed)
  })
  for (const s of [-1, 1]) m.at([s * x, 0, 0], s * Math.PI / 2, () => {
    face(m, h, r, seed, sunk, z, false)
    side(m, h, seed)
    if (s === -1 && h.make === 'gable' && seed % 2 === 0) {
      seine(m, 3.09)
      m.at([4.69, 0, 0], 0, () => oars(m))
    }
    if (s === 1 && h.make === 'long') m.at([-0.24, 0, 0], 0, () => oars(m))
  })
  m.surface = tile.outcrop
  m.panel('#1e2726', 0, (eaves - sunk) / 2, -z, 2 * x, eaves + sunk)
  m.surface = tile.enamel
  roof(m, h, seed)
  m.surface = old
}

function door(m: Cut, h: TownHouse) {
  const old = m.surface, { w, h: half } = h.door
  m.surface = tile.enamel
  m.box('#0c1010', w, half, 0, 2 * w, 2 * half, 0.052)
  for (let i = 0; i < 6; i++) {
    m.panel(i % 3 ? '#242c2b' : '#293532', (i + 0.5) * w / 3, half, 0.03, w / 3 - 0.012, 2 * half - 0.03)
  }
  // Rails, recessed panels and the bare metal where hands wear the catch.
  for (const x of [0.095, 2 * w - 0.095, w]) m.panel('#39403b', x, half, 0.04, 0.11, 2 * half - 0.02)
  for (const y of [0.15, half, 2 * half - 0.12]) m.panel('#303833', w, y, 0.046, 2 * w - 0.015, 0.17)
  m.panel(tar, 2 * w - 0.14, 1, 0.052, 0.14, 0.28)
  m.box('#876e46', 2 * w - 0.16, 1.04, 0.09, 0.15, 0.065, 0.084)
  m.surface = old
}

function passage(m: Cut, h: TownHouse) {
  const old = m.surface, { w, h: half } = h.door, top = 2 * half
  m.surface = tile.lit
  // Light comes around a turn, above a dark dado. Leave the middle quite empty.
  const wall = (x: number, z: number, b: number, k: number, base: string, light: string) => {
    m.wash('#22140c', '#7f4523', [x, 0, z], [b, 0, k], [b, 0.69, k], [x, 0.69, z])
    m.quad('#261c19', [x, 0.69, z], [b, 0.69, k], [b, 0.77, k], [x, 0.77, z])
    m.wash(base, light, [x, 0.77, z], [b, 0.77, k], [b, top, k], [x, top, z])
  }
  wall(-w, -1.6, w, -1.6, '#e08735', '#ffdc85')
  for (const s of [-1, 1]) wall(s * w, 0.061, s * w, -1.6, '#673216', '#b86b2f')
  // The edge of another room at the turn and light caught on the boards.
  m.panel('#6b391b', w - 0.105, half, -1.58, 0.21, top)
  m.panel('#371c12', w - 0.22, half, -1.56, 0.074, top)
  for (const s of [-1, 1]) {
    const x = s * (w - 0.005)
    m.quad('#422214', [x, 0, 0.055], [x, 0, -0.23], [x, top, -0.23], [x, top, 0.055])
    m.quad('#a65526', [x, 0.78, -1.56], [x, 0.78, -1.03], [x, 1.84, -0.32], [x, 1.97, -1.56])
  }
  m.wash('#e4a352', '#74401e', [-w, 0, 0.06], [w, 0, 0.06], [w, 0, -1.6], [-w, 0, -1.6])
  m.quad('#bf7c41', [-w, top, 0.06], [w, top, 0.06], [w, top, -1.6], [-w, top, -1.6])
  m.surface = old
}

export const handA: TownHand = { house, door, passage, wall, about }
