import { Cut, define, flat, gold, ink, lettering, paper, PI, sea, switchPose, tile } from '../kit.ts'
import { GATE_LEAF, placeSign } from '../../../../core/view/placeName.ts'
import { PLACE_SIGNS, TOWN_GATE } from '../../../../core/data/mapNight.ts'
import { steel, zinc } from '../works.ts'

const black = '#12202a',
  shutter = '#506775'
const half = 5.25

function band(m: Cut, width: number, count: number) {
  const d = width / count
  m.panel(black, 0, 0, 0, width, 1.08)
  for (let j = 0; j < count; j++) {
    const x = -width / 2 + j * d
    m.quad(gold, [x, -0.44, 0.019], [x + 0.52 * d, -0.44, 0.019], [x + d, 0.44, 0.019], [x + 0.48 * d, 0.44, 0.019])
  }
}

// The vertical join and both halves of the cross belong to the moving steel.
// Open, the cut ends of the very same braces show outside the piers.
function leaf(m: Cut, s: number) {
  m.box(m.night ? shutter : sea, 0, 3.15, 0, half, 6.3, 0.72)
  for (const side of [-1, 1]) {
    m.at([0, 0, 0], side === 1 ? 0 : PI, () => {
      for (let i = 0; i < 8; i++) m.panel(black, 0, 0.63 + i * 0.694, 0.367, 5.24, 0.065)
      m.box(steel, 0, 0.31, 0.397, half, 0.62, 0.19)
      for (const a of [-1, 1]) {
        m.box(ink, a * 2.42, 3.19, 0.39, 0.35, 6.19, 0.21)
        m.beam(black, [-2.48, 3.22 + a * 2.76, 0.514], [2.48, 3.22 - a * 2.76, 0.514], 0.55, 0.16)
        m.beam(zinc, [-2.48, 3.22 + a * 2.76, 0.604], [2.48, 3.22 - a * 2.76, 0.604], 0.32, 0.09)
      }
      m.at([0, 3.22, 0.675], 0, () => band(m, half, 4))
      m.panel(black, -s * side * 2.47, 3.25, 0.705, 0.293, 5.75)
      m.panel(zinc, -s * side * 2.47, 3.25, 0.71, 0.142, 5.67)
      for (const y of [1.43, 5.03]) m.box(black, -s * side * 2.22, y, 0.726, 0.804, 0.44, 0.171)
    })
  }
}

function survey(m: Cut, open: boolean) {
  for (const s of [-1, 1]) {
    m.box(paper, 8.625 * s, 3.2, 0, 6.75, 6.4, 3.13)
    m.box(ink, 8.625 * s, 6.45, 0, 6.75, 0.43, 3.26)
    m.box(ink, 6.25 * s, 3.66, 0, 2, 7.32, 3.83)
    m.box(gold, 6.25 * s, 7.6, 0, 2.12, 0.64, 3.88)
    if (!open) {
      m.box(sea, (s * half) / 2, 3.15, 0, half, 6.3, 0.72)
      for (const f of [-1, 1]) {
        m.at([(s * half) / 2, 3.2, f * 0.39], f === 1 ? 0 : PI, () => band(m, half, 3))
        m.panel(zinc, s * 0.23, 3.2, f * 0.43, 0.36, 6.15)
      }
    }
  }
  m.box(ink, 0, 6.86, 0, 10.5, 1.12, 2.66)
  flat(m, gold, 0, 7.45, 0, 10.5, 2.48)
  m.panel(open ? '#56fbd3' : gold, 0, 6.9, 1.35, open ? 1.07 : 2.93, open ? 0.94 : 0.64)
}

/**
 * Look round thirty-two (R194, ruling A: the town's name "on the gate's lintel ... lit, readable from where the map's
 * circle would put you"): the name on two boards on the lintel's park face, a word each side of the signal glass, in the
 * lintel's own metal letters lit from within and held through the fog as its signal glass is (as prop.sign.place's), `cap` metres to their cap, `step` a letter at most,
 * every stroke `stroke` thick, each board a box from the lintel (`back`) out past the piers' caps (`front`), reaching
 * over the piers. [mine] From 30 m a letter stands seven print
 * rows tall and a stroke more than one (look-shots r1/097: at the cast weight made heavier, GATE read BATE).
 */
const NAME = { y: 6.85, tall: 1.5, back: 1.2, front: 2.05, inner: 1.7, outer: 6, cap: 1.1, step: 0.92, stroke: 0.22, glow: '#fff1c6' } as const
/** R381: over an entrance that is shut tonight nothing burns: its letters are tin, and are read by whoever brings a light. */
const DEAD = { letters: '#cfc6a8', signal: '#3a2c16' } as const
function nameBoards(m: Cut, name: string, dark: boolean) {
  const words = name.split(' ')
  const halves = words.length > 1 ? [words[0]!, words.slice(1).join(' ')] : [name]
  const wide = NAME.outer - NAME.inner
  halves.forEach((word, i) => {
    const x = (i === 0 ? -1 : 1) * (NAME.inner + wide / 2)
    // A box from the lintel out past the piers' caps, so nothing of the gate stands in front of a letter.
    const deep = NAME.front - NAME.back
    m.box(gold, x, NAME.y, NAME.back + (deep - 0.05) / 2, wide + 0.12, NAME.tall + 0.12, deep - 0.05)
    m.box(ink, x, NAME.y, NAME.back + deep / 2, wide, NAME.tall, deep)
    if (!dark) m.surface = tile.interlock
    lettering(m, word, x, NAME.y, NAME.front + 0.05, Math.min(wide * 0.94, NAME.step * word.length), NAME.cap / 0.8, dark ? DEAD.letters : NAME.glow, NAME.stroke)
    m.surface = tile.enamel
  })
}

