import { Cut, define, instance, random, tile } from '../kit.ts'
import { gold, green, lime } from '../ink.ts'

// R432: the garden's roof as he sets it over somebody by the road: the same make (garden/hand.ts `roof`: wood, a planted top, gold feet), four and a half metres by three on four posts, a man's height and a half over the ground. Its
// posts stand where core/journey/roadThings.ts has them solid.
const WOOD = '#a86b3c', LIGHT = '#d59b5c'
export default define('camp.roof', (press) => {
  const m = new Cut(press), roll = random(41)
  m.surface = tile.enamel
  for (const x of [-2.05, 2.05]) for (const z of [-1.35, 1.35]) { m.beam(WOOD, [x, 0, z], [x, 2.62, z], 0.16); m.box(gold, x, 0.1, z, 0.28, 0.2, 0.28); m.beam(LIGHT, [x, 2.05, z], [x - Math.sign(x) * 0.5, 2.6, z], 0.08) }
  m.box(WOOD, 0, 2.68, 0, 4.7, 0.13, 3.2)
  m.box(green, 0, 2.79, 0, 4.7, 0.1, 3.2)
  for (const [x, z, w, d] of [[0, -1.6, 4.86, 0.13], [0, 1.6, 4.86, 0.13], [-2.37, 0, 0.13, 3.2], [2.37, 0, 0.13, 3.2]] as const) m.box(LIGHT, x, 2.77, z, w, 0.28, d)
  for (let i = 0; i < 6; i++) m.disc(i % 2 ? lime : '#57b04a', ((i % 3) - 1) * 1.45, 2.85 + i * 0.004, (Math.floor(i / 3) - 0.5) * 1.3, 0.72 + roll() * 0.25, 0.58 + roll() * 0.2, 7, 0.25)
  for (let i = 0; i < 14; i++) {
    const x = (roll() - 0.5) * 4.1, z = (roll() - 0.5) * 2.6, ink = ['#ff6fa3', '#fff5d5', gold][i % 3]!
    m.lathe(ink, [[2.86, 0.04, 0.04, x, z], [3, 0.13, 0.13, x, z], [3.06, 0.06, 0.06, x, z]], 5, false)
  }
  return instance(m.finish())
})
