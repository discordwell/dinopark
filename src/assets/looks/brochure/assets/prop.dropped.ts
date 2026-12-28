/** What a family let go of as it ran (core/land/place/escape.ts, R452): a pushchair on its side, two suitcases, one of them burst open. */
import { Cut, cream, define, gold, ink, instance, paper, PI, red } from '../kit.ts'

const iron = '#4d5a5e'

function luggage(m: Cut): void {
  // On its side, its hood to the ground, two wheels up.
  m.at([-0.55, 0.34, 0], 0.3, () => {
    for (const s of [-1, 1]) { m.beam(iron, [s * 0.27, -0.3, -0.35], [s * 0.27, 0.55, 0.35], 0.045); m.beam(iron, [s * 0.27, -0.3, 0.35], [s * 0.27, 0.6, -0.55], 0.045) }
    m.beam(iron, [-0.27, 0.6, -0.55], [0.27, 0.6, -0.55], 0.055)
    m.box('#2f7f93', 0, 0.12, 0.02, 0.5, 0.1, 0.55)
    m.box('#2f7f93', 0, 0.36, -0.24, 0.5, 0.5, 0.09)
    for (let i = 0; i < 3; i++) m.at([0, 0.52, -0.1], 0, () => m.box(i % 2 ? cream : '#3796ab', 0, 0.12, 0.02 + i * 0.13, 0.54, 0.05, 0.16), 1, 0, 0.35 * i)
    for (const x of [-0.3, 0.3]) for (const z of [-0.36, 0.36]) m.at([x, -0.32, z], 0, () => m.lathe(ink, [[-0.03, 0.12, 0.12], [0.03, 0.12, 0.12]], 10), 1, PI / 2)
  }, 1, 1.35)
  const case_ = (colour: string, open: boolean): void => {
    m.box(colour, 0, 0.14, 0, 0.82, 0.26, 0.56)
    for (const s of [-0.24, 0.24]) m.box(gold, s, 0.14, 0, 0.05, 0.28, 0.58)
    m.box(ink, 0, 0.14, 0.31, 0.24, 0.05, 0.05)
    if (open) m.at([0, 0.27, -0.28], 0, () => { m.box(colour, 0, 0.28, 0, 0.82, 0.52, 0.08); m.box('#6b2f28', 0, 0.28, 0.05, 0.74, 0.44, 0.02) }, 1, 0, -0.35)
  }
  m.at([0.75, 0, 0.35], -0.5, () => case_('#8c3f34', true))
  m.at([1.35, 0, -0.55], 0.9, () => case_('#b98a4b', false))
  for (const [x, z, a, c] of [[0.6, 1.05, 0.2, paper], [1.05, 1.2, 1.1, red], [0.15, 0.85, 2.0, '#4f9fb2'], [1.5, 0.45, 0.7, cream]] as const) m.at([x, 0.03, z], a, () => m.quad(c, [-0.24, 0, -0.17], [-0.2, 0.05, 0.2], [0.23, 0.01, 0.16], [0.2, 0.04, -0.2]))
}

export default define('prop.dropped', (press) => {
  const m = new Cut(press)
  luggage(m)
  return instance(m.finish())
})
