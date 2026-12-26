import { WILD_PLACES } from '../../../../core/data/wild.ts'
import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { chalk, edge, gold, held, iron, join, navy, type Rand, red, sides, sky, stone, tape, tar, tin } from './a-common.ts'

function lantern(m: Cut) {
  // The lantern is cantilevered from the ridge pole. Nothing below
  // the hook in the walkable space beside the tent.
  m.surface = tile.wicket
  m.beam(sky, [-1.695, .045, 0], [-1.718, 2.961, 0], .101)
  m.beam(sky, [-1.661, 2.961, 0], [-2.614, 2.894, 0], .088)
  m.beam(sky, [-1.699, 2.412, 0], [-2.196, 2.925, 0], .077)
  m.at([...WILD_PLACES.camp.lamp!.at], 0, () => {
    m.post(sky, 0, .292, 0, .052, .292, .049, 5)
    m.post(sky, 0, .173, 0, .225, .124, .097, 8)
    m.surface = held
    for (const s of sides) m.beam(iron, [s * .181, -.131, 0], [s * .182, .156, 0], .053)
    m.post(red, 0, -.207, 0, .191, .142, .161, 8)
    m.surface = tile.interlock
    m.lathe('#ffce68', [[-.144, .105, .105], [-.048, .148, .148], [.124, .108, .108]], 8, false)
  })
}

export function camp(m: Cut, r: Rand) {
  const canvas = '#e1a548', fly = '#ab692e', trim = '#70472b'
  const ridge: V[] = [[-1.664, 2.145, 0], [-1.176, 1.94, .054], [-.526, 1.669, .144], [.276, 1.436, .113],
    [.766, 1.294, -.131], [1.146, 1.097, -.31], [1.699, 1.188, -.468]]
  for (const s of sides) {
    const foot: V[] = ridge.map(([x], i) => [x, -.065, s * (1.068 + .136 * (i % 2))])
    const fold: V[] = ridge.map(([x, y, z], i) => [x, y * (.29 + r() * .181), z * .17 + s * (1.032 + .086 * (i % 2))])
    const seam: V[] = ridge.map(([x, y, z]) => [x, y - .084, z + s * .109])
    const skirt: V[] = foot.map(([x, , z]) => [x, .157 + r() * .141, z])
    m.surface = held
    join(m, trim, foot, skirt)
    join(m, (i) => i % 3 ? fly : '#975029', skirt, fold)
    join(m, (i) => i % 2 ? canvas : '#c68631', fold, seam)
    m.surface = tile.wicket
    join(m, sky, seam, ridge)
    m.surface = held
    for (const i of [0, 6]) {
      const [x, y, z] = ridge[i]!, centre: V = [x, -.025, z]
      m.quad(s > 0 ? canvas : fly, centre, foot[i]!, fold[i]!, ridge[i]!)
      m.tri('#ad6723', ridge[i]!, seam[i]!, fold[i]!)
      m.at([x + .022 * Math.sign(x), 0, z], PI / 2 * Math.sign(x), () => {
        if (s > 0) m.panel(trim, 0, y / 2, 0, .181, y)
        for (let k = 0; k < 4; k++) {
          const v = .179 + k * .195 * y
          tape(m, chalk, [-.139 * s, v, .02], [.139 * s, v + .149 * y, .02], .053)
        }
      })
    }
    // Two webbing straps reach over the folds to their pegs.
    for (const i of [1, 4]) {
      const strap = [ridge[i]!, seam[i]!, fold[i]!, foot[i]!].map(([x, y, z]): V => [x - .051, y + .028, z + .035 * s])
      join(m, trim, strap, strap.map(([x, y, z]) => [x + .103, y, z]))
      m.box(tar, foot[i]![0], .1, s * 1.173, .094, .255, .118)
    }
  }
  for (const s of sides) {
    m.beam(trim, [-1.715, 2.144, 0], [-1.774, .084, 1.187 * s], .069)
    m.beam(iron, [1.707, 1.229, -.462], [1.781, .063, 1.155 * s], .058)
  }
  m.beam(iron, [1.709, 0, .019], [1.731, 1.601, -.634], .089)
  // Folding trestle. The field map is still pinned by its case.
  m.box('#906044', 2.854, .733, .612, 1.179, .127, .663)
  for (const s of sides) for (const t of sides) m.beam(iron, [2.852 + .481 * t, 0, .61 + .247 * s], [2.852 - .373 * t, .737, .61 + .247 * s], .079)
  m.at([2.97, .803, .58], -.17, () => m.box(chalk, 0, 0, 0, .673, .019, .506))
  m.box(navy, 2.593, .918, .598, .468, .232, .411)
  m.box(gold, 2.591, .949, .598, .478, .061, .421)
  lantern(m)
}

function pipe(m: Cut, r: Rand, n: number, len: number, inner: number, outer: number) {
  const face = '#b5b2a4', wet = '#676e64', moss = '#737342'
  const loop = (z: number, rad: number): V[] => Array.from({ length: n }, (_, i) => {
    const [s, c] = arc(i, n)
    return [s * rad, c * rad, z]
  })
  const collar = len < .4 ? .074 : .151
  const a = loop(-len, outer), b = loop(len - .238, outer), socket = loop(len - .229, outer + collar)
  const lip = loop(len, outer + collar), p = loop(-len, inner), q = loop(len, inner)
  m.surface = stone
  join(m, '#505954', p, q, true)
  join(m, face, p, a, true)
  join(m, face, lip, q, true)
  join(m, wet, b, socket, true)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, high = i === 0 || j === 0
    m.surface = high ? tile.wicket : stone
    const col = high ? edge : i >= n * .33 && i < n * .67 ? wet : r() < .5 ? '#95968a' : '#a3a69f'
    m.quad(col, a[i]!, a[j]!, b[j]!, b[i]!)
    m.quad(high ? sky : face, socket[i]!, socket[j]!, lip[j]!, lip[i]!)
    if ((i !== 2 && j !== n - 2) || r() < .27) continue
    const [x, y, z] = b[i]!
    const width = .046 + .341 * r()
    m.tri(moss, [x * 1.01, y, z], [x * 1.01, y, -len * r()], [x * 1.014 + width * (b[j]![0] - x), y + width * (b[j]![1] - y), z - .074])
  }
}

