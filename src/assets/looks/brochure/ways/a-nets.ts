import { Group } from 'three'
import { Cut, PI, random, tile, type V } from '../ink.ts'
import { K, pipe } from '../keeper.ts'
import { ceiling, flat, lamp, landing, part, shine, sides, strand, type Passage } from './a-common.ts'

const cord = '#958d72', splice = '#ef7632', rope = '#c3b991', ink = '#142328', zinc = '#67838b'
const ledge = ['#283e48', '#425b60', '#36464e', '#29393f', '#526671', '#29414b']
const planks = ['#756655', '#655847', '#756d61', '#827665', '#575245']

// Follow the same fracture across the joins. Keep the ledges on the gorge side of the walking limit.
function rock(m: Cut, w: number, kind: number, height = 6.2) {
  const rand = random(296 + kind), nx = Math.ceil(w / .86)
  const points = [-4, 0, .64, 1.66, 2.43, height].map((h, j) =>
    Array.from({ length: nx + 1 }, (_, i): V => {
      const f = Math.sin(i * PI / nx)
      return [w * (i / nx - .5) + .49 * (rand() - .5) * f, h + (j === 0 || j === 1 || j === 5 ? 0 : (rand() - .5) * .59 * f),
        (j === 0 || j === 1 ? 0 : .029 + rand() * .272) * f]
    }))
  for (let j = 0; j < 5; j++) for (let i = 0; i < nx; i++) {
    const a = points[j]![i]!, b = points[j]![i + 1]!, c = points[j + 1]![i + 1]!, d = points[j + 1]![i]!
    m.tri(ledge[Math.floor(rand() * 6)]!, a, b, c)
    m.tri(ledge[Math.floor(rand() * 6)]!, a, c, d)
    if (j < 2 || j > 3 || i === 0) continue
    const [x, y, z] = a
    m.tri('#142830', [x, y, z + .006], [x + .072, y + .044, z + .019], [d[0], d[1], d[2] + .002])
    if (kind < 4) {
      const f = (i + j + kind) % 3 ? .43 : .82
      m.tri('#88a7aa', [x, y, z + .01], [x + .015, y, z + .016],
        [x + f * (d[0] - x), y + f * (d[1] - y), z + f * (d[2] - z) + .01])
    }
  }
}

function deck(m: Cut, w: number, depth: number, n: number, kind: number) {
  const rand = random(403 + kind)
  for (let i = 0; i < n; i++) {
    const left = w * (i / n - .5), dx = w / n, x = left + .5 * dx
    const a = left + (i ? .013 : 0), b = left + dx - (i === n - 1 ? 0 : .013)
    const d = depth / 2, col = planks[(i * 3 + kind) % 5]!
    m.surface = tile.lip
    flat(m, col, (a + b) / 2, 0, 0, b - a, depth)
    if (kind < 4) {
      flat(m, '#a4aaa2', a + .009, .002, 0, .018, depth)
      const v = rand() * .43 - .23
      m.tri('#473934', [x + .063, .003, d - .16], [x + .034, .003, d - .6], [x + .054, .003, v - .89])
      m.tri('#9c9583', [x - .073, .003, -d + .01], [x - .043, .003, -d + .06], [x - .049, .003, v + .221])
    }
    m.surface = tile.enamel
    for (const u of [a, b]) if (Math.abs(u) < w / 2 - .001)
      m.quad('#372e26', [u, -.096, -d], [u, -.096, d], [u, 0, d], [u, 0, -d])
    if (kind !== 6) m.panel('#524138', (a + b) / 2, -.048, d, b - a, .096)
    for (const s of sides) {
      const z = s * (d - .232), u = x - .057 + rand() * .104
      flat(m, ink, u, .004, z, .041, .046)
      m.tri('#40372b', [u - .016, .001, d * s], [u + .014, .001, d * s], [x + .054, .001, s * (d - .413 - .65 * rand())])
    }
  }
}

function bell(m: Cut, a: V) {
  m.at(a, -.41, () => {
    for (const s of sides) {
      strand(m, rope, [0, 0, 0], [s * .046, -.096, -.059], .012)
      strand(m, cord, [s * .046, -.096, -.059], [0, -.146, -.068], .012)
    }
    m.lathe((_, j) => ['#ffd779', '#bf7d2e', '#f6b743'][j]!, [[-.288, .092, .092, 0, -.068], [-.265, .086, .086, 0, -.068],
      [-.185, .057, .057, 0, -.068], [-.15, .027, .027, 0, -.068]], 6, false)
    m.tri(K.ochre, [-.031, -.262, -.068], [.031, -.27, -.068], [0, -.346, -.068])
  })
}

