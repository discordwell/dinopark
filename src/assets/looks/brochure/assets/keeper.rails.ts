import { Cut, define, instance, tile } from '../kit.ts'
import { SECTION } from '../keeper.ts'
import { hand } from '../rails/index.ts'

// R384: the rails of a long keepers' tunnel, about their own middle line, local +X along them: 0 four metres of them, 1 the quarter turn at a corner, 2 the stop at their end, 3 the sacks that lie across them.
// 441: 4 to 6 a board on the wall before a stop, one stripe, two, three, its face to -X, about the tunnel's middle; 7 to 9 the same on the other wall.
function counts(m: Cut, stripes: number, s: number) {
  const z = s * (SECTION.wall - 0.02)
  m.surface = tile.leaflet
  m.box('#2a2f33', 0, 2.02, z - s * 0.02, 0.09, 0.62, 0.05)
  m.box('#2a2f33', 0, 2.2, z - s * 0.13, 0.04, 0.05, 0.24)
  m.box('#2a2f33', 0.012, 2.02, z - s * 0.3, 0.02, 0.62, 0.36)
  m.surface = tile.lip
  m.box('#f2ead0', -0.006, 2.02, z - s * 0.3, 0.012, 0.58, 0.32)
  m.surface = tile.leaflet
  for (let i = 0; i < stripes; i++) { const y = 2.02 + (i - (stripes - 1) / 2) * 0.17; m.quad('#1b1e20', [-0.014, y - 0.075, z - s * 0.14], [-0.014, y - 0.01, z - s * 0.14], [-0.014, y + 0.075, z - s * 0.46], [-0.014, y + 0.01, z - s * 0.46]); m.quad('#1b1e20', [-0.014, y + 0.01, z - s * 0.46], [-0.014, y + 0.075, z - s * 0.46], [-0.014, y - 0.01, z - s * 0.14], [-0.014, y - 0.075, z - s * 0.14]) }
}
export default define('keeper.rails', (press, variant) => {
  const m = new Cut(press)
  if (variant > 3 && variant < 10) counts(m, ((variant - 4) % 3) + 1, variant < 7 ? -1 : 1)
  else [hand.rails, hand.bend, hand.stop, hand.sacks][Math.max(0, variant) % 4]!(m)
  return instance(m.finish(false))
})
