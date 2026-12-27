/**
 * R418: what each hall has of its own while its siren is wound (src/core/data/sirens.ts): what of it stands still, for the hall's shell, and what moves, a piece each about its own middle, hung and turned by
 * the frame (src/core/view/behindView.ts). Metres; a hall's own frame as in ./seam.ts.
 */
import { SCALE } from '../../../../core/data/sirens.ts'
import { type Cut, PI } from '../ink.ts'
import { K } from '../keeper.ts'
import { flat, lit, sides } from './a-common.ts'

const RED = '#a8402c', TEETH = 40

/** A round face with a mark at every tooth, longer at every fifth, and the last tenth of its way in red; its front +Z, its middle the origin, a metre in radius. */
function face(m: Cut): void {
  m.at([0, 0, 0], 0, () => {
    m.post(K.iron, 0, -0.12, 0, 1.08, 0.3, 1.08, 20)
    m.post(K.ochre, 0, 0.02, 0, 1.1, 0.06, 1.04, 20)
  }, 1, 0, PI / 2)
  lit(m, () => m.at([0, 0, 0], 0, () => m.disc(K.glow, 0, 0.062, 0, 0.95, 0.95, 20), 1, 0, PI / 2))
  for (let i = 0; i <= TEETH; i++) {
    const a = 2 * PI * SCALE.turns * (i / TEETH), five = i % 5 === 0, long = five ? 0.2 : 0.1, r = 0.9 - long / 2
    m.at([r * Math.sin(a), r * Math.cos(a), 0.07], 0, () => m.panel(i > TEETH * 0.85 ? RED : K.soot, 0, 0, 0, five ? 0.055 : 0.03, long), 1, -a)
  }
}

/** The stables' great scale: the plate in the floor, the post and the face behind it, the wire along the ceiling, and the small face beside the siren. */
export function scale(m: Cut): void {
  const { plate: p, post, face: f, small: s } = SCALE
  flat(m, K.soot, p.x, 0.016, p.z, p.w + 0.36, p.d + 0.36)
  for (const t of sides) {
    flat(m, K.steel, p.x + t * p.w / 4, 0.024, p.z, p.w / 2 - 0.05, p.d)
    for (let k = -4; k <= 4; k++) flat(m, K.iron, p.x + t * p.w / 4, 0.028, p.z + k * p.d / 9.6, p.w / 2 - 0.3, 0.07)
    m.box(K.ochre, p.x + t * (p.w / 2 + 0.09), 0.04, p.z, 0.1, 0.05, p.d + 0.3)
  }
  m.box(K.iron, post.x, 0.2, post.z, post.w, 0.4, post.d)
  m.box(K.green, post.x, 1.15, post.z, 0.46, 1.7, 0.4)
  for (const t of sides) m.beam(K.iron, [t * 0.4, 0.35, post.z], [t * 0.2, 1.9, post.z], 0.09)
  m.box(K.ochre, post.x, 1.3, post.z + 0.21, 0.3, 0.7, 0.03)
  m.at([0, f.high, f.z], 0, () => face(m), f.radius)
  // The wire: up from its head, along under the ceiling, and down to the small one.
  m.box(K.iron, 0, 4.35, post.z, 0.07, 1, 0.07)
  m.beam(K.lagging, [0, 4.86, post.z], [s.x, 4.86, post.z + 1.6], 0.05)
  m.box(K.lagging, s.x, 4.86, (post.z + 1.6 + s.z) / 2, 0.05, 0.05, s.z - post.z - 1.6)
  m.box(K.lagging, s.x, (4.86 + s.high) / 2 + 0.1, s.z, 0.05, 4.86 - s.high - 0.2, 0.05)
  m.box(K.iron, s.x, s.high, (s.z + 16) / 2, 0.12, 0.12, 16 - s.z)
  m.at([s.x, s.high, s.z], s.turn, () => face(m), s.radius)
}

/** The pieces that move, by their variant in `keeper.behind`: 0 the scale's hand, a metre long, its pivot the origin, pointing up at rest. */
export const MOVES: readonly ((m: Cut) => void)[] = [
  (m) => {
    m.tri(RED, [-0.075, -0.12, 0.1], [0.075, -0.12, 0.1], [0, 0.8, 0.1])
    m.at([0, 0, 0.1], 0, () => m.post(K.soot, 0, 0, 0, 0.12, 0.05, 0.1, 10), 1, 0, PI / 2)
    m.panel(RED, 0, -0.22, 0.1, 0.13, 0.22)
  },
]
