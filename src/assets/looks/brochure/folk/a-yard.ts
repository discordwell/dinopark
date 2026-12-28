import { arc, Cut, gold, ink, loft, PI, tile, type V } from '../ink.ts'
import { black, bone, brass, end, iron, join, oak, oval, scarlet, sides, tape, tar, tin } from '../still/a-common.ts'
import { bicycle, wheel } from '../still/a-bicycle.ts'
import { kettle, lid } from '../still/a-water.ts'

// Take the object out of the roadside still life, in its own coordinates.
export function keep(m: Cut, draw: (c: Cut) => void, paint: (color: string, p: readonly V[]) => string | undefined) {
  const src = new Cut(m.press)
  draw(src)
  src.facets((p, n) => {
    const col = paint('#' + n.toString(16).padStart(6, '0'), p)
    if (col) m.tri(col, ...p)
  })
}

const postal = -1.986, size = 1.17
export const hub: V = [postal, .054 + .363 * size, -.52 * size]
export function spinning(m: Cut) {
  m.at([0, 0, 0], PI / 2, () => wheel(m), size, 0, PI)
}

export function delivery(m: Cut) {
  // The machine at the roadside is standing on its bars. Keep its wheels, mudguard and grips.
  m.at([0, 1.183, 0], 0, () => keep(m, bicycle, (color, p) => {
    if (p.every(([, y]) => y < .03) || p.some(([, , z]) => z > .311)) return
    return color === '#109e98' ? scarlet : color
  }), 1, 0, PI)

  // Wicker basket over the fork. A tied canvas sack astride the carrier.
  m.at([.554, .771, 0], PI / 4, () => {
    m.lathe((_, j) => [end, '#e3a84e', oak][j]!, [[0, .244, .244], [.054, .27, .27],
      [.277, .333, .333], [.323, .348, .348]], 4, false)
    m.disc(end, 0, .211, 0, .312, .312, 4)
  })
  for (const s of sides) {
    m.beam(iron, [-.554, .37, s * .071], [-.78, .771, s * .082], .042)
    tape(m, end, [.393, .806, s * .189], [.369, 1.058, s * .225], .036)
    tape(m, end, [.72, .806, s * .189], [.743, 1.058, s * .225], .036)
  }
  m.box(iron, -.606, .785, 0, .595, .056, .256)
  m.lathe((_, j) => ['#bf9060', bone, bone, end, '#d8a866'][j]!, [
    [.81, .241, .146, -.664], [.869, .293, .194, -.664], [1.081, .259, .185, -.683],
    [1.193, .084, .078, -.752], [1.24, .071, .073, -.749], [1.353, .129, .116, -.682],
  ], 6)
  for (const s of sides) {
    m.panel(scarlet, -.665, .991, s * .177, .195, .072)
    m.panel(bone, -.665, .991, s * .18, .101, .025)
  }
}

// The loan bicycles have step-through frames and whitewalls.
function loan(m: Cut, paint: string) {
  for (const x of [-.537, .527]) m.at([x, .387, 0], 0, () => {
    const edge = (radius: number, depth: number) => Array.from({ length: 10 }, (_, i): V => {
      const [s, c] = arc(i, 10)
      return [s * radius, c * radius, depth]
    })
    const rim = edge(.35, .014)
    join(m, black, edge(.387, -.012), rim, true)
    join(m, bone, rim, edge(.313, .009), true)
    for (let i = 0; i < 3; i++) {
      const [x, y] = arc(i, 6)
      tape(m, tin, [-.341 * x, -.341 * y, 0], [.341 * x, .341 * y, 0], .029)
    }
  })
  const back: V = [-.537, .387, 0], seat: V = [-.262, .916, 0], crank: V = [-.082, .316, 0], crown: V = [.314, 1.02, 0]
  for (const [a, b] of [[back, seat], [back, crank], [seat, crank], [crank, crown], [crown, [.527, .387, 0]]] as [V, V][])
    tape(m, paint, a, b, .086)
  tape(m, paint, [-.184, .695, 0], [.385, .798, 0], .062)
  m.box(end, -.267, .946, 0, .311, .091, .166)
  m.box(iron, .314, 1.074, 0, .092, .103, .604)
  for (const s of sides) m.quad(tar, [.36, 1.102, .255 * s], [.36, 1.102, .343 * s], [.136, 1.102, .343 * s], [.136, 1.102, .255 * s])
}

