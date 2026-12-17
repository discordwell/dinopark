import * as T from 'three'
import { define } from '../definition.ts'
import { Cut, blue, cream, gold, ink, instance, lemon, paper, PI, red, tau, tile } from '../ink.ts'

export default define('person.guest', (press, variant) => {
  const v = Math.abs(variant % 4)
  const skin = ['#fcac71', '#98583f', '#ffd099', '#c87749'][v]!
  const shirt = [red, lemon, blue, '#e83983'][v]!
  const hair = v === 2 ? '#723822' : ink
  const root = new T.Group(),
    figure = new T.Group()
  root.add(figure)
  const m = new Cut(press)
  m.lathe(
    shirt,
    [
      [0.72, 0.22, 0.15],
      [1.15, 0.26, 0.17],
      [1.29, 0.21, 0.14],
    ],
    6,
  )
  m.post(skin, 0, 1.46, 0, 0.17, 0.43, 0.194, 6)
  m.post(hair, 0, 1.66, -0.026, 0.196, 0.2, 0.158, 6)
  for (const s of [-1, 1]) {
    m.panel(ink, s * 0.071, 1.51, 0.16, 0.046, 0.059)
    m.box(shirt, s * 0.241, 1.16, 0, 0.15, 0.19, 0.24)
  }
  if (v !== 1) {
    const w = v === 2 ? 0.32 : 0.26
    m.lathe(
      v === 2 ? cream : paper,
      [
        [1.662, w, 0.221, 0, 0.011],
        [1.738, w, 0.221, 0, 0.011],
      ],
      8,
    )
    m.post([red, ink, gold, blue][v]!, 0, 1.79, 0, 0.207, 0.165, 0.16, 6)
  } else m.post(ink, 0, 1.77, -0.109, 0.11, 0.164, 0.09, 6)
  m.box(v === 1 ? red : ink, 0, 1.062, -0.139, 0.32, 0.38, 0.127)
  m.box(shirt, 0, 1.09, -0.205, 0.24, 0.189, 0.02)
  m.shadowShape((c) => {
    c.box(ink, 0, 1.05, 0, 0.54, 0.74, 0.29)
    c.box(ink, 0, 1.6, 0, 0.36, 0.46, 0.31)
  })
  const torso = m.finish()
  torso.name = 'shirt' + v
  figure.add(torso)
  const a = new Cut(press),
    b = new Cut(press)
  a.surface = b.surface = tile.skin
  a.box(skin, 0, -0.275, 0.012, 0.137, 0.51, 0.148)
  b.box(skin, 0, -0.525, 0, 0.146, 0.33, 0.152)
  b.surface = tile.enamel
  b.box(ink, 0, -0.18, 0, 0.204, 0.42, 0.26)
  b.box(paper, 0, -0.699, 0.041, 0.181, 0.151, 0.283)
  a.shadowShape((c) => c.panel(ink, 0, -0.26, 0, 0.16, 0.52))
  b.shadowShape((c) => c.panel(ink, 0, -0.39, 0, 0.23, 0.78))
  const armPart = a.finish(),
    legPart = b.finish()
  const limbs = [-1, 1].map((s) => {
    const arm = s === 1 ? armPart : armPart.clone(),
      leg = s === 1 ? legPart : legPart.clone()
    arm.name = 'arm'
    leg.name = 'leg'
    arm.userData.skin = leg.userData.skin = parseInt(skin.slice(1), 16)
    figure.add(arm, leg)
    arm.position.set(s * 0.246, 1.17, 0)
    leg.position.set(s * 0.118, 0.779, 0)
    return { s, arm, leg }
  })
  figure.scale.set(0.91, 0.9, 0.76)
  return instance(root, { idle: 2, walk: 0.92, run: 0.58, death: 1, wave: 1.4, panic: 0.62 }, (clip, t) => {
    const running = clip === 'run' || clip === 'panic'
    const walking = running || clip === 'walk'
    const stride = walking ? Math.sin((tau * t) / (clip === 'panic' ? 0.62 : running ? 0.58 : 0.92)) : 0
    const fall = clip === 'death' ? Math.min(1, Math.max(0, t)) : 0
    figure.rotation.x = fall * PI * 0.5 + (running ? 0.14 : 0)
    figure.position.y = fall * 0.22
    torso.position.y = -0.06 * stride * stride
    torso.rotation.y = 0.14 * stride
    torso.rotation.z = press.night ? 0.049 : 0.018 * (1 - fall) * Math.sin(PI * t)
    for (const { s, arm, leg } of limbs) {
      leg.rotation.x = s * (running ? 0.76 : 0.44) * stride
      leg.position.y = 0.78 - 0.063 * stride * stride
      arm.rotation.x = -s * (running ? 0.94 : 0.54) * stride - 0.13
      const raised = clip === 'panic' || (clip === 'wave' && s > 0)
      arm.rotation.z =
        s * (raised ? 2.49 + 0.37 * Math.sin((tau * t) / (clip === 'wave' ? 0.7 : 0.31)) : 0.09)
    }
  })
})
