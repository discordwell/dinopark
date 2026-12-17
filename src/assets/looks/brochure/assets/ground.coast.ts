import { Cut, define, flat, instance, PI, random, tau, tile, type V } from '../kit.ts'
import { survey } from '../land.ts'

const { sin, cos, abs, max, min } = Math
const deep = '#139ec5', tide = '#61e4d4', foam = '#fffde1', beach = '#ffe096'
const palmShade = '#408e58'
type Ray = { x: number; z: number; dx: number; dz: number }
const along = (p: Ray, r: number, y: number): V => [p.x + r * p.dx, y, p.z + r * p.dz]

// Build a single opaque cut. All the bands in one cross section share
// vertices. The lagoon continues underneath the land, below the plan.
function shore(m: Cut, rays: Ray[], section: (p: Ray, i: number) => [number, number, string][]) {
  const rings = rays.map((r, i) => section(r, i).map(([d, y, c]) => ({ v: along(r, d, y), c })))
  for (let i = 0; i < rings.length; i++) {
    const a = rings[i]!, b = rings[(i + 1) % rings.length]!
    for (let j = 1; j < a.length; j++) {
      m.surface = j >= a.length - 3 ? tile.lagoon : tile.enamel
      m.wash(a[j - 1]!.c, a[j]!.c, a[j - 1]!.v, b[j - 1]!.v, b[j]!.v, a[j]!.v)
    }
  }
  m.surface = tile.enamel
}

// Basalt topped with sunlit sandstone, and two tiers of flowering forest.
// Pool shade at the base, without duplicating the islands in the stencil.
function stone(m: Cut, x: number, z: number, r: number, y: number) {
  m.lathe((i, j) => j === 2 ? '#f7c07d' : j ? (i % 3 ? '#bb7860' : '#dd9566') : '#785957',
    [[y - .21, r, .86*r, x,z], [y + .31*r, .96*r, .8*r, x,z],
      [y + .83*r, .68*r, .64*r, x-r*.18,z], [y + .89*r, .42*r, .34*r, x-r*.28,z]], 6)
}
const crowns = [
  ['#106d57', '#199655', '#63bf42'],
  ['#167654', '#67b735', '#b2db3e'],
  ['#095c59', '#078e70', '#3bbe72'],
  ['#aa3d44', '#ff6650', '#ffab39'],
  ['#a52f57', '#ed4762', '#ff9875'],
]
function canopy(m: Cut, x: number, z: number, r: number, y: number, colour: number) {
  const c = crowns[colour]!
  m.disc('#267c58', x + .21*r, y + .04, z - .38*r, r, .94*r, 7, .11)
  m.lathe((_, j) => c[j]!,
    [[y, .43*r, .4*r, x,z], [y+.64*r, r, .91*r, x,z],
      [y+1.21*r, .81*r, .72*r, x-r*.11,z], [y+1.5*r, .41*r, .4*r, x-r*.23,z+r*.07]], 6)
}

function palm(m: Cut, x: number, z: number, h: number, y: number) {
  const lean = 1.7 * sin(x)
  m.disc(palmShade, x + lean + 1.6, y + .04, z - 3.2, 3, 2.6, 7, .23)
  m.lathe('#965837', [[y,.45,.4,x,z], [y + h,.25,.22,x + lean,z + .59]], 5, false)
  for (let i = 0; i < 9; i++) {
    m.at([x + lean, y + h, z + .59], i * 2.4 + z, () => {
      const v: V = [0, 0, 0], l: V = [-.99, .75, 2.18], u: V = [0, 1.52, 2.63]
      const b: V = [.85, .66, 2.49], tip: V = [.33, -1.27, 4.48]
      m.tri('#b7db32', v, l, u)
      m.tri('#70be30', v, u, b)
      m.tri('#309946', l, tip, u)
      m.tri('#097652', u, tip, b)
    }, i < 6 ? 1 : .77, 0, i < 6 ? .08 : -.55)
  }
}

// The cross sections match ground.drive's 16 m chords. Carry the road
// over the reef on a pale causeway with paired abutments.
function causeway(m: Cut, gate: number, depth: number) {
  for (let run = 0; run < 4; run++) {
    const edge = (z: number, x: number, h: number): V => {
      const t = tau * min(1, max(0, (z + 96) / 192))
      return [gate + 9 * (1 - cos(t)) + x, h, depth + 168 + run * 240 + z - 18 * PI * sin(t) * x / 192]
    }
    for (let z = -120; z < 120; z += 16) {
      const span = (a: number, b: number, h: number, k: number, c: string) =>
        m.quad(c, edge(z,a,h), edge(z,b,k), edge(z+16,b,k), edge(z+16,a,h))
      span(-7.4, 7.4, .96, .96, '#fce1ab')
      for (const s of [-1, 1]) {
        span(7.4*s, 8.6*s, .96, .16, '#a5654e')
        span(8.6*s, 11*s, .16, .15, '#087f9d')
        if ((!run && z < -72) || z % 32 !== -24 && z % 32 !== 8) continue
        const [x,,u] = edge(z, 7.9*s, 0)
        m.box('#f8c876', x, 1.02, u, 1.5, 2, 1.72)
        m.box('#fff4cb', x, 2.11, u, 1.83, .31, 1.99)
      }
    }
  }
}