// The diamonds hang by their corners. Load the headrope and belly the mesh towards the sea.
function net(m: Cut, w: number, h: number, cols: number, rows: number, kind: number) {
  const at = (i: number, j: number): V => {
    const u = i / cols, v = j / rows, f = Math.sin(u * PI)
    const sag = f * (.23 + .096 * Math.sin(5 * u + kind))
    return [(u - .5) * w + .102 * Math.sin(v * PI) * f, h * v - sag * v + .079 * f * Math.sin(PI * v * 2),
      f * (.04 * Math.cos(PI * i / 2) + .17 * Math.sin(PI * v)) * Math.sin(PI * v)]
  }
  const k = 4 + kind % 3 * 2
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j < rows; j++) if ((i + j) % 2 === 0) {
      for (const s of sides) {
        if (i + s < 0 || i + s > cols) continue
        const mend = kind > 0 && kind < 4 && Math.hypot(i + .5 * s - k, j - 4) < 1.83
        const r = mend ? .027 : .016
        strand(m, mend ? splice : s > 0 ? cord : rope, at(i, j), at(i + s, j + 1), r, r, w / 2)
      }
    }
    if (i < cols && i % 2 === 0) {
      for (const j of [0, rows]) strand(m, j ? rope : cord, at(i, j), at(i + 2, j), .042, .042, w / 2)
      if (i > 0) {
        const a = at(i, rows)
        strand(m, i === 4 ? splice : cord, a, [a[0], h, 0], .023)
      }
    }
  }
  if (kind > 3 || kind === 0) return
  if (kind === 1) for (const i of [3, 5, 9]) bell(m, at(i, i === 5 ? 7 : 5))
  const a = at(k, 4)
  m.at(a, .127, () => {
    for (const s of sides) {
      m.quad(s > 0 ? '#b74b2b' : '#e47739', [0, .04, -.021], [.147 * s, -.045, -.084], [.21 * s, -.19, -.104], [.07 * s, -.25, -.145])
      m.tri(s > 0 ? '#8a3522' : splice, [.21 * s, -.19, -.104], [.07 * s, -.25, -.145], [.304 * s, -.414, -.126])
    }
  })
  for (let j = 0; j < 3; j++) strand(m, K.bone, at(k - 1, 3 + j), at(k + 1, 3 + j), .014)
}

function bay(m: Cut, kind: number) {
  deck(m, 4, 3.2, 14, kind)
  m.at([0, 0, -1.6], 0, () => {
    m.surface = tile.lip
    rock(m, 4, kind)
    m.surface = tile.enamel
  })
  m.at([0, 0, 1.6], 0, () => net(m, 4, 2.7, 14, 10, kind))
  if (kind !== 1) {
    // Patches of water and the long reflection broken up by the plank ends.
    const rand = random(28 + kind)
    m.surface = tile.lip
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 4 / 14, z = rand() * .327 - 1.166
      m.disc(i % 2 ? '#516366' : '#435457', x, .005, z, .107, .123 + rand() * .177, 7, .087)
      m.tri('#c2c3b1', [x + .066, .007, z], [x + .078, .007, z - .107], [x + .086, .007, z + .05])
    }
    m.surface = tile.enamel
  }
  // Run both stringers right through the joins, with no end caps in the next cut.
  for (const [col, y, z, h, d] of [[K.iron, 2.78, 1.565, .08, .0875], [ink, -.164, 1.383, .073, .093]] as const) {
    for (const s of sides) {
      m.panel(col, 0, y, z + s * d, 4, 2 * h)
      flat(m, col, 0, y + s * h, z, 4, 2 * d)
    }
  }
  m.box('#414942', -1.913, 1.353, 1.528, .148, 2.735, .149)
  for (const y of [.18, 2.51]) m.box(zinc, -1.913, y, 1.522, .174, .154, .188)
  for (const x of [-1.9, .124]) {
    m.box(K.iron, x, -.146, -.006, .15, .112, 3.166)
    m.beam(ink, [x, -2.73, -1.534], [x, -.18, 1.324], .173)
  }
  if (kind === 3) {
    m.box('#554738', 0, 2.826, -.062, .226, .252, 3.066)
    for (const s of sides) {
      m.box(K.iron, 0, 2.836, s * 1.386, .277, .267, .175)
      for (let i = 0; i < 5; i++) {
        const z = .091 * s + (i - 2) * .064
        m.tri('#d9ae6e', [.114 * s, 2.884, z], [.114 * s, 2.719, z + .041], [.114 * s, 2.7, z + .068])
      }
    }
  }
}

