import { PI, arc, random, tile, type Cut, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, lamp, lit, sides } from '../a-common.ts'
import { band, brass, courses, line, tar, wheel } from './range.ts'
import type { LaterRoom } from './seam.ts'

const rime = '#dcffff', blue = '#7cccd7', deep = '#37627b'

// The core is milky. The edges are clear enough to carry the strip of light through.
function cake(m: Cut, w: number, d: number, h: number, middle = false) {
  const rand = random(Math.floor(4121 * h)), x = w / 2, z = d / 2
  const ring = (t: number, y: number, rough: number): V[] =>
    [[-x + .21, -z], [x - .12, -z], [x, -z + .17], [x, z - .12], [x - .26, z], [-x + .17, z], [-x, z - .27], [-x, -z + .12]].map(([a, b]) => [a! * t, y - rand() * rough, b! * t])
  const foot = ring(1, .105, 0), shoulder = ring(1, h, .247), top = ring(.81, h + .023, .064)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    lit(m, () => m.wash(i % 2 ? '#3f7893' : '#193447', i % 2 ? '#9ad5da' : middle ? '#558795' : '#416374', foot[i]!, foot[j]!, shoulder[j]!, shoulder[i]!))
    const before = m.surface
    if (i % 2 !== 0) m.surface = tile.lit
    m.quad(i % 3 ? rime : '#a9e5ee', shoulder[i]!, shoulder[j]!, top[j]!, top[i]!)
    m.surface = before
    m.tri(i % 4 ? '#a1cad9' : rime, top[i]!, top[j]!, [.16, h + .061, .04])
  }
  for (let i = 0; i < 4; i++) {
    const l = i % 2 ? z : x, near = i % 2 ? x : z
    m.at([0, 0, 0], i * PI / 2, () => {
      const k = near + .008
      // A blow from inside the mould.
      const cx = rand() * .78 - .39, cy = h * (.3 + rand() * .34)
      const a: V = [cx, cy, k]
      const before = m.surface
      m.surface = tile.lit
      for (let j = 0; j < (i === 1 || (w === 2 && i === 2 && h < 1.4) ? 7 : 0); j++) {
        const [s, c] = arc(j + .33 * rand(), 12), r = .09 + .29 * rand()
        m.tri(j % 3 ? '#afdce2' : deep, a, [cx + s * r, cy + c * r, k], [cx + s * r * .53, cy + c * r * .52 + .024, k])
      }
      for (let j = 0; j < 31; j++) {
        const y = .26 + rand() * (h - .56), dx = (rand() - .5) * (2 * l - .5), b = rand() ** 2 * .027 + .008
        m.tri(j % 6 ? rime : deep, [dx, y, k + .005], [dx + b, y + b * .46, k + .005], [dx + b * .5, y + b * 1.74, k + .005])
      }
      m.surface = tile.interlock
      // The high water line and the thin bright corners of the casting.
      for (let j = 0; j < 9; j++) {
        const dx = (rand() - .5) * (2 * l - .65)
        m.tri(j % 4 ? '#427181' : '#345568', [dx - .061, h - .26, k], [dx + .04, h - .26, k], [dx - .17, .24 + rand() * (h - .64), k])
      }
      for (let j = 0; j < 6; j++) {
        const y = .196 + rand() * .221
        m.tri('#5b8393', [-l + .24, y, k + .001], [l - .26, y + .07, k + .001], [l - .35, y + .036, k + .001])
      }
      m.surface = before
      m.tri('#86b7c9', [-l + .23, .23, k], [-l + .29, h - .31, k], [-l + .371, h - .45, k])
      if (middle && i === 2) {
        m.surface = tile.interlock
        m.wash('#152739', '#4c8698', [-.678, .229, k + .002], [.627, .229, k + .002], [.57, 1.71, k + .002], [-.655, 1.63, k + .002])
        m.surface = before
        // Three recurved tips showing through layers of slush.
        for (let j = -1; j <= 1; j++) m.at([j * .311, .62 - .12 * j * j, k + .005], 0, () => {
          m.lathe((u, b) => b === 2 ? deep : u % 2 ? '#264956' : '#1b3746',
            [[0, .163, .003], [.344, .128, .004], [.654, .094, .005, .062], [.885, .006, .002, .241]], 6)
        }, 1, -j * .126)
        m.surface = tile.interlock
        m.tri('#49788b', [-.68, .43, k + .016], [.65, .71, k + .016], [-.45, .78, k + .016])
        m.tri('#d1f2ec', [-.72, .69, k + .018], [.56, 1.27, k + .018], [-.18, 1.01, k + .018])
        m.surface = before
      }
    })
  }
  m.box(K.iron, 0, .076, 0, w, .15, d)
  m.box(K.steel, 0, .161, 0, w, .043, d)
  lit(m, () => m.box('#aae8ff', 0, h * .66, z + .031, w * .71, .098, .056))
}

