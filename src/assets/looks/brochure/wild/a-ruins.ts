import { type Cut, tile, type V } from '../ink.ts'
import { black, cap, edge, join, type Rand, sides, sky, stone } from './a-common.ts'

const wood = '#67503a', bark = '#483326', moss = '#667036', heart = '#31261f', split = '#bb8950'

function bough(m: Cut, s: number, r: Rand) {
  const rings: V[][] = []
  const knots: [number, number, number, number, number][] = s > 0
    ? [[1.061, 3.114, -.067, .64, .74], [1.961, 3.616, .214, .94, .461], [2.587, 4.367, .257, .408, .336], [2.833, 5.483, .376, .199, .188]]
    : [[1.024, 2.861, -.114, 1.174, .639], [2.419, 3.179, -.44, 1.263, .488], [3.027, 3.756, -.591, .592, .273], [3.382, 4.372, -.53, .27, .147]]
  for (const [j, [x, y, z, angle, w]] of knots.entries()) {
    const rim: V[] = Array.from({ length: 6 }, (_, i) => {
      const u = Math.PI * i / 3, d = w * Math.sin(u)
      return [s * (x + Math.cos(angle) * d), y - Math.sin(angle) * d + (j === 3 ? r() * .51 : 0), z + w * Math.cos(u)]
    })
    if (j) join(m, (i) => i % 3 ? sky : edge, rings[j - 1]!, rim, true)
    rings.push(rim)
  }
  cap(m, edge, rings[3]!)
  const [x, y, z] = knots[2]!
  const tip: V = [s * (x + 1.031), y + .564 + .37 * r(), z + .49]
  const root: V[] = [[s * x, y + .168, z - .102], [s * x, y - .231, z + .17], [s * x, y + .172, z + .29]]
  for (let i = 0; i < 3; i++) m.tri(sky, root[i]!, root[(i + 1) % 3]!, tip)
}

