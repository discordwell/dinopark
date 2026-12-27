import { Cut, PI, define, instance, tile } from '../kit.ts'
import { K, stencil } from '../keeper.ts'
import calf from './animal.triceratops.ts'
import hunter from './animal.velociraptor.ts'
import type { Light } from '../press.ts'
import { STIRS, stirsAt } from '../../../../core/data/silences.ts'
import { UNASKED } from '../../../../core/data/unasked.ts'

// The treatment bay behind its glass, eight metres along the room's wall and five deep: the one white place down here. Origin on
// the glass line at the floor, the room at +Z. Who lies in it is the variant's (roomDress.ts), for no two rooms of a park are the same:
//   0  a young triceratops in a canvas sling from a hoist, put to sleep before anything went wrong upstairs and asleep still,
//      its feet just off the tiles, breathing;
//   1  the sling, its straps torn through, and nothing in it; the grille of the duct behind hangs by one corner;
//   2  a hunter on the steel table, muzzled, strapped down, asleep: so far;
//   3  a cradle of eggs under a warm lamp, one of them open;
//   4  something long under a sheet, and the monitor off.
const white = '#dde6da'
const tileLine = '#9fb1a6'
const canvas = '#b9a476'
const D = 5.2

function shell(m: Cut, who: number) {
  // The box: tiled to shoulder height, a floor that falls to its own drain.
  m.quad('#a9b5a8', [-4, 0.01, -D], [4, 0.01, -D], [4, 0.01, 0], [-4, 0.01, 0])
  for (let x = -3; x <= 3; x++) m.box(tileLine, x, 0.013, -D / 2, 0.03, 0.004, D)
  for (let z = -4.6; z < -0.2; z += 1) m.box(tileLine, 0, 0.013, z, 8, 0.004, 0.03)
  m.box(K.soot, 0.2, 0.018, -2.6, 1.0, 0.01, 1.0)
  m.quad('#7e2f22', [-0.1, 0.02, -2.3], [0.7, 0.02, -2.5], [0.5, 0.02, -1.6], [0.1, 0.02, -1.5])
  m.quad(white, [-4, 0, -D], [4, 0, -D], [4, 5, -D], [-4, 5, -D])
  for (const s of [-1, 1]) m.quad(white, [s * 4, 0, -D], [s * 4, 0, 0], [s * 4, 5, 0], [s * 4, 5, -D])
  m.quad('#8b978c', [-4, 5, -D], [4, 5, -D], [4, 5, 0], [-4, 5, 0])
  m.box(K.mint, 0, 2.02, -D + 0.02, 8, 0.12, 0.03)
  for (let y = 0.5; y < 2; y += 0.5) m.box(tileLine, 0, y, -D + 0.012, 8, 0.025, 0.01)
  for (let x = -3.5; x < 4; x += 0.5) m.box(tileLine, x, 1, -D + 0.012, 0.025, 2, 0.01)
  // The front: a kicked steel skirt, the frame, the glass's own streaks, a steel door shut at one end.
  m.box(K.steel, -1.1, 0.42, 0, 5.8, 0.84, 0.16)
  m.box(K.soot, -1.1, 0.12, 0.09, 5.8, 0.24, 0.05)
  m.box(K.iron, -1.1, 0.88, 0.02, 5.8, 0.1, 0.26)
  m.box(K.iron, 0, 3.62, 0.02, 8, 0.2, 0.26)
  m.surface = tile.cladding
  m.quad(K.concrete, [-4, 3.72, 0], [4, 3.72, 0], [4, 5, 0], [-4, 5, 0])
  m.surface = tile.enamel
  for (const x of [-4, -2.05, -0.1, 1.86]) m.box(K.iron, x, 2.25, 0.02, 0.14, 2.75, 0.22)
  m.box(K.iron, 4, 1.8, 0.02, 0.2, 3.6, 0.24)
  m.box(K.green, 2.93, 1.75, -0.02, 2.0, 3.5, 0.12)
  m.box(K.bright, 2.93, 1.1, 0.05, 1.7, 0.09, 0.03)
  m.box(K.iron, 2.12, 1.45, 0.1, 0.09, 0.5, 0.09)
  m.box(K.soot, 2.93, 2.72, 0.045, 0.8, 0.5, 0.02)
  m.box(K.mint, 2.93, 2.72, 0.055, 0.7, 0.4, 0.02)
  // An animal's foot on the door, for it is they who are treated behind it. It had a white cross, which everywhere else in the night is a dressing for him
  // (playtest far-4, 944 to 948). And a bar across it, with its lock: shut to whoever looks.
  for (const [a, long] of [[-0.62, 0.3], [0, 0.36], [0.62, 0.3]] as const) m.at([2.93, 1.9, 0.052], 0, () => {
    m.quad(K.bone, [-0.05, 0.02, 0], [0.05, 0.02, 0], [0.075, long * 0.6, 0], [-0.075, long * 0.6, 0])
    m.tri(K.bone, [-0.075, long * 0.6, 0], [0.075, long * 0.6, 0], [0, long + 0.06, 0])
  }, 1, a)
  m.box(K.bone, 2.93, 1.87, 0.05, 0.2, 0.16, 0.02)
  m.box(K.iron, 2.93, 1.38, 0.09, 1.96, 0.12, 0.05)
  for (const x of [2.02, 3.84]) m.box(K.iron, x, 1.38, 0.07, 0.12, 0.24, 0.1)
  m.box(K.ochre, 3.3, 1.26, 0.13, 0.17, 0.2, 0.06)
  m.surface = tile.armour
  for (const [x, w] of [[-3.75, 0.16], [-3.45, 0.06], [1.05, 0.13], [1.28, 0.05]] as const) m.quad('#6f8a80', [x, 0.95, 0.03], [x + w, 0.95, 0.03], [x + w + 0.5, 2.0, 0.03], [x + 0.5, 2.0, 0.03])
  m.surface = tile.enamel
  for (const [i, col] of [K.green, K.bone, K.green].entries()) {
    m.post(col, 3.2 + i * 0.28, 0.75, -4.7, 0.13, 1.5)
    m.post(K.steel, 3.2 + i * 0.28, 1.58, -4.7, 0.05, 0.16)
  }
  stencil(m, String(who + 1), -3.55, 4.32, 0.02, 0.4, 0.62, 0.12, K.bone)
}

