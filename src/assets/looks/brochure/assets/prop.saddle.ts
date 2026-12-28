import { Group } from 'three'
import { slipped, SADDLED } from '../field/saddle.ts'
import { Cut, define, instance } from '../kit.ts'

/**
 * R434, 650: the stables' saddle on one that came away without whoever sat in it: slipped to one side, its rein on the ground. In the animal's own frame, so that it stands where the animal stands. Variant: which animal wears it (SADDLED).
 * `walk`: it goes with the step.
 */
export default define('prop.saddle', (press, variant) => {
  const m = new Cut(press), body = SADDLED[variant] ?? SADDLED[0]
  slipped(m, body)
  // What stands in the world is the root, which whoever draws it puts in its place; the saddle moves on it.
  const on = m.finish(), root = new Group()
  root.add(on)
  return instance(root, { idle: 5, walk: 1.2 }, (clip, t) => {
    const w = clip === 'walk' ? 1 : 0.25, s = Math.sin((2 * Math.PI * t) / (clip === 'walk' ? 1.2 : 5))
    on.position.y = 0.035 * w * s
    on.rotation.z = 0.02 * w * s
  })
})