function cage(m: Cut) {
  m.box(K.iron, 0, .246, 0, .108, .403, .119)
  m.box(ink, 0, .073, 0, .319, .107, .273)
  m.box(ink, 0, -.231, 0, .298, .069, .24)
  shine(m, () => m.box('#ade7fc', 0, -.09, 0, .211, .239, .166))
  for (const s of sides) m.box(zinc, .096 * s, -.078, 0, .024, .304, .19)
}

function corner(m: Cut, plus: boolean) {
  deck(m, 3.2, 3.2, 10, 4)
  for (const [x, z, yaw] of [[1.6, 0, PI / 2], [0, plus ? -1.6 : 1.6, plus ? PI : 0]] as const) {
    m.at([x, 0, z], yaw, () => {
      net(m, 3.2, 2.7, 10, 10, 4)
      m.box(K.iron, 0, 2.78, 0, 3.194, x ? .158 : .16, .16)
      m.box(ink, 0, -.141, -.077, 3.191, x ? .136 : .14, .17)
    })
  }
  // The inside arris is the meeting of the two faces of the cliff.
  const inner = plus ? 1 : -1
  for (let j = 0; j < 5; j++) {
    const p = (i: number, t: number): V => {
      const r = .186 + .071 * Math.cos(i * 9)
      return [-1.6 + r * Math.cos(t), i * .846, inner * (1.6 - r * Math.sin(t))]
    }
    for (let i = 0; i < 3; i++) {
      const a = i * PI / 6, b = (i + 1) * PI / 6
      m.quad(ledge[i + j % 3]!, p(j, a), p(j, b), p(j + 1, b), p(j + 1, a))
    }
  }
  m.box(K.iron, 1.488, 1.372, plus ? -1.482 : 1.482, .19, 2.754, .203)
  m.at([1.431, 2.312, 0], PI / 2, () => cage(m))
}

export function beyond(m: Cut) {
  flat(m, '#23586b', 0, -26, 34.5, 4, 51)
  m.wash('#4a829c', '#172d47', [-2, -26, 60], [2, -26, 60], [2, 14, 60], [-2, 14, 60])
  const rand = random(710)
  // A stepped face below a sliver of storm sky. Its ends share a profile.
  const face = [[-26, 23], [-17, 18], [-9, 12], [-6, 10], [-5.6, 13], [-2.3, 12.4], [-.56, 11.4], [.2, 14], [1.37, 14.7]] as const
  const points = face.map(([y, z]) => Array.from({ length: 5 }, (_, i): V =>
    [i - 2, y + (y === -26 ? 0 : Math.sin(PI * i / 4)) * (rand() - .5) * (y < -2 ? 1.55 : .69), z + Math.sin(PI * i / 4) * (rand() - .5) * 1.56]))
  for (let j = 1; j < points.length; j++) for (let i = 0; i < 4; i++) {
    const a = points[j - 1]!, b = points[j]!
    m.tri(j === 4 || j === 7 ? '#698b94' : ledge[(i + j) % 6]!, a[i]!, a[i + 1]!, b[i]!)
    m.tri(ledge[(i * 3 + j) % 6]!, a[i + 1]!, b[i]!, b[i + 1]!)
  }
  for (let i = 0; i < 13; i++) flat(m, '#8baebf', rand() * 2.8 - 1.4, -25.92, 9.4 + rand() * 11, .26 + rand() * .91, .12)
  // Ridges in the mist above the lip of rock. Two torn curtains hang
  // from spars on the far face, dwindling to a handful of cords.
  for (const [z, top, col] of [[19, 3, '#365b73'], [24, 5.7, '#527892']] as const) {
    m.wash(col, '#193547', [-2, top, z], [2, top, z], [2, -4, z], [-2, -4, z])
    m.tri(col, [-2, top, z], [2, top, z], [.8, top + .53, z])
  }
  m.beam(ink, [-1.63, 1.96, 9.55], [-1.63, .907, 14.338], .127)
  m.beam(ink, [-1.769, 1.956, 9.55], [1.826, 1.733, 9.55], .093)
  for (const s of sides) {
    const p = (i: number, j: number): V => [s * (.203 + i * .313 + j * .065), 1.83 - .109 * s - j * (.82 + .079 * s) - .153 * Math.sin(i * .72), 9.55 + j * .233]
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (i + j < 6) {
      strand(m, '#223d48', p(i, j), p(i + 1, j + 1), .025)
      strand(m, '#263944', p(i + 1, j), p(i, j + 1), .018)
    }
  }
}