/** A beam on two frames, the travelling block and its chains, and the canvas on `c`: whole, or torn through. */
function hoist(m: Cut, torn: boolean, c: Cut = m) {
  for (const x of [-3.2, 2.7]) {
    m.box(K.ochre, x, 2.1, -4.3, 0.16, 4.2, 0.16)
    m.box(K.ochre, x, 2.1, -1.1, 0.16, 4.2, 0.16)
    m.box(K.ochre, x, 4.15, -2.7, 0.18, 0.18, 3.4)
  }
  m.box(K.ochre, -0.25, 4.3, -2.7, 6.1, 0.26, 0.2)
  for (const x of [-1.15, 0.55]) {
    m.box(K.iron, x, 4.05, -2.7, 0.36, 0.34, 0.4)
    m.box(K.iron, x, 3.45, -2.7, 0.12, 0.14, 2.1)
    for (const s of [-1, 1]) {
      m.beam(K.iron, [x, 3.9, -2.7], [x, 3.48, -2.7 + s * 0.95], 0.05)
      if (torn) {
        // Cut through at different heights, their ends in strings.
        const foot = 2.5 - (x > 0 ? 0.5 : 0) + s * 0.24
        m.beam(canvas, [x, 3.42, -2.7 + s * 0.95], [x + 0.05 * s, foot, -2.7 + s * 0.93], 0.2, 0.04)
        for (const [k, l] of [[-0.07, 0.3], [0, 0.17], [0.06, 0.38]] as const) m.beam('#8a7850', [x + k + 0.05 * s, foot, -2.7 + s * 0.93], [x + k * 1.8, foot - l, -2.7 + s * 0.9], 0.025, 0.02)
      } else c.beam(canvas, [x, 3.42, -2.7 + s * 0.95], [x, 1.7, -2.7 + s * 0.74], 0.2, 0.04)
    }
    if (torn) continue
    // The band under it, wide on the flank, its edge stitched dark.
    c.box(canvas, x, 0.93, -2.7, 0.56, 0.07, 1.3)
    for (const s of [-1, 1]) {
      c.beam(canvas, [x, 1.74, -2.7 + s * 0.74], [x, 0.93, -2.7 + s * 0.66], 0.56, 0.04)
      c.beam('#8a7850', [x - 0.24, 1.72, -2.7 + s * 0.77], [x - 0.24, 0.95, -2.7 + s * 0.69], 0.04, 0.02)
      c.beam('#8a7850', [x + 0.24, 1.72, -2.7 + s * 0.77], [x + 0.24, 0.95, -2.7 + s * 0.69], 0.04, 0.02)
    }
  }
}

