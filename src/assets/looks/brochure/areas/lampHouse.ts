/**
 * The nursery a player builds in any area (R291), front to +Z on 72 by 72 metres: the lamp room along the back, its roof folded so
 * that the eggs are seen, and the yard before it. The design model's drawing, chosen over the session's
 * (notes/design/round-13/breeding.md).
 */
import { hut, lamp, table } from './hatchery.ts'
import { Cut, blue, cream, glass, gold, ink, lime, paper, PI, red } from '../ink.ts'
import { flat } from '../terrain.ts'
import { houseDoor } from './nameBoard.ts'

/** Where the clutches lie in the lamp room, metres from the room's middle, which is 24 m behind the house's; the straw stands TABLE_HIGH high (hatchery.ts). */
export const LAMP_TABLES: readonly (readonly [number, number])[] = [[-15, 0], [15, 0]]

const iris = '#6953ce'
const violet = '#40347f'
const lilac = '#9983f4'
const straw = '#edb635'
const plank = '#c98a4f'
const timber = '#a4552d'
const honey = '#ca7930'
const orangeInk = '#ff793a'

/** A low post-and-rail run. `a` and `b` are ground points. */
function rail(m: Cut, a: readonly [number, number], b: readonly [number, number], gap = 6) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const n = Math.max(1, Math.round(Math.hypot(dx, dz) / gap))
  for (let i = 0; i <= n; i++) {
    const x = a[0] + dx * i / n, z = a[1] + dz * i / n
    m.box(paper, x, 1.45, z, .82, 2.9, .82)
    m.box(i % 2 ? gold : violet, x, 2.96, z, 1.08, .38, 1.08)
  }
  for (const y of [1.28, 2.36]) m.beam(paper, [a[0], y, a[1]], [b[0], y, b[1]], .5, .58)
}

function oval(m: Cut, color: string, x: number, y: number, z: number, w: number, h: number, n = 12) {
  m.at([x, y, z], 0, () => m.disc(color, 0, 0, 0, w, h, n), 1, 0, PI / 2)
}

/** A small egg mark on each lantern's front beam, without needing a sign. */
function eggMark(m: Cut, x: number, y: number, z: number) {
  oval(m, gold, x, y, z, 2.5, 3.1, 10)
  oval(m, violet, x, y, z + .12, 1.94, 2.48, 10)
  oval(m, cream, x - .22, y + .1, z + .25, .82, 1.16, 7)
  oval(m, orangeInk, x + .45, y - .55, z + .27, .34, .46, 6)
}

/** One of the two folded, raised lantern wings over a clutch. */
function lantern(m: Cut, x: number) {
  const front = -25.7, back = -35.1, ridge = x
  // Two sloping roof leaves. Their front edge is behind the eggs, leaving the
  // clutch in the foreground of the lantern rather than under a dark eave.
  m.quad(violet, [x - 12, 17.2, back], [x - 12, 17.2, front], [ridge, 22.2, front], [ridge, 22.2, back])
  m.quad(iris, [ridge, 22.2, back], [ridge, 22.2, front], [x + 12, 17.2, front], [x + 12, 17.2, back])
  m.beam(gold, [x, 22.35, back], [x, 22.35, front], .72, .74)
  m.beam(lilac, [x - 11.8, 17.25, front], [x + 11.8, 17.25, front], .74, .78)
  m.beam(gold, [x - 11.8, 17.25, back], [x + 11.8, 17.25, back], .58, .64)

  // The rear glass catches the blue ink and lets the lamps read as warm spots.
  m.box(iris, x, 9.4, -35.25, 23.6, 15.2, .86)
  m.panel(glass, x, 9.8, -34.78, 19.6, 9.1)
  m.box(gold, x, 15.2, -34.25, 20.8, .62, .54)
  for (const s of [-1, 1]) {
    const side = x + s * 11.55
    m.post(paper, side, 8.8, -30.6, 1.05, 15.8, .92, 6)
    m.post(gold, side, 15.2, -26.05, .72, 3.2, .58, 6)
    m.panel(s > 0 ? blue : glass, side - s * .05, 10.3, -30.6, .34, 8.2)
  }
  m.box(cream, x, 1.2, -34.45, 22.8, 1.5, 2.1)
  m.beam(gold, [x - 11.6, 3.1, -26], [x + 11.6, 3.1, -26], .46, .54)
  eggMark(m, x, 18.65, -25.18)
}

function bowl(m: Cut, x: number, z: number, color: string) {
  m.lathe((_, j) => j === 0 ? honey : j === 1 ? color : paper,
    [[.15, 1.5, 1.5, x, z], [.65, 2.35, 2.35, x, z], [1.32, 2.05, 2.05, x, z], [1.48, 1.35, 1.35, x, z]], 9)
  m.disc(color, x, 1.5, z, 1.35, 1.35, 9)
}

