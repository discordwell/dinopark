import { arc, type Cut, tile, type V } from '../ink.ts'
import { ash, brass, chalk, cord, dark, iron, join, oak, oval, salt, sides, tape, tar, wrap, zinc } from './a-common.ts'

export function hives(m: Cut) {
  for (const x of [-1.238, 1.238]) for (const z of sides)
    m.beam(tar, [x * 1.065, -.121, z * .227], [x, .354, z * .167], .116)
  m.box(oak, 0, .356, 0, 3.137, .104, .497)
  for (const [i, x] of [-1.164, -.388, .388, 1.164].entries()) {
    const y = [.938, .953, .844, .951][i]!, paint = [chalk, '#91c5bc', '#ecd492', salt][i]!
    wrap(m, paint, x, (y + .408) / 2, 0, .562, y - .408, .507)
    m.box(zinc, x, y + .036, 0, .661, .085, .585)
    m.tri('#fffcde', [x - .326, y + .074, .295], [x + .324, y + .074, .295], [x - .308, y + .032, .295])
    m.box(i === 1 ? '#377784' : ash, x, .437, .238, .505, .046, .14)
    m.panel(dark, x, .496, .257, .386, .066)
    for (const s of sides) {
      m.panel(tar, x, .656, s * .256, .557, .025)
      m.panel(iron, x, y - .105, s * .256, .189, .044)
    }
    if (i === 2) {
      // The split super has a webbing strap cinched round it.
      m.box('#3b797a', x + .153, .682, 0, .071, .555, .594)
      m.panel(brass, x + .154, .627, .3, .107, .102)
      m.panel(tar, x + .155, .63, .304, .071, .039)
    }
    const u = x + [-.088, .072, -.015, .044][i]!
    m.lathe(i % 2 ? '#6a685b' : '#93806b', [[y + .074, .171 + .015 * i, .123, u], [y + .194 - .014 * (i % 3), .103, .071, u - .038 * (i - 1)]], 5)
  }
}

