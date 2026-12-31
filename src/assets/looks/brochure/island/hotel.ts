/** The hotels of the island and the stop on its road, seen from above. A hotel has the same house whichever kind it is, two wings and a tower on 72 by 58 m, for the night builds it by that; its roofs, colours and trimmings are its kind's. */
import { Cut, blue, cream, glass, gold, green, ink, paper, PI, red, sea } from '../ink.ts'
import { flat } from '../terrain.ts'
import { flag, roof, roofSign, shade } from './arrival.ts'
import { palm } from './land.ts'

/** How many kinds of hotel there are; 0 is the first one, as it came with the island. */
export const HOTELS = 4

/** `full`: its rooms are taken; `far`: drawn for the map; `name`: on its roof; `kind`: 0 to HOTELS - 1. */
export function resort(m: Cut, full: boolean, far: boolean, name?: string, kind = 0) {
  void kind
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

/** The stop by a zone's road, where the guests set out: a shelter with the road before it. */
export function halt(m: Cut) {
  flat(m, '#5d7384', 0, 0.02, -8, 46, 30); flat(m, paper, 0, 0.05, 8, 46, 14)
  m.disc('#e8d9a8', 0, 0.06, -9, 9, 6, 14); m.post(green, 0, 2, -9, 5, 4, 3, 8); m.post('#e8583f', 0, 4.6, -9, 3, 1.6, 2, 8)
  m.box(paper, 0, 6, 10, 30, 12, 7); m.box(glass, 0, 7, 13.7, 24, 7, 0.6)
  roof(m, red, 0, 12, 10, 38, 17, 6)
  for (const s of [-1, 1]) { m.box(gold, s * 15, 5, 17, 1.4, 10, 1.4); flag(m, s * 15, 8, 17, s > 0 ? gold : blue) }
  m.shadowShape((p) => p.box(ink, 0, 8, 10, 34, 15, 11))
}
