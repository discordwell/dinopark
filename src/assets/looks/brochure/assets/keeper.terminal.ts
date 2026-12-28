import { Group } from 'three'
import { Cut, clamp, define, ease, instance, random, tile, type V } from '../kit.ts'
import { K, stencil, streak } from '../keeper.ts'
import { gateHeld, HUB_KINDS, kindName } from '../../../../core/data/hubs.ts'
import { HALL_WORK } from '../../../../core/data/halls.ts'
import { TERMINAL as T } from '../../../../core/data/terminal.ts'

// R447. The owner, 2026-12-27: "We don't need a big, obvious crank; it doesn't fit the setting. It should be a button you press and you'll reach behind a terminal and rip out some wiring, disconnecting the sensor."
//
// A hall's terminal, its back 0.7 m behind this piece's middle on the wall, whoever works it at +Z. The casing stands a hand's breadth off that wall: what it hangs on goes in behind it, on the side his free hand is (-X).
// Its green glass says what its sensor watches, and what that does to the town's gate. To its right, on the wall, that gate in small: how many zones still hold it shut, and across its leaves a red slat for each kind of them with how
// many there are of it. What he does here lets go of one: his own slat springs apart and drops, and where there are more of its kind the next stands behind it. After the last there is none, and the leaves swing in.
//
// Variant: core/data/hubs.ts gateVariant. `on`: the clock's seconds. `hold`: his seconds at the wires (TERMINAL). `dead`: seconds since they came out.
const DESK = { x: 0.215, wide: 0.72 } as const
/** The tube: its middle, and its size. */
export const GLASS = { x: DESK.x, y: 1.335, z: 0.036, w: 0.56, h: 0.42 } as const
/** Where the bundle goes in behind it, and he with his hand: the casing's edge on his free side. */
const EDGE = DESK.x - DESK.wide / 2
const GREEN = '#a4ffbe', DIM = '#1f6b3f', PLATE = '#7f8a72', WIRES = ['#c33b2c', '#d9b13a', '#3f7fa8', '#d8d2bb', '#4f8a4e', '#1c2226'] as const
/** The little gate's own model: the foot of its leaves, their height, half its opening; and how large and where it hangs. */
const GATE = { y: 1.4, tall: 0.98, half: 0.74 } as const
const HANGS = { at: [1.15, 0.58, -0.385] as V, size: 0.44 } as const

