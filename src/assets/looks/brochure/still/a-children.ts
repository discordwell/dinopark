import { type Cut, tile, type V } from '../ink.ts'
import { black, bone, brass, end, iron, join, oak, oval, petrol, scarlet, sides, tape, tar } from './a-common.ts'

export function swing(m: Cut) {
  for (const s of sides) {
    const x = .762 * s
    for (const z of sides) {
      const foot: V = [.873 * s, .018, .653 * z], ankle: V = [.849 * s, .433, .518 * z]
      m.beam(petrol, foot, ankle, .144)
      m.beam(oak, ankle, [x, 2.151, -.025 * z], .134)
    }
    m.box(end, s * .814, .839, 0, .147, .126, .963)
    oval(m, brass, .814 * s, .839, .484, .039, .039, 6)
    m.beam('#c88d58', [s * .787, 1.683, .115], [s * .466, 2.092, .032], .113)
    m.box(petrol, x, 2.087, 0, .212, .256, .326)
    oval(m, brass, x, 2.085, .166, .057, .057, 6)
    m.box(iron, .311 * s, 2.061, 0, .085, .271, .204)
  }
  m.box(oak, 0, 2.1, 0, 1.966, .168, .186)
}

export function plank(m: Cut) {
  const rope = '#efd299'
  for (const s of sides) {
    const x = s * .31
    m.beam(rope, [x, 0, 0], [x, -1.639, 0], .048)
    m.post('#ad7948', x, -1.636, 0, .044, .097, .071, 5)
    m.beam(rope, [x, -1.662, 0], [x + s * .049, -1.757, .03], .043)
  }
  m.box('#d18a41', 0, -1.556, 0, .816, .081, .307)
  m.panel(end, 0, -1.563, .155, .803, .051)
  m.quad('#ffcc75', [-.252, -1.514, -.056], [.129, -1.514, -.118], [.287, -1.514, .095], [-.183, -1.514, .117])
  // One hair ribbon, tied to the left rope.
  const knot: V = [-.31, -.854, .045]
  for (const s of sides) {
    const x = -.31 + .157 * s
    m.tri(scarlet, knot, [x, -.698, .027], [x + .03 * s, -.902, .066])
    m.tri('#aa241c', knot, [x + .03 * s, -.902, .066], [x - .054 * s, -.917, .062])
    const tip = -.31 + s * .137
    m.quad(scarlet, knot, [-.31 + .074 * s, -.863, .071], [tip, s > 0 ? -1.17 : -1.287, .112], [tip - s * .086, s > 0 ? -1.207 : -1.255, .104])
  }
  m.box('#ff5637', -.31, -.853, .063, .086, .095, .074)
}

export function stand(m: Cut) {
  m.post(end, 0, .85, -.274, .049, 1.7)
  m.post(brass, 0, 1.721, -.274, .082, .118, .061, 6)
  m.box(oak, 0, 1.572, -.104, .062, .059, .513)
  m.post(brass, 0, 1.589, .126, .042, .113, .042, 5)
  for (const s of sides) {
    m.beam(oak, [0, 1.274, -.274], [s * .438, 1.633, -.274], .065)
    m.beam(end, [s * .342, .032, .219], [-s * .249, .032, -.637], .083, .064)
    // Rubber boots with cream piping, turned out just a little.
    m.at([s * .116, 0, .193], s * .18, () => {
      m.lathe((_, j) => j ? '#16757d' : black, [[0, .093, .16, 0, .064], [.043, .097, .16, 0, .064],
        [.117, .091, .149, 0, .064], [.159, .079, .091], [.295, .102, .103]], 6, false)
      m.lathe(bone, [[.257, .099, .102], [.294, .107, .109]], 6, false)
      m.disc(tar, 0, .296, 0, .101, .102, 6)
    })
  }
}

export function raincoat(m: Cut) {
  const sunny = '#ffca28', fold = '#d38a14', lining = '#45342b'
  tape(m, iron, [0, -.09, 0], [0, .096, 0], .038)
  tape(m, iron, [0, .082, 0], [.055, .031, 0], .038)
  const hem: V[] = [[-.275, -.86, -.088], [-.294, -.885, .087], [-.089, -.83, .142],
    [.036, -.887, .109], [.222, -.857, .148], [.299, -.877, -.052], [.177, -.87, -.13]]
  const yoke: V[] = [[-.199, -.155, -.067], [-.197, -.143, .064], [-.097, -.128, .084],
    [.012, -.143, .089], [.191, -.144, .079], [.207, -.15, -.038], [.091, -.133, -.089]]
  join(m, i => i === 0 || i === 4 ? fold : sunny, hem, yoke, true)
  for (const s of sides) {
    tape(m, oak, [0, -.028, 0], [.235 * s, -.156, 0], .044)
    m.lathe((_, j) => j === 0 ? fold : sunny,
      [[-.609, .087, .107, s * .385, .073], [-.537, .091, .104, s * .366, .057],
        [-.207, .093, .102, s * .239], [-.137, .066, .061, s * .168]], 5, false)
    m.disc(lining, s * .385, -.607, .073, .086, .106, 5)
    m.quad(sunny, [0, -.093, -.068], [0, -.122, .061], [.224 * s, -.194, .068], [.214 * s, -.178, -.078])
    m.quad(fold, [s * .054, -.073, .098], [s * .196, -.137, .115], [s * .115, -.284, .148], [0, -.213, .139])
    m.quad('#e9a417', [.07 * s, -.547, .164], [.225 * s, -.516, .152], [.209 * s, -.719, .168], [.071 * s, -.734, .167])
  }
  m.tri(lining, [-.093, -.093, .079], [.093, -.093, .079], [0, -.218, .133])
  tape(m, fold, [.018, -.226, .118], [.036, -.879, .135], .041)
  for (const y of [-.331, -.523]) m.panel(lining, .022, y, .15, .061, .061)
  // A single mitten left in the pocket, thumb sticking out.
  m.at([.136, -.478, .14], 0, () => {
    oval(m, scarlet, 0, 0, 0, .065, .117, 6)
    tape(m, scarlet, [.041, -.036, 0], [.112, .052, 0], .054)
  }, 1, -.21)
}

