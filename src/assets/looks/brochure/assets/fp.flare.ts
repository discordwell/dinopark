import { define, eventPower, Cut, paper, ink, gold, red, arc, tile, PI, equipment, flareGrip } from '../kit.ts'
import { Group, MathUtils, Vector3 } from 'three'
import { fpLengths, releaseTime, throwHand } from '../../../firstperson/pose.ts'

const tipZ = -0.152
function placeFlare(tube: Group, clip: string, t: number) {
  flareGrip(tube, t)
  tube.rotation.set(1.37, -0.22, 0.19)
  if (clip === 'throw') {
    const u = MathUtils.clamp(t / fpLengths.throw, 0, 1)
    throwHand(tube.position, Math.min(u, releaseTime))
    if (u < releaseTime) tube.rotation.x += 0.9 * Math.sin((PI * u) / releaseTime)
    else {
      const flight = (u - releaseTime) / (1 - releaseTime)
      tube.position.x += 0.31 * flight
      tube.position.z -= 3.9 * flight
      tube.position.y += 0.83 * Math.sin(PI * flight)
      tube.rotation.x += 5.8 * flight
    }
  }
  tube.translateZ(-0.068)
  tube.position.z -= 0.018
}

export default define('fp.flare', (press) => {
  const tube = new Group(),
    m = new Cut(press)
  m.at(
    [0, 0, 0],
    0,
    () => {
      m.surface = tile.enamelRed
      m.post(red, 0, 0, 0, 0.021, 0.29, 0.021, 10)
      m.surface = tile.leaflet
      m.post(ink, 0, 0.126, 0, 0.024, 0.057, 0.024, 10)
      m.post(paper, 0, -0.104, 0, 0.023, 0.062, 0.023, 10)
      m.post(ink, 0, -0.143, 0, 0.025, 0.024, 0.023, 10)
      for (const y of [-0.128, -0.08, 0.106]) m.post(gold, 0, y, 0, 0.025, 0.009, 0.025, 10)
      for (let i = 0; i < 6; i++)
        m.at([0, 0, 0], (i * PI) / 3, () => {
          m.tri(ink, [-0.009, -0.115, 0.023], [0.009, -0.115, 0.023], [0, -0.092, 0.023])
        })
    },
    1,
    0,
    PI / 2,
  )
  tube.add(m.finish(false))
  const jet = new Cut(press)
  jet.surface = tile.pin
  jet.at([0, 0, -0.093], 0, () => jet.post(paper, 0, 0, 0, 0.019, 0.204, 0.002, 7), 1, 0, -PI / 2)
  for (let i = 0; i < 21; i++) {
    const [s, c] = arc(i, 21),
      r = 0.041 + 0.013 * (i % 5),
      z = -0.08 - 0.034 * (i % 6)
    jet.surface = i % 4 ? tile.stop : tile.pin
    if (i < 14)
      jet.tri(
        red,
        [s * 0.027, c * 0.027, 0],
        [s * 0.027 + c * 0.024, c * 0.027 - s * 0.024, -0.038],
        [s * 0.054, c * 0.054, z],
      )
    jet.tri(
      paper,
      [s * r, c * r, z],
      [s * r + 0.007, c * r + 0.004, z],
      [s * r * 1.21, c * r * 1.24, z - 0.039],
    )
  }
  const flame = jet.finish(false)
  flame.position.z = tipZ
  tube.add(flame)
  return equipment(tube, { idle: fpLengths.idle, throw: fpLengths.throw, burn: 1.1 }, (clip, t) => {
    placeFlare(tube, clip, t)
    flame.visible = clip !== 'idle'
    flame.scale.setScalar(
      flame.visible ? (clip === 'throw' ? 0.56 : 1) * (0.98 + 0.121 * Math.cos(t * 41)) : 0,
    )
    flame.rotation.z = t * 13
  })
}, (clip, t) => {
  if (!clip) return []
  const tube = new Group()
  placeFlare(tube, clip, t)
  const p = tube.localToWorld(new Vector3(0, 0, tipZ))
  return [[p.x, p.y, p.z, eventPower.flare, undefined, 'flare']]
})