export function rings(m: Cut, r: Rand) {
  for (const i of [-1, 0, 1]) {
    m.at([i * 1.79, 1.204 - i * .037, 0], PI / 2, () => pipe(m, r, 12, .889, 1.091, 1.327))
    m.surface = stone
    for (const s of sides) {
      const x = 1.79 * i + .591
      m.tri('#42493f', [x, 1.386, s * 1.302], [x + .115, 1.456, s * 1.359], [x - .057, .692, s * 1.305])
    }
  }
  m.at([1.567, .976, 1.94], -.049, () => pipe(m, r, 12, .191, .716, 1.035), 1, 0, .139)
}

function foot(m: Cut) {
  m.surface = held
  m.box('#797768', -5.293, .389, 0, .532, .961, 2.75)
  m.at([-5.302, 0, 0], PI / 2, () => {
    for (const s of sides) {
      const top = s > 0 ? 3.136 : 2.461
      m.surface = tile.wicket
      m.beam(sky, [s * 1.168, .817, 0], [s * .932, top, 0], .186)
      m.beam(sky, [s * .932, top, 0], [s * 1.266, top + .429, .221], .147)
      m.beam(sky, [s * .953, 2.356, 0], [s * .195, 2.478, -.017], .119)
      m.surface = held
      m.beam(iron, [s * 1.177, .86, 0], [-s * .951, 2.403, 0], .165)
      m.box(tin, s * 1.117, .976, 0, .397, .284, .426)
    }
  })
}

function beacon(m: Cut) {
  const end: V = [...WILD_PLACES.mast.lamp!.at]
  m.surface = tile.wicket
  for (const s of sides) {
    m.beam(sky, [3.287, .142, s * .423], end, .129)
    m.beam(sky, [3.31, 1.729, s * .492], end, .139)
    m.beam(sky, [4.598, 2.676, s * .217], [4.545, 1.852, -s * .201], .105)
    m.beam(sky, [4.589, 1.956, s * .203], [5.071, 3.012, s * .125], .089)
  }
  m.beam(sky, [4.662, 2.743, 0], [5.443, 2.081, 0], .092)
  m.post(sky, 5.7, 3.289, 0, .219, .174, .179, 6)
  m.surface = tile.interlock
  m.post('#ff4825', ...end, .151, .282, .122, 8)
}

export function mast(m: Cut, r: Rand) {
  foot(m)
  const fabric = '#917145'
  for (const s of sides) {
    m.surface = held
    const low = (i: number): V => [-5.133 + 1.08 * i, .112, s * .503]
    const high = (i: number): V => [-5.133 + 1.08 * i, 1.181, s * .462]
    m.beam(iron, low(0), low(8), .16)
    m.surface = tile.wicket
    m.beam(sky, high(0), high(8), .13)
    m.surface = held
    for (let i = 0; i < 8; i++) {
      const [u, v] = i % 2 ? [high(i), low(i + 1)] : [low(i), high(i + 1)]
      tape(m, tin, u, v, .113)
      if (i % 2 === 0) {
        tape(m, iron, high(i), low(i), .122)
        const [x, y, z] = high(i)
        m.box(i % 4 ? chalk : red, x, y, z, .343, .207, .222)
      }
    }
    // A faded cover pulled tight over the upper chord, torn at both ends.
    const edge: V[] = Array.from({ length: 9 }, (_, i) => [-3.142 + i * .541, 1.269 + r() * .192, s * (.537 + r() * .056)])
    const hem: V[] = edge.map(([x, , z], i) => [x + .264 * r(), i % 2 ? -.087 : .218 * r(), z + s * .055])
    join(m, (i) => i % 2 ? fabric : '#bf9a61', edge, hem)
    join(m, fabric, edge, edge.map(([x], i) => [x, 1.386 + .124 * (i % 2), 0]))
    join(m, '#533b27', hem, hem.map(([x, y, z]) => [x, y + .177, z + s * .031]))
    for (const i of [1, 6]) {
      const [x, y, z] = edge[i]!, [u, v, w] = hem[i]!
      tape(m, tar, [x, y, z + s * .06], [u, v, w + s * .051], .104)
    }
    for (const i of [0, 6]) {
      const [x, y, z] = low(i)
      m.panel(navy, x + 1.08, .626, z * .654, 2.148, 1.143)
      m.beam(iron, [x, y, z], [x + 2.16, y, -z], .083)
    }
  }
  // The microwave dish has come down on its rim.
  m.at([3.75, .948, -.079], -.274, () => {
    const hoop = (w: number, z: number) => Array.from({ length: 12 }, (_, i): V => {
      const [s, c] = arc(i, 12)
      return [w * s, w * c, z]
    })
    const rim = hoop(1.029, .576)
    join(m, (i) => i % 3 ? chalk : '#d7caa6', rim, hoop(.372, -.031), true)
    join(m, iron, rim, hoop(1.029, .447), true)
    m.box(tar, 0, 0, -.091, .67, .706, .284)
    for (const i of [1, 5, 9]) m.beam(iron, rim[i]!, [0, 0, .955], .072)
    m.box(navy, 0, 0, .923, .239, .213, .341)
  }, 1, 0, .218)
  beacon(m)
}
