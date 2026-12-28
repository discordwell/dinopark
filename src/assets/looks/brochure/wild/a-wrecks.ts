import { WILD_PLACES } from '../../../../core/data/wild.ts'
import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { black, cap, chalk, gold, held, iron, join, navy, oval, type Rand, red, sides, sky, tar, teal, tin, white } from './a-common.ts'

export function axle(m: Cut, x: number) {
  m.surface = held
  m.box(iron, x, 1.145, -.62, .204, 2.299, .208)
  m.box(tar, x, 1.17, -.72, .487, .444, .432)
  for (const s of sides) {
    const y = s > 0 ? 2.307 : .166
    m.surface = held
    m.at([x, y, -.549], 0, () => {
      m.surface = s > 0 ? tile.wicket : held
      m.lathe(black, [[-.234, .611, .611], [.17, .637, .637], [.248, .504, .504]], 8)
      m.surface = held
      if (s > 0) {
        m.disc(tin, 0, .255, 0, .352, .352, 8)
        m.disc(iron, 0, .262, 0, .196, .196, 6)
      }
      for (let j = 0; j < 8; j++) {
        const tread = (k: number, u: number): V => {
          const [a, b] = arc(k, 8)
          return [a * .663, u, b * .663]
        }
        m.quad('#30393a', tread(j, -.155), tread(j + .37, -.155), tread(j + .77, .155), tread(j + .4, .155))
      }
    })
  }
}

function tilt(m: Cut, r: Rand) {
  // Looking into the bed from above the truck. A strip of canvas
  // stayed with the bottom rail when the rest came off the hoops.
  const canvas = '#baa86c', hem = '#756644'
  m.surface = held
  m.box('#776248', -.962, 1.122, -.091, 3.676, 2.278, .208)
  for (let j = 0; j < 6; j++) m.panel(j % 2 ? '#624b38' : '#926f49', -.956, .193 + j * .375, .024, 3.616, .345)
  for (const y of [.175, 2.077]) {
    m.box(teal, -.98, y, .179, 3.619, .119, .766)
    m.box(chalk, -.98, y, .51, 3.686, .155, .135)
  }
  m.box(teal, -2.811, 1.124, .224, .147, 2.178, .72)
  for (const [i, x] of [-2.56, -1.072, .538].entries()) {
    const u = x + (i === 0 ? -.284 : .08) + r() * .096
    const arch: V[] = [[x, .167, .486], [u, .204, .956], [u, .482, 1.115], [u, i ? 1.847 : 2.547, 1.106], [x, i ? 2.177 : 2.832, .863], [x, 2.089, .403]]
    for (let j = 0; j < arch.length - 1; j++) {
      m.surface = !i && j >= 2 ? tile.wicket : held
      m.beam(m.surface === tile.wicket ? sky : iron, arch[j]!, arch[j + 1]!, .108)
    }
    m.surface = held
    m.box(tar, x, 2.104, .193, .177, .182, .693)
  }
  const torn: V[] = []
  for (let i = 0; i <= 10; i++) {
    const x = -2.816 + i * .353
    torn.push([x + .073 * r(), .14 + Math.abs(i - 7) * .205 + r() * .427, 1.133 + .08 * r()])
  }
  join(m, (i) => i % 3 ? canvas : '#90865c', torn, torn.map(([x], i) => [x, .144, 1.045 - (i % 2) * .134]))
  join(m, hem, torn, torn.map(([x, y, z]) => [x, y - .108, z + .01]))
  m.surface = tile.wicket
  m.box(sky, -.98, 2.216, -.064, 3.817, .128, .235)
}

