import { HALLS, NETS } from '../../../../core/data/halls.ts'
import { Cut, PI, random, tile, type V } from '../ink.ts'
import { K, pipe, streak } from '../keeper.ts'
import { bench, clamp, control, flat, grip, lamp, lit, part, sides, type Room } from './a-common.ts'

const rope = '#d4c18c', cord = '#a69d7c', splice = '#ef7632', slate = '#56636c', ink = '#142328'

// The top and the weighted skirt describe different arcs. The knots follow
// both curves, bunching at the ends and billowing toward the walker.
function net(m: Cut, which: number) {
  const columns = 24, rows = 12
  function knot(i: number, j: number): V {
    const u = i / columns, v = j / rows
    const sag = Math.sin(PI * u)
    const top = 3.52 - sag * (.82 + .18 * which + .13 * Math.sin(u * 6 + which))
    const bottom = .72 - .44 * sag + .116 * Math.sin(12 * u + which)
    return [(u - .5) * 5.95 + .15 * sag * Math.sin(5 * v + which), top + v * (bottom - top),
      .06 * Math.cos(i * PI / 2) + sag * .32 * Math.sin(u * 6 + v * 4 + which)]
  }
  // Flat twine reads at a distance where a bar seen edge on vanishes.
  function twine(a: V, b: V, r: number, col: string) {
    const dx = b[0] - a[0], dy = b[1] - a[1], k = r / Math.hypot(dx, dy)
    const edge = (p: V, s: number): V => [p[0] + dy * k * s, p[1] - dx * k * s, p[2] + k * s * .046]
    m.quad(col, edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1))
  }
  for (let i = 0; i <= columns; i++) {
    for (let j = 0; j < rows; j++) {
      if ((i + j) % 2) continue
      for (const s of sides) {
        if (i + s < 0 || i + s > columns) continue
        const tear = Math.hypot(i + .5 * s - (7 + 5 * which), j - 6)
        if (tear < 1.7) continue
        twine(knot(i, j), knot(i + s, j + 1), tear < 3 ? .033 : .021, tear < 3 ? splice : s > 0 ? rope : cord)
      }
    }
    if (i % 2 === 0 && i < columns) {
      for (const j of [0, rows]) {
        const a = knot(i, j), b = knot(i + 2, j)
        m.beam(j ? K.rust : rope, a, b, j ? .054 : .077)
        if (j === 0) m.at(a, 0, () => pipe(m, i % 6 === 0 ? splice : K.bone, -.126, .126, 0, 0, .118, 6), 1, (b[1] - a[1]) / .5)
        else m.box(K.iron, a[0], a[1] - .075, a[2], .113, .21, .117)
      }
    }
  }
  // A triangular darn through the hole. Two broken ends below it.
  const k = 7 + 5 * which
  for (let j = 0; j < 4; j++) twine(knot(k - 2, 5 + j), knot(k + 2, 4 + j), .019, rope)
  for (const s of sides) {
    const a = knot(k + s, 7)
    m.beam(splice, a, [a[0] + s * .088, a[1] - .475, a[2] + .038], .038)
    m.box('#775539', 3.03 * s, 1.92, 0, .193, 3.84, .22)
    m.box(K.steel, 3.03 * s, .12, 0, .28, .24, .884)
    m.box(K.iron, 3.03 * s, .32, 0, .243, .31, .278)
    for (const y of [.775, 3.39, 3.58]) m.box(y < 3 ? cord : rope, 3.03 * s, y, 0, .25, .11, .28)
    m.box(K.ochre, 3.03 * s, 3.82, 0, .246, .11, .268)
    m.beam(rope, knot(s > 0 ? columns : 0, 0), knot(s > 0 ? columns : 0, rows), .084)
  }
}

function wall(m: Cut) {
  m.surface = tile.cladding
  m.panel(slate, 0, 2.5, 0, 4, 5)
  for (let k = 0; k < 6; k++) {
    const x = -2 + k * 2 / 3, r = x + 2 / 3
    m.quad(k % 2 ? '#627477' : '#4c5c61', [x, 0, .004], [r, 0, .004], [r, 2.5 + .16 * Math.sin(k), .023], [x, 3.4, .014])
    m.tri('#3e4f57', [x, 0, .016], [x + .4, 5, .009], [x, 5, .017])
  }
  m.surface = tile.enamel
  m.panel('#263e40', 0, .34, .027, 4, .68)
  for (let i = 0; i < 6; i++) streak(m, i * .17 - .61, 3.68, .03, .106, 1.1 + .57 * Math.sin(i), K.joint)
  for (const y of [.69, 3.76]) m.box(K.iron, 0, y, .016, 4, .115, .032)
  m.panel(K.bright, 0, 1.072, .029, 4, .053)
}