function foot(m: Cut) {
  m.at([0, 0, -.6], 0, () => deck(m, 4, 4.2, 15, 6))
  landing(m, w => rock(m, w, 1, 2.7))
  ceiling(m, (w, d) => {
    flat(m, ink, 0, 2.7, 0, w, d)
    const n = Math.ceil(w / .34)
    for (let i = 0; i < n; i++) flat(m, planks[i % 5]!, (i + .5) * w / n - w / 2, 2.696, 0, w / n - .018, d)
  })
  for (const s of sides) {
    m.box(K.iron, s * .742, 2.592, -.6, .156, .223, 4.16)
    m.box(K.iron, s * .747, 1.311, -.737, .192, 2.618, .176)
    m.box(K.steel, s * .757, .176, -.746, .231, .34, .204)
  }
  m.at([.704, 2.145, .577], 0, () => cage(m))
  // An outcrop directly behind the rungs, up through the well.
  m.box(ink, 0, 1.35, -1.387, 1.301, 2.72, .95)
  for (let i = 0; i < 3; i++) m.at([0, 0, 0], i * PI / 2, () => {
    const rand = random(71 + i)
    const a = i === 0 ? 0 : 2.7
    for (let j = 0; j < 9; j++) for (let k = 0; k < 3; k++) {
      const y = a + (6 - a) * j / 9, h = (6 - a) / 9, x = k * (1.3 / 3) - .65, d = 1.3 / 3
      const p: V = [x + rand() * d, y + rand() * h, -.662 - .18 * rand()]
      const corners: V[] = [[x, y, -.65], [x + d, y, -.65], [x + d, y + h, -.65], [x, y + h, -.65]]
      for (let q = 0; q < 4; q++) m.tri(ledge[Math.floor(rand() * 6)]!, corners[q]!, corners[(q + 1) % 4]!, p)
    }
  })
  // The well net is fast to all four edges, with open air beyond.
  m.at([.65, 2.7, 0], PI / 2, () => {
    net(m, 1.3, 3.3, 6, 14, 5)
    for (const s of sides) m.box(K.iron, .686 * s, 1.646, .048, .072, 3.308, .087)
    m.box(K.iron, 0, 3.238, .066, 1.335, .124, .096)
  })
  for (let i = 0; i <= 18; i++) {
    const y = .3 + i * 5.7 / 18
    pipe(m, i % 5 ? K.steel : K.ochre, -.289, .289, y, -.62, .027, 7)
    for (const s of sides) {
      m.box(K.iron, s * .263, y, -.739, .063, .057, .266)
      m.panel(zinc, s * .222, y, -.591, .042, .044)
    }
  }
}

