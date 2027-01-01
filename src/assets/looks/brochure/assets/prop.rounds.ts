import { Cut, define, instance, PI, random, tile } from '../kit.ts'
import { cutLamp } from '../ownhands/lamp.ts'
import { cutTreat } from '../ownhands/rounds.ts'

// A guard's belt pouch burst on the ground and the .44 rounds out of it, one to six (the variant), or 7: a small carton on
// its side with a few spilled. The rounds are drawn larger than they are, so that they can be counted from where
// a person stands over them; the brass is the only bright thing about them.
const brass = '#a97a30', rim = '#d8b05c', lead = '#4a4d4e', hide = '#6a452f', edge = '#97653f', card = '#cfc3a4', inside = '#3a342a'
const scale = 2.7
/** 2027-01-01: past this the same things as they lie in the light of his lamp, their brass bright; and by itself the gleam that runs over brass in a lamp. Of thirty looks at them from three metres in his lamp none knew what they were. */
const LIT = 20, GLEAM = 40
const gold = '#ffc247', gleam = '#ffeeb0'

function round(m: Cut, x: number, z: number, turn: number, lit = false) {
  // The brass keeps a little of whatever light there is, so that it is found in the dark by looking, as brass is.
  const was = m.surface
  m.surface = tile.lens
  m.at([x, 0.0095 * scale, z], turn, () => {
    m.at([0, 0, 0], 0, () => {
      m.lathe((_, j) => (lit ? [gleam, gold, gold, brass, brass] : [rim, brass, brass, lead, lead])[j]!, [[-0.021, 0.0068, 0.0068], [-0.0185, 0.0068, 0.0068], [-0.018, 0.0058, 0.0058], [0.008, 0.0057, 0.0057], [0.0165, 0.0042, 0.0042], [0.02, 0.002, 0.002]], 6)
    }, scale, PI / 2)
  })
  m.surface = was
}

/** A gleam on the brass: a short bright streak along one of them. (A star of four points, tried first, was taken for an aiming mark by three readers of three.) */
function gleams(m: Cut) {
  m.surface = tile.lens
  m.at([0.075, 0.034, 0.05], 0.4, () => m.box('#fffbe6', 0, 0, 0, 0.034, 0.014, 0.014))
}

export default define('prop.rounds', (press, drawn) => {
  const m = new Cut(press), lit = drawn >= LIT && drawn < GLEAM, variant = lit ? drawn - LIT : drawn
  if (drawn === GLEAM) { gleams(m); return instance(m.finish(false), {}) }
  m.surface = tile.leaflet
  const dice = random(41 + variant * 17)
  if (variant === 11) {
    // 600: the same lamp on an arm out of a wall (at -X), before a pale board, burning low: its glass to whoever comes off the ladder (+Z).
    m.box('#d9d2ba', -0.44, 0.15, 0, 0.02, 0.5, 0.36)
    m.box('#8f2f26', -0.428, 0.38, 0, 0.006, 0.03, 0.36)
    m.surface = tile.enamel
    m.box('#7f8a88', -0.21, 0.3, 0, 0.45, 0.024, 0.024)
    m.box('#7f8a88', 0.012, 0.315, 0, 0.02, 0.05, 0.022)
    m.at([0, 0, 0], PI, () => cutLamp(m, true), 1.6)
    m.surface = tile.lit
    m.at([0, 0.086 * 1.6, 0.0815], 0, () => m.disc('#ffd98a', 0, 0, 0, 0.05, 0.05, 10), 1, 0, PI / 2)
  } else if (variant === 10) {
    // R389: a paper bag of treats, its neck open, three of them slid out on the counter; as much larger as the rounds are.
    m.box('#c9b283', 0, 0.075, -0.02, 0.16, 0.15, 0.1)
    m.box('#b59d6e', 0, 0.15, -0.02, 0.13, 0.02, 0.075)
    m.box('#6c8a4c', 0, 0.08, 0.0315, 0.07, 0.07, 0.003)
    m.box('#e8dfc2', 0, 0.08, 0.0335, 0.012, 0.055, 0.002)
    for (const [x, z, a] of [[0.11, 0.05, 0.3], [0.03, 0.1, 1.4], [-0.09, 0.07, 2.2]] as const) m.at([x, 0.014, z], a, () => cutTreat(m), 1.15, -PI / 2)
  } else if (variant === 9) {
    // R381: a keepers' hand lamp standing on the floor, out; as much larger than it is as the rounds are, so that it can be told from where one stands over it.
    m.at([0, 0, 0], 0, () => cutLamp(m, false), 1.6)
  } else if (variant === 8) {
    // R372: a roll of dressing standing on its end by its torn paper, as a first-aid box has them.
    m.at([-0.03, 0.001, 0.02], 0.4, () => m.panel('#b9b29a', 0, 0, 0, 0.17, 0.12), 1, -PI / 2)
    m.at([0.02, 0.047, -0.01], 0.2, () => {
      m.lathe((i, j) => (j === 1 ? (i % 2 ? '#e2dcc8' : '#cfc8b0') : '#b3ac95'), [[-0.0451, 0.002, 0.002], [-0.045, 0.043, 0.043], [0.045, 0.043, 0.043], [0.0451, 0.012, 0.012]], 9)
      m.box('#8f2f26', 0, 0, 0.0425, 0.036, 0.011, 0.003)
      m.box('#8f2f26', 0, 0, 0.0425, 0.011, 0.036, 0.003)
    }, 1, 0, PI / 2)
  } else if (variant >= 7) {
    m.at([-0.05, 0.036, 0], 0.35, () => {
      m.box(card, 0, 0, 0, 0.15, 0.072, 0.09)
      m.panel(inside, 0, 0, 0.0455, 0.136, 0.058)
      // The rounds' rims still in their rows, seen at its open end.
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.panel(lit ? gleam : rim, (i - 1) * 0.042, (j - 0.5) * 0.028, 0.0465, 0.019, 0.019)
    })
    round(m, 0.09, 0.07, 0.8, lit)
    round(m, 0.055, 0.12, 2.1, lit)
    round(m, 0.13, 0.02, -0.5, lit)
  } else {
    m.at([-0.1, 0.022, -0.06], 0.5, () => {
      m.box(hide, 0, 0, 0, 0.12, 0.044, 0.085)
      m.at([0, 0.02, 0.055], 0, () => m.box(edge, 0, 0, 0, 0.116, 0.007, 0.07), 1, 0, 0.5)
    })
    for (let i = 0; i < Math.max(1, variant); i++) {
      const a = 0.4 + i * 1.05 + dice() * 0.4
      const r = 0.075 + 0.045 * (i % 3) + 0.02 * dice()
      round(m, 0.06 + r * Math.cos(a), 0.04 + r * Math.sin(a), dice() * 2 * PI, lit)
    }
  }
  return instance(m.finish(false), {})
})