export const ice: LaterRoom = {
  shell(m) {
    courses(m, 'ice', ['#455d69', '#3e5663', '#465664'], '#364852', 12, 9)
    for (const x of [-5, -2.5, 0, 2.5, 5]) m.box('#1d2e37', x, 4.858, 0, .25, .27, 13)
    flat(m, tar, 0, .011, 1.59, 14.94, .389)
    for (let i = -70; i <= 70; i++) flat(m, '#526873', i * .104, .017, 1.59, .054, .363)
    const rand = random(228)
    for (const [x, z, w, d, h] of [[-3, -2, 2, 2.4, 1.376], [.2, -.6, 1.8, 1.8, 1.96], [3.2, -2.2, 2, 2, 1.49]] as const) {
      m.at([x, 0, z], 0, () => {
        m.disc('#243945', 0, .009, 0, w * .84, d * .78, 16, .17)
        cake(m, w, d, h, x === .2)
        m.box('#aacecf', 0, h - .218, -d / 2, .136 + w * .71, .078, .088)
        for (const s of sides) m.box(K.iron, s * w * .339, h * .34, d / 2 + .026, .066, h * .67, .068)
        m.wash('#233b47', '#587680', [-.39, .012, d / 2], [.35, .012, d / 2], [.246, .012, 1.39 - z], [-.166, .012, 1.39 - z])
        for (let i = 0; i < 41; i++) {
          const dx = (rand() - .5) * 2.49, dz = -d / 2 - rand() ** 2 * .729
          m.tri(i % 3 ? '#7b9cac' : rime, [dx, .012, dz], [dx + .05, .012, dz - .14], [dx + .112, .016, dz - .071])
        }
        for (let i = 0; i < 9; i++) {
          const dx = rand() * 1.32 - .63
          const len = .124 + rand() * .31
          m.post('#86aeba', dx, h - .237 - len * .5, -d / 2 - .016, .009, len, .047, 5)
        }
      })
    }
  },
  lamps: (t) => {
    // One ballast fades. The strip itself still glimmers.
    const fade = Math.max(0, 1 - Math.abs(t % 19 - 12) * .68)
    return [lamp(-3, 1.36, -.44, 'cold', 1.37), lamp(.2, 1.59, .77, 'spit', 1.5), lamp(3.2, 1.09, -.7, 'cold', 1.04 - .91 * fade)]
  },
  stirs: {
    at: [3.65, 1.21, -3.24],
    draw(m) { m.post(blue, 0, 0, 0, .029, .129, .008, 5) },
    pose(it, t) { it.position.y = 1.18 - 1.1 * Math.max(0, (t * .32 % 1) * 6 - 5) ** 2 },
  },
  piece(m) {
    m.box(K.iron, 0, 1.19, .23, 2.77, 2.38, .43)
    m.box(K.water, 0, 1.76, .417, 2.66, 1.08, .152)
    for (let i = -12; i <= 12; i++) m.box(K.steel, i * .098, 1.76, .51, .042, .96, .134)
    for (let i = -9; i <= 9; i++) {
      const len = .15 + .61 * Math.sin(i * 7.84 + .35) ** 2
      m.post(rime, i * .134, 1.32 - len * .5, .513, .01, len, .077, 5)
    }
    for (const x of [-.98, .98]) m.box(K.steel, x, .53, .461, .146, 1.06, .092)
    for (let i = 0; i < 4; i++) m.box(K.rust, 0, .21 + i * .2, .476, 1.89, .087, .066)
  },
}