// The wall bays are solid. Use successive planes of cliff and mist in the
// depth of the reveal, with a bright slit of river under the opposite cliff.
function gorge(m: Cut, s: number) {
  const { from, to, low, high } = NETS.bars
  const w = to - from, x = s * (to + from) / 2
  m.at([x, 0, 12], PI, () => {
    lit(m, () => {
      m.wash('#77b3bf', '#204575', [-w / 2, low, .046], [w / 2, low, .046], [w / 2, high, .046], [-w / 2, high, .046])
      const rand = random(673 + s)
      for (let j = 0; j < 2; j++) {
        const z = .054 + j * .012
        let h = 2.34
        for (let i = 0; i < 14; i++) {
          const u = w * (i / 14 - .5), r = w * ((i + 1) / 14 - .5)
          const y = 1.94 + rand() * .31 - .63 * j + .48 * Math.cos(i * .44 + s * .64)
          m.quad(j ? '#184155' : '#376384', [u, low, z], [r, low, z], [r, Math.max(low, y), z], [u, h, z])
          h = Math.max(low, y)
        }
      }
      for (const t of sides) {
        const l = t * w / 2
        m.quad('#0d2436', [l, low, .08], [l * .64, low, .08], [l * .81, 2.43, .08], [l, 2.89, .08])
        m.tri('#1c3547', [l * .79, 1.47, .081], [l * .69, 2.65, .081], [l * .91, 2.3, .081])
      }
      for (let i = 0; i < 11; i++) {
        const u = rand() * 3 - 1.5
        m.panel('#93b6c3', u, 1.24 + rand() * .19, .084, .054 + rand() * .37, .023)
      }
    })
    for (let i = -6; i <= 6; i++) m.box(ink, i * .391, 2.12, .236, .059, 2.05, .103)
    for (const y of [1.08, 3.21]) {
      m.box(ink, 0, y, .166, w + .26, .216, .246)
      m.box(K.steel, 0, y + .046, .277, w + .26, .079, .039)
    }
    for (const t of sides) m.box(ink, 2.43 * t, 2.18, .155, .13, 2.22, .276)
    m.box('#304546', 0, .533, .113, w, 1.058, .124)
    for (let i = -2; i <= 2; i++) {
      m.box(K.iron, .912 * i, .487, .183, .051, .954, .03)
      m.box(K.steel, .912 * i, .826, .2, .081, .087, .024)
    }
    for (let i = 0; i < 11; i++) streak(m, i * .197 - .31, .975, .205, .088, .34 * Math.sin(i) ** 2 + .27, '#bdbba2')
  })
}

function shell(m: Cut) {
  flat(m, ink, 0, 0, 0, 16, 24)
  flat(m, slate, 0, 5, 0, 16, 24)
  for (let i = 0; i < 48; i++) {
    flat(m, i % 4 ? '#736955' : '#625844', i / 3 - 7.83333, .003, 0, .314, 24)
    for (let j = 0; j < 5; j++) flat(m, ink, i / 3 - 7.83333, .005, j * 5.1 - 11.78 + i % 4 * .93, .32, .036)
  }
  for (const z of [-8, -4, 0, 4, 8]) {
    m.box(K.iron, 0, 4.72, z, 16, .32, .29)
    m.box(K.iron, 0, 3.81, z, 7.22, .141, .19)
    for (const s of sides) m.beam(K.iron, [s * 5.4, 4.64, z], [s * 3.56, 3.79, z], .17)
  }
  HALLS.aviary.solids.forEach(({ x, z }, i) => m.at([x, 0, z], 0, () => net(m, i)))
  for (const s of sides) gorge(m, s)
  // Tar under the racks and the pale fans where feathers have collected.
  const rand = random(39)
  for (const { x, z } of HALLS.aviary.solids) {
    m.disc('#322f27', x, .006, z, 3.17, .57, 14, .115)
    for (let i = 0; i < 29; i++) m.at([x + rand() * 4.78 - 2.39, .011, z + rand() * 2.7 - 1.35], rand() * PI, () => {
      m.quad(i % 3 ? K.bone : K.steel, [0, 0, 0], [.058, 0, .136], [.026, 0, .28], [-.044, 0, .17])
    })
  }
  for (const [x, z] of [[-1.6, -9.4], [2, -5.3], [-1.7, -1.4], [0, 6.15]] as const) {
    m.box(ink, x, 4.31, z, .04, 1.38, .04)
    m.box(K.iron, x, 3.61, z, 1.44, .14, .39)
    lit(m, () => m.box('#aad2e4', x, 3.51, z, 1.16, .085, .25))
  }
}
// Folded wings, wrist above the neck, long head with a backward crest.
// These lie in the recess, behind the bars but in front of the ravine.
function roost(m: Cut) {
  for (const t of sides) {
    m.beam(ink, [.22 * t, .02, 0], [t * .096, -.32, 0], .071)
    m.beam(K.ochre, [.22 * t, 0, 0], [t * .28, -.074, .029], .034)
    m.tri('#141922', [.12 * t, -.14, 0], [.39 * t, -.42, 0], [.046 * t, -1.33, 0])
    m.tri('#101921', [0, -.24, .014], [.295 * t, -.419, .014], [0, -1.16, .014])
    m.tri('#364457', [.38 * t, -.412, .022], [.135 * t, -.63, .023], [.036 * t, -1.33, .024])
    m.beam('#736753', [.377 * t, -.426, .028], [t * .04, -1.32, .026], .036)
    m.beam('#393744', [.38 * t, -.426, .025], [.236 * t, -.237, .023], .041)
  }
  m.lathe('#182a36', [[-1.23, .083, .028], [-1.01, .171, .041], [-.67, .203, .033], [-.211, .13, .042]], 7)
}