export default define('keeper.terminal', (press, given) => {
  const { held, own, wet } = gateHeld(given), left = held.reduce((n, k) => n + k, 0), last = left === 1
  const nameOf = (kind: number): string => (HUB_KINDS[kind] === undefined ? 'Zoo' : kindName(HUB_KINDS[kind]!)).toUpperCase()
  const m = new Cut(press), rand = random(77)

  // ---- behind it: the box on the wall it hangs on, and the pipe down to it
  m.box(K.iron, -0.03, 1.22, -0.655, 0.34, 0.46, 0.09)
  m.box(K.steel, -0.03, 1.22, -0.606, 0.28, 0.4, 0.012)
  m.box(K.soot, -0.03, 1.19, -0.598, 0.16, 0.2, 0.012)
  for (const x of [-0.1, 0.04]) m.post(K.steel, x, 2.95, -0.63, 0.032, 3.0, 0.032, 6)
  for (const y of [1.8, 2.7, 3.7]) m.box(K.iron, -0.03, y, -0.625, 0.24, 0.05, 0.09)
  // The damp has drawn the casing's own shape on the wall over years.
  streak(m, -0.2, 1.0, -0.694, 0.12, 0.7)

  // ---- its foot: park green worn to the steel where knees and trolleys go by
  m.at([DESK.x, 0, 0], 0, () => {
    m.box(K.soot, 0, 0.05, -0.2, DESK.wide + 0.04, 0.1, 0.46)
    m.box(K.green, 0, 0.49, -0.2, DESK.wide - 0.04, 0.8, 0.4)
    m.box(K.moss, 0, 0.47, 0.003, DESK.wide - 0.16, 0.66, 0.012)
    for (let i = 0; i < 5; i++) m.box(K.soot, 0, 0.24 + i * 0.055, 0.012, 0.4, 0.022, 0.01)
    m.box(K.bright, -0.02, 0.76, 0.013, 0.1, 0.02, 0.02)
    for (const s of [-1, 1]) m.panel(K.steel, s * (DESK.wide / 2 - 0.03), 0.3, 0.004, 0.02, 0.36)
    // The shelf, and the keys somebody spilt his coffee on: it dried between them and down the front, and the cup is still there.
    const slope = 0.14
    m.at([0, 0.93, 0.1], 0, () => {
      m.box(K.iron, 0, -0.02, 0, DESK.wide + 0.02, 0.07, 0.42)
      m.box(PLATE, 0, 0.022, 0, DESK.wide, 0.02, 0.4)
      for (let row = 0; row < 4; row++) for (let k = 0; k < 11; k++) {
        if (row === 0 && k > 1 && k < 9) continue
        const x = -0.27 + k * 0.05 + row * 0.006, z = 0.13 - row * 0.056, gone = row === 2 && k === 8, brown = k + row > 7
        m.box(gone ? K.soot : brown ? '#5a452c' : k % 5 === 0 ? '#8d9384' : '#d5cfb2', x, gone ? 0.034 : 0.043, z, 0.04, 0.022, 0.044)
      }
      m.box('#cfc9ac', 0, 0.043, 0.13, 0.3, 0.022, 0.044)
      m.surface = tile.pond
      m.disc('#3b2310', 0.2, 0.0345, 0.0, 0.13, 0.1, 11, 0.22)
      m.quad('#3b2310', [0.14, 0.034, 0.2], [0.25, 0.034, 0.2], [0.24, 0.034, 0.08], [0.16, 0.034, 0.08])
      m.surface = tile.enamel
    }, 1, 0, slope)
    m.quad('#4a2d14', [0.15, 0.62, 0.012], [0.2, 0.62, 0.012], [0.25, 0.89, 0.03], [0.14, 0.89, 0.03])
    m.at([0.29, 0.985, 0.03], 0.7, () => {
      m.lathe((_, j) => [K.bone, K.bone, '#a83c2c', K.bone][j] ?? K.bone, [[0, 0.038, 0.038], [0.03, 0.042, 0.042], [0.055, 0.042, 0.042], [0.09, 0.042, 0.042]], 9, false)
      m.disc('#2a180b', 0, 0.02, 0, 0.036, 0.036, 9)
      m.box(K.bone, 0.055, 0.047, 0, 0.022, 0.05, 0.012)
    }, 1, 1.45)
  })

  // ---- its head: a deep casing round the tube, a brow over it, vents down the side his hand goes by
  const G = GLASS
  m.box(PLATE, G.x, 1.34, -0.22, DESK.wide, 0.62, 0.4)
  m.box(K.iron, G.x, 1.34, -0.43, DESK.wide - 0.14, 0.5, 0.05)
  for (const s of [-1, 1]) m.box(PLATE, G.x + s * (DESK.wide / 2 - 0.035), 1.34, 0.0, 0.07, 0.62, 0.12)
  m.box(PLATE, G.x, 1.6, 0.03, DESK.wide, 0.1, 0.18)
  m.box(K.soot, G.x, 1.548, 0.03, DESK.wide - 0.12, 0.012, 0.16)
  m.box(PLATE, G.x, 1.08, 0.0, DESK.wide, 0.1, 0.12)
  for (let i = 0; i < 6; i++) m.box(K.soot, EDGE - 0.002, 1.18 + i * 0.05, -0.2, 0.01, 0.02, 0.24)
  // Worn bright on that edge by those who have reached round it to strike it, whenever its picture went.
  m.box(K.bright, EDGE + 0.004, 1.33, 0.056, 0.012, 0.3, 0.012)
  m.box(K.bone, G.x - 0.23, 1.083, 0.062, 0.13, 0.034, 0.006)
  for (const [i, x] of [0.1, 0.17, 0.24].entries()) m.box(i === 0 ? K.rust : K.soot, G.x + x, 1.083, 0.066, 0.034, 0.034, 0.016)
  // The tube, and the dust on it: thick in its corners, and one swipe of a sleeve through the middle.
  m.box('#0b1511', G.x, G.y, G.z - 0.03, G.w + 0.04, G.h + 0.03, 0.03)
  const w = G.w / 2 + 0.01, h = G.h / 2 + 0.008
  for (const [sx, sy, a, b] of [[-1, 1, 0.2, 0.11], [1, 1, 0.12, 0.17], [-1, -1, 0.13, 0.09], [1, -1, 0.24, 0.08]] as const) m.tri('#24332a', [G.x + sx * w, G.y + sy * h, G.z - 0.012], [G.x + sx * (w - a), G.y + sy * h, G.z - 0.012], [G.x + sx * w, G.y + sy * (h - b), G.z - 0.012])
  // It hums, and it has rung a bell on its own for so long that somebody has put tape over the bell.
  m.post(K.rust, G.x + 0.2, 1.69, -0.16, 0.085, 0.07, 0.05, 10)
  m.beam(K.bone, [G.x + 0.1, 1.7, -0.13], [G.x + 0.3, 1.715, -0.19], 0.05, 0.006)
  m.beam(K.bone, [G.x + 0.16, 1.71, -0.24], [G.x + 0.23, 1.718, -0.07], 0.05, 0.006)

  // ---- the little gate, in its iron case
  const hung = new Group()
  hung.position.set(...HANGS.at)
  hung.scale.setScalar(HANGS.size)
  // A slat for each kind that is left, his own the lowest: they fall from the foot up.
  const kinds = [own, ...held.flatMap((n, k) => (n > 0 && k !== own ? [k] : []))], pitch = Math.min(0.2, (GATE.tall - 0.12) / kinds.length), thick = pitch * 0.86
  const gate = new Cut(press), level = (row: number): number => GATE.y + 0.1 + pitch * (row + 0.5) + Math.max(0, 0.16 * (3 - kinds.length)) / 2
  townGate(gate)
  /** The slat of the kind in `row` with `n` on it, or one half of it, whose letters are that half's alone, so that they part with it; `back`: behind the one that falls. */
  const slat = (b: Cut, row: number, n: number, side: 0 | -1 | 1, back = 0): Cut => {
    const text = `${nameOf(kinds[row]!)}${n > 1 ? ` ${n}` : ''}`, wide = Math.min(0.125, 1.24 / text.length)
    b.surface = tile.stop
    b.box('#ff3a1e', side * 0.33, level(row), -0.115 - back, side === 0 ? 1.32 : 0.66, thick, 0.05)
    b.surface = tile.interlock
    ;[...text].forEach((ch, k) => {
      const x = (k - (text.length - 1) / 2) * wide
      if (ch !== ' ' && (side === 0 || (x < 0 ? -1 : 1) === side)) stencil(b, ch, x, level(row), -0.084 - back, wide * 0.92, thick * 0.7, thick * 0.16, '#fff1c6')
    })
    b.surface = tile.enamel
    return b
  }
  kinds.forEach((k, row) => { const n = held[k]! - (row === 0 ? 1 : 0); if (n > 0) slat(gate, row, n, 0, row === 0 ? 0.03 : 0) })
  hung.add(gate.finish(false))
  const halves = [slat(new Cut(press), 0, held[own]!, -1).finish(false), slat(new Cut(press), 0, held[own]!, 1).finish(false)] as const, leaves = [leaf(press, -1), leaf(press, 1)] as const
  /** How many are left, over its lintel: before his has fallen, and after. */
  const says = [left, left - 1].map((n) => {
    const c = new Cut(press), text = n === 0 ? 'OPEN' : n === 1 ? '1 ZONE' : `${n} ZONES`
    c.surface = tile.interlock
    stencil(c, text, 0, GATE.y + GATE.tall + 0.49, 0.022, text.length * 0.21, 0.24, 0.046, n === 0 ? GREEN : '#ff7a52')
    return c.finish(false)
  })
  hung.add(...halves, ...leaves, ...says)

  // ---- the wires: the bundle from the wall into its back; and what is left of it
  const bundle = new Cut(press)
  bend(bundle, [[-0.05, 1.2, -0.6], [-0.2, 1.14, -0.56], [-0.235, 1.2, -0.47], [-0.1, 1.27, -0.41]], 0.034, K.soot)
  WIRES.slice(0, 4).forEach((col, i) => bend(bundle, [[-0.06, 1.26 + i * 0.02, -0.6], [-0.19 - i * 0.012, 1.23 + i * 0.03, -0.55], [-0.2 - i * 0.01, 1.3 + i * 0.02, -0.47], [-0.1, 1.33 + i * 0.015, -0.41]], 0.011, col))
  const wires = bundle.finish(false)
  const stubs = new Cut(press)
  for (let i = 0; i < 11; i++) {
    const y = 1.12 + rand() * 0.18, x = -0.09 + rand() * 0.12, out: V = [x - 0.05 - rand() * 0.12, y - 0.04 - rand() * 0.16, -0.5 + rand() * 0.09]
    stubs.beam(WIRES[i % WIRES.length]!, [x, y, -0.592], out, 0.011)
    stubs.beam('#e08a4a', out, [out[0] - 0.012, out[1] - 0.022, out[2] + 0.008], 0.007)
  }
  const torn = stubs.finish(false)

  // ---- the picture
  const rows = [[nameOf(own), 0.128, 0.062], ['ANIMALS LOOSE', 0.012, 0.078], ['GATE SHUT', -0.118, 0.062]] as const
  const picture = new Group()
  picture.position.set(G.x, G.y, G.z)
  const lines = rows.map(([text, y, cap], i) => {
    const c = new Cut(press), pitch = Math.min(0.05, 0.52 / text.length)
    c.surface = tile.interlock
    // What is loose stands dark in a bar of light, as whatever is out does on the great screen.
    if (i === 1) { c.panel(GREEN, 0, 0, 0, G.w - 0.02, 0.118); stencil(c, text, 0, 0, 0.003, text.length * pitch, cap, 0.0125, '#04140a') }
    else stencil(c, text, 0, 0, 0, text.length * pitch, cap, 0.011, GREEN)
    const line = c.finish(false)
    line.position.y = y
    picture.add(line)
    return line
  })
  const under = new Cut(press)
  under.surface = tile.interlock
  under.panel('#0a2415', 0, 0, -0.006, G.w, G.h)
  for (let i = 0; i < 9; i++) under.panel('#0e3420', 0, -G.h / 2 + (i + 0.5) * (G.h / 9), -0.004, G.w, 0.012)
  const raster = under.finish(false)
  const sweep = new Cut(press)
  sweep.surface = tile.interlock
  sweep.panel(DIM, 0, 0, -0.002, G.w, 0.03)
  const bar = sweep.finish(false)
  picture.add(raster, bar)
  const folds = new Cut(press)
  folds.surface = tile.interlock
  folds.panel('#e9fff0', 0, 0, 0.004, G.w, 0.014)
  const line = folds.finish(false)
  line.position.copy(picture.position)

  // ---- what flies as it gives
  const star = new Cut(press)
  star.surface = tile.interlock
  for (let i = 0; i < 9; i++) star.at([0, 0, 0], 0, () => star.tri(i % 3 ? '#bfe9ff' : '#ffffff', [-0.012, 0, 0], [0.012, 0, 0], [0, 0.08 + 0.11 * rand(), 0]), 1, i * 0.7 + rand() * 0.3)
  const spark = star.finish(false)
  spark.position.set(EDGE - 0.07, 1.23, -0.3)
  const drops = Array.from({ length: 5 }, (_, i) => {
    const c = new Cut(press)
    c.surface = tile.interlock
    c.box(i % 2 ? '#d6f1ff' : '#8fd0ff', 0, 0, 0, 0.011, 0.02, 0.011)
    return c.finish(false)
  })
  // The rain that runs down the wall behind it (the high land's, till its louvres are shut).
  const rain = new Cut(press)
  rain.surface = tile.pond
  if (wet) {
    for (let i = 0; i < 11; i++) { const x = -0.44 + i * 0.13 + rand() * 0.05, wide = 0.025 + rand() * 0.06; rain.quad(i % 3 ? '#6fa3b0' : '#a9d3dc', [x, 0.02, -0.69], [x + wide, 0.02, -0.69], [x + wide * 0.8, 4.35, -0.69], [x + wide * 0.2, 4.35, -0.69]) }
    // Over its head and down the side his arm goes by, and off the shelf.
    rain.quad('#8fc2cd', [EDGE - 0.004, 0.96, -0.36], [EDGE - 0.004, 0.96, -0.1], [EDGE - 0.004, 1.645, -0.06], [EDGE - 0.004, 1.645, -0.4])
    for (let i = 0; i < 5; i++) { const x = EDGE + 0.05 + i * 0.14 + rand() * 0.06; rain.quad('#8fc2cd', [x, 1.553, 0.122], [x + 0.03, 1.553, 0.122], [x + 0.05, 1.652, 0.122], [x - 0.01, 1.652, 0.122]) }
    rain.quad('#8fc2cd', [EDGE, 1.653, -0.4], [EDGE + 0.4, 1.653, -0.4], [EDGE + 0.3, 1.653, 0.11], [EDGE, 1.653, 0.11])
  }
  if (wet) rain.disc('#2f5560', 0.05, 0.012, -0.1, 0.95, 0.5, 14, 0.2)

  // The scene stands the outer one in its place; what jolts is the casing in it.
  const casing = m.finish(false), root = new Group()
  root.add(casing, hung, wires, torn, picture, line, spark, ...drops, ...(wet ? [rain.finish(false)] : []))
  const a = instance(root, { on: 20 * HALL_WORK.wet.every, hold: T.seconds, dead: 4 }, (clip, t) => {
    const at = clip === 'hold' ? t : 0, out = clip === 'dead' ? t : null
    const gave = out === null ? T.pulls.filter((p) => at >= p).length : T.pulls.length, since = gave === 0 || out !== null ? Infinity : at - T.pulls[gave - 1]!
    const jolts = since < 0.45 ? 1 - since / 0.45 : 0
    // The picture stands, tears at the first pull, loses its hold at the second.
    const lit = out === null ? !(since < 0.09) && !(gave === 2 && Math.sin(at * 31) > 0.86) : out < 0.6 * T.folds
    picture.visible = lit
    for (const [i, row] of lines.entries()) {
      row.visible = i !== 1 || gave > 0 || t % 1.1 < 0.78
      row.position.x = gave === 0 ? 0 : (0.05 * jolts + 0.012 * gave) * Math.sin(at * (23 + 7 * i) + 2 * i)
      const rolls = gave === 2 ? (at - T.pulls[1]!) * 0.13 : 0, y = rows[i]![1] + rolls + 0.21
      row.position.y = (y % 0.42) - 0.21
    }
    bar.position.y = 0.21 - ((t * 0.19) % 0.42)
    const fold = out === null ? 0 : clamp(out / (0.6 * T.folds))
    picture.scale.set(1, Math.max(0.03, 1 - fold), 1)
    const closes = out === null ? 0 : clamp((out - 0.5 * T.folds) / (0.5 * T.folds))
    line.visible = out !== null && out >= 0.45 * T.folds && out < T.folds + 0.5
    line.scale.set(Math.max(0.02, 1 - ease(closes)), 1 - 0.4 * closes, 1)
    // The bundle comes a hand's breadth at a time.
    wires.visible = out === null
    wires.position.set(-0.03 * gave - 0.03 * jolts, -0.012 * gave, 0.05 * gave + 0.05 * jolts)
    torn.visible = out !== null
    const flies = out ?? (wet && clip === 'on' ? t % HALL_WORK.wet.every : since), bright = out === null ? 0.1 : 0.34
    spark.visible = flies < bright
    spark.scale.setScalar(spark.visible ? (out === null ? 0.5 : 1.5) * (0.6 + 0.4 * Math.sin(flies * 90)) : 0.01)
    spark.rotation.z = spark.visible ? flies * 40 : 0
    drops.forEach((d, i) => {
      const fell = out !== null && out < 0.62 ? out : 0
      d.visible = fell > 0
      d.position.set(EDGE - 0.07 - (0.25 + 0.2 * i) * fell * (i % 2 ? 1 : 0.5), 1.23 + (0.9 - 0.22 * i) * fell - 4.2 * fell * fell, -0.28 + (0.3 + 0.14 * i) * fell)
    })
    casing.rotation.z = 0.012 * jolts * Math.sin(at * 60)
    // Its own slat strains while he pulls, springs apart as the relay lets go of it, hangs by its ends a moment and drops.
    const parts = out === null ? T.strains * clamp(at / T.seconds) : T.strains + (1 - T.strains) * ease(clamp((out - T.slat + T.springs) / T.springs)), falls = out === null ? 0 : clamp((out - T.slat - 0.12) / 0.24)
    for (const [i, b] of halves.entries()) {
      b.visible = falls < 1
      b.position.set((i === 0 ? -1 : 1) * 0.6 * parts, -0.5 * falls * falls, 0)
    }
    says.forEach((s, i) => { s.visible = (i === 1) === falls >= 1 })
    // The last of them: the little gate, let go, swings in, on the road, and on four houses with their windows lit.
    const open = last && out !== null ? ease(clamp((out - T.slat - 0.4) / 1.4)) : 0
    leaves[0].rotation.y = 1.45 * open
    leaves[1].rotation.y = -1.45 * open
  })
  a.setPose('on', 0)
  return a
}, (clip, t, variant) => {
  // The wet that spits behind it by itself, till its rain is shut out.
  if (clip === 'on' && t % HALL_WORK.wet.every < 0.12 && gateHeld(variant).wet) return [[GLASS.x, GLASS.y, 0.36, 0.4, undefined, 'glass'], [EDGE - 0.1, 1.25, -0.2, 0.7, undefined, 'spit']]
  const out = clip === 'dead', gave = clip === 'hold' ? T.pulls.filter((p) => t >= p).length : 0, since = gave === 0 ? Infinity : t - T.pulls[gave - 1]!
  // The tube is the light he has at it: on his sleeve, on the side of the casing his arm goes by. It goes with the wires, and for a while there is only what the hall has.
  if (out) return t < 0.3 ? [[EDGE - 0.1, 1.25, -0.2, 1 - t / 0.3, undefined, 'spit']] : []
  const shines = since < 0.09 ? 0 : gave === 2 ? 0.6 + 0.3 * Math.sin(t * 31) : gave === 1 ? 0.85 : 1
  return [[EDGE - 0.02, GLASS.y, 0.4, shines, undefined, 'glass'], ...(since < 0.12 ? [[EDGE - 0.1, 1.25, -0.2, 0.6, undefined, 'spit'] as [number, number, number, number, undefined, 'spit']] : [])]
})

