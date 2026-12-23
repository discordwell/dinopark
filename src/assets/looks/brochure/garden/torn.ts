/**
 * What the night left of a piece that stood across the only way to somewhere (src/core/breach/ownScenery.ts): a hedge trodden
 * down in its middle and a wall broken through, their ends standing; of anything else a heap. Same ground, same inks, same joins.
 */
import { ink as dark, random, tile, type Cut, type V } from '../ink.ts'
import type { Joins } from './seam.ts'

const LEAF = ['#0f5b47', '#1c7f4c', '#4aa643'] as const, TWIG = '#5c3a26', STONE = '#b7a68a'
/** How much of each end stands (OWN_RUN.stubMetres). */
const STUB = 1.3

type Arm = { readonly alongX: boolean; readonly from: number; readonly to: number }
const arms = (j: Joins, half: number): Arm[] => [
  ...(j.east || j.west ? [{ alongX: true, from: j.west ? -3 : -half, to: j.east ? 3 : half }] : []),
  ...(j.north || j.south ? [{ alongX: false, from: j.north ? -3 : -half, to: j.south ? 3 : half }] : []),
]
/** The ends that stand: where it joins what is beside it; and which way the gap lies. */
const ends = ({ from, to }: Arm): (readonly [number, number, 1 | -1])[] => [...(from === -3 ? [[from, from + STUB, 1] as const] : []), ...(to === 3 ? [[to - STUB, to, -1] as const] : [])]
/** A box along an arm: from `a` to `b` of it, `out` off its middle line. */
const along = (m: Cut, { alongX }: Arm, col: string, a: number, b: number, y0: number, y1: number, deep: number, out = 0): void =>
  alongX ? m.box(col, (a + b) / 2, (y0 + y1) / 2, out, b - a, y1 - y0, deep) : m.box(col, out, (y0 + y1) / 2, (a + b) / 2, deep, y1 - y0, b - a)
const at = ({ alongX }: Arm, u: number, y: number, out: number): V => (alongX ? [u, y, out] : [out, y, u])

export function hedgeTorn(m: Cut, joins: Joins): void {
  const roll = random(31)
  for (const arm of arms(joins, 1.2)) {
    for (const [a, b, s] of ends(arm)) {
      if (m.night) m.surface = tile.leafage
      along(m, arm, LEAF[0], a, b, 0, 0.6, 2.2)
      along(m, arm, LEAF[1], a, b, 0.6, 2.2, 2.4)
      along(m, arm, LEAF[2], a, b, 2.2, 2.75, 1.7)
      m.surface = tile.enamel
      // Broken ends of it stick out into the gap.
      const end = s > 0 ? b : a
      for (let i = 0; i < 7; i++) { const y = 0.3 + roll() * 2.1, o = (roll() - 0.5) * 1.9; m.beam(TWIG, at(arm, end, y, o), at(arm, end + s * (0.35 + roll() * 0.55), y + (roll() - 0.6) * 0.5, o + (roll() - 0.5) * 0.5), 0.07) }
    }
    // Trodden flat between.
    for (let i = 0; i < 16; i++) {
      const u = arm.from + STUB + roll() * (arm.to - arm.from - 2 * STUB), o = (roll() - 0.5) * 2.4, y = 0.06 + roll() * 0.16
      m.beam(i % 3 ? TWIG : LEAF[1], at(arm, u, y, o), at(arm, u + (roll() - 0.5) * 1.5, y + roll() * 0.12, o + (roll() - 0.5) * 1.5), 0.09)
      const p = at(arm, u, 0.05, o)
      m.disc(LEAF[i % 3]!, p[0], p[1] + 0.02 + i * 0.002, p[2], 0.45 + roll() * 0.4, 0.3 + roll() * 0.3, 6)
    }
  }
}

export function wallTorn(m: Cut, joins: Joins, col: string): void {
  const roll = random(47)
  for (const arm of arms(joins, 0.4)) {
    for (const [a, b] of ends(arm)) {
      along(m, arm, dark, a, b, 0, 0.55, 0.72)
      along(m, arm, col, a, b, 0.55, 4.2, 0.56)
      along(m, arm, STONE, a, b, 4.2, 4.5, 0.86)
    }
    // The boards of it lie about the gap, one still hanging.
    for (let i = 0; i < 9; i++) {
      const u = arm.from + STUB + roll() * (arm.to - arm.from - 2 * STUB), o = (roll() - 0.5) * 3, y = 0.08 + i * 0.025
      m.beam(i % 2 ? col : STONE, at(arm, u, y, o), at(arm, u + (roll() - 0.5) * 2.2, y + 0.05, o + (roll() - 0.5) * 2.2), 0.24, 0.07)
    }
    if (arm.from === -3) m.beam(col, at(arm, arm.from + STUB, 3.5, 0.1), at(arm, arm.from + STUB + 1.2, 1.9, 0.5), 0.3, 0.08)
  }
}

/** Anything else: `wide` metres of it lying in pieces, some in its own colour. */
export function heap(m: Cut, wide: number, col: string): void {
  const roll = random(61)
  for (let i = 0; i < 22; i++) {
    const a = roll() * 6.28, r = roll() * wide * 0.42, [x, z] = [Math.sin(a) * r, Math.cos(a) * r], s = 0.18 + roll() * 0.42
    if (i % 3) m.at([x, s * 0.35, z], roll() * 6, () => m.box(i % 2 ? STONE : col, 0, 0, 0, s * 2, s * 0.8, s * 1.3), 1, (roll() - 0.5) * 0.6)
    else m.beam(i % 2 ? TWIG : col, [x, 0.1, z], [x + (roll() - 0.5) * 1.8, 0.15 + roll() * 0.35, z + (roll() - 0.5) * 1.8], 0.12)
  }
}
