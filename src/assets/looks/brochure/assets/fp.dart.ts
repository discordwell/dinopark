import { Group } from 'three'
import { Cut, define, equipment } from '../kit.ts'
import { airGun, carryDart, dart, dartLengths, feedDart } from '../darts.ts'

export default define('fp.dart', (press, variant) => {
  const gun = new Group(),
    frame = new Cut(press),
    load = new Cut(press)
  airGun(frame)
  dart(load)
  const round = load.finish(false)
  gun.add(frame.finish(false), round)
  return equipment(gun, dartLengths, (clip, t) => {
    const last = variant === 1
    carryDart(gun, clip, t, last)
    const fire = clip === 'fire'
    round.visible = clip !== 'empty' && (!fire || (!last && t >= 0.47))
    feedDart(round.position, fire && round.visible ? t : 2)
  })
})