export function truck(m: Cut, r: Rand) {
  tilt(m, r)
  m.surface = held
  m.box(teal, 1.88, 1.128, .193, 2.086, 2.37, 1.436)
  m.box(navy, 1.583, 1.118, -.225, 1.969, 2.283, .36)
  // Under the cab. Sump, ladder frame, driveline and two live axles.
  for (const y of [.714, 1.53]) m.box(iron, .008, y, -.378, 5.719, .124, .343)
  m.box(tar, .021, 1.129, -.469, 3.27, .177, .211)
  m.box('#675e50', 1.573, 1.111, -.556, 1.153, .634, .483)
  for (const x of [-1.892, 1.916]) axle(m, x)
  // The upper door with the park flash, its black window and mirror.
  m.surface = held
  m.box(chalk, 1.868, 2.328, .559, 2.016, .095, .735)
  m.box(navy, 1.882, 2.381, .569, 1.713, .049, .578)
  m.beam(iron, [2.661, 2.331, .45], [2.475, 2.892, .486], .073)
  m.surface = tile.wicket
  m.box(sky, 2.372, 2.868, .51, .327, .219, .281)
  m.box(sky, 1.897, 2.332, .927, 2.126, .147, .146)
  m.surface = held
  m.box('#40857b', 1.779, 1.149, 1.029, 1.927, 2.317, .223)
  m.panel(chalk, 1.11, 1.122, 1.15, .301, 2.32)
  m.panel(gold, 1.355, 1.122, 1.158, .136, 2.32)
  for (const y of [.346, 1.965]) m.panel('#326459', 2.022, y, 1.149, 1.14, .113)
  m.panel(navy, 1.979, 1.179, 1.156, .838, 1.008)
  m.panel(teal, 1.979, 1.19, 1.167, .721, .851)
  for (let i = 0; i < 3; i++) m.panel(navy, 1.774 + i * .196, 1.191, 1.175, .084, .693)
  m.at([2.944, 0, 0], PI / 2, () => {
    m.panel(chalk, -.37, 1.124, 0, 1.293, 2.146)
    for (const y of [.631, 1.627]) m.panel(navy, -.677, y, .01, .523, .932)
    m.box(iron, .342, 1.11, .043, .182, 2.35, .141)
    m.panel(black, .023, 1.127, .016, .43, 1.56)
    for (let j = 0; j < 6; j++) m.panel(tin, .023, .461 + j * .256, .026, .388, .068)
    for (const y of [.258, 1.979]) oval(m, gold, -.041, y, .031, .111, .109)
  })
  m.at([...WILD_PLACES.truck.lamp!.at], 1.255, () => {
    m.box(tar, 0, 0, -.088, .416, .403, .213)
    m.surface = tile.interlock
    oval(m, '#ffda89', 0, 0, .027, .16, .16)
  })
}

// Cross sections from the square transom to the stem, port side buried.
// The aft faces look down into an empty cockpit from +Z.
type Frame = [x: number, y: number, beam: number, gunwale: number, keel: number]
const hull: Frame[] = [
  [-3.367, .889, .937, .807, -.816], [-2.533, .954, .978, .89, -.89],
  [-.174, .959, 1.016, .942, -.99], [1.689, 1.008, 1.063, .867, -.823],
  [2.291, 1.076, 1.035, .539, -.51], [3.415, 1.151, .612, .319, -.268],
]

function lifering(m: Cut, r: Rand) {
  m.at([-1.892, 1.203, .987], 0, () => {
    const rim = (rad: number, z: number): V[] => Array.from({ length: 16 }, (_, i) => {
      const [s, c] = arc(i, 16)
      return [s * rad, c * rad, z]
    })
    const paint = (i: number) => i % 4 === 0 ? red : white
    join(m, paint, rim(.51, 0), rim(.469, .09), true)
    join(m, paint, rim(.469, .09), rim(.291, .086), true)
    join(m, paint, rim(.291, .086), rim(.273, -.073), true)
    join(m, paint, rim(.273, -.073), rim(.51, 0), true)
  }, 1, .43 * r())
}