export function peg(m: Cut) {
  m.at([-.02, 0, 0], 0, () => {
    m.box(oak, 0, .191, 0, .114, .411, .112)
    m.box(end, 0, .374, 0, .167, .078, .14)
    m.post(bone, 0, .122, 0, .102, .099, .091, 6)
  }, 1, -.155)
  // The H-shaped winder. The same torn cotton as the bows in the sky.
  m.at([-.304, .06, .21], .01, () => {
    for (const s of sides) m.box('#bf7742', .161 * s, 0, 0, .064, .081, .461)
    m.box(oak, 0, 0, 0, .304, .067, .111)
    m.at([0, 0, 0], 0, () => m.lathe((_, j) => j ? '#e5cf9f' : bone, [[-.206, .062, .135], [.079, .064, .127], [.206, .062, .09]], 6), 1, Math.PI / 2)
    m.box(scarlet, -.169, .003, .163, .097, .106, .077)
    for (const s of sides) {
      m.tri(scarlet, [-.169, .052, .163], [-.169 + s * .16, .079, .086], [-.169 + s * .16, .067, .234])
      m.tri('#ae2018', [-.169, .052, .163], [-.169 + s * .16, .067, .234], [-.169 + s * .126, .012, .214])
    }
    m.quad(scarlet, [-.142, .053, .115], [-.228, .059, .15], [-.312, -.046, .355], [-.179, -.046, .385])
    m.tri('#b1251c', [-.179, -.046, .385], [-.312, -.046, .355], [-.313, -.046, .569])
    m.quad(scarlet, [-.195, .05, .107], [-.177, .056, .212], [-.453, -.042, .296], [-.396, -.048, .152])
  })
  m.beam(bone, [-.209, .082, .201], [0, .119, 0], .04)
}

export function kite(m: Cut) {
  const ink = '#10191f'
  const bridle: V = [3.34, 8.63, .291]
  const line: V[] = [[0, 0, 0], [.346, .642, .012], [.962, 1.997, .064], [2.024, 4.481, .218], bridle]
  // The last bit of pale twine at the peg gives way to silhouette against the sky.
  m.beam('#967854', line[0]!, line[1]!, .039)
  m.surface = tile.wicket
  for (let i = 2; i < line.length; i++) m.beam(ink, line[i - 1]!, line[i]!, .039)
  const head: V = [3.031, 9.648, -.11], left: V = [2.124, 8.648, -.126]
  const right: V = [4.485, 9.072, -.126], heel: V = [3.62, 7.194, -.144]
  const frame = [head, right, heel, left]
  const cloth = frame.map(([x, y, z]): V => [.84 * x + .16 * 3.249, .84 * y + .16 * 8.864, z + .058])
  join(m, ink, frame, cloth, true)
  for (let i = 0; i < 4; i++) m.tri(i === 1 || i === 3 ? '#d62e22' : '#ff5330', bridle, cloth[i]!, cloth[(i + 1) % 4]!)
  oval(m, ink, ...heel, .072, .081, 4)
  const tail: V[] = [heel, [3.913, 6.527, 0], [4.508, 6.106, .186], [4.861, 5.557, .282], [4.784, 4.832, .236], [5.075, 4.325, .199]]
  for (let i = 1; i < tail.length; i++) {
    const k = tail[i]!
    tape(m, ink, tail[i - 1]!, k, .104)
    oval(m, ink, ...k, .071, .071, 4)
    if (i % 2 === 0) continue
    m.at(k, 0, () => {
      for (const s of sides) {
        m.tri(ink, [0, 0, 0], [.316 * s, .194, 0], [.316 * s, -.194, 0])
        m.tri(scarlet, [0, 0, .01], [.243 * s, .099, .01], [.243 * s, -.099, .01])
      }
    }, 1, i === 3 ? .21 : .599)
  }
  m.surface = tile.enamel
}
