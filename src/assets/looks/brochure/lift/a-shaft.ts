import { CABLE } from '../../../../core/data/ownNight.ts'
import { PI, tile, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { HOUSE, type HouseAt } from './seam.ts'

const black = '#121d21', basalt = '#46525a', copper = '#b06b3d', green = '#397477', zinc = '#889b9a'
const sides = [-1, 1]
const H = HOUSE.half, top = HOUSE.walls, mouth = 1.75
// The same darkening in the mist as the park's houses.
const iron = tile.enamel + .4

/** A mitred course, from one arris to the next, on the side facing +Z. */
function course(m: Cut, col: string, a: number, y: number, b: number, h: number) {
  m.quad(col, [-a, y, a], [a, y, a], [b, h, b], [-b, h, b])
}

function cage(m: Cut, side: number) {
  m.surface = iron
  m.box(black, H - .098, 1.5, H - .098, .182, 3, .182)
  // Folded bars. The broad ones break up the run at the knees.
  for (let i = -7; i <= 7; i++) {
    const u = i * .307, r = i % 3 ? .033 : .063
    const bent = i === 4 - side * 2
    const p = (x: number, y: number, z: number): V => [u + x - (bent && y < 1 ? .116 : 0), y, H + z]
    for (const s of sides) {
      m.quad(s > 0 ? K.iron : black, p(0, .16, -.006), p(r * s, .16, -.061), p(r * s, 2.99, -.061), p(0, 2.99, -.006))
    }
    m.quad(bent ? K.rust : i % 3 ? K.iron : basalt, p(-r, .16, -.061), p(r, .16, -.061), p(r, 2.99, -.061), p(-r, 2.99, -.061))
    if (i % 3 === 0) m.tri(i === -3 ? copper : zinc, p(-r, 2.853, -.064), p(-.012, 2.853, -.064), p(-r, 1.54 + .72 * Math.cos(i + side), -.064))
  }
  m.box(K.iron, 0, .147, H - .076, 4.78, .274, .15)
  m.box(black, 0, 1.094, H - .099, 4.8, .102, .088)
  for (const s of sides) m.beam(black, [s * 2.433, 1.53, 2.433], [s * 1.053, 2.951, 2.433], .146, .097)
  course(m, black, H, top - .261, H, top - .012)
  course(m, K.iron, H, top - .261, 2.2, top - .137)
  course(m, K.soot, 2.2, top - .137, 2.2, top - .012)
  m.surface = tile.lip
  course(m, basalt, 2.2, top - .012, H, top - .012)
  course(m, green, 2.203, top - .006, 2.25, top - .006)
  for (const u of [-1.7, .7]) m.quad(black, [u, top, 2.2], [u + .054, top, 2.2], [u + .054, top, H], [u, top, H])
}

function kerb(m: Cut) {
  m.surface = tile.enamel
  course(m, black, 2.49, .056, 2.08, .056)
  course(m, basalt, 2.08, .056, 2.08, .34)
  m.wash('#233338', '#010304', [-mouth, .39, mouth], [mouth, .39, mouth], [mouth, -.3, mouth], [-mouth, -.3, mouth])
  m.surface = tile.lip
  course(m, zinc, 2.08, .34, 2.016, .39)
  course(m, green, 2.016, .39, 1.81, .39)
  course(m, K.iron, 1.81, .39, mouth, .39)
  for (let i = -3; i <= 3; i++) {
    const u = i * .514
    m.quad(i === 0 ? copper : K.ochre, [u - .137, .396, 2.015], [u + .126, .396, 2.015], [u + .021, .396, 1.817], [u - .242, .396, 1.817])
    if (i === 1 || i === -2) m.tri(green, [u - .194, .399, 1.817], [u + .018, .399, 1.817], [u - .1, .399, 1.956])
  }
}

// The last bullwheel. The groove, like the station's, runs at the full gauge.
function wheel(m: Cut, { wheel: [x, z], floor, cable, inks }: HouseAt) {
  const r = CABLE.gaugeM
  m.surface = iron
  m.at([x, 0, z], Math.atan2(x, z), () => {
    m.lathe((i, j) => j === 1 ? i % 3 ? K.iron : black : basalt,
      [[0, HOUSE.pole, HOUSE.pole], [.84, .34, .34], [floor, .269, .269], [cable - .18, .251, .251]], 8, false)
    m.post(inks.towers, 0, floor, 0, .306, .208, .304, 8)
    m.post(K.iron, 0, cable, 0, .493, .77, .405, 8)
    m.post(copper, 0, cable + .501, 0, .29, .269, .245, 6)
    const bore = r - .378
    m.lathe((i, j) => [i % 4 ? black : inks.towers, K.iron, black, basalt, K.iron, K.soot][j]!,
      [[cable - .238, bore, bore], [cable - .18, r, r], [cable - .046, r, r],
        [cable + .046, r - .059, r - .059], [cable + .173, r, r], [cable + .238, bore, bore], [cable - .238, bore, bore]], 20, false)
    for (let i = 0; i < 8; i++) m.at([0, cable, 0], PI * i / 4, () => {
      const a = .19, b = .102
      for (const s of sides) {
        m.quad(black, [s * a, -.163, .32], [s * a, .163, .32], [s * b, .116, 2], [s * b, -.116, 2])
        m.quad(basalt, [-a, s * .163, .32], [a, s * .163, .32], [b, s * .116, 2], [-b, s * .116, 2])
      }
    })
    m.box(black, 0, cable - .48, 0, 2.817, .217, .341)
    for (const s of sides) m.beam(K.iron, [s * .126, floor + .266, 0], [s * 1.33, cable - .491, 0], .153)
  })
}

function beacon(m: Cut) {
  const { x, y, z } = HOUSE.lamp
  m.surface = iron
  m.box(black, 1.866, top + .302, H - .115, .101, .93, .101)
  m.beam(K.iron, [1.866, top + .737, H - .115], [x, y + .253, z], .067)
  m.at([x, y, z], 0, () => {
    m.lathe((_, j) => j ? green : black, [[.162, .248, .248], [.196, .249, .249], [.277, .065, .065]], 8)
    m.post(black, 0, -.186, 0, .133, .062, .168, 8)
    for (let i = 0; i < 4; i++) m.at([0, 0, 0], PI * i / 2, () =>
      m.quad(K.iron, [-.017, -.17, .158], [.017, -.17, .158], [.014, .172, .184], [-.014, .172, .184]))
    m.surface = tile.lit
    m.lathe((_, j) => j ? K.glow : K.amber, [[-.164, .114, .114], [-.067, .161, .161], [.17, .135, .135]], 8, false)
  })
}

export function house(m: Cut, at: HouseAt) {
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    cage(m, i)
    kerb(m)
  })
  // Black insert. Even from directly over it the lamp cannot wash out the drop.
  m.surface = tile.interlock
  m.quad('#010203', [-mouth, -.3, -mouth], [mouth, -.3, -mouth], [mouth, -.3, mouth], [-mouth, -.3, mouth])
  wheel(m, at)
  beacon(m)
  m.surface = tile.enamel
}