const firingLights = [-7.71, -2.91, .46, 4.37]

// A tufted dart, point towards +Z.
function dart(m: Cut, x: number, y: number, z: number) {
  m.box(K.bright, x, y, z - .141, .026, .027, .29)
  m.box(K.rust, x, y, z - .257, .053, .051, .122)
  for (const s of sides) {
    m.tri('#ee7929', [x, y, z - .262], [x + s * .077, y, z - .41], [x, y, z - .39])
    m.tri(K.bone, [x, y, z - .262], [x, y + s * .066, z - .392], [x, y, z - .398])
  }
}

function aim(m: Cut, r: number, shots: number) {
  m.at([0, 0, 0], 0, () => {
    wheel(m, K.lagging, 0, 0, 0, .97, .096, 24)
    for (let i = 0; i < 4; i++) band(m, i === 3 ? K.rust : tar, 0, 0, -.053, .89 - i * .213, .84 - i * .213, 24)
    wheel(m, brass, 0, 0, -.064, .148, .034)
    const rand = random(shots * 262)
    for (let i = 0; i < shots; i++) {
      const [a, b] = arc(i * 1.32, 5), d = rand() * .59
      m.panel(tar, a * d, b * d, -.066, .047, .053)
      if (i < 3) m.at([a * d, b * d, -.069], 0, () => dart(m, 0, 0, 0), [1, 1, .43])
    }
  }, r)
}

function baffle(m: Cut, w: number, d: number, height: number) {
  flat(m, tar, 0, .009, 0, w + .23, d + .18)
  m.box(K.iron, 0, .106, 0, w, .211, d)
  m.box(K.moss, 0, height / 2, 0, w - .15, height, .231)
  m.box(K.iron, 0, height, 0, w, .091, .62)
  const n = Math.ceil(w / .194)
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * w / n - w / 2
    m.box(i % 3 ? '#363739' : '#2a3032', x, height * .5, 0, w / n - .014, height, .427)
  }
  for (const s of sides) {
    m.box(K.iron, s * (w / 2 - .061), height * .51, 0, .132, height * 1.02, d)
    m.box(brass, s * (w / 2 - .053), height * .77, 0, .125, .321, d + .014)
    m.beam(K.joint, [s * (w / 2 - .12), .396, .258], [s * .057, height - .15, .258], .128, .053)
    m.box(K.steel, 0, .324, s * .246, w, .08, .08)
  }
}