const mouth: Passage['mouth'] = press => {
  const root = new Group()
  part(root, press, [0, 0, 0], m => {
    const rand = random(109)
    for (let i = 0; i < 13; i++) {
      // 485: the lip of the rock, low: as high as a chair's back it was taken for a row of chairs.
      const x = i * .27 - 1.62, y = .15 + rand() * .2 + .05 * Math.abs(x), z = -1.394 + rand() * .102
      m.lathe((k, j) => ledge[(k + i + 3 * j) % 6]!, [[.001 * i, .347, .361, x, z], [y * .54, .329, .33, x + .034, z], [y, .204, .205, x - .067, z - .067]], 5)
    }
    m.box(K.joint, 0, .24, -.914, 2.56, .475, .618)
    m.box(K.shade, 0, .292, .746, 2.91, .584, .288)
    flat(m, '#050e13', 0, .007, 0, 1.2, 1.2)
    for (const s of sides) {
      m.box(K.shade, .936 * s, .279, -.003, .668, .558, 1.228)
      m.box(K.iron, .714 * s, .59, .016, .22, .11, 1.721)
      m.box(K.steel, .73 * s, .627, .007, .107, .063, 1.684)
      m.box(ink, 1.178 * s, .401, .004, .138, .352, 1.693)
      for (let i = 0; i < 5; i++) {
        m.box(K.ochre, s * 1.17, .518, .698 - .317 * i, .46, .113, .144)
        m.post(K.bright, .731 * s, .675, .664 - .32 * i, .041, .046, .041, 6)
      }
      shine(m, () => {
        flat(m, '#8aeaff', .601 * s, .553, 0, .032, 1.22)
        m.panel('#9cf2ff', s * .424, .704, .633, .143, .018)
      })
    }
    for (let i = 0; i < 27; i++) {
      const x = rand() * 2.83 - 1.415, h = .092 + rand() * .36, d = i % 3 ? .892 : .894
      m.tri(i % 3 ? '#4e584f' : '#845c39', [x, .571, d], [x + .044, .571, d], [x + .01, h, d])
    }
    // The bolt passes through the keeper on the right cheek. The lid takes
    // both guides with it once the shoulder of the bar has cleared it.
    m.box(K.iron, .574, .792, .77, .102, .359, .143)
    m.box(K.steel, .569, .976, .743, .127, .168, .167)
    m.box(ink, .568, .974, .803, .098, .106, .075)
    m.box(K.iron, 0, .576, .762, 1.389, .095, .268)
    m.box(ink, 0, .591, -.729, 1.405, .165, .197)
    shine(m, () => {
      // 485: light comes up the shaft, so that from every side the lid is black bars over a hole and no desk's top.
      flat(m, '#1c5468', 0, .012, 0, 1.18, 1.18)
      for (const s of sides) m.wash('#2a7690', '#7fd4ea', [.598 * s, .015, -.6], [.598 * s, .015, .6], [.598 * s, .55, .6], [.598 * s, .55, -.6])
      m.wash('#2a7690', '#7fd4ea', [-.6, .015, -.598], [.6, .015, -.598], [.6, .5, -.598], [-.6, .5, -.598])
      m.wash('#2a7690', '#7fd4ea', [.6, .015, .598], [-.6, .015, .598], [-.6, .5, .598], [.6, .5, .598])
      m.panel('#68c6e6', 0, .522, .898, 1.14, .049)
      m.panel('#4baac5', 0, .425, -.591, 1.18, .116)
      flat(m, '#5092ae', 0, .024, -.327, 1.16, .045)
      flat(m, '#78b3ce', 0, .026, .311, 1.16, .042)
    })
  })
  const lid = part(root, press, [0, .682, -.626], m => {
    for (let j = -4; j <= 4; j++) {
      const x = j * .131
      m.box(ink, x, 0, .656, .048, .078, 1.328)
      flat(m, zinc, x - .011, .04, .656, .016, 1.313)
    }
    for (const z of [.016, .626, 1.246]) m.box(K.iron, 0, .007, z, 1.241, .105, .112)
    for (const s of sides) m.box(zinc, .466 * s, .04, .007, .197, .127, .19)
    for (const x of [-.409, -.211]) {
      m.box(K.iron, x, .166, 1.366, .127, .302, .128)
      m.box(zinc, x, .284, 1.362, .131, .159, .181)
    }
  })
  const bolt = part(lid, press, [0, .299, 1.374], m => {
    pipe(m, K.bright, -.463, .644, 0, 0, .053)
    m.beam(K.ochre, [.35, 0, -.026], [.35, .069, .152], .084)
    pipe(m, splice, .207, .491, .069, .152, .068)
    for (let i = 0; i < 6; i++) {
      const x = .268 + i * .032
      m.at([x, .069, .152], 0, () => m.lathe('#ffcc78', [[-.006, .071, .071], [.006, .071, .071]], 7, false), 1, -PI / 2)
    }
    for (const x of [.219, .479]) pipe(m, K.bone, x - .028, x + .028, .069, .152, .074)
  })
  return { root, pose(loose, open) {
    bolt.position.x = -.29 * loose
    lid.rotation.x = -1.59 * open
  } }
}

const curtain: Passage['curtain'] = press => {
  const root = new Group()
  const leaves = sides.map(s => part(root, press, [s * .58, 0, -.152], m => {
    for (let i = -3; i <= 3; i++) {
      m.box(i % 2 ? zinc : K.iron, .168 * i, 1.428, 0, .055, 2.716, .064)
      m.panel('#8a9d98', .168 * i + .018, 1.428, .034, .013, 2.68)
    }
    for (const y of [.133, .988, 2.61]) m.box(K.iron, 0, y, 0, 1.157, .134, .096)
    m.box(zinc, -.533 * s, 1.433, 0, .086, 2.787, .122)
    for (const t of sides) m.at([t * .424, .086, 0], 0, () => m.post(ink, 0, 0, 0, .084, .141), 1, 0, PI / 2)
    m.box(splice, -.521 * s, 1.296, .069, .078, .349, .086)
  }))
  return { root, pose(share) { leaves.forEach((leaf, i) => { leaf.position.x = sides[i]! * (.58 + 1.164 * share) }) } }
}

export const nets: Passage = {
  bay, corner, foot, mouth, curtain,
  mouthLamp: lamp(0, 1.209, .76, 'cold', 1.65),
  lamps: (at, _kind, _seconds, flash) => at === 'foot' ? [lamp(.704, 1.984, .577, 'cold', 1.78)]
    : at === 'corner' ? [lamp(1.115, 2.189, 0, 'cold', 1.86)]
      : flash > .012 ? [lamp(0, 3.69, 6.7, 'sky', flash * 7.4)] : [],
}
