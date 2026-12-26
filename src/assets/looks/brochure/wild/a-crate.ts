import { type Cut, PI, tile, type V } from '../ink.ts'
import { cap, chalk, held, iron, join, oval, type Rand, red, sides, sky, tape, tar, tin } from './a-common.ts'

const timber = '#aa7644', dark = '#674029', cut = '#f1c384', band = '#425359'

/** The last courses have split along the grain, then peeled away from
 * the corner post. Keep the shards at walking height on the jamb. */
function plank(m: Cut, r: Rand, end: number, i: number) {
  const y = i * .381 + .092, h = .381, broken = i > 5 || i === 0
  const notch = .04 + .174 * r(), fork = .69 + .25 * r()
  const length = broken ? .53 + r() * .63 : r() * .182 - .055
  const ink = [timber, '#845531', '#986139', '#bd874d'][i % 4]!
  const face = (z: number): V[] => [
    [-2.46, y, z], [end - .23, y, z], [end + .03, y, z], [end + length, y + h * .24, z + length * .21],
    [end - notch, y + h * .45, z], [end + length * (i % 2 ? .08 : .79), y + h * fork, z + length * .15],
    [end, y + h, z], [-2.46, y + h, z],
  ]
  const a = face(1.414), b = face(1.18)
  for (const p of [a, b]) {
    const col = p === a ? ink : i % 2 ? dark : '#76472b'
    m.quad(col, p[0]!, p[1]!, [end - .23, y + h, p[0]![2]], p[7]!)
    cap(m, col, p.slice(1, 7))
    m.tri(col, p[1]!, p[6]!, [end - .23, y + h, p[0]![2]])
  }
  join(m, cut, a.slice(2, 7), b.slice(2, 7))
}

function brand(m: Cut) {
  // Cream sun and the cleft cone of the island, on red freight enamel.
  m.panel(chalk, -.37, 1.46, 1.442, 1.71, 1.09)
  m.panel(red, -.37, 1.46, 1.452, 1.56, .94)
  oval(m, chalk, -.37, 1.47, 1.463, .394, .389, 12)
  m.quad(red, [-1.01, 1.1, 1.473], [-.53, 1.598, 1.473], [-.2, 1.598, 1.473], [.27, 1.1, 1.473])
  m.tri(chalk, [-.5, 1.61, 1.485], [-.23, 1.61, 1.485], [-.33, 1.45, 1.485])
  m.panel(red, -.37, 1.083, 1.483, .55, .078)
}

export function crate(m: Cut, r: Rand) {
  m.surface = held
  // The back and the lid are still strapped shut. No floor across the entrance.
  m.box(dark, -2.46, 1.42, 0, .302, 2.96, 2.86)
  m.at([-2.298, 0, 0], PI / 2, () => {
    for (const s of sides) tape(m, timber, [-1.214 * s, .014, 0], [1.214 * s, 2.76, 0], .237)
    for (let i = 0; i < 3; i++) {
      const x = -.68 + .352 * i
      m.tri(cut, [x, 2.426, .032], [x + .165, 2.344, .032], [x + .407, .594 + i * .208, .032])
      m.tri('#432918', [x, 2.444, .044], [x + .079, 2.327, .044], [x + .409, .596 + i * .208, .044])
    }
  })
  m.box(dark, -.19, 2.853, 0, 4.62, .219, 2.67)
  for (const x of [-2.37, -1.41, .69]) {
    m.quad(tar, [x - .1, 2.99, -1.52], [x + .1, 2.99, -1.52], [x + .1, 2.99, 1.52], [x - .1, 2.99, 1.52])
  }
  m.at([-2.62, 0, 0], -PI / 2, () => {
    for (let i = 0; i < 7; i++) m.panel(i % 2 ? timber : '#96643c', 0, .27 + i * .38, 0, 2.8, .357)
    for (const s of sides) tape(m, band, [s * 1.27, .19, .02], [-s * 1.27, 2.74, .02], .216)
  })
  for (const s of sides) m.at([0, 0, 0], 0, () => {
    const end = s < 0 ? 2.5 : 2.2
    m.surface = held
    for (let i = 0; i < 7; i++) plank(m, r, end, i)
    for (const y of [.108, 2.708]) m.box(dark, (end - 2.61) / 2, y, 1.353, end + 2.61, .258, .35)
    for (const x of [-2.374, -1.41, .69, end - .4]) {
      m.panel(tar, x, 1.45, 1.535, .216, 2.88)
      m.panel(band, x, 1.45, 1.541, .161, 2.88)
      for (const y of [.25, 2.52]) m.panel(tin, x, y, 1.548, .226, .128)
      m.panel(iron, x, 1.43, 1.163, .17, 2.76)
    }
    tape(m, dark, [-2.34, .3, 1.425], [-1.41, 2.64, 1.425], .226)
    tape(m, dark, [.7, 2.62, 1.425], [end - .31, .26, 1.425], .22)
    brand(m)
    // Three deep rakes in the wood. Each throws a bright sliver to one side.
    for (let k = 0; k < 3; k++) {
      const x = .42 + k * .335, u = 1.91 + k * .12, y = .47 + .31 * k + .13 * r()
      m.tri(cut, [x, y, 1.141], [u, 2.418, 1.14], [u - .244, 2.27, 1.14])
      m.tri('#291816', [x, y, 1.132], [u - .229, 2.232, 1.13], [u - .157, 2.298, 1.13])
    }
    // Half a band still nailed to the sill, its other half torn free.
    const sill: V[] = [[end - .36, .262, 1.561], [end + .26, .267, 1.526], [end + .71, .095, 1.265], [end + .86, .033, .835]]
    join(m, tin, sill, sill.map(([x, y, z]) => [x, y - .114, z - .087]))
    const curl: V[] = [[end - .38, 2.445, 1.552], [end + .214, 2.45, 1.592], [end + .84, 2.227, 1.796], [end + 1.23, 2.34, 1.423]]
    join(m, tin, curl, curl.map(([x, y, z]) => [x, y + .173, z]))
    m.surface = tile.wicket
    const lift: V[] = [[end - 1.1, 2.98, .97], [end - .39, 3.33, 1.21], [end + .333, 3.62, 1.46], [end + .594, 3.45, 1.435]]
    if (s > 0) join(m, sky, lift, lift.map(([x, y, z]) => [x, y - .137, z - .14]))
    m.box(sky, (end - 2.625) / 2, 2.897, 1.307, end + 2.625, .168, .46)
    const u = end - 1.32, h = s > 0 ? 3.57 : 3.26
    m.quad(sky, [u, 2.93, 1.08], [u + 1.87, h, 1.18], [u + 1.29, h - .294, 1.18], [u, 2.76, 1.08])
    m.tri(sky, [u, 2.93, 1.08], [u + 1.87, h, 1.18], [u, 2.93, .55])
  }, [1, 1, s])
}
