import { FIELD_KINDS } from '../../../../contract/journey.ts'
import { FIELD_MOTION, hand } from '../field/index.ts'
import { Cut, define, instance, PI } from '../kit.ts'

/**
 * R434: what stands by itself in the open land between the roads. Variant: its place in FIELD_KINDS; one that names nothing is the first of them. `on`: its seconds, and the wind comes and goes over what hangs on it; of the gate alone: how far
 * its leaf stands open, -1 to 1.
 */
export default define('prop.field', (press, variant) => {
  const kind = FIELD_KINDS[variant] ?? FIELD_KINDS[0], motion = FIELD_MOTION[kind], m = new Cut(press)
  hand.stands(m, kind)
  const body = m.finish()
  if (motion === undefined) return instance(body, { on: 60 })
  const part = new Cut(press)
  hand.moves(part, kind)
  const moves = part.finish()
  moves.position.set(...motion.pivot)
  body.add(moves)
  return instance(body, { on: 60 }, (_, seconds) => {
    const gust = 0.55 + 0.45 * Math.sin(seconds * 0.71) * Math.sin(seconds * 0.23 + 1), at = motion.how === 'gate' ? motion.by * seconds : motion.by * gust * Math.sin((2 * PI * seconds) / motion.beat)
    moves.rotation.set(motion.axis === 'x' ? at : 0, motion.axis === 'y' ? at : 0, motion.axis === 'z' ? at : 0)
  })
})
