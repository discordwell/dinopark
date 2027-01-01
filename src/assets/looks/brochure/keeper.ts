import { Cut, PI, tile, type V } from './ink.ts'
import { lettering } from './lettering.ts'
import { portrait } from './wildlife.ts'

// Branch home/room-art, 2026-12-22: the keepers' side of the park, under the ground. Old plant in few colours: raw
// concrete, sour green and ochre paint, iron, bone lettering, rust and standing water. Signal red is the alarm's alone.
export const K = {
  concrete: '#97998a', shade: '#6c7166', joint: '#474d48', soot: '#20292a',
  green: '#4c7363', moss: '#36493a', ochre: '#c08f36', rust: '#7b5130', bone: '#e2d8b4',
  iron: '#2e3b3e', steel: '#7f908b', bright: '#b9c6bb', mint: '#6fb3a0', lagging: '#a59f86',
  water: '#2a4b4c', amber: '#ffcf7e', glow: '#fff0c2',
} as const

/** A round bar along X from `a` to `b`. */
export function pipe(m: Cut, col: string, a: number, b: number, y: number, z: number, r: number, n = 8) {
  m.at([(a + b) / 2, y, z], 0, () => m.post(col, 0, 0, 0, r, b - a, r, n), 1, -PI / 2)
}

/** A plate or sign on a wall whose face looks along +Z: painted straight on, worn at its edges. */
export function stencil(m: Cut, text: string, x: number, y: number, z: number, w: number, cap: number, stroke: number, col: string = K.bone) {
  lettering(m, text, x, y, z, w, cap / 0.8, col, stroke)
}

/**
 * The way to a pen, clear of a bay's middle rib, reading toward +X (`to` 1) or -X (-1): the animal's plate, room for the pen's name (the brass plate that
 * is on its gate too: src/core/view/roomPieces.ts nameSpots), an arrow. It had the pen's number, which no map and no gate has (playtests two-2, two-4).
 */
export function penSign(m: Cut, plate: number, y: number, z: number, to: 1 | -1, tall = 0.74) {
  const before = m.surface
  const p = (u: number): number => u * to
  m.surface = tile.enamel
  m.panel(K.soot, 0, y, z, 3.8, tall + 0.24)
  m.panel(K.green, 0, y, z + 0.006, 3.7, tall + 0.14)
  m.surface = tile.kerb
  // The shaft and the head of the arrow.
  const b = p(1.72)
  m.panel(K.bone, p(1.1), y, z + 0.014, 0.5, tall * 0.2)
  m.tri(K.bone, [b, y, z + 0.014], [b - p(0.42), y + tall * 0.44, z + 0.014], [b - p(0.42), y - tall * 0.44, z + 0.014])
  plateOf(m, plate, p(-1.47), y, z + 0.014, tall + 0.04)
  m.surface = before
}

/** An animal's enamel plate, as on its gate, in an iron frame; lit from behind, or (`dark`) by what lamps there are. */
export function plateOf(m: Cut, plate: number, x: number, y: number, z: number, size: number, dark = false) {
  const before = m.surface
  m.surface = tile.enamel
  m.box(K.iron, x, y, z, size + 0.09, size + 0.09, 0.03)
  if (dark) {
    m.label(portrait(200 + plate, true), x, y, z + 0.02, size, size)
    m.surface = before
    return
  }
  m.surface = tile.socket
  const h = size / 2
  m.quad('#ffffff', [x - h, y - h, z + 0.02], [x + h, y - h, z + 0.02], [x + h, y + h, z + 0.02], [x - h, y + h, z + 0.02], portrait(200 + plate, true))
  m.surface = before
}