export function trough(m: Cut) {
  const stone = (x: number, z: number, y: number): V[] => [
    [-x + .112, y, z], [x - .084, y, z], [x, y, z - .125], [x, y, -z + .091],
    [x - .097, y, -z], [-x + .143, y, -z], [-x, y, -z + .135], [-x, y, z - .074],
  ]
  const foot = stone(.87, .29, -.111), belly = stone(.954, .339, .493)
  const rim = stone(.976, .36, .576), top = stone(.956, .352, .623), inside = stone(.89, .318, .623)
  // The long edges have worn down to the water. The ends still stand proud.
  for (const i of [2, 3, 6, 7]) {
    top[i]![1] = .651
    inside[i]![1] = .654
  }
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    m.wash('#514b39', i % 2 ? '#918872' : '#afa690', foot[i]!, foot[j]!, belly[j]!, belly[i]!)
  }
  join(m, '#615d50', belly, rim, true)
  join(m, '#464840', rim, top, true)
  join(m, i => i === 2 || i === 6 ? '#918b78' : '#343c36', top, inside, true)
  // Full to the lip. The still water takes the low sky, even at a grazing look.
  m.surface = tile.lip
  const water = stone(.884, .309, .633)
  join(m, i => i === 2 || i === 6 ? '#406169' : '#b5ecff', inside, water, true)
  for (let i = 1; i < 7; i++) m.tri('#e3ffff', water[0]!, water[i]!, water[i + 1]!)
  // A broken reflection of the pipe in the pale surface.
  m.surface = tile.brook
  m.quad('#326675', [.523, .638, -.296], [.611, .638, -.146], [.722, .638, -.149], [.761, .638, -.296])
  m.tri('#386679', [.608, .638, .124], [.741, .638, .29], [.532, .638, .289])
  m.disc('#4f97a7', .645, .639, 0, .213, .227, 11, .12)
  m.surface = tile.lip
  // The far blue bank and two long, unbroken strips of cloud.
  m.quad('#68acbe', [-.75, .636, -.307], [.462, .636, -.307], [.238, .636, -.264], [-.81, .636, -.175])
  m.tri('#9ad9df', [-.847, .636, .126], [.436, .636, .143], [-.604, .636, .226])
  m.tri('#ffffff', [-.713, .638, -.219], [.303, .638, -.225], [-.47, .638, -.168])
  m.tri('#fff2c2', [-.766, .638, .148], [.294, .638, .134], [-.576, .638, .201])
  m.surface = tile.enamel
  for (const s of sides) {
    // Lead cramps set in the stone on both cheeks of the split.
    m.tri(tar, [.32, .485, s * .343], [.375, .475, s * .343], [.205, .042, s * .31])
    for (const y of [.218, .39]) {
      const x = .275 + (y - .218) * .322, z = s * (.306 + .085 * y)
      tape(m, iron, [x - .096, y, z], [x + .096, y, z], .044)
      for (const k of sides) m.panel(zinc, x + k * .09, y, z * 1.014, .043, .056)
    }
  }
  // A chip in the front edge has been running for years.
  m.surface = tile.lip
  m.quad('#b3eafa', [-.574, .638, .28], [-.382, .638, .28], [-.4, .631, .361], [-.604, .63, .361])
  m.wash('#cdedf1', '#51777a', [-.604, .63, .361], [-.4, .631, .361], [-.418, .474, .362], [-.561, .508, .371])
  m.surface = tile.enamel
  m.wash('#557879', '#555443', [-.561, .508, .371], [-.418, .474, .362], [-.475, .012, .309], [-.563, .014, .312])
  m.tri('#f3ffff', [-.534, .597, .37], [-.457, .597, .369], [-.504, .243, .349])
  // Galvanised downpipe and the rings where the stream strikes.
  m.lathe(iron, [[.429, .074, .074, 1.2], [.847, .076, .076, 1.2]], 7, false)
  m.box(iron, 1.2, .18, 0, .157, .555, .155)
  m.lathe(zinc, [[.422, .083, .083, 1.2], [.544, .083, .083, 1.2]], 7, false)
  const pipe: V[] = [[1.2, .806, 0], [1.131, .888, 0], [.759, .888, 0], [.645, .838, 0], [.645, .779, 0]]
  for (let i = 1; i < pipe.length; i++) m.beam(i === 2 ? iron : zinc, pipe[i - 1]!, pipe[i]!, .124)
  for (const i of [1, 2]) m.post(zinc, pipe[i]![0], .891, 0, .077, .104, .077, 6)
  m.post(iron, .645, .803, 0, .085, .074, .084, 6)
  m.surface = tile.lip
  for (let j = 0; j < 6; j++) {
    const [s, c] = arc(j, 6)
    m.tri('#f8ffff', [.645 + .065 * s, .627, .064 * c], [.645 + .108 * s, .701 + .017 * (j % 3), .106 * c], [.677 + .067 * s, .628, .08 * c])
  }
  m.lathe('#ddfaff', [[.611, .056, .056, .645], [.795, .034, .034, .645]], 5, false)
  m.disc('#f5fffd', .645, .642, 0, .113, .106, 8, .24)
  const ripple = (j: number, r: number): V => {
    const [s, c] = arc(j, 12)
    return [.645 + s * r, .643, c * r]
  }
  for (let i = 0; i < 11; i++)
    m.quad('#ebffff', ripple(i, .151), ripple(i + .89, .151), ripple(i + .89, .176), ripple(i, .176))
  for (let i = 7; i < 11; i++)
    m.quad('#70b9c6', ripple(i, .251), ripple(i + 1, .251), ripple(i + 1, .267), ripple(i, .267))
  m.surface = tile.enamel
}

type Station = [x: number, breadth: number, sheer: number, keel: number]
const skiffLines: Station[] = [
  [-1.69, .409, .379, .833], [-1.22, .497, .441, .922], [-.37, .55, .49, .981],
  [.533, .509, .472, .976], [1.12, .363, .423, .971], [1.589, .177, .31, .883], [1.855, .015, .188, .571],
]

