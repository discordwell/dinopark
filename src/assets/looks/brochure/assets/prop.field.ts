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
  const first = part.finish(), all = (motion.each ?? [[0, 0, 0]]).map(([x, y, z], i) => { const o = i === 0 ? first : first.clone(); o.position.set(motion.pivot[0] + x, motion.pivot[1] + y, motion.pivot[2] + z); body.add(o); return o })
  return instance(body, { on: 60 }, (_, seconds) => {
    const wind = (t: number): number => 0.55 + 0.45 * Math.sin(t * 0.71) * Math.sin(t * 0.23 + 1)
    all.forEach((o, i) => {
      // Each of several a little out of step with the last. What spins has been turned by every gust so far.
      const t = seconds + i * 0.6, at = motion.how === 'gate' ? motion.by * seconds : motion.how === 'spins' ? motion.by * (0.55 * t + 0.32 * Math.sin(t * 0.71)) : motion.by * wind(t) * Math.sin((2 * PI * t) / motion.beat)
      o.rotation.set(motion.axis === 'x' ? at : 0, motion.axis === 'y' ? at : 0, motion.axis === 'z' ? at : 0)
    })
  })
})
