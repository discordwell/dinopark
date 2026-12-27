/**
 * The breeds he has given a name, painted over the nursery's door (D390; the nurse has said it since R292: "I have had it painted over the door"): a plank each on one
 * frame over the roof, the first on top, read from before the house and from behind it. `x` along the house and `up` is where the frame stands clear of what is
 * built before it (game/areas/breedBoard.ts).
 */
import { inLetters, lettering } from '../lettering.ts'
import { type Cut, gold, ink, paper, PI } from '../ink.ts'

/** A breed's plank: its name, its ground, the ink of its ends, and what is painted there. */
export interface Plank { readonly text: string; readonly ground: string; readonly mark: string; readonly wears: 'stripes' | 'spots' | 'back' | 'mask' | null }
export interface NameBoard { readonly planks: readonly Plank[]; readonly x: number; readonly up: number }

/** Metres, in the house's own: the frame's foot on the ridge and how far behind the house's middle it stands; a plank, its ends, and the most a frame is high. */
export const BOARD = { foot: 24, z: -34.4, plank: 8.4, most: 27, letter: 4.5, least: 26, widest: 50, end: 6 } as const
const DARK = '#231e37'

const lettersOf = (p: Plank): string => inLetters(p.text)
/** How wide a frame for these is, and how high each plank. */
export function boardSize(planks: readonly Plank[]): { readonly wide: number; readonly plank: number } {
  const longest = Math.max(0, ...planks.map((p) => lettersOf(p).length))
  return { wide: Math.min(BOARD.widest, Math.max(BOARD.least, longest * BOARD.letter)) + 2 * BOARD.end, plank: Math.min(BOARD.plank, BOARD.most / Math.max(1, planks.length)) }
}
/** Of the two inks there are for letters the one that is read on this ground. */
const onGround = (ground: string): string => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16)); return 0.3 * r! + 0.59 * g! + 0.11 * b! > 118 ? DARK : paper }

/** What the breed wears, on one end of its plank, `h` high about the middle. */
function end(m: Cut, p: Plank, x: number, h: number) {
  const w = BOARD.end - 0.8, top = h / 2 - 0.5
  if (p.wears === 'stripes') for (const i of [-1, 0, 1]) m.quad(p.mark, [x + i * 1.75 - 1, -top, 0], [x + i * 1.75, -top, 0], [x + i * 1.75 + 0.9, top, 0], [x + i * 1.75 - 0.4, top, 0])
  else if (p.wears === 'spots') for (const [a, b, r] of [[-1.4, 0.5, 1], [1.2, 0.62, 0.8], [0.1, -0.1, 1.05], [-1.5, -0.62, 0.8], [1.5, -0.5, 1]] as const) m.at([x + a, b * top, 0], 0, () => m.disc(p.mark, 0, 0, 0, r, r, 8), 1, 0, PI / 2)
  else if (p.wears === 'back') m.panel(p.mark, x, top / 2, 0, w, top)
  else if (p.wears === 'mask') { m.panel(p.mark, x, 0, 0, w, top); for (const s of [-1, 1]) m.panel(p.ground, x + s * 1.2, 0, 0.05, 0.9, 0.9) } else m.panel(p.mark, x, 0, 0, w, top * 2)
}

export function nameBoard(m: Cut, { planks, x, up }: NameBoard): void {
  if (!planks.length) return
  const { wide, plank } = boardSize(planks), high = plank * planks.length, foot = BOARD.foot + up, mid = foot + high / 2
  // It stands on the ridge, however high it has to be to be seen.
  for (const s of [-1, 1]) { const at = x + s * (wide / 2 - 3); m.box(ink, at, (20 + foot) / 2, BOARD.z, 1.1, foot - 20, 1.1) }
  m.box(ink, x, mid, BOARD.z, wide + 2, high + 1.6, 1)
  for (const s of [-1, 1]) m.box(gold, x + s * (wide / 2 + 1), foot + high + 1.4, BOARD.z, 1.8, 1.8, 1.8)
  for (const [i, p] of planks.entries()) {
    const y = foot + high - (i + 0.5) * plank, text = lettersOf(p), letters = wide - 2 * BOARD.end
    m.box(p.ground, x, y, BOARD.z, wide, plank - 0.7, 1.5)
    for (const turn of [0, PI]) m.at([x, y, BOARD.z], turn, () => {
      m.at([0, 0, 0.85], 0, () => { for (const s of [-1, 1]) end(m, p, s * (wide / 2 - BOARD.end / 2), plank - 0.7) })
      if (text) lettering(m, text, 0, 0, 0.85, Math.min(letters, text.length * BOARD.letter), plank * 0.72, onGround(p.ground))
    })
  }
  m.shadowShape((p) => p.box(ink, x, mid, BOARD.z, wide + 2, high + 1.6, 1.5))
}

/** The house's own door, in the middle under the board, on the side `turn` faces. */
export function houseDoor(m: Cut, z: number, turn = 0): void {
  m.at([0, 0, 0], turn, () => {
    m.box(gold, 0, 6.2, z, 6.6, 12, 0.9)
    m.box('#40347f', 0, 5.8, z + 0.3, 5.2, 10.6, 0.9)
    m.panel(paper, 0, 8.6, z + 0.8, 3.2, 2.6)
    m.box(gold, 1.7, 5.4, z + 0.9, 0.6, 0.6, 0.6)
  })
}