/** Old floods on a wall along X facing +Z, from `a` to `b`: silt under the tide line, its pale crust, one older line over it. */
export function tide(m: Cut, a: number, b: number, z: number, line: number, silt: string, crust: string) {
  // Whole waves over four metres, so one bay's line meets the next one's.
  const at = (x: number, k: number): number => line + k + 0.05 * Math.sin((PI / 2) * x + 1.1) + 0.028 * Math.sin(PI * 1.5 * x + k * 9)
  const n = Math.max(2, Math.round((b - a) / 0.5))
  for (let i = 0; i < n; i++) {
    const [x, u] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]
    m.quad(silt, [x, 0, z], [u, 0, z], [u, at(u, 0), z], [x, at(x, 0), z])
    m.quad(crust, [x, at(x, 0), z + 0.002], [u, at(u, 0), z + 0.002], [u, at(u, 0.045), z + 0.002], [x, at(x, 0.045), z + 0.002])
    if (i % 3 !== 1) m.quad(silt, [x, at(x, 0.4), z + 0.002], [u, at(u, 0.4), z + 0.002], [u, at(u, 0.43), z + 0.002], [x, at(x, 0.43), z + 0.002])
  }
}

/** A streak of rust down a wall facing +Z, from `y` down `long`. */
export function streak(m: Cut, x: number, y: number, z: number, w: number, long: number, col: string = K.rust) {
  m.quad(col, [x - w * 0.18, y - long, z], [x + w * 0.1, y - long, z], [x + w / 2, y, z], [x - w / 2, y, z])
}

/**
 * The words on the board of a door to the keepers' room. 2026-12-31, the owner's, word for word: "a sign that says "Keepers only beyond this point"". They stay as they are; only how they are broken into lines goes by the board.
 */
export const KEEPERS_ONLY = ['Keepers only', 'beyond', 'this point'] as const
/** Them painted on a board `w` wide and `h` high about `x`, `y`, its face to +Z at `z`: in the capitals of the park's other signs, its paint run with rust and gone at one corner. */
export function keepersOnly(m: Cut, x: number, y: number, z: number, w: number, h: number): void {
  const before = m.surface, line = h / 3.35, cap = line * 0.78, letter = (w * 0.93) / KEEPERS_ONLY[0].length
  m.surface = tile.enamel
  m.panel(K.soot, x, y, z, w + 0.06, h + 0.06)
  m.panel(K.moss, x, y, z + 0.006, w, h)
  for (const s of [-1, 1]) m.panel(K.ochre, x, y + s * h * 0.475, z + 0.01, w, h * 0.03)
  if (m.night) m.surface = tile.kerb
  for (const [i, words] of KEEPERS_ONLY.entries()) stencil(m, words.toUpperCase(), x, y + (1 - i) * line, z + 0.016, letter * words.length, cap, cap * 0.2)
  m.surface = tile.enamel
  // Where no letter stands: beside the shorter lines.
  streak(m, x - w * 0.39, y + h * 0.14, z + 0.02, w * 0.05, h * 0.5)
  streak(m, x + w * 0.36, y + h * 0.12, z + 0.02, w * 0.03, h * 0.24)
  m.tri(K.rust, [x + w * 0.5, y - h * 0.5, z + 0.022], [x + w * 0.5, y - h * 0.3, z + 0.022], [x + w * 0.41, y - h * 0.5, z + 0.022])
  m.surface = before
}

/** A ladder of two rails and rungs, facing +Z, from `y0` to `y1`. */
export function rungs(m: Cut, x: number, z: number, y0: number, y1: number, wide = 0.56, every = 0.3) {
  for (const s of [-1, 1]) m.box(K.steel, x + (s * wide) / 2, (y0 + y1) / 2, z, 0.06, y1 - y0, 0.08)
  for (let y = y0 + 0.29; y < y1; y += every) m.box(K.bright, x, y, z, wide, 0.045, 0.05)
}

/** The section of a tunnel, floor to ceiling, one side: a painted dado, raw wall, a chamfer up to the ceiling. */
export const SECTION = { wall: 1.5, dado: 1.15, turn: 2.45, ceiling: 3, flat: 0.95 } as const

