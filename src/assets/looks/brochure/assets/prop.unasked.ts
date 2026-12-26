import { Cut, PI, define, instance, tile } from '../kit.ts'

/**
 * R389: what an area has for him to do for an animal, unasked (core/data/unasked.ts). Each in its own frame, its foot on Y 0, its front +Z. `hold`: so far done, 0 to 1; `on`: seconds since.
 *   0  the old woods': a hollow of the great tree with a board nailed over it. Its back stands in the bark.
 */
const bark = '#3a2c22', deep = '#0d0a08', wood = '#a07a4c', edge = '#6f5232', iron = '#2a2f33', fresh = '#d8b27a'

function hollow(m: Cut) {
  // The bark's own lip round it, the dark in it.
  m.surface = tile.leaflet
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9, x = 0.3 * Math.cos(a), y = 1.02 + 0.36 * Math.sin(a)
    m.at([x, y, 0.03], 0, () => m.box(bark, 0, 0, 0, 0.17, 0.2, 0.16), 1, 0, a)
  }
  m.disc(deep, 0, 1.02, 0.075, 0.52, 0.64, 9)
  // What was pecked out of it lies at the foot: pale chips on the dark floor.
  for (const [x, z, a] of [[-0.24, 0.2, 0.4], [0.1, 0.27, 1.9], [0.29, 0.16, 2.6], [-0.05, 0.38, 0.9], [0.2, 0.42, 0.1]] as const) m.at([x, 0.012, z], a, () => m.box(fresh, 0, 0, 0, 0.1, 0.016, 0.035))
  // Two nails that held the board on the side it comes away from.
  for (const y of [0.96, 1.12]) m.box(iron, -0.42, y, 0.11, 0.03, 0.03, 0.06)
}

/** The board, about its one good nail: from it to the left, its middle split where a small beak has been at it from behind. */
function board(m: Cut) {
  m.surface = tile.leaflet
  m.box(wood, -0.42, 0.09, 0, 0.98, 0.17, 0.035)
  m.box(wood, -0.42, -0.1, 0, 0.98, 0.17, 0.035)
  m.box(edge, -0.42, -0.005, 0, 0.98, 0.02, 0.03)
  for (const x of [-0.12, -0.72]) m.box(edge, x, 0, 0.026, 0.09, 0.36, 0.022)
  m.box(fresh, -0.4, 0.015, 0.02, 0.12, 0.07, 0.01)
  m.box(deep, -0.4, 0.012, 0.027, 0.055, 0.035, 0.004)
  m.box(iron, 0, 0, 0.03, 0.045, 0.045, 0.03)
}

export default define('prop.unasked', (press) => {
  const m = new Cut(press), part = new Cut(press)
  hollow(m)
  board(part)
  const root = m.finish(), it = part.finish()
  it.position.set(0.42, 1.04, 0.13)
  root.add(it)
  const set = (off: number, hangs: number): void => { it.rotation.set(0, off, hangs); it.position.z = 0.13 + 0.05 * Math.min(1, off * 2) }
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    if (clip === 'hold') {
      // It gives a little, and a little more; the nails draw.
      const at = Math.max(0, Math.min(1, t))
      set(0.3 * at * at + 0.012 * Math.sin(at * 40) * at, 0)
      return
    }
    // Off: it drops from its last nail and swings to and fro against the bark till it hangs.
    const fall = Math.min(1, t / 0.35), sway = t < 0.35 ? 0 : 0.35 * Math.exp(-(t - 0.35) * 1.5) * Math.sin((t - 0.35) * 7)
    set(0.3 * (1 - fall), (PI / 2) * fall * fall + sway)
  })
})
