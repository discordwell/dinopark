import { Cut, define, instance, tile } from '../kit.ts'
import { K, plateOf } from '../keeper.ts'

// The board of the zone's pens beside the all-clear. Variant 0 the board itself: an iron frame, a painted ring main and the
// drops its tags hang on. Variant 1000 + a tunnel bay's variant is one pen's tag: its animal, room for its name and its fence's
// picture: a gate shut, pale (`dead`), or its leaves apart and a foot's print between them, red (`on`), while its animals are out. It was a lamp, red or white,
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
  const picture = (surface: number, col: string, out: boolean) => {
    const l = new Cut(press)
    l.surface = surface
    for (const s of [-1, 1]) {
      // The post, and the leaf: across to the middle, or swung toward you and seen short.
      l.box(col, s * 0.215, -0.41, 0.24, 0.03, 0.24, 0.02)
      const long = out ? 0.075 : 0.175, down = out ? 0.05 : 0
      const at = (x: number, y: number): [number, number, number] => [s * (0.2 - long * x), -0.41 + y - down * x, 0.246]
      const bar = (x0: number, y0: number, x1: number, y1: number, w: number): void => l.beam(col, at(x0, y0), at(x1, y1), w)
      for (const y of [0.09, -0.09]) bar(0, y, 1, y, 0.02)
      for (const x of out ? [1] : [0.32, 0.66, 0.97]) bar(x, 0.09, x, -0.09, 0.016)
    }
    if (out) for (const [x, y] of [[-0.05, 0.065], [0, 0.09], [0.05, 0.065]] as const) l.beam(col, [0, -0.45, 0.246], [x, -0.41 + y, 0.246], 0.026)
    const mesh = l.finish(false)
    root.add(mesh)
    return mesh
  }
  const [red, pale] = [picture(tile.stop, '#ff3a1e', true), picture(tile.interlock, '#d6ffe6', false)]
  const a = instance(root, { on: 1, dead: 1 }, (clip) => {
    red.visible = clip === 'on'
    pale.visible = clip !== 'on'
  })
  a.setPose('dead', 0)
  return a
})