const stone = ['#425661', '#526570', '#53696d', '#354955', '#4d6470', '#385256']

// Long, roughly pitched blocks with the beds left open to the mortar.
function courses(m: Cut, side: number, long: number) {
  m.panel(black, 0, -long / 2, -mouth, 3.5, long)
  const h = long / 7
  m.surface = tile.lip
  for (let i = 0; i < 7; i++) {
    const seam = .69 * Math.cos(2.47 * i + side), y = -i * h
    if (side % 2 && i % 2 === 0) {
      m.wash('#607881', '#273b42', [-1.74, y - .027 * h, -1.736], [1.74, y - .018 * h, -1.739],
        [1.74, y - .983 * h, -1.729], [-1.74, y - .937 * h, -1.729])
      continue
    }
    for (const s of sides) {
      const a = seam + .018 * s, b = s * 1.738, k = 7 * i + side + s + 1
      const p: V = [a, y - .023 * h, -1.74], q: V = [b, y - .01 * h, -1.737]
      const u: V = [a + .121 * Math.sin(k - s), y - .98 * h, -1.723], v: V = [b, y - .96 * h, -1.738]
      if (k % 3) {
        m.tri(stone[k % 6]!, p, q, u)
        m.tri(stone[(k + 1) % 6]!, u, v, q)
      } else m.wash(stone[(k + 1) % 6]!, '#273c41', p, q, v, u)
    }
    const x = 1.27 * Math.sin(1.83 * i + side + .41)
    m.tri(i % 3 ? '#89acb8' : K.water, [x, y - .033 * h, -1.718], [x + .041, y - .031 * h, -1.718], [x + .023, y - .747 * h, -1.718])
  }
  m.surface = tile.enamel
}