export default define('ground.coast', (press, variant) => {
  const m = new Cut(press), { w, d, x: gate } = survey(variant)
  const r = random(32454)
  m.surface = tile.lagoon
  flat(m, deep, 0, 0, 0, 4096, 4096)
  const rays: Ray[] = []
  // Run round all four sides. At each corner open a fan instead of
  // stretching one section diagonally across the two beaches.
  for (let j = 0; j < 4; j++) {
    const a = j * PI / 2
    const dx = sin(a), dz = -cos(a), l = j % 2 ? d : w
    const x = dx * w + l * cos(a), z = dz * d + l * sin(a)
    const n = Math.ceil(l / 3)
    for (let i = 0; i < n; i++) {
      const t = (i / n - 1) * 2 * l
      rays.push({ x: x + t * cos(a), z: z + t * sin(a), dx, dz })
    }
    for (let i = 0; i < 16; i++) {
      const b = a + i * PI / 32
      rays.push({ x, z, dx: sin(b), dz: -cos(b) })
    }
  }

  // A promontory at the entrance anchors the bus loop. Leave the first
  // two road columns and a margin beside the hedge clear of trunks.
  shore(m, rays, (p, i) => {
    const a = tau * i / rays.length
    const neck = gate === null || p.dz < .7 ? 0 : max(0, min(1, (86 - abs(p.x - gate)) / 59))
    const swell = sin(7*a) + .69*sin(13*a+2) + .43*sin(25*a) + .19*cos(46*a)
    const trees = max(20, 40 + 13*swell + 2.2*sin(78*a), 21 + neck * 57)
    const sand = trees + 12 + 4*sin(17*a+3) + 2*sin(66*a)
    const lip = sand + 2.2 + 1.25*sin(39*a)
    const blue = lip + 23 + 11*sin(9*a) + 6*cos(31*a)
    const point = (distance: number) => {
      const [x,,z] = along(p, distance, 0)
      return { x, z, clear: gate === null || z < d || abs(x - gate) > 26 }
    }
    const mass = cos(19*a) + .58*sin(38*a)
    const blossom = sin(11*a) > .15 ? 4 : 3
    if (mass > -.74) {
      for (let j = 0; j < (mass > .2 ? 3 : 1); j++) {
        const q = point(14 + r() * (trees - 13))
        if (q.clear) canopy(m, q.x, q.z, 2.7 + 4.6*r(), .83, r() < .16 ? blossom : (i + j) % 3)
      }
    }
    if (mass < -.65 && i % 2) {
      const q = point(sand - r() * 10)
      if (q.clear) stone(m, q.x, q.z, 3 + 8*r(), .8)
    }
    if (r() < .2) {
      const q = point(trees + 3*r())
      if (q.clear) palm(m, q.x, q.z, 6.8 + r() * 4, .82)
    }
    return [
      [0,.82,'#4aa85d'], [trees - 3,.82,'#89cc4c'], [trees,.82,'#b8da53'],
      [trees + 1.6,.82,'#eeb565'], [sand - 1.6,.79,beach], [sand,.79,'#ffd481'],
      [sand + .73,.79,foam], [lip,.79,foam], [lip + 1.13,.75,tide],
      [blue,.64,'#26ccc6'], [blue + 30 + 16*cos(12*a),.43,deep],
    ]
  })
  if (gate !== null) causeway(m, gate, d)
  // Rocky keys beyond the surf. Leave a navigable channel between
  // neighbouring shelves and a clear course for the south drive.
  for (const [j, alongSide, out, size] of [
    [0,-.72,159,29], [0,-.49,192,12], [0,.51,228,42], [0,.84,142,15],
    [1,-.55,158,22], [1,.21,192,39], [1,.76,243,19], [1,.9,330,30],
    [2,-.66,154,27], [2,.37,198,42], [2,.65,168,14], [2,.92,324,26],
    [3,.47,161,32], [3,.16,225,16], [3,-.68,208,44], [3,-.85,332,16],
  ] as const) {
    const x = j % 2 ? (j === 1 ? 1 : -1) * (w + out) : w * alongSide
    const z = j % 2 ? d * alongSide : (j ? 1 : -1) * (d + out)
    if (j === 2 && gate !== null && abs(x - gate) < size * 1.6 + 34) continue
    const rays = Array.from({ length: 29 }, (_, k) => {
      const a = k * tau / 29
      const f = .96 + .21*sin(3*a+j) + .11*cos(5*a-x)
      return { x, z, dx: f*sin(a), dz: .79*f*cos(a) }
    })
    shore(m, rays, (_, i) => [
      [0,.56,'#95ce50'], [size*.71,.56,'#ffcb79'], [size,.54,beach], [size+1,.54,foam],
      [size+3+r(),.54,foam], [size+6,.43,tide], [size+15+3*sin(i),.33,'#26ccc6'], [size+33,.19,deep],
    ])
    for (let k = 0; k < 7; k++) {
      const ray = rays[(k*4)%29]!
      const [u,,v] = along(ray, size * r() * .78, 0)
      if (k < 4) stone(m, u, v, size * (.19 + r()*.56), .62)
      else palm(m, u, v, 9 + r() * 4, .56)
      const [a,,b] = along(ray, size*.55, 0)
      canopy(m, a, b, 3 + 5*r(), .56, k === 2 ? 3 : k % 3)
    }
  }
  return instance(m.finish(false))
})
