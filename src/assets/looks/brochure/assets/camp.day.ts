import { Cut, define, instance, PI, tile } from '../kit.ts'
import { kite } from '../still/a-children.ts'
import { bone, brass, oak, oval, petrol, sides, tape, tar } from '../still/a-common.ts'
import { daySheet, easel, EASEL_STAGES } from '../still/a-easel.ts'
import { gramophone, record } from '../still/a-field.ts'
import { STILL_MOTION } from '../still/seam.ts'

/**
 * R432: what stands about the people of the evenings (src/game/areas/camps.ts) and is not what the night finds there as it was (prop.still): 0 a folding stool; 1 a third mug; 2 the kite, on its line from a small hand at
 * the origin; 3 the gramophone with another record on it and its sleeve against a leg; from 10 the easel, its picture so many evenings on (still/a-easel.ts `daySheet`).
 */
export const CAMP_DAY = { stool: 0, mug: 1, kite: 2, newRecord: 3, easel: 10 } as const

const canvas = '#d8b25e', other = '#2989a8'
function stool(m: Cut): void {
  for (const s of sides) { m.beam(oak, [s * 0.2, 0, -0.16], [s * 0.2, 0.43, 0.16], 0.035); m.beam(oak, [s * 0.17, 0, 0.16], [s * 0.17, 0.43, -0.16], 0.035) }
  for (const z of [-0.16, 0.16]) m.beam(oak, [-0.21, 0.43, z], [0.21, 0.43, z], 0.035)
  m.box(canvas, 0, 0.435, 0, 0.38, 0.02, 0.33)
}
function mug(m: Cut): void {
  m.lathe((_, row) => (row ? tar : petrol), [[0, 0.078, 0.078], [0.154, 0.085, 0.085], [0.18, 0.093, 0.093]], 6, false)
  m.disc('#492719', 0, 0.168, 0, 0.087, 0.087, 6)
  for (const [a, b, c, d] of [[0.071, 0.144, 0.146, 0.133], [0.146, 0.144, 0.147, 0.053], [0.157, 0.051, 0.07, 0.041]] as const) tape(m, petrol, [a, b, 0], [c, d, 0], 0.039)
}
function newRecord(m: Cut): void {
  gramophone(m)
  // Another sleeve, blue, leaning where one puts it down: one figure on it, and three birds.
  m.at([-0.5, 0.26, 0.22], 0.25, () => {
    m.box(other, 0, 0, 0, 0.5, 0.5, 0.02)
    oval(m, bone, 0.08, 0.05, 0.013, 0.13, 0.13, 12)
    for (const [x, y] of [[-0.12, 0.13], [-0.03, 0.18], [-0.15, 0.04]] as const) for (const s of sides) m.tri(tar, [x, y, 0.014], [x + s * 0.05, y + 0.03, 0.014], [x + s * 0.04, y + 0.012, 0.014])
  }, 1, 0, -0.16)
}

export default define('camp.day', (press, variant) => {
  const m = new Cut(press), part = new Cut(press), stage = variant - CAMP_DAY.easel
  m.surface = part.surface = tile.enamel
  if (stage >= 0) { easel(m); daySheet(part, Math.min(EASEL_STAGES - 1, stage)) }
  else if (variant === CAMP_DAY.mug) mug(m)
  else if (variant === CAMP_DAY.kite) { m.box(brass, 0, 0, 0, 0.05, 0.09, 0.05); kite(part) }
  else if (variant === CAMP_DAY.newRecord) { newRecord(m); record(part, other) }
  else stool(m)
  const body = m.finish(), motion = stage >= 0 ? STILL_MOTION.easel : variant === CAMP_DAY.newRecord ? STILL_MOTION.gramophone : variant === CAMP_DAY.kite ? STILL_MOTION.kite : null
  // The stool and the mug have the clip too, and stand still in it.
  if (motion === null) return instance(body, { on: 60 })
  const moves = part.finish()
  // The kite is held, and not pegged down.
  if (variant !== CAMP_DAY.kite) moves.position.set(...motion.pivot)
  body.add(moves)
  return instance(body, { on: 60 }, (_clip, seconds) => {
    const beat = motion.beat ?? 1, k = stage >= 0 ? 0.25 : 1
    const at = motion.how === 'turns' ? motion.by * seconds : k * motion.by * Math.sin((2 * PI * seconds) / beat)
    moves.rotation.set(motion.axis === 'x' ? at : 0, motion.axis === 'y' ? at : 0, motion.axis === 'z' ? at : 0)
  })
})
