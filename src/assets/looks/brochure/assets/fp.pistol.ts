import { Group, MathUtils } from 'three'
import { Cut, define, equipment, muzzleLight, PI } from '../kit.ts'
import { pistolBody, pistolFlash, pistolLengths, pistolSlide, wield } from '../pistol.ts'

export default define(
  'fp.pistol',
  (press, variant) => {
    const gun = new Group(),
      muzzle = new Group()
    const frame = new Cut(press),
      top = new Cut(press),
      gas = new Cut(press)
    pistolBody(frame)
    pistolSlide(top)
    pistolFlash(gas)
    const slide = top.finish(false),
      flash = gas.finish(false)
    slide.name = 'slide'
    muzzle.name = 'muzzle'
    muzzle.position.set(0, 0.071, -0.222)
    muzzle.rotation.y = PI
    flash.name = 'flash'
    muzzle.add(flash)
    gun.add(frame.finish(false), slide, muzzle)
    return equipment(gun, pistolLengths, (clip, t) => {
      wield(gun, clip, t)
      // Variant 1 fires the last round. Keep the slide open through recovery.
      slide.position.z =
        0.066 *
        (clip === 'empty' || variant === 1 ? 1 : clip === 'fire' ? 1 - MathUtils.smoothstep(t, 0.055, 0.135) : 0)
      flash.visible = clip === 'fire' && t === 0
      flash.scale.setScalar(flash.visible ? 1 : 0)
    })
  },
  (clip, t) => (clip === 'fire' && t === 0 ? muzzleLight(0) : []),
)
