import { HALL_WORK } from '../../../../../core/data/halls.ts'
import { control } from './control.ts'
import { breaker, ease } from './part2-common.ts'
import { PI, arc, random, tile, type Cut, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, lamp, lit, part, sides } from '../a-common.ts'
import { band, brass, courses, line, link, tar, wheel } from './range.ts'
import type { LaterRoom } from './seam.ts'

const rime = '#dcffff', deep = '#37627b'

// The core is milky. The edges are clear enough to carry the strip of light through.
function cake(m: Cut, w: number, d: number, h: number, middle = false) {
  const rand = random(Math.floor(4121 * h)), x = w / 2, z = d / 2
  const ring = (t: number, y: number, rough: number): V[] =>
    [[-x + .21, -z], [x - .12, -z], [x, -z + .17], [x, z - .12], [x - .26, z], [-x + .17, z], [-x, z - .27], [-x, -z + .12]].map(([a, b]) => [a! * t, y - rand() * rough, b! * t])
  const foot = ring(1, .105, 0), shoulder = ring(1, h, .247), top = ring(.81, h + .023, .064)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    const edge = i % 2 !== 0
    lit(m, () => m.wash(edge ? '#203848' : '#0f1f28', edge ? '#548491' : middle ? '#365765' : '#253e46', foot[i]!, foot[j]!, shoulder[j]!, shoulder[i]!))
    const before = m.surface
    if (edge && middle) m.surface = tile.interlock
    m.quad(i % 3 ? '#80a7b2' : '#638898', shoulder[i]!, shoulder[j]!, top[j]!, top[i]!)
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
      m.surface = middle ? tile.interlock : before
      for (let j = 0; j < (i === 1 || (w === 2 && i === 2 && h < 1.4) ? 7 : 0); j++) {
        const [s, c] = arc(j + .33 * rand(), 12), r = .09 + .29 * rand()
        m.tri(j % 3 ? '#afdce2' : deep, a, [cx + s * r, cy + c * r, k], [cx + s * r * .53, cy + c * r * .52 + .024, k])
      }
      for (let j = 0; j < 31; j++) {
        const y = .26 + rand() * (h - .56), dx = (rand() - .5) * (2 * l - .5), b = rand() ** 2 * .027 + .008
        m.tri(j % 6 ? '#7f9fa8' : deep, [dx, y, k + .005], [dx + b, y + b * .46, k + .005], [dx + b * .5, y + b * 1.74, k + .005])
      }
      m.surface = tile.interlock
      // The high water line and the thin bright corners of the casting.
      for (let j = 0; j < 9; j++) {
        const dx = (rand() - .5) * (2 * l - .65)
        m.tri(j % 4 ? '#284355' : '#213845', [dx - .061, h - .26, k], [dx + .04, h - .26, k], [dx - .17, .24 + rand() * (h - .64), k])
      }
      for (let j = 0; j < 6; j++) {
        const y = .196 + rand() * .221
        m.tri('#384f5d', [-l + .24, y, k + .001], [l - .26, y + .07, k + .001], [l - .35, y + .036, k + .001])
      }
      m.surface = before
      m.tri('#86b7c9', [-l + .23, .23, k], [-l + .29, h - .31, k], [-l + .371, h - .45, k])
      if (middle && i === 2) {
        m.surface = tile.interlock
        m.wash('#152739', '#3a6576', [-.678, .229, k + .002], [.627, .229, k + .002], [.57, 1.71, k + .002], [-.655, 1.63, k + .002])
        m.surface = before
        // Three recurved tips showing through layers of slush.
        for (let j = -1; j <= 1; j++) m.at([j * .311, .62 - .12 * j * j, k + .005], 0, () => {
          m.lathe((u, b) => b === 2 ? deep : u % 2 ? '#264956' : '#1b3746',
            [[0, .163, .003], [.344, .128, .004], [.654, .094, .005, .062], [.885, .006, .002, .241]], 6)
        }, 1, -j * .126)
        m.surface = tile.interlock
        m.tri('#345462', [-.68, .43, k + .016], [.65, .71, k + .016], [-.45, .78, k + .016])
        m.tri('#699198', [-.72, .69, k + .018], [.56, 1.27, k + .018], [-.18, 1.01, k + .018])
        m.surface = before
      }
    })
  }
  m.box(K.iron, 0, .076, 0, w, .15, d)
  m.box(K.steel, 0, .161, 0, w, .043, d)
  lit(m, () => m.box(middle ? '#85b9c7' : '#537886', 0, h * .66, z + .031, w * .71, .098, .056))
}