export function hollow(m: Cut, r: Rand) {
  // The outer flutes straddle the eight chords. The two ends return
  // into the split, leaving the same mouth right down to the ground.
  const n = 16
  const cols = Array.from({ length: n + 1 }, (_, i) => {
    const ridge = i % 2 === 0
    const a = i === 0 ? .426 : i === n ? 2 * Math.PI - .426 : (1 + i / 2) * Math.PI / 5 + (r() - .5) * .137
    const reach = (rad: number, y: number, drift = 0): V => [rad * Math.sin(a) + drift, y, rad * Math.cos(a)]
    const h = (ridge ? 5.493 + r() * 1.422 : 3.783 + r() * 1.772) - (i < 3 ? .71 : 0)
    const high = ridge ? 1.344 + r() * .205 : 1.098
    const outer = [
      reach(ridge ? 2.093 + r() * .331 : 1.714, -.131), reach(ridge ? 1.824 : 1.583, .389 + .151 * r()),
      reach(ridge ? 1.813 : 1.608, 1.969 + .25 * r(), .041), reach(ridge ? 1.691 : 1.319, 3.022, .201),
      reach(high, h, -.179),
    ]
    const inner = [reach(1.149, -.068), reach(1.175, 2.026), reach(.864, 3.259, .213), reach(high - .277, h - .156, -.18)]
    if (i === 0 || i === n) {
      const sign = i ? -1 : 1
      outer[1]![2] = 1.537
      outer[2]![2] = 1.496
      inner[0]![0] = .568 * sign
      inner[1]![0] = .571 * sign
      inner[2]![0] = .483 * sign
    }
    return { outer, inner }
  })
  for (let i = 0; i < n; i++) {
    const { outer: a, inner: p } = cols[i]!, { outer: b, inner: q } = cols[i + 1]!
    m.surface = stone
    const col = i % 2 ? r() > .6 ? '#846246' : wood : bark
    join(m, i % 3 ? col : moss, a.slice(0, 2), b.slice(0, 2))
    join(m, i % 2 ? heart : '#241e19', p.slice(0, 3), q.slice(0, 3))
    const hi = i % 2 ? b : a, lo = i % 2 ? a : b
    // Splinters carry the flutes through the hollow, inside as well.
    const rib: V[] = p.slice(0, 3).map(([x, y, z]) => [x * .929, y, z * .929])
    if (i % 2 === 0 && i) {
      join(m, '#51321f', p.slice(0, 3), rib)
      join(m, '#402818', rib, q.slice(0, 3))
    }
    const ridge: V[] = hi.slice(1, 4).map(([x, y, z], k) => {
      const u = lo[k + 1]!, t = .12 + .261 * r()
      return [x * (1.045 - t) + u[0] * t, y, z * (1.045 - t) + u[2] * t]
    })
    join(m, col, lo.slice(1, 4), ridge)
    join(m, i % 3 ? '#896646' : moss, hi.slice(1, 4), ridge)
    for (const j of [1, 3]) m.tri(col, hi[j]!, lo[j]!, ridge[j - 1]!)
    // Fluted buttresses in the mud, each torn to a different length.
    if (i > 0 && i < 15 && i % 2 === 0) {
      const [x, , z] = hi[0]!, toe: V = [x * 1.212, -.119, z * 1.212]
      const [u, , v] = hi[1]!, knee: V = [u * 1.014, .522 + .103 * r(), v * 1.014]
      m.tri(wood, lo[0]!, toe, knee)
      m.tri(i % 4 ? moss : bark, hi[0]!, toe, knee)
      m.tri(bark, hi[0]!, knee, hi[2]!)
    }
    m.surface = tile.wicket
    m.quad(i % 2 ? sky : edge, a[3]!, b[3]!, b[4]!, a[4]!)
    m.quad(black, p[2]!, q[2]!, q[3]!, p[3]!)
    m.quad(edge, a[4]!, b[4]!, q[3]!, p[3]!)
    if (i !== 0 && i !== n - 1) continue
    const outer = i ? b : a, inner = i ? q : p
    m.surface = stone
    m.tri(split, outer[0]!, outer[1]!, inner[0]!)
    m.quad(split, outer[1]!, outer[2]!, inner[1]!, inner[0]!)
    m.quad(wood, outer[2]!, outer[3]!, inner[2]!, inner[1]!)
    const root = outer[1]!, end = outer[2]!
    m.tri(heart, [root[0], root[1], root[2] + .028], [end[0], end[1], end[2] + .028], inner[1]!)
    m.surface = tile.wicket
    m.quad(edge, outer[3]!, inner[2]!, inner[3]!, outer[4]!)
  }
  for (const s of sides) bough(m, s, r)
}

const plaster = '#b5a984', soot = '#302a26', clay = '#975340', char = '#473a32'

function wall(m: Cut, r: Rand, start: number, end: number, h: number, z: number) {
  m.surface = stone
  m.box(plaster, (start + end) / 2, h / 2 - .04, z, end - start, h + .08, .472)
  for (const s of sides) {
    const face = z + s * .242, foot: V[] = [], course: V[] = []
    for (let i = 0; i <= 7; i++) {
      const x = start + (end - start) * i / 7
      foot.push([x, -.059, face])
      course.push([x, h * (.12 + .24 * r()), face])
    }
    join(m, char, foot, course)
    for (let k = 0; k < 2; k++) {
      const x = start + .154 + r() * (end - start - .648)
      const drop = (.36 + r() * .383) * h
      m.quad(soot, [x, h, face + s * .014], [x + .434, h, face + s * .014], [x + .232, drop + .28, face + s * .014], [x + .16, drop, face + s * .014])
    }
  }
  m.surface = tile.wicket
  m.box(sky, (start + end) / 2, h, z, end - start, .121, .491)
  for (let i = 0; i < 5; i++) {
    const x = start + .21 + i * .36
    m.box(i % 2 ? sky : edge, x, h + .067 + (4 - i) * .055, z, .357, .185 + (4 - i) * .133, .439)
  }
}

