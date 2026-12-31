import {
  define,
  Cut,
  paper,
  ink,
  red,
  gold,
  cream,
  sea,
  tile,
  badge,
  title,
  lettering,
  equipment,
  thumb,
  flesh,
} from '../kit.ts'
import { Group, MathUtils } from 'three'

import { issue, paperGrip } from '../pistol.ts'

export default define('fp.map', (press, variant) => {
  const checkpoint = variant === 1
  const hands: [number, number][] = []
  const sheet = new Group()
  const m = new Cut(press)
  m.surface = tile.leaflet
  m.panel(cream, 0, 0, -0.001, 0.52, 0.36)
  m.panel(ink, 0, -0.013, 0, 0.485, 0.311)
  m.panel(paper, 0, 0.156, 0, 0.516, 0.047)
  if (!press.night) {
    m.label(title, -0.172, 0.157, 0.002, 0.099, 0.028, true)
    m.label(badge, -0.236, 0.157, 0.003, 0.039, 0.037, true)
    let x = -0.112
    for (const word of ['WISH', 'YOU', 'WERE', 'HERE']) {
      lettering(m, word, x + word.length * 0.007, 0.156, 0.002, word.length * 0.014, 0.016, ink, undefined, true)
      x += word.length * 0.014 + 0.009
    }
    m.panel(red, 0.206, 0.156, 0.003, 0.098, 0.019)
  }
  // The folds die out in the border. No second plane, diagonal or
  // duplicate U at the centre of the live print.
  for (const s of [-1, 1]) {
    m.panel(gold, s * 0.249, 0, 0.002, 0.01, 0.36)
    m.panel(sea, s * 0.256, 0, 0.002, 0.004, 0.36)
    m.at([s * 0.26, 0, 0], -s * 0.62, () => {
      m.panel(paper, s * 0.01, 0, 0, 0.02, 0.36)
      m.panel(red, s * 0.017, 0, 0.001, 0.005, 0.36)
    })
    for (const y of [-0.174, 0.173])
      m.tri(cream, [s * 0.084, y - 0.007, 0.004], [s * 0.089, y + 0.007, 0.004], [s * 0.078, y + 0.007, 0.004])
    const first = m.vertexCount
    m.surface = tile.leaflet
    for (let i = 0; i < 3; i++) m.post('#c8825f', s * 0.263, -0.019 + i * 0.029, -0.006, 0.016, 0.026, 0.015, 6)
    m.lathe(
      flesh,
      [
        [-0.21, 0.025, 0.024, s * 0.249, 0],
        [-0.121, 0.03, 0.029, s * 0.25, 0],
        [-0.084, 0.024, 0.029, s * 0.255, 0],
        [-0.057, 0.018, 0.019, s * 0.253, 0.01],
      ],
      7,
    )
    m.post(red, s * 0.248, -0.188, 0, 0.031, 0.013, 0.031, 8)
    m.at([s * 0.238, -0.036, 0.016], -s * 0.18, () => thumb(m, s), 1, s * 0.43)
    hands.push([first, m.vertexCount])
  }
  const frame = m.finish(false)
  sheet.add(frame)
  // Keep the fingers on the border draw even while they move independently.
  // Only seek the two short ranges when their offsets actually change.
  const pos = frame.geometry.getAttribute('position')
  const rest = checkpoint ? pos.clone() : null
  const previous = [1, 1]
  let lastPeel = 1
  if (checkpoint) frame.frustumCulled = false
  const page = new Cut(press)
  page.surface = tile.leaflet
  page.quad(
    paper,
    [-0.238, -0.164, 0.001],
    [0.238, -0.164, 0.001],
    [0.238, 0.138, 0.001],
    [-0.238, 0.138, 0.001],
    [0, 0, 1024, 1024],
  )
  const face = page.finish(false)
  face.name = 'face'
  sheet.add(face)
  return equipment(sheet, { idle: 3, takeMap: issue.takeMap }, (clip, t) => {
    if (checkpoint) {
      const take = clip === 'takeMap'
      const rise = take ? 1 : MathUtils.smoothstep(t, 0, 0.5)
      const peel = take ? MathUtils.smoothstep(t, paperGrip, 1.44) : 1
      const bend = Math.sin(Math.PI * peel)
      sheet.position.set(0, -0.07 - 0.018 * peel - 0.04 * bend - 0.392 * (1 - rise), -0.78 + 0.224 * peel)
      sheet.rotation.set(-0.08 * bend - 0.41 * (1 - rise), 0.19 * bend, -0.1 * bend)
      for (const [i, [start, end]] of hands.entries()) {
        const s = i ? 1 : -1
        // On a later lift the left thumb comes up on the fold first. Give
        // the right hand time to finish lowering the gun before it returns.
        const reach = take
          ? MathUtils.smoothstep(t, 0.01 + 0.56 * i, paperGrip + 0.45 * i)
          : i
            ? MathUtils.smoothstep(t, issue.lower, 0.5)
            : rise
        if (previous[i] === reach && lastPeel === peel) continue
        previous[i] = reach
        const high = !take && !i ? 0.162 * (1 - reach) : 0
        const away = !take && !i ? 0 : 1 - reach
        for (let j = start; j < end; j++)
          if (reach === 0) pos.setXYZ(j, 0, 0, 0)
          else
            pos.setXYZ(
              j,
              rest!.getX(j) + s * 0.112 * away,
              rest!.getY(j) + high - 0.31 * away - (rest!.getY(j) < -0.205 ? 0.121 * (1 - peel) : 0),
              rest!.getZ(j) + 0.23 * away,
            )
        pos.needsUpdate = true
      }
      lastPeel = peel
      return
    }
    const up = MathUtils.smoothstep(t, 0, 0.5)
    sheet.position.set(0, -0.38 + 0.26 * up, -0.46)
    sheet.rotation.x = -0.55 + 0.35 * up
  })
})