/** A hose or a wire through `points`, bent round them. */
function bend(m: Cut, points: readonly V[], thick: number, col: string): void {
  const at = (t: number): V => {
    const [a, b, c, d] = points as readonly [V, V, V, V], u = 1 - t
    return [0, 1, 2].map((k) => u * u * u * a[k]! + 3 * u * u * t * b[k]! + 3 * u * t * t * c[k]! + t * t * t * d[k]!) as V
  }
  for (let i = 0; i < 6; i++) m.beam(col, at(i / 6), at((i + 1.08) / 6), thick)
}

/** The town's gate in small behind its glass: an iron case, the piers, the lintel with its name, and past the leaves the road and four houses. */
function townGate(m: Cut): void {
  const G = GATE, top = G.y + G.tall + 0.72
  m.box(K.iron, 0, (1.28 + top) / 2, -0.45, 2.5, top - 1.28, 0.5)
  for (const s of [-1, 1]) m.box(K.iron, s * 1.2, (1.28 + top) / 2, -0.1, 0.12, top - 1.28, 0.36)
  m.box(K.iron, 0, top - 0.02, -0.1, 2.5, 0.06, 0.36)
  m.box(K.iron, 0, 1.33, -0.1, 2.5, 0.1, 0.36)
  m.surface = tile.interlock
  m.panel('#0d2a33', 0, G.y + G.tall / 2, -0.192, 1.5, G.tall)
  m.quad('#8a7a55', [-0.3, G.y, -0.188], [0.3, G.y, -0.188], [0.07, G.y + 0.3, -0.188], [-0.07, G.y + 0.3, -0.188])
  for (const [x, w, h] of [[-0.5, 0.26, 0.2], [-0.24, 0.2, 0.28], [0.2, 0.2, 0.24], [0.5, 0.3, 0.18]] as const) {
    m.panel('#061319', x, G.y + 0.28 + h / 2, -0.186, w, h)
    m.tri('#061319', [x - w / 2 - 0.03, G.y + 0.28 + h, -0.186], [x + w / 2 + 0.03, G.y + 0.28 + h, -0.186], [x, G.y + 0.37 + h, -0.186])
    m.panel(K.amber, x - w * 0.18, G.y + 0.28 + h * 0.55, -0.182, 0.07, 0.09)
    m.panel(K.amber, x + w * 0.22, G.y + 0.28 + h * 0.55, -0.182, 0.06, 0.09)
  }
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.box(K.bone, s * 0.98, G.y + G.tall / 2, -0.03, 0.36, G.tall, 0.26)
    m.box(K.soot, s * 0.8, G.y + G.tall / 2 + 0.02, 0.02, 0.12, G.tall + 0.06, 0.22)
  }
  m.box(K.soot, 0, G.y + G.tall + 0.15, 0, 2.3, 0.26, 0.24)
  m.box(K.ochre, 0, G.y + G.tall + 0.285, 0, 2.32, 0.03, 0.26)
  // Over the lintel a dark glass, for how many.
  m.box('#160d0a', 0, G.y + G.tall + 0.49, -0.02, 2.3, 0.36, 0.06)
  m.surface = tile.interlock
  stencil(m, 'TOWN GATE', 0, G.y + G.tall + 0.15, 0.126, 1.9, 0.17, 0.04, '#fff1c6')
  m.surface = tile.enamel
}
/** One of its leaves, as the town's are: shutter plate, the zinc cross, the worn chevrons. */
function leaf(press: ConstructorParameters<typeof Cut>[0], s: -1 | 1): ReturnType<Cut['finish']> {
  const l = new Cut(press), G = GATE, c = -s * (G.half / 2)
  l.box('#5f7a86', c, G.tall / 2, 0, G.half, G.tall, 0.04)
  for (const a of [-1, 1]) l.beam(K.bright, [c - 0.33, G.tall / 2 + a * 0.43, 0.026], [c + 0.33, G.tall / 2 - a * 0.43, 0.026], 0.055, 0.02)
  for (let i = 0; i < 4; i++) l.quad(K.ochre, [c - 0.35 + i * 0.18, 0.07, 0.024], [c - 0.26 + i * 0.18, 0.07, 0.024], [c - 0.2 + i * 0.18, 0.2, 0.024], [c - 0.29 + i * 0.18, 0.2, 0.024])
  l.box(K.soot, -s * (G.half - 0.02), G.tall / 2, 0.01, 0.035, G.tall, 0.05)
  const g = l.finish(false)
  g.position.set(s * G.half, G.y, -0.165)
  return g
}