/**
 * Map night round four (the coordinating session's ruling O, R208: from either end of the gate, 26 m out and inside its
 * ring, the cold check saw a grey slab and no name): the name on each end wall's outer face too (PLACE_SIGNS.gateNameEnds),
 * in two lines, a word a line, on a dark plate `wide` across the wall's depth and `tall` high round `y`, in the lintel's
 * lit letters `cap` to their cap, each line `pitch` under the one above, its letters' outer ends PLACE_SIGNS.gateEnd
 * .halfWide either side of the face's middle, the face PLACE_SIGNS.gateEnd.out from the gate's middle; the lower line's
 * foot over a pen fence's top (fence.broken, 4.72 m), which on compact and sprawling stands against the gate's east end.
 * [mine] From 26 m out a letter stands about seven print rows tall.
 */
const END = { y: 6, tall: 3, wide: 2.9, deep: 0.08, cap: 1.0, pitch: 1.4, stroke: 0.2, glow: NAME.glow } as const
function endPlate(m: Cut, name: string, dark: boolean) {
  const words = name.split(' ')
  const lines = words.length > 1 ? [words[0]!, words.slice(1).join(' ')] : [name]
  const face = PLACE_SIGNS.gateEnd.out - 0.05
  m.box(gold, 0, END.y, face - END.deep / 2, END.wide + 0.12, END.tall + 0.12, END.deep - 0.02)
  m.box(ink, 0, END.y, face - END.deep / 2 + 0.01, END.wide, END.tall, END.deep)
  if (!dark) m.surface = tile.interlock
  lines.forEach((line, i) => {
    const y = END.y + ((lines.length - 1) / 2 - i) * END.pitch
    lettering(m, line, 0, y, face + 0.05, 2 * PLACE_SIGNS.gateEnd.halfWide, END.cap / 0.8, dark ? DEAD.letters : END.glow, END.stroke)
  })
  m.surface = tile.enamel
}