/** R389: its winch, on this side of the glass: a drum on a plate with its pawl, the cable up the wall and over to the beam; `h` its handle, about its own axle. */
function winch(m: Cut, h: Cut) {
  const { x, high } = UNASKED.sling.hand
  m.box(K.iron, x, high, 0.05, 0.34, 0.42, 0.06)
  m.box(K.ochre, x, high, 0.14, 0.2, 0.2, 0.16)
  for (const y of [-0.07, 0, 0.07]) m.box(K.soot, x, high + y, 0.145, 0.205, 0.012, 0.165)
  m.beam(K.steel, [x + 0.05, high + 0.1, 0.12], [x + 0.05, 4.5, 0.08], 0.022)
  m.beam(K.steel, [x + 0.05, 4.5, 0.08], [-1.15, 4.5, -0.1], 0.022)
  m.box(K.iron, x + 0.05, 4.5, 0.06, 0.12, 0.16, 0.1)
  h.box(K.bright, 0, 0.08, 0, 0.035, 0.2, 0.03)
  h.box(K.bone, 0, 0.16, 0.08, 0.045, 0.045, 0.14)
  h.box(K.iron, 0, 0, 0, 0.07, 0.07, 0.05)
}

const TRACES: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  0: [[-2.9, 1.3], [-2.72, 1.3], [-2.66, 1.48], [-2.58, 1.14], [-2.52, 1.3], [-2.2, 1.3]],
  1: [[-2.9, 1.3], [-2.2, 1.3]],
  2: [[-2.9, 1.3], [-2.84, 1.44], [-2.78, 1.2], [-2.74, 1.3], [-2.56, 1.3], [-2.5, 1.46], [-2.44, 1.18], [-2.4, 1.3], [-2.2, 1.3]],
}

/** The drip on its stand with its line to `to`, or thrown down; the monitor on its trolley with who it hears; the operating lamp, the tubes. */
function gear(m: Cut, who: number, to: readonly [number, number, number] | null) {
  if (to !== null) {
    m.box(K.iron, 1.7, 1.7, -1.0, 0.07, 3.3, 0.07)
    m.box(K.iron, 1.7, 3.3, -1.0, 0.8, 0.06, 0.06)
    m.surface = tile.interlock
    m.box('#d8eedd', 1.42, 2.98, -1.0, 0.3, 0.52, 0.12)
    m.box('#58a9a4', 1.42, 2.88, -0.99, 0.31, 0.26, 0.13)
    m.box('#d8eedd', 1.96, 2.98, -1.0, 0.3, 0.52, 0.12)
    m.surface = tile.enamel
    m.beam(K.bone, [1.42, 2.7, -1.0], [1.2, 1.6, -1.5], 0.035)
    m.beam(K.bone, [1.2, 1.6, -1.5], [to[0], to[1], to[2]], 0.035)
  } else if (who === 1) {
    m.beam(K.iron, [1.9, 0.06, -0.7], [0.2, 0.1, -3.4], 0.07)
    m.beam(K.iron, [0.5, 0.12, -3.6], [-0.1, 0.12, -3.2], 0.06)
    m.box('#d8eedd', 0.6, 0.08, -3.7, 0.42, 0.1, 0.3)
    m.disc('#58a9a4', 0.75, 0.024, -3.75, 0.7, 0.42, 9, 0.2)
  }
  m.box(K.steel, -2.55, 0.5, -0.75, 1.0, 1.0, 0.6)
  m.box(K.soot, -2.55, 1.32, -0.75, 0.86, 0.66, 0.44)
  const trace = TRACES[who]
  if (trace !== undefined) {
    m.surface = tile.interlock
    m.panel('#0e3b34', -2.55, 1.32, -0.52, 0.74, 0.52)
    trace.slice(1).forEach(([x, y], i) => m.beam('#8dffcf', [trace[i]![0], trace[i]![1], -0.515], [x, y, -0.515], 0.03, 0.005))
  } else m.panel('#14201f', -2.55, 1.32, -0.52, 0.74, 0.52)
  // A tube is out where the bay's lights say so.
  m.surface = tile.lit
  m.at([-0.3, 3.0, -1.0], 0, () => m.disc('#ffffff', 0, 0, 0, 0.42, 0.42, 10), 1, 0, PI + 0.35)
  if (who !== 4) m.box('#ffffff', -1.6, 4.9, -2.7, 0.3, 0.05, 3.4)
  if (who !== 1 && who !== 3) m.box('#ffffff', 1.4, 4.9, -2.7, 0.3, 0.05, 3.4)
  m.surface = tile.enamel
  m.at([-0.3, 3.06, -0.98], 0, () => m.disc(K.steel, 0, 0, 0, 0.5, 0.5, 10), 1, 0, 0.35)
  m.beam(K.steel, [-0.3, 3.1, -0.98], [0.9, 4.9, -0.7], 0.08)
}