function guide(m: Cut, long: number) {
  m.panel(K.soot, 0, -long / 2, -1.711, .28, long)
  for (const s of sides) m.quad(s > 0 ? K.iron : K.rust,
    [.091 * s, 0, -1.75], [.046 * s, 0, -1.573], [.046 * s, -long, -1.573], [.091 * s, -long, -1.75])
  m.panel(zinc, 0, -long / 2, -1.573, .092, long)
  m.panel(K.bright, .02, -long / 2, -1.569, .02, long)
  for (const f of [.087, .381, .617, .886]) m.panel(copper, 0, -long * f, -1.667, .37, .019 * long)
}

function rungs(m: Cut, long: number) {
  const d = .009 * long
  for (let i = 0; i < 7; i++) {
    const y = -long * (.082 + i * .138)
    const drop = i === 4 ? 3 * d : 0
    m.quad(i === 1 ? K.ochre : copper, [-1, y, -1.665], [-.41, y - drop, -1.665], [-.41, y - drop - d, -1.59], [-1, y - d, -1.59])
    for (const x of [-1, -.41]) {
      const a = y - (x === -1 ? 0 : drop)
      m.quad(K.rust, [x, a - d, -1.59], [x + .044, a, -1.665], [x + .044, a, -1.75], [x, a - d, -1.75])
    }
    m.tri('#6b4431', [-1.07, y, -1.714], [-.953, y, -1.714], [-1.01, y - (6 + 5 * Math.sin(i)) * d, -1.714])
  }
}

function fault(m: Cut, long: number) {
  const path = [.96, .81, .88, .46, .58, .16, .37, .29, .51]
  const p = (i: number, dx: number, z: number): V => [path[i]! + dx, -long * (.019 + i * .111), z]
  for (let i = 0; i < path.length - 1; i++) {
    const w = .064 + .033 * Math.sin(i * 2)
    m.quad('#09191e', p(i, 0, -1.699), p(i, w, -1.699), p(i + 1, .074, -1.699), p(i + 1, 0, -1.699))
    m.tri(i % 3 ? '#76a9ba' : K.bright, p(i, 0, -1.695), p(i, .034, -1.695), p(i + 1, .008, -1.695))
    if (i === 2 || i === 5) {
      const x = path[i]!, y = -long * (.019 + i * .111)
      m.wash('#1c3539', '#334e59', [x - .056, y, -1.707], [x + .081, y, -1.707],
        [x + .035, y - .23 * long, -1.707], [x - .012, y - .235 * long, -1.707])
    }
  }
  m.tri(black, p(3, .064, -1.7), p(3, -.032, -1.7), [-.18, -.253 * long, -1.7])
}

// The old feed hangs slack between its clips.
function wire(m: Cut, long: number) {
  for (let i = 0; i < 6; i++) {
    const x = .79 + (i % 2) * .113, u = 1.693 - x
    const y = -i * long / 6, v = -(i + 1) * long / 6
    m.quad(black, [x, y, -1.674], [x + .072, y, -1.674], [u + .072, v, -1.674], [u, v, -1.674])
    if (i > 0) m.panel(K.steel, x + .036, y, -1.658, .185, long * .014)
  }
}

export function well(m: Cut, long: number) {
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    courses(m, i, long)
    if (i % 2) guide(m, long)
    else if (i === 0) {
      rungs(m, long)
      fault(m, long)
    } else wire(m, long)
  })
}