export const ice: LaterRoom = {
  shell(m) {
    courses(m, 'ice', ['#455d69', '#3e5663', '#465664'], '#364852', 12, 9)
    for (const x of [-5, -2.5, 0, 2.5, 5]) m.box('#1d2e37', x, 4.858, 0, .25, .27, 13)
    // A cold-store carrier above the right block. One point just clears the ice.
    m.box(K.iron, 3.2, 4.824, -2.526, 1.592, .284, .281)
    m.box(K.steel, 3.2, 3.913, -2.526, .032, 1.779, .032)
    link(m, 3.2, 3.051, -2.526, .138, PI / 2)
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
    return [lamp(.2, 1.235, .581, 'cold', .826), lamp(3.2, .98, -.886, 'cold', .367 - .329 * fade)]
  },
  stirs: {
    at: [3.2, 2.993, -2.526],
    draw(m) {
      link(m, 0, -.101, 0, .177)
      for (const s of sides) {
        const z = s * .045
        m.beam(K.steel, [0, -.216, 0], [s * .427, -.396, z], .047)
        line(m, K.iron, .077, [s * .437, -.394, z], [-s * .656, -.993, z],
          [-s * .735, -1.178, z], [-s * .663, -1.359, z])
        wheel(m, K.rust, s * .417, -.402, z, .079, .091, 8)
        m.tri(K.bright, [-s * .711, -1.304, z], [-s * .649, -1.405, z], [-s * .463, -1.428, z])
        m.tri(K.steel, [-s * .711, -1.304, z], [-s * .621, -1.34, z + .037], [-s * .463, -1.428, z])
      }
      wheel(m, K.steel, 0, -.635, 0, .096, .207, 10)
      wheel(m, tar, 0, -.635, 0, .047, .217, 6)
    },
    pose(it, t) {
      const phase = t % 61 - 47
      const swing = Math.sin(phase * 3.73) * ease(phase * 1.34) * ease((4.753 - phase) * .331)
      it.rotation.y = -.44 + .369 * swing
      it.rotation.z = .063 * swing
    },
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

const firingLights = [-1.96, 4.37]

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

// Broadside of a horned shoulder. Each perforation is cut through the board.
// The backs of the holes are ragged, with splinters pointing towards the door.
function runningMark(m: Cut) {
  const back = '#161719', front = '#8a704e', rand = random(482)
  function plate(...points: [number, number][]) {
    for (const s of sides) {
      const p = (i: number): V => [...points[i]!, s * .033]
      for (let j = 2; j < points.length; j++) m.tri(s > 0 ? back : front, p(0), p(j - 1), p(j))
    }
    for (let j = 0; j < points.length; j++) {
      const a = points[j]!, b = points[(j + 1) % points.length]!
      m.quad(K.joint, [...a, -.033], [...a, .033], [...b, .033], [...b, -.033])
    }
  }
  // The two rows of cells line up with the lamp slot for part of each traverse.
  for (let row = 0; row < 2; row++) for (let j = 0; j < 5; j++) {
    const x = (j - 2) * .28, y = 1.767 + row * .24
    const cx = x + .115 * (rand() - .5), cy = y + .11 * (rand() - .5), r = .021 + .047 * rand()
    const rim = (i: number, z: number): V => {
      const [a, b] = arc(i, 8)
      return [cx + r * a, cy + r * b, z]
    }
    const edge = (i: number, z: number): V => {
      const [a, b] = arc(i, 8)
      return [x + Math.sign(Math.round(a)) * .14, y + Math.sign(Math.round(b)) * .12, z]
    }
    for (let i = 0; i < 8; i++) {
      for (const s of sides) {
        const z = .033 * s
        m.quad(s > 0 ? back : front, rim(i, z), rim(i + 1, z), edge(i + 1, z), edge(i, z))
      }
      m.quad(K.rust, rim(i, -.033), rim(i + 1, -.033), rim(i + 1, .033), rim(i, .033))
      if (i % 3 === 1) m.tri(K.lagging, rim(i, .034), rim(i + 1, .034), [cx + (rand() - .5) * .198, cy - .068, .087])
    }
  }
  plate([-.7, 2.127], [-.489, 2.34], [.123, 2.438], [.519, 2.36], [.7, 2.127])
  plate([-.7, 1.647], [.7, 1.647], [.551, 1.481], [-.338, 1.436])
  plate([-.7, 1.647], [-.7, 2.127], [-1.04, 2.231], [-1.263, 1.907], [-1.129, 1.585])
  plate([-.839, 2.11], [-1.159, 2.123], [-1.496, 1.748], [-1.434, 1.591], [-1.139, 1.647])
  plate([-.47, 2.172], [-.524, 2.598], [-.79, 2.687], [-.969, 2.535], [-1.038, 2.123])
  plate([-1.173, 2.022], [-1.608, 2.372], [-.938, 2.11])
  plate([-1.341, 1.881], [-1.523, 2.079], [-1.447, 1.735])
  plate([.7, 1.647], [.7, 2.127], [1.03, 1.865], [1.637, 1.547], [1.071, 1.597])
  for (const s of sides) {
    plate([s * .653, 1.69], [s * .194, 1.56], [s * .377, 1.281], [s * .603, 1.236])
    plate([s * .38, 1.336], [s * .612, 1.314], [s * .632, 1.116], [s * .369, 1.116])
    m.box(K.iron, s * .503, 1.157, 0, .356, .114, .182)
    wheel(m, K.steel, s * .503, 1.109, .072, .072, .103, 8)
  }
  // Only the shooter sees the scoring arcs and the darts still in the hide.
  for (const r of [.246, .389]) band(m, tar, -.41, 1.895, -.037, r, r - .038, 24, 0, 20)
  for (const x of [-.778, -.893, .253]) m.at([x, 1.971 + .244 * x, -.037], x * .28, () => dart(m, 0, 0, 0), [.747, .747, .446], 0, .349)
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
      m.at([-s * .166, 1.78, -.27], 0, () => aim(m, .544, s > 0 ? 10 : 18))
      // One tuft on the blind side.
      if (s < 0) m.at([.37, 1.92, .254], PI, () => dart(m, 0, 0, 0), [1.24, 1.24, .442], 0, .24)
    })
    m.at([0, 0, -5.4], PI, () => {
      baffle(m, 4.2, .8, .96)
      m.box(K.steel, 0, 1.039, 0, 4.117, .077, .124)
      for (const s of sides) {
        m.box(K.iron, s * 2, 1.121, 0, .14, .297, .331)
        m.box(K.iron, s * .672, 1.418, -.316, .057, .92, .064)
      }
      m.box(tar, 0, 1.782, -.32, 1.427, .237, .129)
      const before = m.surface
      m.surface = tile.lit
      m.panel('#c59657', 0, 1.777, -.251, 1.27, .171)
      m.surface = before
    })
    for (let i = 0; i < 7; i++) {
      const x = 1.46 + .067 * i, z = -6.56 + .159 * Math.sin(i * 31.9)
      m.at([x, .031, z], 2.16 * i, () => dart(m, 0, 0, 0), [.82, .4, .82])
    }
    for (const z of firingLights) {
      m.box(K.iron, 2.66, 4.827, z, 1.46, .284, .38)
      lit(m, () => m.box('#927a47', 2.66, 4.677, z, 1.21, .06, .181))
    }
  },
  lamps: () => [lamp(0, 1.832, -4.897, 'sodium', .482), ...firingLights.map(z => lamp(2.66, 3.97, z, 'sodium', .381))],
  thing(p) {
    const root = control('butts'), throwSwitch = breaker(root, p, 1.1, .45)
    const trolley = part(root, p, [1.5, 0, 0], m => m.at([0, 0, 0], 0, () => runningMark(m), [.88, 1, 1]))
    return { root, pose(share, since) {
      throwSwitch(share, since)
      const t = Math.min(since ?? 0, HALL_WORK.runs.drum)
      trolley.position.x = 1.5 + .514 * Math.sin(t * PI / 2.5) * ease(t) * ease(HALL_WORK.runs.drum - t)
    } }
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
  lit(m, () => wheel(m, '#d2bb89', .803, 1.285, -2.292, .123, .016))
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
      m.wash('#71552e', '#393630', [.49, .019, -2.467], [1.114, .019, -2.467], [2.69, .019, -6.71], [-.79, .019, -6.71])
      for (const s of sides) for (let i = 0; i < 22; i++) {
        const z = 2.56 + i * .212
        m.at([s * .942 + .003 * i * i, .012, z], s * .337 - .237, () => flat(m, i < 12 ? '#282726' : '#3f3f37', 0, 0, 0, .35, .093))
      }
      for (let i = 0; i < 12; i++) m.disc('#232729', -.632 + Math.sin(i * 7.35) * .763, .014, 2.648 + i * .098, i ? .078 : .408, i ? .053 : .311, 9, .207)
      flat(m, tar, 0, .012, 0, 2.47, 5.059)
      for (const s of sides) {
        m.box(K.iron, s * .917, .184, 0, .448, .367, 4.794)
        m.box(K.steel, s * .917, .351, 0, .457, .093, 4.8)
        m.box(K.ochre, s * 1.132, .213, 0, .043, .111, 4.8)
        for (const z of [-1.62, 1.564]) m.at([s * .902, .91, z], s * PI / 2, () => tyre(m))
      }
      lit(m, () => m.box('#688991', .915, .21, 2.41, .266, .107, .071))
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
  lamps: () => [lamp(.817, 1.278, -3.81, 'sodium', .621), lamp(.926, .451, 1.387, 'cold', .485)],
  thing(p) {
    const root = control('truck')
    // The loading men can sound the horn from outside. The copper line goes
    // past the cab to the two bells on the cab roof.
    part(root, p, [0, 1.3, 0], m => {
      m.box(K.iron, 0, .031, .173, .422, .472, .117)
      for (const x of [-.161, .161]) for (const y of [-.143, .183]) wheel(m, K.steel, x, y, .238, .026, .038, 6)
      wheel(m, tar, 0, 0, .233, .192, .088)
      band(m, brass, 0, 0, .281, .178, .147)
      line(m, K.rust, .031, [.119, .2, .24], [.136, .383, .253], [.334, .573, .226], [.334, 1.023, .219], [.48, 1.288, .106])
      m.box(K.iron, .641, 1.164, .089, .099, .408, .376)
      for (const s of sides) m.at([.419, 1.384, .09 + s * .097], 0, () => {
        m.lathe((_, j) => j === 2 ? K.rust : K.steel,
          [[0, .054, .054], [.061, .066, .066], [.14, .031, .031], [.376, .066, .066], [.483, .094, .094]], 10, false)
        m.disc(tar, 0, .482, 0, .089, .089, 10)
      }, [1, 1 + s * .153, 1], -PI / 2)
    })
    const button = part(root, p, [0, 1.3, .39], m => {
      wheel(m, K.steel, 0, 0, -.077, .094, .172)
      wheel(m, K.ochre, 0, 0, 0, .142, .061, 16)
      wheel(m, brass, 0, 0, .031, .122, .017, 16)
      lit(m, () => band(m, '#aa8245', 0, 0, .044, .113, .084))
      wheel(m, K.lagging, 0, 0, .045, .078, .012)
      // The raised horn on the button, worn away at the mouth.
      m.panel(K.joint, -.031, 0, .052, .041, .022)
      m.quad(K.joint, [-.014, -.011, .052], [.041, -.047, .052], [.041, .043, .052], [-.014, .011, .052])
    })
    const tongue = part(root, p, [-.41, 2.296, .213], m => {
      m.box(K.bone, 0, -.284, 0, .103, .61, .025)
      m.box(brass, 0, -.592, 0, .136, .103, .04)
      m.box(tar, 0, -.601, .017, .071, .05, .014)
    })
    return { root, pose(share, since) {
      const t = since ?? 0
      button.position.z = .39 - .084 * (since === null ? share : 1 - ease((t - .14) / .41))
      tongue.rotation.z = .36 * Math.sin(6.76 * t) * Math.exp(-.883 * t)
    } }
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
