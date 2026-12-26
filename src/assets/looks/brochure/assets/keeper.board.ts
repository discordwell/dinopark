import { Cut, define, instance, tile } from '../kit.ts'
import { K, plateOf, stencil } from '../keeper.ts'

// The board of the zone's pens beside the all-clear. Variant 0 the board itself: an iron frame, a painted ring main and the
// drops its tags hang on. Variant 1000 + a tunnel bay's variant is one pen's tag: its animal, room for its name and its fence's
// word: IN, pale (`dead`), or OUT, red (`on`), while its animals are out. It was a lamp, red or white,
// and never understood (playtest far-4: "lamps on the animal board: never clear").
export default define('keeper.board', (press, variant) => {
  const m = new Cut(press)
  if (variant < 1000) {
    m.box(K.soot, 0, 2.2, 0.06, 3.4, 1.9, 0.12)
    m.box('#35534a', 0, 2.2, 0.125, 3.22, 1.72, 0.02)
    for (const y of [1.28, 3.12]) m.box(K.iron, 0, y, 0.13, 3.44, 0.08, 0.1)
    for (const s of [-1, 1]) m.box(K.iron, s * 1.7, 2.2, 0.13, 0.08, 1.9, 0.1)
    m.box(K.ochre, 0, 2.93, 0.145, 2.9, 0.04, 0.01)
    m.box(K.iron, 1.5, 3.55, 0.08, 0.1, 0.8, 0.1)
    m.box(K.steel, 0, 1.2, 0.2, 3.0, 0.05, 0.2)
    for (const s of [-1, 1]) m.box(K.iron, s * 1.7, 0.62, 0.13, 0.08, 1.24, 0.08)
    // Chalk, a rag, a mug that has been there a while.
    m.box(K.bone, -0.9, 1.24, 0.2, 0.14, 0.03, 0.03)
    m.box('#8f5a45', -0.4, 1.25, 0.2, 0.26, 0.05, 0.14)
    m.post(K.bone, 1.1, 1.29, 0.21, 0.05, 0.12, 0.055, 7)
    return instance(m.finish(false), { on: 1, dead: 1 })
  }
  const plate = Math.floor(variant / 10) % 10
  m.box(K.ochre, 0, 0.64, 0.145, 0.035, 0.2, 0.01)
  m.box(K.iron, 0, 0, 0.16, 0.6, 1.16, 0.05)
  m.box('#466a5d', 0, 0, 0.19, 0.55, 1.1, 0.02)
  plateOf(m, plate, 0, 0.24, 0.2, 0.46)
  m.box(K.soot, 0, -0.41, 0.21, 0.52, 0.3, 0.05)
  const root = m.finish(false)
  // 2026-12-26 (playtest day-4, 303, of these tags beside the siren: "six small portraits, one red and five white: never understood"): under each animal the word its keepers would have there, IN, pale, or OUT,
  // red. It was a lamp first, and then the picture of a gate shut or with its leaves apart.
  const word = (surface: number, col: string, text: string) => {
    const l = new Cut(press)
    l.surface = surface
    stencil(l, text, 0, -0.41, 0.24, text.length * 0.135, 0.17, 0.036, col)
    const mesh = l.finish(false)
    root.add(mesh)
    return mesh
  }
  const [red, pale] = [word(tile.stop, '#ff3a1e', 'OUT'), word(tile.interlock, '#d6ffe6', 'IN')]
  const a = instance(root, { on: 1, dead: 1 }, (clip) => {
    red.visible = clip === 'on'
    pale.visible = clip !== 'on'
  })
  a.setPose('dead', 0)
  return a
})