export const butts: LaterRoom = {
  shell(m) {
    courses(m, 'butts', ['#5c5a49', '#616055', '#514f40'], tar, 8, 5)
    for (const s of sides) {
      const x = s * 3.2
      m.box(K.iron, x, 4.81, 0, .103, .28, 20)
      flat(m, K.ochre, x, .013, 0, .061, 19.98)
      for (let i = -8; i <= 8; i++) flat(m, K.bone, x, .015, i, i % 4 ? .24 : .87, .049)
      m.at([x, 0, 5.6], 0, () => {
        baffle(m, 1.3, .9, 2.74)
        m.at([0, 1.66, -.35], 0, () => aim(m, .619, s > 0 ? 21 : 8))
      })
      for (let i = 0; i < 2; i++) m.box(K.steel, x + s * (i - .5) * .66, 3.75, 5.65, .04, 2.31, .04)
    }
    for (const s of sides) m.at([s * 1.4, 0, -.4 + s * 1.6], 0, () => {
      baffle(m, 2.2, .7, 2.66)
      m.panel('#796340', 0, 1.63, -.22, 1.79, 1.67)
      for (const x of [-.78, .78]) m.panel(K.bright, x, 2.43, -.227, .17, .064)
      m.at([s * .219, 1.63, -.27], 0, () => aim(m, .66, s > 0 ? 10 : 18))
      // One tuft on the blind side.
      if (s < 0) m.at([.37, 1.92, .254], PI, () => dart(m, 0, 0, 0), [1.24, 1.24, .442], 0, .24)
    })
    m.at([0, 0, -5.4], 0, () => {
      baffle(m, 4.2, .8, 2.64)
      // Plywood broadside, a scoring patch over the shoulder.
      m.at([0, 0, -.25], PI, () => {
        const hide = '#bd9657'
        const edge: [number, number][] = [
          [-1.94, 1.04], [-1.14, 1.51], [-.55, 1.97], [.16, 2.09], [.76, 1.92], [1.14, 2.17],
          [1.37, 2.32], [1.76, 2.23], [1.88, 2.05], [1.81, 1.94], [1.5, 1.91], [1.8, 1.83],
          [1.67, 1.77], [1.32, 1.81], [.99, 1.31], [.71, 1.2], [.87, .97], [1.06, 1.02], [.87, .84],
          [.57, 1.09], [.21, 1.04], [-.036, .99], [-.181, .747], [-.073, .52], [.13, .42], [-.233, .419],
          [-.43, .791], [-.333, 1.06], [-.6, 1.19], [-1.32, 1.08],
        ]
        // Work in fans so that the space beneath the jaw and between the feet is empty.
        const patch = (x: number, y: number, a: number, b: number) => {
          for (let i = a; i < b; i++) {
            const [ax, ay] = edge[i]!, [bx, by] = edge[(i + 1) % edge.length]!
            m.tri(hide, [x, y, 0], [ax, ay, 0], [bx, by, 0])
          }
        }
        patch(-.74, 1.33, 0, 3)
        patch(-.74, 1.33, 27, 30)
        patch(.25, 1.49, 2, 5)
        patch(.25, 1.49, 14, 21)
        patch(.25, 1.49, 27, 29)
        patch(1.37, 2.02, 4, 14)
        patch(-.275, .804, 21, 27)
        m.quad(hide, [-.55, 1.97, 0], [.76, 1.92, 0], [.99, 1.31, 0], [-.42, 1.056, 0])
        m.quad(hide, [-.74, 1.33, 0], [-.55, 1.97, 0], [.25, 1.49, 0], [-.42, 1.056, 0])
        m.quad(hide, [.76, 1.92, 0], [1.37, 2.02, 0], [1.32, 1.81, 0], [.99, 1.31, 0])
        m.quad(hide, [-.52, 1.1, 0], [-.41, .81, 0], [-.16, .78, 0], [0, 1.12, 0])
        m.quad(hide, [-.55, 1.29, 0], [-.96, .83, 0], [-.782, .74, 0], [-.252, 1.19, 0])
        m.quad(hide, [-.96, .83, 0], [-1.24, .47, 0], [-.973, .51, 0], [-.782, .74, 0])
        m.tri(hide, [-1.24, .47, 0], [-.836, .459, 0], [-1.01, .587, 0])
        wheel(m, tar, 1.461, 2.144, .015, .049, .022, 6)
        for (let i = 0; i < 4; i++) m.tri(K.rust, [-.836 + i * .31, 2.004, .006], [-.69 + i * .31, 2.084, .006], [-.68 + i * .31, 1.72, .006])
      })
      m.at([-.344, 1.55, -.291], 0, () => aim(m, .473, 17))
      for (const x of [-.418, -.572, .68, .753]) {
        const y = 1.71 + .178 * Math.sin(23 * x)
        m.at([x, y, -.301], x * .46, () => {
          dart(m, 0, 0, 0)
          m.box('#dc7743', 0, 0, -.351, .077, .057, .071)
        }, [1, 1, .453], 0, .317)
      }
      for (const x of [-.43, .64, .751]) {
        const y = 1.71 + .178 * Math.sin(23 * x)
        m.at([x, y, .29], 0, () => {
          for (let i = 0; i < 7; i++) {
            const [a, b] = arc(i, 7)
            m.tri(K.lagging, [0, 0, .014], [.04, 0, 0], [a * .121, b * .111, .01])
          }
          m.beam(K.bright, [0, 0, 0], [.043, -.042, .118], .022)
        })
      }
    })
    for (let i = 0; i < 7; i++) {
      const x = 1.46 + .067 * i, z = -6.56 + .159 * Math.sin(i * 31.9)
      m.at([x, .031, z], 2.16 * i, () => dart(m, 0, 0, 0), [.82, .4, .82])
    }
    for (const z of firingLights) {
      m.box(K.iron, 2.66, 4.827, z, 1.46, .284, .38)
      lit(m, () => m.box(K.amber, 2.66, 4.677, z, 1.21, .06, .181))
    }
  },
  lamps: () => firingLights.map(z => lamp(2.66, 3.97, z, 'sodium', 1.58)),
  stirs: {
    at: [-.081, 1.26, -5.723],
    draw(m) {
      m.quad(K.bone, [-.11, 0, 0], [.132, 0, 0], [.086, -.274, 0], [-.069, -.238, 0])
      m.tri(K.lagging, [-.069, -.238, 0], [.086, -.274, 0], [.019, -.41, -.036])
      m.panel(tar, 0, -.13, -.003, .161, .044)
    },
    pose(it, t) { it.rotation.x = .149 + .129 * Math.sin(t * 1.49) },
  },
  piece(m) {
    m.box(K.green, 0, .542, .338, 2.99, 1.083, .668)
    m.box(K.iron, 0, 1.064, .345, 3, .106, .683)
    for (const s of sides) {
      m.panel(K.iron, s * .72, .56, .676, 1.32, .79)
      for (const y of [.34, .78]) {
        m.panel(K.moss, s * .72, y, .68, 1.28, .367)
        m.panel(K.steel, s * .72, y + .054, .686, .423, .069)
      }
      m.post(K.iron, s * 1.24, 1.735, .298, .243, 1.233, .218)
      m.post(brass, s * 1.24, 2.382, .298, .206, .152, .066)
      pipe(m, K.steel, s * 1.24 - .153, s * 1.24 + .153, 2.49, .298, .036)
    }
    for (let i = -4; i <= 4; i++) {
      if (i === 2) continue
      m.at([i * .192, 1.268, .343], 0, () => dart(m, 0, 0, 0), 1.4, 0, PI / 2)
    }
    m.box(K.rust, 0, 1.216, .364, 1.86, .191, .344)
  },
}

