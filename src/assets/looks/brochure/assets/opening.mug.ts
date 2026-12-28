import { Group } from 'three'
import { Cut, PI, define, instance, nightOnly, paper, red, tile } from '../kit.ts'

/** From the hand to the floor, seconds. */
const FALLS = 0.44, HIGH = 0.95
/** Red with a white band, as his own by the keyboard is (game/control/turn.ts): whole till it is on the floor, and then in pieces that slide apart. */
export default define('opening.mug', (press) => {
  if (!press.night) return nightOnly(press, { drops: 1 })
  const whole = new Cut(press), root = new Group()
  whole.surface = tile.stop
  whole.post(red, 0, 0.05, 0, 0.045, 0.1, 0.045, 8)
  whole.surface = tile.leaflet
  whole.post(paper, 0, 0.055, 0, 0.0465, 0.03, 0.0465, 8)
  const mug = whole.finish(false), shards = Array.from({ length: 7 }, (_, i) => {
    const m = new Cut(press), a = (i / 7) * 2 * PI
    m.surface = i % 3 === 1 ? tile.leaflet : tile.stop
    m.at([0, 0.012, 0], a, () => m.tri(i % 3 === 1 ? paper : red, [-0.035, 0, 0.01], [0.034, 0.002, 0], [0.004, 0.022, 0.05]))
    const o = m.finish(false)
    o.userData.way = [Math.sin(a * 1.7) * (0.12 + 0.05 * (i % 3)), Math.cos(a * 1.7) * (0.1 + 0.07 * ((i * 2) % 3))]
    return o
  })
  root.add(mug, ...shards)
  return instance(root, { drops: 1 }, (_clip, t) => {
    const u = Math.max(0, t), on = u >= FALLS, k = 1 - Math.exp(-7 * Math.max(0, u - FALLS))
    mug.visible = !on
    mug.position.y = HIGH * Math.max(0, 1 - (u / FALLS) ** 2)
    mug.rotation.set(2.6 * u, 0, 3.4 * u)
    for (const s of shards) { const [x, z] = s.userData.way as [number, number]; s.visible = on; s.position.set(x * k * 3, 0, z * k * 3); s.rotation.y = 4 * k }
  })
})