/** The steel table, its gutter and its drain. */
function table(m: Cut) {
  m.box(K.steel, -0.3, 0.9, -2.6, 3.5, 0.1, 1.9)
  for (const s of [-1, 1]) m.box(K.bright, -0.3, 0.97, -2.6 + s * 0.93, 3.5, 0.06, 0.05)
  for (const x of [-1.7, 1.1]) for (const s of [-1, 1]) m.box(K.iron, x, 0.43, -2.6 + s * 0.75, 0.1, 0.86, 0.1)
  m.box(K.iron, -0.3, 0.3, -2.6, 2.7, 0.06, 1.4)
}

/** What its patient left: the duct behind with its grille hanging, a floor smeared from the sling to under it, marks up the tiles. */
function gone(m: Cut) {
  m.box('#070b0c', -1.7, 3.2, -D + 0.05, 1.5, 0.95, 0.06)
  for (const s of [-1, 1]) m.box(K.steel, -1.7 + s * 0.8, 3.2, -D + 0.07, 0.1, 1.15, 0.1)
  for (const s of [-1, 1]) m.box(K.steel, -1.7, 3.2 + s * 0.53, -D + 0.07, 1.7, 0.1, 0.1)
  m.at([-0.92, 3.6, -D + 0.2], 0, () => {
    for (let i = 0; i < 7; i++) m.box(K.shade, -0.1, -0.12 - i * 0.2, 0, 0.9, 0.05, 0.03)
    for (const x of [-0.55, 0.35]) m.box(K.steel, x, -0.72, 0, 0.06, 1.44, 0.05)
  }, 1, -1.15)
  for (const [x, y, l] of [[-2.0, 2.5, 0.9], [-1.86, 2.44, 1.1], [-1.7, 2.52, 0.8], [-1.32, 2.3, 0.7], [-1.2, 2.26, 0.9]] as const) m.beam('#5e2119', [x, y, -D + 0.03], [x + 0.12, y - l, -D + 0.03], 0.05, 0.01)
  for (const [x0, z0, x1, z1, w] of [[-0.3, -2.7, -0.9, -3.6, 0.5], [-0.9, -3.6, -1.6, -4.6, 0.34], [-1.6, -4.6, -1.7, -5.15, 0.3]] as const) m.quad('#6b2a1f', [x0 - w / 2, 0.022, z0], [x0 + w / 2, 0.022, z0], [x1 + w / 2, 0.022, z1], [x1 - w / 2, 0.022, z1])
  for (const [x, z, t] of [[-0.5, -2.2, 0.3], [0.5, -3.1, -0.7]] as const) m.at([x, 0.06, z], t, () => m.box(canvas, 0, 0, 0, 1.2, 0.07, 0.5))
}

