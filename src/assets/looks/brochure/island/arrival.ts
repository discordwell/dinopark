import { Group } from 'three'
import { Cut, blue, cream, glass, gold, ink, instance, loft, paper, PI, red, sea, type V } from '../ink.ts'
import { CRATE_INKS, type CrateInk } from '../crate-look.ts'
import { flat } from '../terrain.ts'
import { signName } from '../signs.ts'
import { inLetters, lettering } from '../lettering.ts'
import { palm } from './land.ts'

export function roof(m: Cut, c: string, x: number, y: number, z: number, w: number, d: number, h: number) {
  const end = (s: number, k: number): V => [x + (s * w) / 2, y, z + (k * d) / 2]
  const peak = (s: number): V => [x + s * w * 0.27, y + h, z]
  for (const s of [-1, 1]) {
    m.quad(c, end(-1, s), end(1, s), peak(1), peak(-1))
    m.tri(c, end(s, 1), end(s, -1), peak(s))
  }
}
export function flag(m: Cut, x: number, y: number, z: number, c = red) {
  m.box(ink, x, y + 6, z, 1, 12, 1)
  m.at([x, y + 12, z], PI / 4, () => {
    m.tri(c, [0, 0, 0], [13, -3, 0], [0, -7, 0])
    m.tri(c, [0, -5, 0], [11, -3, 0], [10, -8, 0])
  })
}
export function shade(m: Cut, x: number, z: number, c: string) {
  m.post(sea, x, 2.8, z, 0.42, 5.6, 0.42, 5)
  m.lathe(
    (i) => (i % 2 ? paper : c),
    [
      [5, 5.6, 5.6, x, z],
      [7, 0.58, 0.58, x, z],
    ],
    10,
  )
}

/** The frame over a resort's roof: how wide it is for a name, and its top, metres. */
export const roofSignWide = (name: string): number => Math.min(62, Math.max(22, inLetters(name).length * 4.5)) + 4
export const ROOF_SIGN = { z: -3, top: 48 } as const
/** Its name in large letters on a frame over the roof, as hotels have it, read from before the house and from behind it (D363). */
function roofSign(m: Cut, name: string) {
  const text = inLetters(name), wide = roofSignWide(name) - 4, [y, z] = [43, ROOF_SIGN.z]
  for (const x of [-8, 8, -wide / 2 + 2, wide / 2 - 2]) { const foot = Math.abs(x) < 9 ? 35 : 25; m.box(ink, x, (foot + y) / 2, z, 0.9, y - foot, 0.9) }
  m.box(ink, 0, y, z, wide + 4, 9.4, 1)
  m.box(sea, 0, y, z, wide + 2.6, 8, 1.4)
  if (text) for (const turn of [0, PI]) m.at([0, y, z], turn, () => lettering(m, text, 0, 0, 0.8, wide, 6.6, paper))
}

