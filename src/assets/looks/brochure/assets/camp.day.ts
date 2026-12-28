import { Cut, define, instance, PI, tile } from '../kit.ts'
import { kite } from '../still/a-children.ts'
import { brass, oak, sides } from '../still/a-common.ts'
import { daySheet, easel, EASEL_STAGES } from '../still/a-easel.ts'
import { STILL_MOTION } from '../still/seam.ts'

/**
 * What stands about three of those with something of their own to do before anything is built for them (game/running/folk.ts), of the things the night finds by its roads (R432): 0 a folding stool; 1 the kite, on its line from a small hand
 * at the origin; from 10 the easel, its picture so many of the painter's times on (still/a-easel.ts `daySheet`).
 */
export const CAMP_DAY = { stool: 0, kite: 1, easel: 10 } as const

const canvas = '#d8b25e'
function stool(m: Cut): void {
  for (const s of sides) { m.beam(oak, [s * 0.2, 0, -0.16], [s * 0.2, 0.43, 0.16], 0.035); m.beam(oak, [s * 0.17, 0, 0.16], [s * 0.17, 0.43, -0.16], 0.035) }
  for (const z of [-0.16, 0.16]) m.beam(oak, [-0.21, 0.43, z], [0.21, 0.43, z], 0.035)
  m.box(canvas, 0, 0.435, 0, 0.38, 0.02, 0.33)
}

export default define('camp.day', (press, variant) => {
  const m = new Cut(press), part = new Cut(press), stage = variant - CAMP_DAY.easel
  m.surface = part.surface = tile.enamel
  if (stage >= 0) { easel(m); daySheet(part, Math.min(EASEL_STAGES - 1, stage)) }
  else if (variant === CAMP_DAY.kite) { m.box(brass, 0, 0, 0, 0.05, 0.09, 0.05); kite(part) }
  else stool(m)
  const body = m.finish(), motion = stage >= 0 ? STILL_MOTION.easel : variant === CAMP_DAY.kite ? STILL_MOTION.kite : null
  // The stool has the clip too, and stands still in it.
  if (motion === null) return instance(body, { on: 60 })
  const moves = part.finish()
  // The kite is held, and not pegged down.
  if (variant !== CAMP_DAY.kite) moves.position.set(...motion.pivot)
  body.add(moves)
  return instance(body, { on: 60 }, (_clip, seconds) => {
    const at = (stage >= 0 ? 0.25 : 1) * motion.by * Math.sin((2 * PI * seconds) / (motion.beat ?? 1))
    moves.rotation.set(motion.axis === 'x' ? at : 0, motion.axis === 'y' ? at : 0, motion.axis === 'z' ? at : 0)
  })
})
