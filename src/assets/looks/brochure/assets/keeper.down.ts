import { Cut, PI, define, instance, tile, type V } from '../kit.ts'
import { K } from '../keeper.ts'
import { DOWN_ART, DOWN_LAMP } from '../../../../core/data/room.ts'

// The small lamp over a door that leads to the keepers' room (2027-01-01; breach/waysDown.ts), in the frame of that door: its foot, where it hangs, over the door's middle, +Z out to whoever comes. One small iron shade with a caged bulb, the same everywhere, no larger than any over a back door;
// only what it hangs by is another: the ring of a round door, the crown of a ramp's arch, the wall over a hut's board, a cord over a trough or at the cable's station, the lintel of a door in a tunnel.
const WIDE = 0.2
/** The shade, its bulb at the origin. */
function shade(m: Cut): void {
  const n = 8, ring = (r: number, y: number, k: number): V => [Math.sin((2 * PI * k) / n) * r, y, Math.cos((2 * PI * k) / n) * r]
  m.surface = tile.enamel
  for (let k = 0; k < n; k++) {
    m.quad(k % 2 === 0 ? K.iron : '#37474b', ring(WIDE, 0.04, k), ring(WIDE, 0.04, k + 1), ring(0.06, 0.15, k + 1), ring(0.06, 0.15, k))
    m.quad('#a8875a', ring(WIDE, 0.036, k + 1), ring(WIDE, 0.036, k), ring(0.06, 0.12, k), ring(0.06, 0.12, k + 1))
  }
  m.box(K.iron, 0, 0.17, 0, 0.11, 0.06, 0.11)
  m.surface = tile.interlock
  m.box(K.amber, 0, 0, 0, 0.11, 0.1, 0.11)
  m.box(K.glow, 0, -0.045, 0, 0.07, 0.04, 0.07)
  m.surface = tile.enamel
  for (const s of [-1, 1]) m.box(K.iron, s * 0.075, 0, 0, 0.014, 0.13, 0.014)
  m.box(K.iron, 0, -0.07, 0, 0.16, 0.014, 0.03)
}
/** What it hangs by, from its shade's top to the place it is fixed at; `over`: how high a place stands over the lamp's foot that stands so high over the door's floor. */
function hangs(m: Cut, is: number, out: number, over: (y: number) => number): void {
  const top = DOWN_LAMP.foot + 0.2, arm = (y: number, z: number): void => { m.beam(K.iron, [0, y, z], [0, top, out], 0.04) }
  m.surface = tile.enamel
  if (is === DOWN_ART.round) return arm(over(2.6), -0.1)
  if (is === DOWN_ART.bars) return arm(top + 0.1, 0.36)
  // Over the board and out from it, as the lamp of a sign, so that its light falls on the words and on the door under them.
  if (is === DOWN_ART.door) return arm(top + 0.06, 0.02)
  if (is === DOWN_ART.tunnel) return arm(DOWN_LAMP.foot + 0.1, 0.04)
  // A cord that goes up into the dark, or to the roof of the cable's station.
  m.beam(K.soot, [0, top, out], [0, top + 2, out], 0.014)
}
export default define('keeper.down', (press, variant) => {
  const all = Object.values(DOWN_LAMP.hangs), is = Math.abs(Math.trunc(variant)) % all.length, m = new Cut(press), { out, up } = all[is]!
  hangs(m, is, out, (y) => y - up + DOWN_LAMP.foot)
  m.at([0, DOWN_LAMP.foot, out], 0, () => shade(m))
  return instance(m.finish(false))
})