// Range truck up on the grease pit. Local Z runs from the radiator to the tailgate.
const paint = '#b17c34', moss = '#596043', rubber = '#19191a'

function tyre(m: Cut) {
  wheel(m, rubber, 0, 0, 0, .487, .349, 16)
  for (let i = 0; i < 14; i++) {
    const [x, y] = arc(i, 14)
    m.at([.491 * x, .491 * y, 0], 0, () => m.box('#2a2926', 0, 0, 0, .145, .057, .371), 1, -PI * i / 7)
  }
  wheel(m, K.lagging, 0, 0, .177, .286, .043)
  band(m, K.iron, 0, 0, .201, .231, .105, 12)
  wheel(m, K.rust, 0, 0, .221, .089, .066, 8)
  for (let i = 0; i < 6; i++) {
    const [x, y] = arc(i, 6)
    m.box(K.steel, .156 * x, .156 * y, .21, .051, .047, .038)
  }
}

function bonnet(m: Cut) {
  m.box(tar, 0, 1.217, -1.596, 1.53, .644, 1.14)
  m.box(moss, 0, 1.526, -1.562, 1.49, .123, 1.096)
  for (let i = -5; i <= 5; i++) m.box(K.steel, i * .098, 1.235, -2.171, .04, .41, .043)
  for (const s of sides) {
    m.box(paint, s * .783, 1.278, -1.639, .457, .51, 1.121)
    m.box(K.iron, s * .783, 1.516, -1.639, .524, .093, 1.301)
    wheel(m, tar, s * .803, 1.285, -2.208, .176, .111)
    wheel(m, s > 0 ? K.glow : K.steel, s * .803, 1.285, -2.271, .143, .033)
    m.box(K.rust, s * .82, 1.076, -2.212, .216, .076, .066)
    m.box(K.iron, s * .469, 1.197, -2.319, .057, .69, .06)
  }
  lit(m, () => wheel(m, '#fff4c9', .803, 1.285, -2.292, .123, .016))
  for (const y of [1.13, 1.465]) pipe(m, K.steel, -1.04, 1.04, y, -2.336, .036)
  m.box(K.iron, 0, .962, -2.311, 2.199, .202, .179)
  m.box(K.rust, 0, .977, -2.4, .592, .153, .091)
  pipe(m, tar, -.282, .282, 1.121, -2.291, .093)
  for (let i = -4; i <= 4; i++) pipe(m, K.steel, i * .046 - .014, i * .046 + .014, 1.121, -2.291, .099, 6)
  line(m, K.steel, .046, [-.041, 1.112, -2.39], [-.067, .729, -2.443], [.017, .653, -2.443], [.116, .71, -2.443], [.097, .79, -2.443])
  // Remaining half of the broken lens.
  wheel(m, tar, -.803, 1.285, -2.294, .136, .026, 10)
  m.tri(K.bright, [-.932, 1.319, -2.312], [-.708, 1.211, -2.312], [-.853, 1.161, -2.312])
  m.tri(K.steel, [-.916, 1.34, -2.312], [-.803, 1.405, -2.312], [-.844, 1.284, -2.312])
  m.at([0, 1.58, -1.04], 0, () => {
    m.box(paint, 0, 0, -.615, 1.554, .094, 1.23)
    for (const x of [-.61, 0, .61]) m.box(moss, x, -.054, -.623, .061, .063, 1.135)
    for (let i = -4; i <= 4; i++) m.box(tar, i * .099, -.05, -.891, .053, .015, .31)
  }, 1, 0, .987)
  m.beam(K.steel, [-.638, 1.47, -2.076], [-.638, 2.39, -1.607], .029)
}