export function skiff(m: Cut) {
  const blue = '#227d83', navy = '#244954'
  for (const [x, h] of [[-1.22, .441], [1.12, .423]] as const) {
    for (const s of sides) m.beam(oak, [x + .061, -.081, s * .552], [x, h - .054, s * .286], .114)
    m.box(ash, x, h - .054, 0, .143, .11, 1.115)
  }
  for (const s of sides) {
    const section = ([x, w, y, k]: Station): V[] => {
      const stem = Math.max(x - 1.12, 0)
      return [[x, y, s * w], [x, y + .076, s * w], [x - stem * .044, y + .171, s * w * .953],
        [x - stem * .103, k - .174, s * w * .867], [x - stem * .167, k - .068, s * w * .622],
        [x - stem * .217, k, s * .046], [x - stem * .219, k + .069, s * .046], [x - stem * .219, k + .069, 0]]
    }
    let a = section(skiffLines[0]!)
    const colors = [navy, blue, chalk, '#93c2b5', blue, oak, ash]
    for (const f of skiffLines.slice(1)) {
      const b = section(f)
      join(m, i => colors[i]!, a, b)
      a = b
    }
  }
  // Transom, rudder fittings and the stem.
  const [x, w, y, h] = skiffLines[0]!
  m.quad(blue, [x, y, w], [x, y, -w], [x, h - .068, -.622 * w], [x, h - .068, .622 * w])
  for (const s of sides) {
    m.quad(blue, [x, y, w * s], [x, y + .076, w * s], [x, y + .171, .953 * w * s], [x, h - .174, .867 * w * s])
    m.tri(blue, [x, y, w * s], [x, h - .174, .867 * w * s], [x, h - .068, .622 * w * s])
    m.quad(navy, [x, h - .068, .622 * w * s], [x, h, .046 * s], [x, h, 0], [x, h - .068, 0])
  }
  m.quad(oak, [x, h, -.046], [x, h, .046], [x, h + .069, .046], [x, h + .069, -.046])
  for (const u of [.499, .767]) m.box(iron, x - .026, u, 0, .095, .067, .175)
  m.beam(ash, [1.88, .199, 0], [1.688, .641, 0], .091)
  const painter: V[] = [[1.686, .415, .109], [1.551, .118, .183], [1.401, .082, .214], [1.305, .187, .258], [1.344, .41, .277]]
  m.box(iron, 1.352, .402, .272, .131, .096, .096)
  // A pair of rowlocks left in the sockets, facing the earth.
  for (const s of sides) {
    const z = .532 * s
    m.box(iron, -.149, .495, z, .206, .084, .095)
    m.beam(zinc, [-.149, .482, z], [-.149, .349, z], .048)
    for (const k of sides) {
      tape(m, zinc, [-.149, .365, z], [-.149 + .092 * k, .323, z], .047)
      tape(m, zinc, [-.149 + .083 * k, .335, z], [-.149 + .086 * k, .239, z], .043)
    }
  }
  cord(m, chalk, painter, .053)
}

export function bench(m: Cut) {
  const green = '#306260'
  for (const s of sides) {
    const x = s * .66
    m.beam(green, [x, -.101, -.146], [x, .941, -.229], .094)
    m.beam(green, [x, -.071, .217], [x, .609, .168], .091)
    m.box(iron, x, .371, 0, .113, .107, .489)
    m.beam(green, [x, .587, .17], [x, .724, .089], .084)
    m.beam(green, [x, .712, .101], [x, .687, -.215], .092)
    m.quad(zinc, [x - .042, .764, .094], [x + .042, .764, .094], [x + .042, .75, -.088], [x - .042, .75, -.088])
  }
  for (const s of sides) {
    wrap(m, iron, .66 * s, .059, .204, .132, .121, .122)
    m.panel(salt, .66 * s, .365, .248, .088, .047)
  }
  for (const z of [-.11, .041, .192]) m.box(ash, 0, .445, z, 1.639, .059, .133)
  for (const y of [.649, .863]) {
    const z = -.119 - (y - .649) * .1
    m.box(y > .8 ? '#dfb67f' : oak, 0, y, z, 1.641, .161, .066)
    for (const s of sides) oval(m, tar, s * .664, y, z + .036, .028)
  }
  m.tri(chalk, [-.55, .933, -.101], [.589, .936, -.101], [.278, .878, -.101])
  m.tri('#785134', [.179, .839, -.101], [.711, .804, -.101], [.286, .813, -.101])
  // A vacuum flask, the cup unscrewed.
  m.at([-.391, .476, .061], .24, () => {
    m.lathe((_, i) => [iron, '#d24d27', zinc, chalk][i]!,
      [[0, .079, .079], [.061, .079, .079], [.289, .079, .079], [.349, .05, .05], [.414, .044, .044]], 6)
    cord(m, tar, [[.064, .107, 0], [.134, .107, 0], [.134, .257, 0], [.064, .257, 0]], .043)
    m.post(zinc, .315, .058, .095, .064, .116, .08, 7)
    m.disc(tar, .315, .118, .095, .063, .063, 7)
  })
}
