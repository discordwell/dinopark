import { type Cut, ring, tile, type V } from '../ink.ts'
import { black, bone, brass, end, iron, join, oak, petrol, rail, scarlet, sides, tape, tar, tin } from './a-common.ts'

function mug(m: Cut, x: number, z: number, col: string, hand: number) {
  m.at([x, .312, z], 0, () => {
    m.lathe((_, row) => row ? tar : col, [[0, .078, .078], [.154, .085, .085], [.18, .093, .093]], 5, false)
    m.disc('#492719', 0, .168, 0, .087, .087, 5)
    for (const [a, b, c, d] of [[.071, .144, .146, .133], [.146, .144, .147, .053], [.157, .051, .07, .041]] as const)
      tape(m, col, [hand * a, b, 0], [hand * c, d, 0], .039)
  })
}

const enamel = '#58bab4'
export function kettle(m: Cut, over: boolean) {
  m.box(oak, .042, .146, 0, 1.03, .292, .609)
  m.box('#bf8955', .042, .283, 0, 1.065, .059, .649)
  for (const x of [-.381, .465]) m.panel(end, x, .13, .308, .112, .26)
  m.panel(end, .042, .123, .31, 1, .033)
  mug(m, -.338, .16, bone, -1)
  mug(m, .336, .156, scarlet, 1)

  // Fuel tank, two pot supports and a crown of flame.
  m.lathe(brass, [[.312, .152, .152], [.365, .165, .165], [.399, .097, .097]], 6, false)
  m.disc(black, 0, .401, 0, .1, .1, 6)
  for (const s of sides) rail(m, tar, [s * .145, .351, 0], [s * .16, .533, 0], .042, .093, false)
  if (!over) {
    m.surface = tile.interlock
    m.lathe('#235bff', [[.39, .098, .098], [.509, .161, .161]], 6, false)
    m.surface = tile.lit
    for (let i = 0; i < 6; i++) {
      m.at([0, 0, 0], i * Math.PI / 3, () => m.tri('#56bfff', [-.056, .403, .096], [.056, .403, .096], [0, .503, .155]))
    }
    m.surface = tile.enamel
  }
  m.lathe((_, j) => j === 0 ? tar : enamel,
    [[.503, .182, .182], [.537, .221, .221], [.64, .22, .22], [.72, .137, .137]], 8, false)
  m.lathe(enamel, [[.546, .108, .109, -.161], [.636, .067, .074, -.292], [.765, .065, .063, -.367]], 5, false)
  m.disc(black, -.367, .763, 0, .064, .063, 5)
  for (const s of sides) {
    rail(m, tar, [s * .187, .642, 0], [s * .189, .881, 0], .043, .053, false)
    rail(m, tar, [s * .199, .863, 0], [s * .106, .962, 0], .049, .053, false)
  }
  rail(m, end, [-.129, .955, 0], [.129, .955, 0], .073, .082)
}

export function lid(m: Cut) {
  m.lathe((_, j) => j ? '#90dbcf' : tar, [[-.016, .151, .151], [.017, .16, .16], [.056, .069, .069]], 10)
  m.post(black, 0, .083, 0, .043, .067, .063, 7)
}

const pool = '#5195ab'
export function tap(m: Cut) {
  m.box(iron, -.281, .077, -.036, .289, .154, .289)
  m.post(petrol, -.281, .484, -.036, .077, .913, .077, 6)
  m.post(tin, -.281, .823, -.036, .102, .18, .102, 6)
  m.beam('#819397', [-.3, .858, -.036], [.117, .858, .154], .108)
  m.post(brass, .12, .852, .16, .062, .223, .089, 6)
  rail(m, iron, [.12, .947, .16], [.12, 1.077, .16], .062)
  m.box(scarlet, .12, 1.081, .16, .388, .074, .079)
  for (const s of sides) m.box(scarlet, .12 + .174 * s, 1.095, .16, .089, .118, .101)
  m.disc('#1f435b', .121, .007, .197, .79, .571, 14, .241)
  m.at([.12, 0, .16], 0, () => {
    m.lathe((_, j) => j === 1 ? '#42636b' : tin,
      [[.009, .179, .179], [.06, .195, .195], [.377, .245, .245], [.413, .259, .259]], 10, false)
    m.disc(pool, 0, .413, 0, .256, .256, 10)
    // The bail has dropped against the pail.
    for (const s of sides) {
      tape(m, tar, [.24 * s, .37, .003], [.19 * s, .194, .131], .038)
      tape(m, tar, [.19 * s, .194, .131], [.074 * s, .141, .23], .038)
    }
    m.box(oak, 0, .141, .227, .195, .059, .051)

    // Toy yacht, caught on the rim.
    m.at([.164, .417, .044], .137, () => {
      m.lathe(scarlet, [[-.013, .076, .04], [.049, .134, .062]], 5)
      m.tri(bone, [-.004, .045, 0], [-.098, .045, 0], [-.004, .267, 0])
      m.tri('#ffbe26', [.014, .046, 0], [.122, .046, 0], [.014, .227, 0])
    })
  })
}

export function water(m: Cut) {
  const foam = '#d2fbfc', fall = '#82cadb'
  m.lathe(i => i === 0 ? foam : fall, [[-.328, .049, .048], [-.219, .028, .026], [.01, .043, .043]], 5, false)
  const foot = ring(8, (s, c) => [s * .118, -.326, c * .118])
  const crest = ring(8, (s, c, i) => [s * .084, i % 2 ? -.236 : -.302, c * .084])
  join(m, foam, foot, crest, true)
  for (const [a, w] of [[.255, .42], [-1.48, .493], [2.674, .32]] as const) {
    const path = (a: number, r: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r]
    const stream = (t: number): V[] => [
      path(a + w * t, .183, -.324), path(a + w * t, .27, -.309), path(a + .8 * w * t, .304, -.391),
      path(a + .43 * w * t, .344, -.729),
    ]
    join(m, fall, stream(-.5), stream(.22))
    join(m, foam, stream(.22), stream(.5))
    const [x, , z] = path(a, .344, 0)
    m.disc('#81b8c7', x, -.728, z, .137, .079, 6, .383)
    m.disc('#4b8aaa', x * 1.453, -.729, z * 1.129, .131, .045, 5, .269)
  }
}