/** A cradle of eggs in straw under a hood with a warm lamp; one lies open, its shell in the straw. */
function eggs(m: Cut) {
  m.box(K.steel, -0.3, 0.55, -2.5, 2.9, 0.1, 1.5)
  for (const x of [-1.55, 0.95]) for (const s of [-1, 1]) m.box(K.iron, x, 0.27, -2.5 + s * 0.6, 0.09, 0.54, 0.09)
  for (const s of [-1, 1]) m.box(K.green, -0.3, 0.72, -2.5 + s * 0.74, 2.9, 0.3, 0.05)
  for (const x of [-1.75, 1.15]) m.box(K.green, x, 0.72, -2.5, 0.05, 0.3, 1.5)
  m.box('#b99a4c', -0.3, 0.68, -2.5, 2.8, 0.18, 1.4)
  m.disc('#d2b768', -0.3, 0.78, -2.5, 1.3, 0.66, 12, 0.12)
  const egg = (x: number, z: number, lean: number, col: string) => m.at([x, 0.98, z], 0.4, () => m.lathe((i) => (i % 4 === 1 ? '#8f8a63' : col), [[-0.24, 0.05, 0.05], [-0.17, 0.17, 0.17], [0, 0.22, 0.22], [0.17, 0.16, 0.16], [0.27, 0.05, 0.05]], 9), 1, lean)
  egg(-1.25, -2.6, 0.5, '#d9d2ac')
  egg(-0.72, -2.32, 0.9, '#cfc79c')
  egg(0.5, -2.62, -0.7, '#d9d2ac')
  egg(0.86, -2.24, 0.3, '#cfc79c')
  // The open one: its foot still in the straw, the rest of it in pieces, and what was in it not there.
  m.at([-0.1, 0.86, -2.4], 0, () => m.lathe('#d9d2ac', [[-0.12, 0.06, 0.06], [-0.04, 0.18, 0.18], [0.05, 0.22, 0.2]], 9, false))
  m.disc('#4a3320', -0.1, 0.86, -2.4, 0.17, 0.16, 8)
  for (const [x, z, t] of [[0.12, -2.12, 0.6], [-0.36, -2.72, 2], [0.2, -2.6, 1.2]] as const) m.at([x, 0.83, z], t, () => m.tri('#e6dfbd', [-0.1, 0, 0.05], [0.1, 0.02, 0.02], [0, 0.11, -0.05]))
  for (let i = 0; i < 5; i++) m.disc('#6f6237', -0.1 + 0.02 * i, 0.02, -1.62 + i * 0.33 * (i > 0 ? 1 : 0), 0.05, 0.07, 6)
  // The hood and its lamp.
  for (const x of [-1.5, 0.9]) m.beam(K.iron, [x, 0.6, -3.2], [x, 2.2, -2.9], 0.07)
  m.box(K.steel, -0.3, 2.24, -2.6, 2.9, 0.08, 0.8)
  m.surface = tile.interlock
  m.box('#ff9a3c', -0.3, 2.18, -2.6, 2.3, 0.05, 0.3)
  m.surface = tile.enamel
}

/** What was on the table is still on it. */
function sheeted(m: Cut) {
  const pall = '#cfd6c8'
  const ribs: readonly (readonly [number, number, number])[] = [[-1.95, 0.99, 0.12], [-1.55, 1.26, 0.34], [-1.0, 1.42, 0.5], [-0.35, 1.6, 0.6], [0.3, 1.5, 0.56], [0.85, 1.24, 0.4], [1.3, 1.08, 0.22]]
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [[x0, y0, w0], [x1, y1, w1]] = [ribs[i]!, ribs[i + 1]!]
    for (const s of [-1, 1]) {
      const shade = s > 0 ? pall : '#b4bdaf'
      m.quad(i % 2 ? shade : '#c3cbbd', [x0, y0, -2.6], [x1, y1, -2.6], [x1, 1.0, -2.6 + s * w1], [x0, 1.0, -2.6 + s * w0])
      // It hangs over the table's edge, longer here and there.
      m.quad(shade, [x0, 0.99, -2.6 + s * 0.98], [x1, 0.99, -2.6 + s * 0.98], [x1, 0.56 - 0.12 * (i % 2), -2.6 + s * 1.02], [x0, 0.56 - 0.12 * ((i + 1) % 2), -2.6 + s * 1.02])
      m.quad(shade, [x0, 1.0, -2.6 + s * w0], [x1, 1.0, -2.6 + s * w1], [x1, 0.99, -2.6 + s * 0.98], [x0, 0.99, -2.6 + s * 0.98])
    }
  }
  // Its tail, out from under and down to the floor, and a foot with a card tied to it.
  for (const [a, b, w] of [[[1.25, 1.02, -2.6], [2.0, 0.98, -2.45], 0.2], [[2.0, 0.98, -2.45], [2.45, 0.5, -2.2], 0.15], [[2.45, 0.5, -2.2], [2.5, 0.05, -1.9], 0.1], [[2.5, 0.05, -1.9], [2.2, 0.04, -1.3], 0.06]] as const) m.beam('#4f6a62', [...a], [...b], w)
  m.beam('#4f6a62', [0.35, 1.02, -1.98], [0.5, 0.94, -1.5], 0.14)
  for (const x of [-0.1, 0.02, 0.14]) m.beam(K.soot, [0.5 + x * 0.6, 0.93, -1.5], [0.52 + x, 0.78, -1.36], 0.045)
  m.beam(K.bone, [0.46, 0.96, -1.62], [0.62, 0.68, -1.42], 0.012)
  m.panel('#efe6c6', 0.64, 0.6, -1.41, 0.17, 0.12)
}

