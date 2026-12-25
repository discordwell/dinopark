import { Cut, define, instance } from '../kit.ts'
import { nightCoat } from '../living.ts'
import { tile } from '../ink.ts'

// R377: one print in wet ground, a metre from heel to the tip of the toes, its toes to +Z: pressed in dark, a lip of mud thrown up round it, and water standing in it that gives the night back.
const pressed = '#0c0a0e', mud = '#6a5a4c', lip = '#a89277', water = '#9fb4c0'

/** Toes of a hunter: how wide, how long, how far out. */
function toes(m: Cut, all: readonly (readonly [x: number, turn: number, long: number, wide: number])[], heel: number): void {
  m.disc(mud, 0, 0, -0.24, heel * 1.25, heel * 1.35, 9)
  m.disc(pressed, 0, 0.004, -0.24, heel, heel * 1.1, 9)
  m.disc(water, 0.02, 0.008, -0.26, heel * 0.62, heel * 0.55, 7)
  for (const [x, turn, long, wide] of all)
    m.at([x, 0.002, -0.1], turn, () => {
      m.disc(mud, 0, 0, long * 0.42, wide * 1.5, long * 0.56, 7)
      m.disc(pressed, 0, 0.004, long * 0.42, wide, long * 0.5, 7)
      m.tri(pressed, [-wide * 0.5, 0.004, long * 0.8], [0, 0.004, long * 1.18], [wide * 0.5, 0.004, long * 0.8])
      m.tri(lip, [wide * 0.55, 0.006, long * 0.72], [wide * 0.95, 0.006, long * 0.6], [wide * 0.3, 0.006, long * 1.1])
      m.disc(water, 0, 0.008, long * 0.34, wide * 0.5, long * 0.26, 6)
    })
}

export default define('prop.print', (press, variant) => {
  const m = new Cut(press)
  const kind = ((variant % 4) + 4) % 4
  // Two toes, the third held up off the ground.
  if (kind === 0) toes(m, [[-0.1, 0.16, 0.6, 0.11], [0.1, -0.2, 0.55, 0.1]], 0.15)
  else if (kind === 1) toes(m, [[-0.14, 0.44, 0.52, 0.1], [0, 0, 0.66, 0.11], [0.14, -0.44, 0.5, 0.1]], 0.17)
  else if (kind === 3) toes(m, [[-0.2, 0.52, 0.5, 0.14], [0, 0, 0.62, 0.16], [0.2, -0.52, 0.48, 0.14]], 0.24)
  else {
    m.disc(mud, 0, 0, 0, 0.5, 0.52, 11)
    m.disc(pressed, 0, 0.004, 0, 0.41, 0.42, 11)
    for (const x of [-0.24, 0, 0.24]) { m.disc(mud, x, 0.003, 0.4 - Math.abs(x) * 0.35, 0.14, 0.13, 7); m.disc(pressed, x, 0.006, 0.4 - Math.abs(x) * 0.35, 0.1, 0.09, 7) }
    m.disc(water, 0.03, 0.009, -0.05, 0.27, 0.24, 9)
  }
  const still = m.finish(false)
  if (press.night) nightCoat(still, tile.spoor)
  return instance(still)
})