function hearth(m: Cut, r: Rand) {
  m.at([-2.56, 0, -1.601], 0, () => {
    m.surface = stone
    m.box('#58392b', 0, 1.074, 0, 1.638, 2.209, 1.311)
    m.panel(black, 0, .601, .663, 1.146, 1.318)
    m.box(char, 0, .116, .639, 1.519, .245, .351)
    for (const s of sides) m.box(clay, .658 * s, .752, .636, .293, 1.485, .171)
    m.box(soot, 0, 1.35, .649, 1.577, .234, .181)
    m.box('#866953', 0, 1.589, .668, 1.79, .191, .243)
    m.at([0, 0, 0], Math.PI / 4, () =>
      m.lathe(char, [[2.164, 1.092, 1.092], [2.86, .682, .682], [3.021, .682, .682]], 4, false))
    for (const s of sides) {
      for (let j = 0; j < 4; j++) m.panel('#6d4132', s * .665, .291 + j * .314, .728, .253, .066)
      m.beam(soot, [.33 * s, .251, .725], [.39 * s, .656, .764], .079)
    }
    m.beam(soot, [-.466, .375, .751], [.428, .348, .751], .097)
    m.surface = tile.wicket
    m.box(sky, 0, 3.92, 0, .957, 2.983, .893)
    m.box(edge, 0, 5.234, 0, 1.154, .253, 1.052)
    for (const s of sides) {
      m.box(black, s * .244, 5.462, .041, .324, s > 0 ? .299 : .626, .374)
      m.box(edge, s * .244, s > 0 ? 5.581 : 5.735, .041, .383, .094, .45)
    }
    // The pots and flues have burnt black. Broken courses at the shoulder.
    for (const s of sides) {
      for (let i = 0; i < 7; i++) {
        const x = (.5 - r()) * .562
        m.panel(edge, x, 2.725 + .352 * i, .455 * s, .378, .146)
      }
    }
  })
}

export function house(m: Cut, r: Rand) {
  // The burnt window has a high sill and no glass. Keep both walls
  // continuous low down where a player takes cover.
  wall(m, r, -2.957, -.399, 2.342, -1.9)
  wall(m, r, 1.12, 3.217, 2.11, -1.9)
  m.surface = stone
  m.box(plaster, .361, .754, -1.9, 1.526, 1.586, .476)
  m.box(soot, .36, 1.551, -1.9, 1.783, .172, .588)
  for (const s of sides) {
    const z = -1.9 + s * .246
    m.quad(char, [-.407, -.053, z], [1.135, -.053, z], [1.135, .461, z], [-.407, .213, z])
    for (let j = 0; j < 5; j++) {
      const x = 3.038 - .376 * j
      m.panel(j % 2 ? '#906654' : clay, x, .249 + .11 * (4 - j), z + .013 * s, .338, .216)
    }
  }
  m.surface = tile.wicket
  m.box(sky, .384, 2.563, -1.9, 2.28, .194, .443)
  for (const x of [-.393, 1.109]) m.box(sky, x, 1.987, -1.899, .132, 1.247, .501)
  m.beam(soot, [1.097, 1.572, -1.617], [.748, 2.481, -1.569], .104)
  m.beam(black, [-.413, 2.404, -1.629], [.226, 2.279, -1.623], .082)
  m.at([-2.901, 0, 0], -Math.PI / 2, () => wall(m, r, -1.942, 1.698, 1.438, 0))
  hearth(m, r)
  // One last pair of charred rafters silhouetted against the chimney.
  m.surface = tile.wicket
  m.beam(sky, [-2.938, 1.462, 1.55], [-2.894, 3.777, -.577], .186)
  m.beam(sky, [-2.938, 1.461, .258], [-2.971, 3.11, .288], .151)
  m.beam(black, [-2.539, 3.318, -1.831], [-1.044, 2.236, -1.896], .18)
}