export default define('gate.containment', (press, variant) =>
  switchPose('closed', 'open', (open) => {
    const m = new Cut(press)
    // R222 (GATE_LEAVE): one leaf alone, its middle at the origin, for the view to slide shut behind you.
    if (variant === GATE_LEAF[-1] || variant === GATE_LEAF[1]) {
      m.shadowShape((c) => c.box(ink, 0, 3.15, 0, half, 6.3, 0.72))
      if (m.night) m.surface = tile.armour
      leaf(m, variant === GATE_LEAF[1] ? 1 : -1)
      return m
    }
    m.shadowShape((c) => {
      c.box(ink, 0, 6.9, 0, 14.5, 1.12, 2.66)
      for (const s of [-1, 1]) c.box(ink, s * 8.63, 3.32, 0, 6.74, 6.64, 3.6)
      if (!open) c.box(ink, 0, 3.15, 0, 10.5, 6.3, 0.72)
    })
    if (!m.night && variant === 81) {
      survey(m, open)
      return m
    }
    if (m.night) m.surface = tile.armour
    const wall = m.night ? '#849696' : paper
    for (const s of [-1, 1]) {
      const x = s * 6.25
      // A slot wide enough for a moving leaf, with an abutment on each face.
      for (const f of [-1, 1]) {
        m.box(wall, x, 3.58, f * 1.32, 2, 7.16, 0.96)
        m.box(steel, x, 0.49, f * 1.32, 2, 0.98, 1.25)
        m.box(ink, x, 6.53, f * 1.32, 2, 0.4, 1.09)
        m.at([x, 1.66, f * 1.835], f === 1 ? 0 : PI, () => band(m, 2, 2))
        m.panel(sea, x, 4.08, f * 1.817, 1.47, 3.45)
        for (let j = 0; j < 3; j++) m.panel(ink, x, 4.93 + j * 0.215, 1.84 * f, 1.1, 0.1)
      }
      m.box(black, x, 7.35, 0, 2.15, 0.74, 3.88)
      m.box(gold, x, 7.8, 0, 2.04, 0.24, 3.79)
      m.box(wall, 11.61 * s, 3.2, 0, 0.78, 6.4, 3.02)
      m.box(steel, s * 9.18, 3.05, -1.18, 4.93, 6.1, 0.55)
      m.box(ink, s * 9.18, 6.37, -0.21, 4.91, 0.54, 2.4)
      // 331 (day-4, 6010 to 6060: "Circled the GATE HOUSE once in the dark, sure it was the hut"): its bare walls say what they are, on every side one comes to them from.
      for (const f of [-1, 1]) m.at([s * 9.18, 0, -1.18 + f * 0.29], f > 0 ? 0 : PI, () => { lettering(m, 'GATE', 0, 1.95, 0.012, 3.3, 0.96, '#b89a4e'); m.box('#b89a4e', 0, 1.2, 0.004, 4.6, 0.1, 0.012) })
      m.at([s * 12.012, 0, 0], (s * PI) / 2, () => { lettering(m, 'GATE', 0, 1.95, 0.012, 2.3, 0.8, '#b89a4e'); m.box('#b89a4e', 0, 1.2, 0.004, 2.8, 0.1, 0.012) })
      flat(m, black, 0, 0.036, s * 0.72, 22, 0.24)
      flat(m, zinc, 0, 0.043, s * 0.72, 22, 0.106)
      // R214 (TOWN_GATE.open): open, the leaves are gone from sight, so nothing that looked locked is left.
      if (!open || TOWN_GATE.open.leavesShown) m.at([s * (half / 2 + (open ? half + 0.25 : 0)), 0, 0], 0, () => leaf(m, s))
    }
    // Recessed track plates span the carriageway under the leaves.
    for (let i = -4; i <= 4; i++) flat(m, steel, i * 1.134, 0.025, 0, 1.089, 1.9)
    for (const s of [-1, 1]) flat(m, paper, s * 4.03, 0.037, 0, 0.22, 1.9)
    m.box(steel, 0, 6.75, 0, 10.53, 0.9, 2.38)
    m.box(ink, 0, 7.3, 0, 10.55, 0.22, 2.66)
    m.box(gold, 0, 7.45, 0, 10.52, 0.104, 2.42)
    // The two lamps that light the open way (below), each under a hood on its bracket from the lintel. Their light hung there with no lamp to it, a pale disc on the sky (outside look at 336, row 12).
    // Shut they are out and not to be seen, and the shut gate has its leaves to draw.
    if (m.night && open && TOWN_GATE.open.power > 0) for (const f of [-1, 1]) {
      const { lamp, off } = TOWN_GATE.open
      for (const x of [-0.32, 0.32]) m.beam(ink, [x, 6.42, f * 1.1], [x, lamp + 0.3, f * off], 0.07)
      m.box(ink, 0, lamp + 0.27, f * off, 1.12, 0.1, 0.56)
      m.surface = tile.interlock
      m.box('#ffd890', 0, lamp + 0.13, f * off, 0.86, 0.17, 0.34)
      m.surface = tile.enamel
    }
    // One signal glass, solid amber bar or clear turquoise. No light pool.
    m.box(black, 0, 6.91, 1.27, 3.23, 1.12, 0.32)
    const sign = m.night ? placeSign(variant) : null, dark = sign?.dark === true
    if (m.night && !dark) m.surface = tile.interlock
    m.panel(dark ? DEAD.signal : open ? '#56fbd3' : '#ffb229', 0, 6.9, 1.456, open ? 1.07 : 2.93, open ? 0.94 : 0.64)
    m.surface = tile.enamel
    const name = sign?.name ?? null, under = placeSign(variant)?.beside === true
    if (name !== null && !under) nameBoards(m, name, dark)
    // Map night round three (the coordinating session's ruling J, R203: PLACE_SIGNS.gateNameBack): the name on the lintel's
    // back too, so it reads from the visitor center's side (night-step-33 circled the gate from behind for four minutes).
    if (name !== null && !under && PLACE_SIGNS.gateNameBack) m.at([0, 0, 0], PI, () => nameBoards(m, name, dark))
    // Map night round four (R208): and on each end wall's outer face, facing out along the gate.
    if (name !== null && PLACE_SIGNS.gateNameEnds) for (const s of [-1, 1]) m.at([0, 0, 0], (s * PI) / 2, () => endPlate(m, name, dark))
    // R214 (TOWN_GATE.open): the same signal glass on each end wall's outer face, under its name (the map's night's gate alone), so the gate reads locked
    // or open from its ends too (from an end the lintel's glass is edge-on).
    if (name !== null && TOWN_GATE.open.endSignal) {
      for (const s of [-1, 1]) {
        m.at([0, 0, 0], (s * PI) / 2, () => {
          const face = 12
          m.box(black, 0, TOWN_GATE.open.endSignal, face - 0.06, 3.23, 1.12, 0.14)
          if (m.night && !dark) m.surface = tile.interlock
          m.panel(dark ? DEAD.signal : open ? '#56fbd3' : '#ffb229', 0, TOWN_GATE.open.endSignal, face + 0.02, open ? 1.07 : 2.93, open ? 0.94 : 0.64)
          m.surface = tile.enamel
        })
      }
    }
    return m
  }),
  // R214 (TOWN_GATE.open): open, two lamps under the lintel light the way through it, before and behind.
  (clip) => (clip === 'open' && TOWN_GATE.open.power > 0 ? [-1, 1].map((f): [number, number, number, number] => [0, TOWN_GATE.open.lamp, f * TOWN_GATE.open.off, TOWN_GATE.open.power]) : []),
)