export function resort(m: Cut, full: boolean, far: boolean, name?: string) {
  if (name !== undefined) roofSign(m, name)
  flat(m, paper, 0, 0.017, 0, 72, 58)
  m.disc(glass, 0, 0.028, 15, 21, 11, 18)
  m.disc('#0ad2e6', 0, 0.037, 15, 19, 9, 18)
  m.disc('#77f6ef', -5, 0.046, 16, 11, 6, 16)
  for (const s of [-1, 1]) {
    const x = s * 20
    m.box(paper, x, 10, -13, 24, 20, 21)
    for (let i = 0; i < 3; i++) {
      const h = 4 + i * 5.6
      m.box(glass, x, h, -13, 24.4, 3.9, 21.4)
      m.box(paper, x, h - 2.3, -12.5, 26, 1.2, 24)
      if (!far)
        for (let j = -1; j <= 1; j++) {
          m.box(cream, x + j * 6, h, -2, 1, 5, 1.2)
          m.box(cream, x + s * 12.3, h, j * 6 - 13, 1, 5, 1.2)
        }
      if (full) {
        m.box(gold, x, h - 1, -0.8, 24, 1.1, 1.2)
        m.box(gold, x + s * 12.8, h - 1, -13, 1.2, 1.1, 22)
      }
    }
    roof(m, red, x, 20, -13, 29, 26, 7)
    m.box(cream, x, 19.5, -13, 29, 1, 26)
    m.at([s * 29, 0.02, 14], (s * PI) / 2, () => palm(m, far), 0.74)
    if (full) {
      for (let i = 0; i < 3; i++) {
        shade(m, s * (23 - i * 4), 6 + i * 9, i % 2 ? gold : red)
        if (!far) m.box(red, s * (20 - i * 4), 1, 10 + i * 8, 4, 1, 1.6)
      }
    }
  }
  m.box(paper, 0, 16, -10, 20, 32, 23)
  m.box(paper, 0, 33, -10, 16, 5, 18)
  m.box(gold, 0, 36, -10, 12, 2, 14)
  for (let i = 0; i < 4; i++) m.box(glass, 0, 10 + i * 5.5, -10, 11, 3, 23.5)
  for (const s of [-1, 1]) m.box(gold, s * 7, 18, 1.6, 1.6, 29, 1.2)
  m.box(sea, 0, 3, 2, 9, 6, 1.5)
  m.box(red, 0, 6, 3, 14, 1.6, 6)
  // Where its name stands over the roof its flag flies over the door: on the roof the pole stood before a letter of the name, seen from behind ("POPPY'S ULLABY", 2026-12-27).
  if (name === undefined) flag(m, 0, 37, -10)
  else flag(m, 0, 6.8, 5.2)
  if (full) for (const x of [-21, 21]) flag(m, x, 26, -13, gold)
  if (!far) {
    for (const s of [-1, 1]) {
      m.box(gold, s * 10, 17, -9, 1.1, 28, 1.8)
      for (let i = 0; i < 4; i++) m.box(glass, s * 10, 10 + i * 5.5, -15, 1.1, 3, 6)
    }
    for (const x of [-7, 4, 10]) flat(m, paper, x, 0.12, 16 + Math.sin(x) * 4, 5, 0.62)
    for (let i = 0; i < (full ? 6 : 2); i++) {
      const x = (i % 2 ? 1 : -1) * (12 + Math.floor(i / 2) * 5)
      m.box(ink, x, 1, 2, 1, 2, 1)
      m.post([gold, red, blue][i % 3]!, x, 3, 2, 1.3, 2)
      m.post(cream, x, 4.5, 2, 1, 1)
    }
  }
  m.shadowShape((p) => {
    p.box(ink, 0, 10, -13, 64, 20, 23)
    p.box(ink, 0, 18, -10, 19, 36, 20)
    for (const s of [-1, 1]) p.disc(ink, s * 29, 14, 14, 7, 7, 6)
  })
}

export function strip(m: Cut, large: boolean) {
  const w = large ? 338 : 250,
    d = large ? 43 : 30
  flat(m, cream, 0, 0, 0, w + 4, d + 4)
  flat(m, '#486579', 0, 0.095, 0, w, d)
  for (const s of [-1, 1]) {
    flat(m, paper, 0, 0.19, s * (d / 2 - 2), w - 4, 1.3)
    for (let j = -3; j <= 3; j++) flat(m, paper, (w / 2 - 13) * s, 0.19, j * d * 0.105, 17, d * 0.06)
    for (let j = 0; j < (large ? 10 : 7); j++) flat(m, gold, s * (w / 2 - 6 - j * 17), 0.25, d / 2 - 2, 4, 2)
  }
  for (let i = large ? -7 : -5; i <= (large ? 7 : 5); i++) flat(m, paper, i * 19, 0.19, 0, 10, 2)
}