export function rack(m: Cut, col: string) {
  // Without the paving they stand on: it lay in its own shadow (looked at on the page, 2026-12-28).
  m.shadowShape(c => {
    c.box(ink, 0, .4, -.985, 5.62, .5, .16)
    for (const [x, turn] of [[.481, PI / 2 - .624], [1.763, PI / 2 - .624], [postal, PI / 2]] as const) c.at([x, .054, -.04], turn, () => { c.box(ink, 0, .55, 0, 1.5, .5, .08); c.box(ink, x === postal ? -.6 : .1, .95, 0, .5, .35, .34) })
  })
  m.box('#d5bd8d', 0, .027, -.008, 5.816, .054, 2.572)
  m.box(ink, 0, .106, -.979, 5.61, .212, .214)
  m.box(col, 0, .568, -.989, 5.628, .14, .126)
  for (let i = -2; i <= 2; i++) m.box(col, 1.32 * i, .381, -.979, .134, .765, .151)
  for (const x of [.481, 1.763]) m.at([x, .054, -.081], PI / 2 - .624, () => loan(m, x < 1 ? '#10687c' : '#ffc437'), 1.079)
  m.at([postal, .054, 0], PI / 2, () => delivery(m), size)
}

const fireScale = 1.66
export const steam: V = [0, .72 * fireScale, 0]
export function simmer(m: Cut) {
  m.at([0, 0, 0], 0, () => lid(m), fireScale)
}

function log(m: Cut, color: string, length: number, radius: number) {
  const endGrain = (z: number, r: number) => Array.from({ length: 7 }, (_, i): V => {
    const [s, c] = arc(i, 7)
    return [s * r, c * r, z]
  })
  const a = endGrain(-length / 2, radius), b = endGrain(length / 2, radius)
  join(m, i => i < 2 ? color : end, a, b, true)
  for (const s of sides) {
    oval(m, '#e5a759', 0, 0, s * length / 2, radius, radius, 7)
    if (color === oak) oval(m, '#bc733f', 0, .023, s * (length / 2 + .004), .155, .143, 7)
  }
}

export function hearth(m: Cut, col: string) {
  m.shadowShape(c => {
    c.post(ink, 0, .17, 0, 1.15, .34, 1.1, 9)
    for (const [x, z, w, d] of [[-2.01, .18, .5, 1.9], [2.01, .2, .5, 1.9], [.34, -2, 1.9, .5]] as const) c.box(ink, x, .25, z, w, .5, d)
    for (let i = 0; i < 3; i++) { const [x, z] = arc(i, 3); c.beam(ink, [x * .95, 0, z * .95], [0, 2.3, 0], .1) }
  })
  m.disc('#684033', 0, .013, 0, 1.116, 1.116, 14, .045)
  for (let i = 0; i < 11; i++) m.at([0, 0, 0], i * PI * 2 / 11, () => {
    const h = .293 + .052 * Math.sin(1.98 * i)
    m.lathe(i % 3 ? '#a9977d' : '#d2c4a5', [[0, .381, .294, 0, .931],
      [h * .76, .342, .254, 0, .95], [h, .213, .158, .035, .934]], 5)
  })
  for (const s of sides) {
    m.at([s * 2.014, .225, 0], 0, () => log(m, oak, 2.226, .238))
    m.at([0, .19 + s * .042, .097 * s], s * .817, () => log(m, tar, 1.198, .144))
  }
  m.at([0, .225, -2.013], PI / 2, () => log(m, oak, 2.183, .238))
  // Kindling split lengthways, three below and two above.
  for (let i = 0; i < 5; i++) m.at([-1.471 + (i % 3) * .246 + (i > 2 ? .123 : 0),
    i > 2 ? .282 : .094, 1.841 + .073 * Math.cos(i * 3)], -.188 + .105 * Math.sin(4 * i), () => {
    loft(m, [[-.396, 0, .147, .156], [.382, 0, .146, .151]], (_, j) => j === 1 ? end : i % 3 ? oak : '#dd9143', 3)
  })
  for (const a of [-1.252, 1.252, PI]) {
    const x = 1.326 * Math.sin(a), z = 1.326 * Math.cos(a)
    m.beam(tar, [x, .011, z], [-x * .128, 2.431, -z * .128], .126)
  }
  m.beam(tar, [0, 2.169, 0], [0, 1.582, 0], .071)
  m.post(brass, 0, 2.138, 0, .137, .104, .135, 6)
  m.at([0, 0, 0], 0, () => {
    keep(m, c => kettle(c, true), (color, p) => p.every(([, y]) => y >= .495) ? color : undefined)
    m.disc(tar, 0, .504, 0, .182, .182, 8)
  }, fireScale)
  m.lathe((i, j) => j === 0 ? '#ef3d1b' : i % 2 ? col : gold, [[.222, .391, .391],
    [.468, .437, .374], [.751, .113, .117, .069, -.03]], 7)
  m.surface = tile.lit
  for (let i = 0; i < 8; i++) m.at([0, 0, 0], PI * i / 4, () => {
    m.tri(gold, [-.173, .266, .37], [.112, .266, .415], [.094, .687 + .17 * Math.sin(i), .412])
  })
  m.surface = tile.enamel
}