/** The nursery itself, including the planted yard and the two egg lanterns. */
export function lampHouse(m: Cut): void {
  // A bright island square and a worn visitor loop around the young ones.
  flat(m, '#89c950', 0, .02, 0, 72, 72)
  m.disc('#efbd6f', 0, .06, 12, 30.5, 21.5, 36, .05)
  m.disc('#ffe09a', 0, .09, 12, 28.3, 19.5, 36, .035)
  m.disc(lime, 0, .12, 12, 19, 13, 28, .08)
  // A small darker oval makes the keeper's walk read at far zoom without
  // filling the oval that the game uses for three young ones.
  m.disc('#6fbd4d', 0, .15, 12, 16.9, 10.9, 24, .08)

  // Lamp room floor and a violet back plinth. The two tables are at the seam's
  // exact positions, world z = -24 after this room is laid out.
  m.box(cream, 0, .55, -24, 60, 1.1, 24)
  m.box(plank, 0, 1.15, -24, 58, .7, 22.5)
  m.box(violet, 0, 7.1, -35.15, 58, 12.2, 1.3)
  m.panel(glass, 0, 9.4, -34.52, 48, 8.2)
  // The back is a lit glass wall too. It keeps the rear turn from becoming a
  // blank purple block, and the two marks locate the warm tables inside.
  m.panel(glass, 0, 9.4, -35.84, 48, 8.2)
  m.box(gold, 0, 15, -33.7, 53, .7, .56)
  m.box(gold, 0, 15, -35.72, 53, .7, .42)
  for (const x of [-27, -15, -3, 3, 15, 27]) {
    m.box(cream, x, 9.3, -33.76, .62, 11.5, .62)
    m.box(cream, x, 9.3, -35.75, .62, 11.5, .32)
  }
  for (const x of [-15, 15]) {
    oval(m, gold, x, 10.5, -35.9, 2.6, 3.2, 10)
    oval(m, orangeInk, x, 10.5, -35.94, 1.62, 2.18, 10)
    oval(m, cream, x - .22, 10.7, -35.96, .58, .86, 7)
  }

  for (const x of [-29, 29]) {
    m.box(iris, x, 6.4, -24, 1.5, 11.5, 22)
    m.box(paper, x, 13.3, -24, 1.9, .9, 22.8)
  }
  // A low front sill makes the room a deliberate little building while keeping
  // the eggs and the yard visually open.
  m.box(paper, 0, 1.2, -13.15, 58, 1.55, 1.2)
  m.box(gold, 0, 2.15, -12.5, 31, .42, .52)
  for (const x of [-27, -15, -3, 3, 15, 27]) m.post(cream, x, 8.6, -13.65, .72, 14.6, .62, 6)

  for (const [x, z] of LAMP_TABLES) {
    table(m, x, z - 24)
    lamp(m, x, 11.35, z - 24)
    // A small gold floor medallion under each table ties the warm ink to the
    // violet roof and remains visible when the eggs are absent.
    m.disc(gold, x, 1.72, z - 24, 4.5, 4.5, 12)
    m.disc(honey, x, 1.78, z - 24, 3.65, 3.65, 12)
    m.disc(straw, x, 1.84, z - 24, 2.95, 2.95, 12)
  }
  lantern(m, -15)
  lantern(m, 15)
  // A short bridge behind the two wings gives the nursery a single family
  // silhouette when it is seen from the whole island.
  m.box(violet, 0, 19.4, -34.4, 56, 2.4, 2.4)
  m.box(lilac, 0, 21.05, -34.3, 50, .72, 1.8)
  for (const x of [-27, 27]) m.post(gold, x, 21.55, -34.2, 1.05, 1.9, .85, 7)
  // Its one door, between the tables, and the same behind for the view from there.
  houseDoor(m, -13)
  houseDoor(m, 35.9, PI)

  // The sleep hut's mouth is at about (-20, 0, -1), as the game expects.
  m.at([-20, 0, -7.4], .2, () => hut(m), .68)

  // A low visitor rail with its only opening centred on the front path.
  rail(m, [-34, -11], [-34, 34])
  rail(m, [34, -11], [34, 34])
  rail(m, [-34, -11], [34, -11])
  rail(m, [-34, 34], [-8, 34])
  rail(m, [8, 34], [34, 34])

  // A shallow pond and feeding bowls sit outside the keeper's oval, low enough
  // to leave the young ones legible at every view height.
  m.disc('#6bb94c', 23, .2, 4, 7, 4.6, 14)
  m.disc(blue, 23, .3, 4, 5.9, 3.55, 14, .08)
  m.disc('#d9f3d2', 21.8, .36, 3.6, 2.1, .8, 9)
  bowl(m, -26, 26.5, red)
  bowl(m, -19.5, 28, gold)
  bowl(m, 26, 27, blue)
  // Two low logs make the yard feel used without occupying the oval.
  m.beam(timber, [-30, 1.3, 17], [-23, 1.55, 20], 1.5, 1.3)
  m.beam(honey, [24, 1.1, 18], [30, 1.35, 22], 1.25, 1.1)

  m.shadowShape(p => {
    p.box(ink, 0, 8, -24, 60, 16, 24)
    p.box(ink, 0, 20, -34, 56, 3, 4)
    p.post(ink, -20, 4.7, -7.4, 7.2, 9, 5.5)
    for (const [a, b] of [[[-34, -11], [-34, 34]], [[34, -11], [34, 34]], [[-34, -11], [34, -11]], [[-34, 34], [-8, 34]], [[8, 34], [34, 34]]] as const) {
      p.beam(ink, [a[0], 1.5, a[1]], [b[0], 1.5, b[1]], .75, .8)
    }
  })
}