/** `tail`: painted like an animal of his, the fin as its body and the band as its back (R395); else as it came. */
export function plane(m: Cut, large: boolean, tail: readonly [string, string] = [red, gold]) {
  m.at(
    [0, 0, 0],
    0,
    () => {
      // Letterbox windows and a saffron cheatline wrap a tapering cabin.
      loft(
        m,
        [
          [-31, 11, 0.8, 1],
          [-22, 8, 3, 3],
          [-9, 7, 5.1, 5],
          [17, 7, 5.1, 5],
          [24, 6.8, 4.4, 4],
          [28, 6, 1, 1],
        ],
        (row, i) => (row === 0 ? red : i === 3 || i === 8 ? gold : i === 5 || i === 6 ? blue : paper),
        12,
      )
      loft(
        m,
        [
          [19, 9, 4.8, 2.7],
          [24, 8.5, 4, 2.3],
          [26, 8, 3.2, 1.2],
        ],
        ink,
      )
      for (const s of [-1, 1]) {
        for (let j = -1; j <= 4; j++) m.box(glass, 5 * s, 8.6, 3.8 * j, 0.55, 1.65, 2.2)
        m.quad(paper, [0, 10, 9], [s * 31, 10, 1], [s * 31, 10, -6], [0, 10, -4])
        m.quad(red, [s * 26, 10, 2.3], [s * 32, 10.5, 1], [s * 32, 10.5, -6], [s * 26, 10, -5.62])
        m.quad(paper, [0, 10, -19], [s * 13, 10, -23], [s * 13, 10, -28], [0, 10, -27])
        loft(
          m,
          [
            [-2, 7, 1, 1, s * 13],
            [6, 7, 2.64, 2.64, s * 13],
            [10, 7, 2.4, 2.4, s * 13],
            [10.2, 7, 1.87, 1.87, s * 13],
          ],
          (i) => (i === 2 ? ink : red),
        )
        if (!large) {
          m.beam(ink, [s * 13 - 4, 5, 11], [s * 13 + 4, 9, 11], 0.85)
          m.box(gold, 13 * s, 7, 11, 1.7, 1.7, 1.7)
        }
        m.box(ink, s * 4, 1.7, -2, 2, 3.4, 3.5)
      }
      m.box(ink, 0, 2, 20, 1.6, 4, 3)
      m.quad(tail[0], [0, 10, -31], [0, 21, -32], [0, 21, -27], [0, 10, -15])
      m.quad(tail[1], [0, 15, -31.6], [0, 17, -31.7], [0, 17, -22.7], [0, 15, -20.55])
    },
    large ? 1.32 : 1,
  )
  m.shadowShape((p) => {
    p.disc(ink, 0, 7, 0, large ? 7 : 5, large ? 37 : 28, 10)
    flat(p, ink, 0, 10, 1, large ? 78 : 60, 10)
  })
}

export function control(m: Cut) {
  m.box(cream, 0, 5, 0, 30, 10, 22)
  m.box(sea, 0, 10, 0, 32, 2, 24)
  m.box(glass, 0, 6, 0, 31, 5, 23)
  m.box(paper, 1, 14, 0, 13, 22, 13)
  m.post(gold, 1, 20, 0, 12, 3, 12)
  m.post(glass, 1, 25, 0, 10, 8, 12)
  for (let j = 0; j < 10; j++) m.box(paper, 1 + 11 * Math.sin((j * PI) / 5), 25, 11 * Math.cos((j * PI) / 5), 1, 8, 1)
  m.post(red, 1, 30, 0, 13, 3, 12)
  m.post(paper, 1, 36, 0, 1, 10, 1)
  for (let i = 0; i < 5; i++) m.box(i % 2 ? paper : red, 2 + i * 2, 40 - i * 0.5, 0, 2, 4 - i * 0.4, 4 - i * 0.4)
  m.shadowShape((p) => p.box(ink, 0, 14, 0, 21, 28, 19))
}

export function crate(m: Cut, name?: string, { board, panel }: CrateInk = CRATE_INKS.plain) {
  const root = new Group()
  m.box(board, 0, 7, 0, 24, 14, 16)
  for (const s of [-1, 1]) {
    m.box(gold, s * 10, 7, 0, 2.7, 15, 17)
    m.box(cream, 0, 7 + s * 6, 0, 25, 1.5, 18)
    m.box(panel, 0, 7, s * 8, 19, 10, 0.8)
    for (let i = -1; i < 2; i++) m.box(ink, i * 4, 10, s * 8.5, 2.6, 1, 1)
  }
  m.panel(ink, 0, 5, 9, 18, 6.8)
  m.panel(paper, 0, 5, 9.1, 17, 5.8)
  if (name) lettering(m, signName(name), 0, 5, 9.18, 15, 4.5, ink)
  const lid = new Cut(m.press)
  lid.box(panel === CRATE_INKS.plain.panel ? '#db8d43' : panel, 0, 0.5, 8, 25, 1.6, 18)
  for (const s of [-1, 1]) lid.beam(cream, [s * 11, 1.35, 1], [s * -11, 1.35, 15], 1.6)
  const hinge = lid.finish()
  hinge.position.set(0, 14, -8)
  const body = m.finish()
  root.add(body, hinge)
  return instance(root, { closed: 1, open: 0.6 }, (clip, t) => {
    const u = clip === 'open' ? Math.min(1, Math.max(0, t / 0.6)) : 0
    hinge.rotation.x = -Math.min(1, u * 1.8) * 2.5
    root.children.forEach((part) => part.scale.setScalar(1 - Math.max(0, u * 2 - 1)))
    hinge.position.y = 14 * body.scale.y
    hinge.position.z = -8 * body.scale.z
    root.visible = u < 1
  })
}

