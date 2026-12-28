import { folkHand } from '../folk/index.ts'
import { movedBy } from '../folk/moving.ts'
import { FOLK_PROPS } from '../folk/seam.ts'
import { Cut, define, instance, tile } from '../kit.ts'

export default define('folk.prop', (press, variant) => {
  const prop = FOLK_PROPS[Math.max(0, variant) % FOLK_PROPS.length]!, motion = folkHand.propMotion[prop], m = new Cut(press), part = new Cut(press)
  m.surface = part.surface = tile.enamel
  folkHand.prop(m, prop)
  folkHand.propMoves(part, prop)
  const body = m.finish(), moves = part.finish()
  moves.position.set(...motion.pivot)
  body.add(moves)
  return instance(body, { on: 60 }, (_clip, seconds) => movedBy(moves, motion, seconds))
})
