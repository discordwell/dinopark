import { delivery } from '../folk/a-yard.ts'
import { folkHand } from '../folk/index.ts'
import { movedBy } from '../folk/moving.ts'
import { FOLK_PROPS } from '../folk/seam.ts'
import { Cut, define, instance, tile } from '../kit.ts'
import { daySheet, easel, EASEL_STAGES } from '../still/a-easel.ts'
import { receiver } from '../still/a-field.ts'

/** Over the props of the seam: the painter's easel with nothing on it, and his sheet by itself, as far on as its picture is (still/a-easel.ts): the wind has taken it. */
export const LOOSE = { easel: 20, sheet: 21, /** The postman's bicycle, along X, that will not stand by itself. */ bicycle: 30, /** The receiver at the reporter's ear. */ receiver: 31 } as const

export default define('folk.prop', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  if (variant >= LOOSE.easel) {
    if (variant === LOOSE.receiver) receiver(m)
    else if (variant === LOOSE.bicycle) delivery(m)
    else if (variant === LOOSE.easel) easel(m)
    else daySheet(m, Math.min(EASEL_STAGES - 1, variant - LOOSE.sheet))
    return instance(m.finish(), { on: 60 })
  }
  const prop = FOLK_PROPS[Math.max(0, variant) % FOLK_PROPS.length]!, motion = folkHand.propMotion[prop], part = new Cut(press)
  part.surface = tile.enamel
  folkHand.prop(m, prop)
  folkHand.propMoves(part, prop)
  const body = m.finish(), moves = part.finish()
  moves.position.set(...motion.pivot)
  body.add(moves)
  return instance(body, { on: 60 }, (_clip, seconds) => movedBy(moves, motion, seconds))
})