export default define('keeper.bay', (press, variant) => {
  const who = variant >= 1 && variant <= 4 ? variant : 0
  const m = new Cut(press)
  shell(m, who)
  const cloth = new Cut(press), handle = new Cut(press)
  if (who < 2) hoist(m, who === 1, who === 0 ? cloth : m)
  if (who === 0) winch(m, handle)
  if (who === 2 || who === 4) table(m)
  gear(m, who, who === 0 ? [0.7, 1.9, -2.0] : who === 2 ? [0.4, 1.35, -2.3] : null)
  if (who === 1) gone(m)
  if (who === 3) eggs(m)
  if (who === 4) sheeted(m)
  if (who === 2) for (const x of [-1.15, -0.45, 0.2]) {
    // Broad straps over it and round under the table.
    const over = x < -1 ? 1.42 : 1.62
    for (const s of [-1, 1]) m.beam(canvas, [x, over, -2.6], [x, 0.86, -2.6 + s * 0.98], 0.2, 0.04)
  }
  const root = m.finish(false)
  if (who === 0) {
    const body = calf.make(0, press.night ? 'breach' : 'builder')
    body.root.position.set(-0.3, 0.42, -2.7)
    body.root.rotation.y = -PI / 2 + 0.06
    root.add(body.root)
    const neck = body.root.getObjectByName('neck'), sling = cloth.finish(false), turns = handle.finish(false), S = UNASKED.sling
    // Its eyes are shut (548): two lids over them, in the head's own frame (animal.triceratops.ts `eyes`), that go up into the brow.
    const skin = new Cut(press), hide = press.night ? '#2c8f77' : '#12b698'
    for (const s of [-1, 1]) skin.at([s * 0.68, -0.2, 0.593], s * 0.85, () => {
      for (const [col, y0, y1, w0, w1] of [[hide, 0, 0.2, 0.25, 0.23], ['#1d5c50', -0.03, 0, 0.2, 0.25], [hide, -0.2, -0.03, 0.12, 0.2]] as const) skin.quad(col, [-w0, y0, 0.105], [w0, y0, 0.105], [w1, y1, 0.105], [-w1, y1, 0.105])
    })
    const lids = skin.finish(false)
    lids.position.y = 0.207
    body.root.getObjectByName('head')?.add(lids)
    const opens = (eye: number): void => { lids.scale.y = 1 - 0.86 * eye }
    turns.position.set(S.hand.x, S.hand.high, 0.25)
    root.add(sling, turns)
    const put = (breath: number, high: number): void => {
      body.root.position.y = high + 0.02 * breath
      body.root.scale.set(0.56 * (1 + 0.018 * breath), 0.56, 0.56)
    }
    /** Asleep on its feet in the canvas: the head hangs, the sling takes the weight of each breath; let down by `share`. */
    const hangs = (breath: number, share: number, up = 0, t = 0): void => {
      body.setPose('idle', 0.4)
      if (neck) { neck.rotation.x += 0.62 - 0.5 * up; neck.rotation.y += 0.34 * up }
      // It shifts in the canvas, and the canvas with it.
      body.root.position.x = sling.position.x = 0.03 * up * Math.sin(5.3 * t)
      body.root.position.x -= 0.3
      body.root.position.z = -2.7
      body.root.rotation.y = -PI / 2 + 0.06
      opens(0)
      put(breath, 0.42 * (1 - share))
      sling.position.y = -0.42 * share
      turns.rotation.z = -2 * PI * 9 * share
    }
    const bay = instance(root, { idle: 2.5, hold: 1, on: 600, stir: STIRS.over }, (clip, t) => {
      const breath = Math.sin(((clip === 'hold' ? 0 : t) / 2.5) * 2 * PI)
      if (clip === 'idle') return hangs(breath, 0)
      if (clip === 'stir') {
        // 548: the hall's terminal is dumb: its head comes up and round to the glass, an eye opens, and it sinks back.
        const { up, eye } = stirsAt(t)
        hangs(Math.sin(1.6 * PI * t) * up + breath * (1 - up), 0, up, t)
        return opens(eye)
      }
      if (clip === 'hold') return hangs(0, Math.max(0, Math.min(1, t)))
      // R389: its feet are down. It wakes and lifts its head; steps out of the canvas and round to the glass; stands there with its brow against it; and lies down by it at last.
      hangs(breath, 1)
      const ease = (from: number, to: number): number => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k) }
      opens(ease(S.wakes, S.wakes + 0.7) * (1 - ease(S.lies, S.lain)))
      const up = ease(S.wakes, S.wakes + 1.2), round = ease(S.walks, S.there), low = ease(S.there, S.there + 1.5)
      body.setPose(t > S.walks && t < S.there ? 'walk' : 'idle', t > S.walks && t < S.there ? (t - S.walks) * 0.9 : t)
      if (neck) neck.rotation.x += 0.62 * (1 - up) + 0.3 * low
      body.root.position.x = -0.3 - 0.6 * round
      body.root.position.z = -2.7 + 0.05 * round
      body.root.rotation.y = (-PI / 2 + 0.06) * (1 - round) - 0.28 * round
      // The bands go down on the tiles, out of its way.
      sling.position.y = -0.42 - 0.47 * ease(S.wakes + 1.2, S.walks)
      if (t >= S.lies) body.setPose('stunned', Math.min(body.clipLength('stunned'), (t - S.lies) * 0.8))
    })
    bay.setPose('idle', 0)
    return bay
  }
  if (who === 2) {
    const body = hunter.make(0, press.night ? 'breach' : 'builder')
    body.root.position.set(-0.45, 0.95, -2.6)
    body.root.rotation.y = -PI / 2 + 0.04
    root.add(body.root)
    // The steel over its jaws.
    const muzzle = new Cut(press)
    for (const x of [-1.98, -1.82, -1.66]) muzzle.box(K.steel, x, 1.12, -2.6, 0.05, 0.26, 0.3)
    muzzle.box(K.steel, -1.82, 1.27, -2.6, 0.42, 0.04, 0.08)
    root.add(muzzle.finish(false))
    const skull = body.root.getObjectByName('skull')
    return asleep(root, (breath, up) => {
      body.setPose('sleep', 0)
      // 548: strapped down it gets no farther than this.
      if (skull) skull.rotation.x -= 0.2 * up
      body.root.scale.set(0.92 * (1 + (0.024 + 0.02 * up) * breath), 0.92, 0.92)
    })
  }
  return asleep(root, () => {})
}, (_clip, _t, variant) => LIGHTS[variant >= 1 && variant <= 4 ? variant : 0]!)

/** Its breath, two and a half seconds in and out; `up`: how far it is out of its sleep once the terminal is dumb. */
function asleep(root: ReturnType<Cut['finish']>, pose: (breath: number, up: number) => void) {
  const bay = instance(root, { idle: 2.5, stir: STIRS.over }, (clip, t) => { const up = clip === 'stir' ? stirsAt(t).up : 0; pose(Math.sin((t / (up > 0.5 ? 1.25 : 2.5)) * 2 * PI), up) })
  bay.setPose('idle', 0)
  return bay
}

/** The tubes that burn, and over the eggs their own lamp. */
const LIGHTS: Readonly<Record<number, Light[]>> = {
  0: [[-1.7, 3.9, -1.7, 9], [1.3, 3.9, -1.7, 9]],
  1: [[-1.7, 3.9, -1.7, 9]],
  2: [[-1.7, 3.9, -1.7, 9], [1.3, 3.9, -1.7, 9]],
  3: [[-1.7, 3.9, -1.7, 4], [-0.3, 2.05, -2.5, 6, undefined, 'sodium']],
  4: [[1.3, 3.9, -1.7, 7]],
}