/** What a tunnel's shell is painted: its walls and the slope over them, the foot of them, its ceiling, and the two marks high water has left. */
export interface Lining { readonly wall: string; readonly dado: string; readonly ceiling: string; readonly silt: string; readonly crust: string; /** No bolted sheets on its walls. */ readonly bare?: true }
const PLAIN: Lining = { wall: K.concrete, dado: K.green, ceiling: K.shade, silt: K.moss, crust: K.lagging }

/** A tunnel's shell between two points along local X: both walls, chamfers, ceiling and the wet floor with its grille; `square` walls stand straight up and carry no ceiling (a hatch's foot). */
export function shell(m: Cut, a: number, b: number, square = false, ink: Lining = PLAIN) {
  const S = SECTION
  const long = b - a
  const mid = (a + b) / 2
  const turn = square ? S.ceiling : S.turn
  if (!square) m.quad(ink.ceiling, [a, S.ceiling, -S.flat], [b, S.ceiling, -S.flat], [b, S.ceiling, S.flat], [a, S.ceiling, S.flat])
  for (const s of [-1, 1]) {
    const z = s * S.wall
    const face = (f: () => void) => m.at([0, 0, 0], s === 1 ? PI : 0, f)
    m.surface = ink.bare === true ? tile.enamel : tile.cladding
    m.quad(ink.wall, [a, S.dado, z], [b, S.dado, z], [b, turn, z], [a, turn, z])
    m.surface = tile.enamel
    if (!square) m.quad(ink.wall, [a, S.turn, z], [b, S.turn, z], [b, S.ceiling, s * S.flat], [a, S.ceiling, s * S.flat])
    m.quad(ink.dado, [a, 0, z], [b, 0, z], [b, S.dado, z], [a, S.dado, z])
    face(() => {
      const [x, u] = s === 1 ? [-b, -a] : [a, b]
      m.panel(K.soot, (x + u) / 2, S.dado, -S.wall + 0.008, long, 0.05)
      tide(m, x, u, -S.wall + 0.006, 0.52, ink.silt, ink.crust)
    })
    // Water lies in the gutters either side of the walk and gives the lamps back.
    m.surface = tile.pond
    m.quad(K.water, [a, 0.012, s * 0.78], [b, 0.012, s * 0.78], [b, 0.012, z], [a, 0.012, z])
    m.surface = tile.enamel
    m.box(K.iron, mid, 0.035, s * 0.76, long, 0.07, 0.06)
  }
  m.quad(K.soot, [a, 0.01, -0.76], [b, 0.01, -0.76], [b, 0.01, 0.76], [a, 0.01, 0.76])
  grille(m, a, b)
}

/** The steel walk: two long bearers and cross bars you can see the wet between. */
function grille(m: Cut, a: number, b: number) {
  const n = Math.max(1, Math.round((b - a) / 0.25))
  for (let i = 0; i < n; i++) {
    const x = a + ((b - a) * (i + 0.5)) / n
    m.quad(i % 4 === 0 ? K.bright : K.steel, [x - 0.075, 0.062, -0.73], [x + 0.075, 0.062, -0.73], [x + 0.075, 0.062, 0.73], [x - 0.075, 0.062, 0.73])
  }
}

/** One iron rib round a tunnel at `x`: a post each side, the knee, the beam. */
export function rib(m: Cut, x: number, thick = 0.16) {
  const S = SECTION
  for (const s of [-1, 1]) {
    m.box(K.iron, x, S.turn / 2, s * (S.wall - 0.05), thick, S.turn, 0.1)
    m.beam(K.iron, [x, S.turn - 0.05, s * (S.wall - 0.05)], [x, S.ceiling - 0.04, s * (S.flat - 0.04)], thick, 0.1)
    m.box(K.steel, x, 1.32, s * (S.wall - 0.108), thick * 0.6, 0.14, 0.02)
  }
  m.box(K.iron, x, S.ceiling - 0.05, 0, thick, 0.1, S.flat * 2)
}

/** A quad of points turned about Y by `yaw` round the origin (for wells and drums). */
export const round = (r: number, i: number, n: number, y: number): V => [r * Math.sin((2 * PI * i) / n), y, r * Math.cos((2 * PI * i) / n)]
