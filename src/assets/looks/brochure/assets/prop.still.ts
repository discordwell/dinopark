import { STILL_KINDS } from '../../../../contract/journey.ts'
import { hand, STILL_MOTION } from '../still/index.ts'
import { Cut, define, instance, PI } from '../kit.ts'

/**
 * R386: what somebody left a minute ago under a lamp by the road, and it is still going. Variant: twice its place in STILL_KINDS, and one more once it has stopped. Its time is
 * in seconds and goes on for as long as it is there. One that names nothing is the first of them.
 */
<<<<<<< HEAD
export default define('prop.still', (press, given) => {
  // Asked for without a number (the look's own contract does) it is the first of them.
  const variant = Math.max(0, given)
  const kind = STILL_KINDS[Math.floor(variant / 2) % STILL_KINDS.length]!, over = variant % 2 === 1, motion = STILL_MOTION[kind]
=======
export default define('prop.still', (press, variant) => {
  const kind = STILL_KINDS[Math.floor(variant / 2)] ?? STILL_KINDS[0]!, over = variant % 2 === 1, motion = STILL_MOTION[kind]
>>>>>>> origin/main
  const m = new Cut(press), part = new Cut(press)
  hand.stands(m, kind, over)
  hand.moves(part, kind)
  const body = m.finish(), moves = part.finish()
  moves.position.set(...motion.pivot)
  body.add(moves)
  // A kettle that has boiled dry keeps its lid; a tap that is shut has no water under it.
  if (kind === 'tap') moves.visible = !over
  return instance(body, { on: 60, dead: 4 }, (clip, seconds) => {
    const beat = motion.beat ?? 1
    // Stopping, a wheel runs down and a swing hangs out: `dead` is what is left of it over its first seconds.
    const left = clip === 'on' ? 1 : Math.max(0, 1 - seconds / 4), at = motion.how === 'turns' ? motion.by * (clip === 'on' ? seconds : 4 * (1 - left * left) * 0.5)
      : motion.how === 'swings' ? motion.by * left * Math.sin((2 * PI * seconds) / beat) : motion.by * left * (Math.floor(seconds * 24) % 2 === 0 ? 1 : -1)
    moves.rotation.set(motion.axis === 'x' ? at : 0, motion.axis === 'y' ? at : 0, motion.axis === 'z' ? at : 0)
  })
})