export function boat(m: Cut, r: Rand) {
  m.surface = held
  for (const s of sides) {
    const section = ([x, y, b, g, k]: Frame): V[] => [[x - Math.max(0, x - 2.3) * .461, y, k], [x - Math.max(0, x - 2.3) * .353, y + s * b * .724, k + (g - k) * .217],
      [x - Math.max(0, x - 2.3) * .206, y + s * b * .897, k + (g - k) * .37], [x, y + s * b, g - .173],
      [x, y + s * b, g], [x, y + s * (b - .144), g], [x, y + s * b * .713, g * .312], [x, y, g * .312]]
    const paint = [red, '#a33629', white, teal, chalk, '#476b66', '#856343']
    for (let i = 1; i < hull.length; i++) {
      const a = section(hull[i - 1]!), b = section(hull[i]!)
      for (const [j, ink] of paint.entries()) {
        m.surface = j === 3 && s > 0 ? tile.wicket : held
        m.quad(m.surface === tile.wicket ? sky : ink, a[j]!, b[j]!, b[j + 1]!, a[j + 1]!)
      }
      m.surface = held
      const stripe = (f: V[], k: number): V => {
        const [x, y, z] = f[0]!, next = f[1]!
        return [x + k * (next[0] - x), y + k * (next[1] - y), z + k * (next[2] - z) - .016]
      }
      m.quad(s > 0 ? '#f16b40' : '#862d26', stripe(a, .796), stripe(b, .796), stripe(b, .954), stripe(a, .954))
      if (i >= 4) {
        const p = (f: V[]): V => [f[4]![0], f[7]![1], f[4]![2] + .026]
        m.quad(teal, a[5]!, b[5]!, p(b), p(a))
        m.surface = tile.wicket
        if (s > 0) m.beam(sky, [a[4]![0], a[4]![1] + .221, a[4]![2]], [b[4]![0], b[4]![1] + .221, b[4]![2]], .078)
        if (s > 0) m.beam(sky, b[4]!, [b[4]![0], b[4]![1] + .244, b[4]![2]], .077)
        m.surface = held
      }
      if (i === 1) {
        cap(m, teal, a)
        m.quad(navy, a[5]!, a[6]!, a[7]!, [a[5]![0], a[7]![1], a[5]![2]])
      }
      if (i === hull.length - 1) cap(m, red, b)
    }
  }
  m.surface = held
  for (const x of [-2.649, -.331, 1.22]) m.box(chalk, x, .975, .557, .397, 1.801, .21)
  m.box(teal, .667, 1.023, .562, .632, 1.668, .545)
  m.quad(navy, [.891, .138, .81], [.891, 1.928, .81], [.356, 1.741, 1.052], [.356, .281, 1.052])
  m.beam(tin, [.356, 1.741, 1.052], [.356, .281, 1.052], .073)
  m.box(navy, -1.822, 1.043, .712, 1.342, 1.393, .293)
  lifering(m, r)
  m.box(navy, -3.337, .804, .177, .377, .728, .657)
  m.box(tin, -3.351, .804, .206, .389, .74, .116)
  m.at([-3.364, 1.161, -.314], -PI / 2, () => {
    oval(m, chalk, 0, 0, .019, .221, .219)
    oval(m, red, 0, 0, .027, .127, .124)
  })
  // The stem fitting and one loop of its mooring line.
  m.surface = tile.wicket
  m.beam(sky, [1.689, 2.064, .867], [1.689, 2.293, .867], .076)
  m.surface = held
  m.box(navy, 2.426, 1.136, .521, .424, .163, .218)
  // Two pale rub strips behind the cleats.
  for (const y of [.626, 1.617]) {
    m.beam(chalk, [1.77, y, .886], [3.221, y + .062, .383], .079)
    m.box(iron, 2.029, y, .838, .339, .122, .128)
  }
  const rope: V[] = [[2.49, 1.12, .649], [2.422, .467, .613], [2.071, .366, .818], [1.848, .604, .973], [2.371, 1.166, .717]]
  for (let i = 1; i < rope.length; i++) m.beam(chalk, rope[i - 1]!, rope[i]!, .077)
  const lamp: V = [...WILD_PLACES.boat.lamp!.at]
  m.surface = tile.wicket
  m.beam(sky, [-.615, .42, .864], lamp, .132)
  m.beam(sky, [-1.72, 3.085, .9], [-.591, 3.297, .9], .117)
  m.beam(sky, [-.586, 3.289, .9], [-.536, 3.683, .9], .067)
  m.beam(sky, [-3.196, 1.753, .688], [-1.179, 3.828, .9], .051)
  m.post(sky, -1.2, 3.724, .9, .174, .16, .141, 6)
  m.post(sky, -1.2, 4.064, .9, .162, .088, .102, 6)
  m.surface = tile.interlock
  m.post('#edf7ff', ...lamp, .118, .27, .118, 6)
}