// One unpickable group of roofs. A public square, morning market, belfry
// and palm avenue open on the T of the wharf on the eastern shore.
const dimmed = (hex: string, k: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`
// `tin`: every roof of the houses in it, some a little darker (R398).
export function town(m: Cut, far: boolean, tin?: string) {
  const colors = tin ? [1, 0.86, 0.94, 0.8, 0.97, 0.88].map((k) => dimmed(tin, k)) : ['#f47644', '#559fbb', '#efb047', '#2a9c87', '#e36359', '#808bd4']
  flat(m, '#f5d89d', 14, 0.01, 0, 306, 204)
  for (const z of [-54, 0, 54]) flat(m, paper, 13, 0.02, z, 305, 10)
  for (const x of [-49, 42, 129]) flat(m, paper, x, 0.027, 0, 10, 204)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      if (i >= 3 && i < 5 && j > 0 && j < 3) continue
      const x = i * 44 - 116,
        z = j * 51 - 77,
        h = 10 + ((i + j * 4) % 3) * 2
      m.at([x, 0.03, z], (((i + j) % 2) * PI) / 2, () => {
        m.box(i % 2 ? paper : cream, 0, h / 2, 0, 29, h, 23)
        roof(m, colors[(i * 5 + j * 2) % 6]!, 0, h, 0, 34, 29, 9)
        if (!far) {
          m.box(sea, 0, 4, 0, 5, 8, 23.2)
          for (const s of [-1, 1]) m.box(glass, s * 9, 6, 0, 5, 5, 23.2)
        }
      })
    }
  for (const z of [-96, -53, 45, 97])
    for (const x of [-143, 43, 151]) m.at([x, 0, z], x + z, () => palm(m, far), 0.78)
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) shade(m, i * 14 + 9, 16 + 15 * j, i % 2 ? red : blue)
  m.box(paper, 32, 10, -26, 58, 20, 29)
  roof(m, '#cd603c', 32, 20, -26, 62, 35, 13)
  m.box(paper, 57, 17, -26, 20, 34, 21)
  m.box(sea, 57, 30, -26, 21, 7, 22)
  m.post(glass, 57, 46, -26, 18, 26, 1, 4)
  m.box(gold, 57, 60, -26, 2, 12, 2)
  m.box(gold, 57, 62, -26, 9, 2, 2)
  m.box('#ad743e', 57, 5, -15, 8, 10, 2)
  for (const x of [12, 23, 34, 45]) m.box(glass, x, 12, -11, 5, 9, 1)
  // A striped outrigger skiff moored alongside the wharf.
  m.lathe(
    (_, j) => (j ? paper : blue),
    [
      [0, 5, 19, 308, 5],
      [4, 9, 25, 308, 5],
      [6, 10, 27, 308, 5],
    ],
    10,
  )
  m.disc(blue, 308, 6.1, 5, 7, 20, 10)
  m.box(ink, 308, 21, 5, 1, 36, 1)
  m.tri(paper, [308, 39, 5], [308, 9, 5], [308, 9, 26])
  m.tri(gold, [308, 31, 3], [308, 9, 3], [308, 9, -13])
  m.box(cream, 325, 1, 3, 3, 2, 30)
  for (const u of [-7, 13]) m.box(cream, 318, 2, u, 15, 2, 2)
  m.box('#b9794c', 225, 1, 0, 126, 2, 19)
  m.box('#c98c53', 282, 1, 0, 21, 2, 98)
  for (let i = 0; i < 9; i++) {
    const x = 168 + i * 14
    for (const s of [-1, 1]) m.box(paper, x, 2, 9 * s, 2, 4, 2)
    if (!far) for (let j = 0; j < 4; j++) flat(m, cream, x + j * 3.5, 2.01, 0, 0.45, 18)
  }
  m.shadowShape((p) => {
    for (let j = 0; j < 4; j++) p.box(ink, 16, 7, j * 51 - 77, 292, 14, 26)
    p.box(ink, 57, 22, -26, 20, 44, 20)
  })
}