function head(m: Cut, s: number) {
  m.lathe('#3d4143', [[-1.392, .138, .067, s * .121, .023], [-1.271, .211, .071, s * .09, .02], [-1.08, .116, .054, 0, .016]], 7)
  m.tri('#b7763e', [s * .034, -1.316, .068], [s * .278, -1.266, .065], [s * .44, -1.865, .048])
  m.tri('#322521', [s * .106, -1.275, .073], [s * .285, -1.32, .076], [s * .44, -1.865, .053])
  m.tri('#754a3a', [s * .067, -1.33, .04], [-s * .12, -1.224, .038], [-s * .369, -.905, .04])
  lit(m, () => m.panel('#ffad42', s * .156, -1.248, .095, .089, .053))
}

function piece(m: Cut, own: number) {
  if (own === 0) {
    bench(m, 0, 2.37, 1.049)
    // Netting needles, a loose length and the last patch clamped in place.
    for (let k = 0; k < 3; k++) {
      m.post(oak, -.827 + k * .309, 1.176, .389, .056, .532)
      m.post(k === 2 ? splice : rope, -.827 + k * .309, 1.149, .389, .142, .388)
    }
    for (let i = 0; i < 9; i++) {
      m.beam(cord, [-.281 + .119 * i, .934, .324], [.062 + .119 * i, .934, .944], .018)
      m.beam(rope, [.062 + .119 * i, .943, .324], [-.281 + .119 * i, .943, .944], .018)
    }
    m.box(ink, .72, 1.011, .891, .123, .219, .238)
    m.beam(splice, [.158, .96, .442], [.728, .96, .695], .054)
    m.box(K.iron, 0, 2.149, .38, 1.54, .143, .76)
    lit(m, () => m.box(K.amber, 0, 2.069, .619, 1.1, .054, .229))
  } else if (own === 1) {
    // Tall folded cage with one bent door panel.
    for (const y of [.19, 1.19, 2.24]) m.box(K.steel, 0, y, .43, 2.94, .135, .84)
    for (let i = -9; i <= 9; i++) {
      const x = i * .159
      m.box(ink, x, 1.72, .803, .042, 1.01, .058)
      m.beam(K.iron, [x, .226, .784], [x + (i < 0 || i > 4 ? 0 : .327), 1.19, .749], .052)
    }
    for (let i = 0; i < 12; i++) m.box(cord, -.43 + .228 * Math.sin(i), .28 + i * .053, .44, 1.12, .084, .67)
  } else if (own === 2) {
    m.box(oak, 0, 2.38, .17, 2.69, .14, .34)
    for (let i = 0; i < 3; i++) {
      const x = -.88 + i * .88
      m.box(K.iron, x, 2.37, .33, .076, .174, .32)
      for (let k = 0; k < 4; k++) m.at([x, 1.584, .238 + .062 * k], 0, () => m.lathe(i === 2 ? splice : rope, [[-.036, .356, .856], [.036, .356, .856], [.036, .296, .796], [-.036, .296, .796]], 10, false), 1, 0, PI / 2)
      m.box(K.rust, x, 2.242, .37, .194, .23, .228)
    }
  } else {
    // Baskets of floats. Three spares drying above them.
    for (const s of sides) {
      m.lathe((_, j) => j % 2 ? oak : cord, [[0, .38, .38, s * .53, .5], [.54, .465, .465, s * .53, .5], [.62, .47, .47, s * .53, .5], [.656, .412, .412, s * .53, .5]], 10)
      for (let i = 0; i < 5; i++) m.post(i % 2 ? K.bone : splice, s * .53 + .221 * Math.cos(i * 2.9), .644 + i * .066, .5 + .198 * Math.sin(i * 2.9), .112, .228)
    }
    pipe(m, K.iron, -.82, .82, 2.516, .268, .06)
    for (const x of [-.56, 0, .56]) {
      m.box(cord, x, 2.138, .254, .035, .791, .035)
      m.post(splice, x, 1.719, .264, .183, .37)
      m.post(K.bone, x, 1.727, .264, .189, .104)
    }
  }
}
const oak = '#976c45'
export const aviary: Room = {
  shell, wall, piece,
  lamps: () => [lamp(-1.6, 3.27, -9.4, 'hall', 1.8), lamp(2, 3.27, -5.3, 'sky'), lamp(-1.7, 3.27, -1.4, 'hall', 2),
    lamp(0, 3.27, 6.15, 'sky', .6), lamp(0, 2.54, 10.1, 'ember', .35), lamp(5.14, 2.3, 11.12, 'sky', .6)],
  local: own => own === 0 ? [lamp(0, 1.92, .84, 'ember')] : [],
  work(p) {
    const root = control('aviary')
    part(root, p, [0, 0, 0], m => {
      m.post(K.iron, 0, .679, 0, .061, 1.358)
      m.post(K.ochre, 0, 1.275, 0, .139, .236)
      m.post(K.steel, 0, 1.459, 0, .239, .15)
      m.box(K.iron, 0, 1.317, .213, .151, .102, .42)
      grip(m, 1.32, .42, .331)
    })
    const lampHead = part(root, p, [0, 1.505, 0], m => {
      for (const s of sides) {
        m.box(K.ochre, .415 * s, .185, 0, .082, .446, .101)
        pipe(m, K.bright, .395 * s - .075, .395 * s + .075, .39, 0, .098)
      }
      m.box(K.iron, 0, .047, 0, .89, .09, .145)
      m.at([0, .399, 0], 0, () => {
        m.lathe((_, j) => [K.iron, K.green, K.ochre, ink, K.iron][j]!, [[-.44, .191, .191], [-.309, .31, .31], [.213, .383, .383], [.297, .389, .389], [.486, .439, .439], [.49, .366, .366]], 12)
        lit(m, () => m.disc('#ffe7a6', 0, .493, 0, .349, .349, 12))
        for (let i = -2; i <= 2; i++) m.box(ink, i * .129, .501, 0, .015, .029, i % 2 ? .63 : i ? .48 : .713)
        m.box(K.steel, 0, -.452, 0, .241, .053, .112)
        for (let j = 0; j < 4; j++) m.lathe(K.iron, [[-.287 + j * .077, .332 + j * .012, .332 + j * .012], [-.249 + j * .077, .339 + j * .012, .339 + j * .012]], 12, false)
      }, 1, 0, -PI / 2 + .13)
    })
    // The pair in the lamp's reach turn their heads independently. The
    // farther three drop as a flock. All fall out of sight behind the sill.
    const wings = [-5.21, -6.48, -3.64, 4.87].map((x, i) => {
      const s = i === 2 ? 1 : -1
      const body = part(root, p, [-4.6 - x, 3.13, -2.278], m => {
        roost(m)
        if (i > 1) head(m, s)
        if (i === 3) for (const t of sides) m.at([t * 1.31, 0, 0], 0, () => {
          roost(m)
          head(m, -t)
        }, t > 0 ? .916 : .763)
      })
      body.scale.z = .596
      const skull = i < 2 ? part(body, p, [0, -1.16, 0], m => m.at([0, 1.16, 0], 0, () => head(m, s))) : null
      return { body, skull, s }
    })
    return { root, pose(share, since) {
      lampHead.rotation.y = 1.67 * (1 - share)
      wings.forEach(({ body, skull, s }, i) => {
        const t = clamp(((since ?? 0) - .65 - i * .67) / 1.13)
        if (skull) skull.rotation.z = s * .69 * clamp((share - .72) * 1.4 + (since ?? 0) * 1.65) * (1 - t)
        body.visible = t < 1
        body.rotation.z = s * (.079 * Math.sin(PI * t * 2) + .19 * t * t)
        body.position.y = 3.13 - 2.26 * t * t
      })
    } }
  },
  light: (share) => [lamp(-4.92, 2.52, 8.26, 'sky', 1.64),
    lamp(-4.6 + 1.47 * Math.sin(1.67 * (1 - share)), 2.06, 9.6 + 1.47 * Math.cos(1.67 * (1 - share)), share < .26 ? 'ember' : 'beam', 2.5)],
}
