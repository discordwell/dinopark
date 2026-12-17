import * as T from 'three'
import {
  Cut,
  blue,
  brick,
  cream,
  glass,
  gold,
  ink,
  instance,
  lemon,
  paper,
  PI,
  red,
  sea,
  tau,
  type Press,
} from './ink.ts'

export function guest(press: Press, index: number) {
  const v = ((index % 4) + 4) % 4,
    skin = ['#f6a469', '#a15c40', '#ffd099', '#c87749'][v]!,
    shirt = [red, lemon, blue, '#f44b7a'][v]!,
    shorts = [ink, glass, brick, sea][v]!,
    hair = v === 2 ? '#723822' : ink
  const root = new T.Group(),
    m = new Cut(press)
  m.lathe(
    shirt,
    [
      [0.72, 0.224, 0.15],
      [1.14, 0.249, 0.17],
      [1.26, 0.21, 0.13],
      [1.33, 0.1, 0.1],
    ],
    7,
  )
  m.post(paper, 0, 0.84, 0, 0.21, 0.08, 0.23, 7)
  m.post(skin, 0, 1.47, 0, 0.165, 0.42, 0.202, 7)
  m.post(hair, 0, 1.672, -0.026, 0.209, 0.204, 0.158, 7)
  for (const s of [-1, 1]) {
    m.box(ink, s * 0.076, 1.521, 0.164, 0.046, 0.06, 0.022)
    m.box(hair, s * 0.172, 1.554, -0.05, 0.057, 0.19, 0.175)
  }
  if (v === 0 || v === 2) {
    m.post(v ? cream : gold, 0, 1.698, 0.073, v ? 0.37 : 0.255, 0.054, undefined, 10)
    m.post(v ? gold : red, 0, 1.766, 0, 0.21, 0.166, 0.156)
  } else if (v === 3) m.post(ink, 0, 1.78, -0.119, 0.123, 0.142)
  m.box(v === 1 ? red : shorts, 0, 1.095, -0.18, 0.33, 0.39, 0.193)
  m.box(gold, 0, 1.052, -0.284, 0.2, 0.094, 0.03)
  const torso = m.finish()
  root.add(torso)
  const limbs = [-1, 1].map((s) => {
    const a = new Cut(press),
      b = new Cut(press)
    a.post(shirt, 0, -0.084, 0, 0.098, 0.23, 0.105, 5)
    a.post(skin, 0, -0.366, 0.045, 0.071, 0.36, 0.08, 5)
    b.post(shorts, 0, -0.177, 0, 0.113, 0.41, 0.127, 6)
    b.post(skin, 0, -0.53, 0, 0.076, 0.34, 0.091, 5)
    b.box(paper, 0, -0.692, 0.042, 0.181, 0.126, 0.289)
    b.box(ink, 0, -0.749, 0.042, 0.187, 0.045, 0.3)
    const arm = a.finish(),
      leg = b.finish()
    root.add(arm, leg)
    arm.position.set(s * 0.267, 1.188, 0)
    leg.position.set(s * 0.118, 0.779, 0)
    return { s, arm, leg }
  })
  root.scale.setScalar([1.01, 0.91, 1.05, 0.81][v]!)
  return instance(root, { walk: 0.92, idle: 2 }, (clip, t) => {
    const theta = clip === 'walk' ? Math.sin((tau * t) / 0.92) : 0
    torso.position.y = -0.06 * theta * theta
    for (const { s, arm, leg } of limbs) {
      leg.rotation.x = s * 0.44 * theta
      leg.position.y = 0.786 - 0.064 * theta * theta
      arm.rotation.x = -s * 0.54 * theta - 0.13
      arm.rotation.z = s * 0.1
    }
    torso.rotation.y = 0.13 * theta
    torso.rotation.z = press.night ? PI * 0.017 : 0
  })
}
