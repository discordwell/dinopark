import { Group } from 'three'
import { Cut, define, instance, PI } from '../kit.ts'
import type { Light } from '../press.ts'
import { K } from '../keeper.ts'
import { hand } from '../rails/index.ts'
import { RAILS, TROLLEY_BODY as T } from '../rails/seam.ts'

// R384: the keepers' trolley, by its own middle, going toward local +X. Clip `on`: the metres it has rolled, by which its wheels stand; `hold`: its bar on its way over from the other end, 0 to 1.
// Variant, its last figure: its lantern turned low (0), out (1), and burning up before him who rides (2); before that its number (587; none: 17).
export default define('keeper.handcar', (press, given) => {
  const variant = given % 10, number = Math.max(0, Math.floor(given / 10)) || 17
  const piece = (draw: (m: Cut) => void) => { const m = new Cut(press); draw(m); return m.finish(false) }
  const root = new Group(), bar = piece(hand.bar), axles = T.axles.map((x) => { const a = piece(hand.axle); a.position.set(x, RAILS.top + T.wheel, 0); return a })
  bar.position.set(T.hinge.x, T.hinge.y, 0)
  // Its guard irons, before the wheels at either end and just within the rails.
  const irons = piece((m) => { for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(K.iron, x * 0.68, 0.17, z * (RAILS.gauge / 2 - 0.05), 0.04, 0.26, 0.05) })
  root.add(piece((m) => hand.body(m, number)), irons, bar, ...axles)
  if (variant !== 1) { const flame = piece(hand.flame); flame.position.set(T.lantern.x, T.lantern.y, T.lantern.z); root.add(flame) }
  return instance(root, { on: 1e9, hold: 1 }, (clip, t) => {
    // Over the deck from the one end to the other, slow to begin and with a knock at the end.
    const k = clip === 'hold' ? Math.min(1, t) : 1, s = k * k * (3 - 2 * k), from = 2 * Math.atan2(-T.bar.x, T.bar.y - T.hinge.y)
    bar.rotation.z = -from * (1 - s)
    for (const a of axles) a.rotation.z = clip === 'on' ? -((t / T.wheel) % (2 * PI)) : 0
  })
}, (_clip, _t, given): Light[] => {
  const variant = given % 10
  const { x, y, z } = T.lantern
  if (variant === 1) return []
  if (variant === 0) return [[x + 0.1, y, z, 1.5, undefined, 'ember']]
  // Before him: at the lantern, and where its light falls on the rails.
  return [[x + 0.5, y + 0.2, z, 2.6, undefined, 'ember'], [x + 6.5, 1.3, 0, 3.4, undefined, 'torch']]
})