function cab(m: Cut) {
  m.box(paint, 0, 1.217, -.415, 1.908, .866, 1.27)
  m.box(moss, 0, 1.993, .196, 1.932, .949, .088)
  for (const s of sides) {
    const x = .927 * s
    m.beam(moss, [x, 1.57, -1.032], [x, 2.492, -.81], .093)
    m.box(K.iron, x, 2.016, .132, .097, .887, .113)
    m.box(K.bone, x, 1.394, -.419, .065, .116, 1.231)
    m.box(tar, s * .964, 1.535, -.048, .056, .056, .216)
    m.box(K.soot, s * .463, 1.83, -.013, .58, .58, .189)
    m.box(K.iron, s * .47, 2.153, .013, .346, .24, .14)
    line(m, tar, .031, [x, 1.634, -.76], [s * 1.1, 1.73, -.76], [s * 1.1, 1.91, -.76])
    m.box(K.iron, s * 1.092, 1.939, -.76, .13, .251, .116)
    m.box(K.steel, s * 1.092, 1.939, -.696, .116, .212, .015)
    m.box(K.iron, s * 1.016, .786, -.078, .236, .106, 1.849)
  }
  m.box(K.lagging, 0, 2.484, -.321, 2.036, .128, 1.374)
  m.box(moss, 0, 2.563, -.321, 1.968, .038, 1.321)
  m.panel('#15282d', 0, 2.12, .143, 1.495, .451)
  m.panel('#1c3036', 0, 2.12, .245, 1.495, .451)
  m.at([.483, 1.796, -.693], 0, () => {
    band(m, tar, 0, 0, 0, .254, .217)
    for (const s of sides) m.beam(K.iron, [0, 0, 0], [s * .232, .06, 0], .043)
  }, 1, 0, -.41)
}

export const truck: LaterRoom = {
  shell(m) {
    courses(m, 'truck', ['#51504a', '#585851', '#594f44'], '#3d3c3a', 9, 10)
    for (const x of [-3.6, 0, 3.6]) m.box(tar, x, 4.846, 0, .361, .308, 16)
    m.at([0, 0, -1.2], 0, () => {
      // The good headlight. At the far end, repeated tread marks in the sump oil.
      m.wash('#c6a05a', '#645a49', [.49, .019, -2.467], [1.114, .019, -2.467], [2.69, .019, -6.71], [-.79, .019, -6.71])
      for (const s of sides) for (let i = 0; i < 22; i++) {
        const z = 2.56 + i * .212
        m.at([s * .942 + .003 * i * i, .012, z], s * .337 - .237, () => flat(m, i < 12 ? '#282726' : '#3f3f37', 0, 0, 0, .35, .093))
      }
      for (let i = 0; i < 12; i++) m.disc('#232729', -.632 + Math.sin(i * 7.35) * .763, .014, 2.648 + i * .098, i?.078:.408, i?.053:.311, 9, .207)
      flat(m, tar, 0, .012, 0, 2.47, 5.059)
      for (const s of sides) {
        m.box(K.iron, s * .917, .184, 0, .448, .367, 4.794)
        m.box(K.steel, s * .917, .351, 0, .457, .093, 4.8)
        m.box(K.ochre, s * 1.132, .213, 0, .043, .111, 4.8)
        for (const z of [-1.62, 1.564]) m.at([s * .902, .91, z], s * PI / 2, () => tyre(m))
      }
      lit(m, () => m.box('#b4e0e4', .915, .21, 2.41, .266, .107, .071))
      m.box(tar, 0, .831, 0, 1.61, .362, 4.44)
      bonnet(m)
      cab(m)
      m.box(moss, 0, 1.122, 1.232, 1.449, .32, 2.09)
      for (const s of sides) {
        for (const z of [.34, 1.29, 2.272]) m.box(K.iron, s * .93, 1.675, z, .13, 1.267, .103)
        for (const y of [1.394, 1.662, 2.184]) m.box(y < 2 ? paint : moss, s * .981, y, 1.29, .088, .217, 2.094)
        m.box(K.rust, s * .883, 1.111, 2.291, .174, .129, .071)
      }
      // Lashings run over the open bed. A pair of stanchions folded down together.
      for (const s of sides) {
        m.box(K.steel, s * .867, 1.48, 2.353, .083, .613, .051)
        m.box(K.rust, s * .867, 1.718, 2.382, .172, .111, .049)
        m.box(tar, s * .84, .765, 2.107, .403, .796, .061)
        m.box(K.iron, s * .97, 1.334, 1.541, .26, .091, 1.118)
        m.box(K.iron, s * .94, 1.005, .516, .181, .186, .568)
        m.box(K.steel, s * .781, .489, 1.233, .178, .163, .134)
        line(m, K.lagging, .061, [s * 1.048, 1.31, .72], [s * 1.064, 2.311, 1.011], [s * .921, 2.311, 1.011], [s * .761, 1.293, .821])
        m.beam(K.steel, [s * .91, 2.23, 2.24], [s * .47, 1.82, 1.81], .06)
        m.box(brass, s * .932, 1.079, 2.33, .084, .077, .039)
      }
      m.box(tar, 0, 1.484, 2.326, .678, .192, .029)
      for (let i = 0; i < 3; i++) {
        const x = -.724 + i * .115
        m.tri(K.bone, [x, 1.747, 2.335], [x + .074, 1.746, 2.335], [x + .224, 1.325, 2.335])
      }
      m.box(K.iron, 0, .862, 2.293, 2.06, .173, .179)
      for (const y of [1.394, 1.662]) m.box(paint, 0, y, 2.262, 1.869, .217, .103)
    })
  },
  lamps: () => [lamp(.817, 1.24, -4.04, 'sodium', 2.07), lamp(.926, .512, 1.417, 'cold', 1.24)],
  stirs: {
    at: [1.005, 2.296, -.19],
    draw(m) {
      m.box(K.bone, .058, -.284, 0, .025, .61, .103)
      m.box(brass, .058, -.592, 0, .04, .103, .136)
      m.box(tar, .075, -.601, 0, .014, .05, .071)
    },
    pose(it, t) { it.rotation.x = .052 + .101 * Math.sin(t * 1.04) },
  },
  piece(m) {
    for (const x of [-1.46, 1.46]) m.box(K.steel, x, 1.092, .166, .11, 2.18, .158)
    for (const y of [.116, 1.273]) m.box(K.iron, 0, y, .429, 3.19, .16, .834)
    for (let i = -2; i <= 2; i++) {
      m.post(i ? K.moss : K.rust, i * .28, 1.548, .49, .115, .387, .115, 8)
      m.post(K.steel, i * .28, 1.761, .49, .047, .063, .042, 6)
      m.panel(K.lagging, i * .28, 1.584, .607, .12, .128)
    }
    for (const x of [-.921, .921]) m.at([x, .715, .51], 0, () => tyre(m))
  },
}
