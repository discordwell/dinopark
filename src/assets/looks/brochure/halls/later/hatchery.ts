import { LATER } from '../../../../../core/data/laterHalls.ts'
import { type Cut, PI, random } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { clamp, flat, lamp, sides } from '../a-common.ts'
import { courses, lens } from './works.ts'
import type { LaterRoom } from './seam.ts'

const teal = '#2e655f', ivory = '#f3e3b9', clay = '#ae5431', night = '#14232a', yolk = '#ffba44'

function ease(x: number) {
  const v = clamp(x)
  return v * v * (3 - 2 * v)
}

function candled(m: Cut, on: boolean, shell: string) {
  const draw = () => m.lathe((i, row) => on ? ['#ffbd46', '#ff912e', '#ad491e'][row]! : i % 3 ? shell : '#bfa883',
    [[0, .117, .119], [.17, .216, .206], [.308, .205, .196], [.495, .076, .074]], 6)
  if (on) lens(m, draw)
  else {
    draw()
    for (const s of sides) {
      m.panel('#82634b', -.041, .237, s * .188, .039, .046)
      m.panel('#82715a', .052, .328, s * .157, .061, .039)
    }
  }
  if (on) {
    // The dark fork inside the shell.
    for (const s of sides) {
      m.tri('#6c3328', [s * .197, .165, -.103], [s * .197, .165, -.053], [s * .187, .308, .031])
      m.tri('#6c3328', [s * .184, .22, -.059], [s * .19, .243, -.051], [s * .184, .257, -.104])
    }
  }
}

// A single egg per well. The rack scans a whole clutch from below.
function clutch(m: Cut, bank: number) {
  const cold = bank === 1 || bank === 2, rand = random(bank + 82)
  flat(m, '#283332', 0, .009, 0, 1.137, 3.161)
  for (const s of sides) for (const t of sides) {
    m.box(teal, .432 * s, 1.21, 1.438 * t, .113, 2.42, .104)
    m.box(K.iron, .432 * s, .14, 1.438 * t, .136, .28, .125)
  }
  for (const t of sides) {
    if (t === (bank < 2 ? 1 : -1)) {
      m.panel('#315952', 0, 1.218, t * 1.427, .842, 2.11)
      for (let j = 0; j < 3; j++) m.panel('#819c87', -.323, .52 + .677 * j, t * 1.447, .06, .317)
    }
    m.box(teal, 0, 2.29, 1.438 * t, .916, .15, .1)
    m.panel(K.bone, 0, 2.29, 1.496 * t, .34, .06)
  }
  for (let j = 0; j < 3; j++) {
    const y = .269 + j * .682, on = !cold && (bank === 0 ? j === 1 : j === 0)
    m.box(K.iron, 0, y, 0, 1, .103, 2.793)
    flat(m, K.steel, 0, y + .054, 0, 1.012, 2.798)
    for (const s of sides) {
      m.box(teal, s * .474, y + .106, 0, .058, .101, 2.783)
      m.panel(K.bone, 0, y + .102, s * 1.406, .938, .116)
      m.box(K.steel, 0, y, s * 1.441, .441, .076, .099)
      m.panel(on ? clay : K.joint, 0, y, s * 1.494, .215, .039)
      if (on) lens(m, () => m.box('#fda83e', s * .481, y + .157, 0, .051, .018, 2.57))
    }
    for (let k = 0; k < 4; k++) {
      const z = -.998 + .66 * k, x = (rand() - .5) * .27
      m.disc(night, bank === 0 && j === 1 && k === 0 ? 0 : x, y + .058, z, .306, .292, 5)
      if (bank === 0 && j === 1 && k === 1) {
        // The retaining ring is still closed over the empty lens.
        m.at([x, y + .233, z], 0, () => {
          m.lathe(K.ochre, [[-.031, .236, .236], [.034, .236, .236], [.034, .18, .18], [-.031, .18, .18]], 9, false)
          for (const s of sides) m.box(K.bright, .218 * s, -.075, 0, .052, .178, .055)
        })
        lens(m, () => m.disc(yolk, x, y + .075, z, .187, .187, 8))
        continue
      }
      const shell = rand() > .6 ? '#bfbe94' : '#e2d6ae'
      const size = 1 + rand() * .091, lean = (rand() - .5) * .57
      if (bank === 0 && j === 1 && k === 0) continue // loose in its well
      m.at([x, y + .069, z], 0, () => candled(m, on, shell), size, lean)
    }
  }
}

function viewer(m: Cut) {
  // Contact prints hung on a light box. Only a trace left on the last one.
  m.box(teal, 0, 1.175, .339, 2.51, 2.34, .654)
  m.box(K.iron, 0, 1.545, .676, 2.411, 1.4, .105)
  lens(m, () => m.panel('#c5efc1', 0, 1.545, .734, 2.293, 1.297))
  for (const s of sides) {
    m.box(K.steel, .582 * s, .479, .675, .984, .38, .104)
    m.box(K.iron, .582 * s, .52, .757, .432, .061, .068)
  }
  for (let j = -1; j <= 1; j++) m.at([.721 * j, 1.524, .753], 0, () => {
    lens(m, () => {
      m.panel('#516f65', 0, 0, 0, .69, 1.011)
      m.at([0, 0, .008], 0, () => {
        m.disc('#b9d9aa', 0, 0, 0, .285, .421, 12)
        m.disc(j > 0 ? '#a3c7a2' : '#557a70', 0, .007, 0, .264, .389, 12)
        if (j < 1) m.disc('#2a4341', -.029, .014, .129, .171, .137 + .042 * j, 9, .22)
      }, 1, 0, PI / 2)
    })
    m.box(K.iron, 0, .516, .032, .211, .133, .067)
  }, 1, j === 1 ? -.082 : 0)
  m.box(K.steel, 0, .86, .731, 2.554, .08, .324)
}

export const trays: LaterRoom = {
  shell(m) {
    courses(m, 'trays', '#243433', K.iron, ['#758882', '#6e8077', '#657973', '#718781'], 11, 17)
    m.at([-1.25, 1.059, -4.134], .417, () => {
      m.beam(K.steel, [-.035, 0, 0], [.038, -.208, 0], .023)
      m.box(ivory, .038, -.267, 0, .021, .195, .174)
      m.box(clay, .038, -.311, 0, .028, .051, .176)
    })
    LATER.trays.solids.forEach(({ x, z }, i) => m.at([x, 0, z], 0, () => clutch(m, i)))
    for (const s of sides) {
      m.box(K.joint, s * 1.75, 4.83, 0, 1.016, .31, 17)
      flat(m, K.lagging, s * 1.113, .008, 0, .057, 11)
      for (const z of [-4.92, 1.96]) {
        m.box(teal, s * 1.75, 3.623, z, .49, 2.212, .423)
        m.box(K.iron, s * 1.75, 2.471, z, .891, .229, .652)
      }
    }
    for (const s of sides) {
      for (let j = 0; j < 13; j++) flat(m, '#91a292', s * 1.732, .009, -1.48 + j * .099, .735, .047)
    }
    m.box(K.iron, 0, 2.34, 2.23, 4.42, .229, .158)
    for (let j = -8; j <= 8; j++) m.box(j % 2 ? '#475e56' : teal, .253 * j, 3.687, 2.23, .228, 2.621, .083)
  },
  lamps: () => [lamp(-1.54, 1.231, -4.451, 'brood', 1.29), lamp(1.603, .466, .41, 'ember', 1.19)],
  piece: viewer,
  pieceLamps: [lamp(0, 1.63, .819, 'cold', .48)],
  stirs: {
    at: [-1.75, 1.02, -4.798],
    draw(m) { candled(m, true, ivory) },
    pose(it, t) {
      // A soft knock, a wait, a harder double knock. Rock on the foot
      // of the shell rather than turning the entire tray.
      const u = (t + 38) % 59
      const tap = (start: number) => {
        const a = u - start
        return a < 0 || a > .94 ? 0 : Math.sin(a * 15) * Math.exp(-a * 3.65) * (1 - ease((a - .65) / .29))
      }
      const angle = .18 * tap(0) + .307 * tap(1.86) - .177 * tap(2.33)
      it.rotation.z = .087 + angle
      it.position.y = 1.02 + .108 * Math.abs(angle)
    },
  },
}

const pine = '#b68049', bark = '#604128', chaff = '#d09942'

function wicket(m: Cut) {
  for (let j = 0; j < 3; j++) m.box(teal, -.681, .412 + j * .251, 0, 1.363, .224, .068)
  m.beam('#75a18c', [-1.317, .953, -.052], [-.076, .31, -.052], .097)
  m.box(K.ochre, -1.232, .886, -.084, .239, .076, .055)
  for (const y of [.414, .913]) m.box(K.iron, -.121, y, -.061, .362, .093, .065)
}

// The small gate folds IN. A loose breast board keeps the deep litter in the pen.
function pen(m: Cut, n: number) {
  const rand = random(167 + n), open = n === 1
  flat(m, '#3b2c1d', 0, .009, 0, 2.986, 2.356)
  m.box(bark, 0, .134, 0, 2.751, .256, 2.135)
  m.box('#94632f', 0, .301, 0, 2.61, .12, 2.11)
  for (const s of sides) {
    for (const t of sides) {
      m.box(bark, 1.316 * s, .561, t * 1.003, .162, 1.122, .17)
      m.box(teal, 1.316 * s, 1.112, t * 1.003, .181, .141, .184)
    }
    for (let j = 0; j < 4; j++) {
      m.box(j % 2 ? pine : '#9d7244', 1.284 * s, .219 + j * .21, 0, .107, .191, 2.025)
      m.box(j % 2 ? pine : '#a37743', 1.006 * s, .219 + j * .21, -1.024, .636, .198, .089)
    }
    m.box(bark, s * .723, .497, -1.025, .105, .994, .11)
  }
  for (let j = 0; j < 6; j++) m.box(j % 2 ? pine : '#865c36', 0, .211 + .211 * j, 1.014, 2.665, .196, .107)
  if (!open) m.at([.687, 0, -1.039], 0, () => wicket(m))
  else {
    m.post(K.ochre, .687, .702, -1.039, .047, .742)
    m.box(K.iron, -.692, .886, -1.074, .159, .109, .065)
  }
  for (let i = 0; i < 282; i++) {
    const a = i * 2.43, r = .34 + .666 * rand(), x = 1.166 * r * Math.cos(a), z = .947 * r * Math.sin(a)
    m.tri(i % 3 ? chaff : '#f7d378', [x, .36, z], [x + .081, .365, z - .109], [x + .51 * rand() - .27, .4 + r * rand() * .274, z + .3 * rand()])
  }
  // A pressed hollow. One has two, the second much smaller.
  m.disc('#73502c', 0, .366, 0, .61, .431, 11, .15)
  if (n === 3) m.disc('#54351f', .68, .367, -.34, .242, .182, 9)
}

function radiant(m: Cut, y: number, off: boolean) {
  for (const s of sides) m.beam(K.iron, [.451 * s, y + (off ? s * .101 : 0), 0], [.333 * s, 4.923, 0], .033)
  m.at([0, y, 0], 0, () => {
    m.box(clay, 0, .113, 0, 1.419, .156, .556)
    m.box(K.iron, 0, .023, 0, 1.486, .096, .66)
    for (let j = -1; j <= 1; j++) {
      const rod = () => pipe(m, off ? K.steel : j ? '#c86f2c' : '#f7b960', -.648, .648, -.077, j * .19, .064, 6)
      if (off) rod()
      else lens(m, rod)
    }
    for (const s of sides) m.box(K.iron, s * .669, -.089, 0, .073, .167, .671)
  }, 1, off ? .22 : 0)
}

function milk(m: Cut) {
  // Warm milk, gravity fed. The last teat is tied off.
  m.box(teal, 0, 1.987, .105, 2.73, .333, .197)
  for (let i = -1; i <= 1; i++) {
    const x = .826 * i
    m.lathe((_, j) => [K.steel, K.bright, ivory, K.steel, teal][j]!,
      [[1.409, .076, .076, x, .353], [1.531, .26, .261, x, .353], [1.594, .29, .29, x, .353],
        [2.288, .29, .29, x, .353], [2.35, .288, .288, x, .353], [2.469, .148, .148, x, .353]], 10)
    m.box(K.iron, x, 1.352, .351, .141, .145, .152)
    m.box(K.ochre, x, 1.352, .461, .31, .055, .07)
    const y = i < 1 ? .48 : .96
    m.beam('#ebc687', [x, 1.33, .356], [x + .123, y, .48], .054)
    m.beam('#ebc687', [x + .123, y, .48], [x - .05, y - .097, .51], .059)
    m.post(teal, x - .065, y - .147, .503, .151, .092, .08)
    m.post(clay, x - .065, y - .252, .503, .043, .15, .09)
    if (i === 1) m.box(bark, x + .056, 1.137, .426, .137, .063, .106)
  }
}

export const nursery: LaterRoom = {
  shell(m) {
    courses(m, 'nursery', '#493d33', K.joint, ['#59513f', '#5b5240', '#514b3a', '#5e5242'], 10, 10)
    for (const z of [-2.9, .9]) m.box(K.iron, 0, 4.831, z, 15, .282, .28)
    LATER.nursery.solids.forEach(({ x, z }, n) => m.at([x, 0, z], n < 2 ? 0 : PI, () => {
      pen(m, n)
      radiant(m, [1.818, 2.22, 1.255, 1.933][n]!, n !== 2)
    }))
    // Drying cloths on the inner rail of the far pair. From the aisle you
    // have to put your head round the end to see into the last bed.
    for (const s of sides) {
      const x = 1.054 * s, h = s > 0 ? 2.397 : 2.088
      for (const z of [-.074, 1.907]) m.box(bark, x, h / 2, z, .107, h, .107)
      m.box(K.steel, x, h, .907, .097, .104, 2.08)
      for (let i = 0; i < 9; i++) {
        const z = -.008 + .173 * i, u = s * (i % 2 ? .933 : .988), v = s * (i % 2 ? .988 : .933)
        const a = .74 + .15 * Math.cos(i * .698), b = .74 + .15 * Math.cos((i + 1) * .698)
        m.quad(i % 2 ? '#a8a78a' : '#e7dabb', [u, a, z], [v, b, z + .173], [v, h, z + .173], [u, h, z])
        m.quad(teal, [u - s * .008, a + .083, z], [v - s * .008, b + .083, z + .173], [v - s * .008, b + .163, z + .173], [u - s * .008, a + .163, z])
        m.quad(K.bone, [u, h, z], [v, h, z + .173], [1.119 * s, h + .067, z + .173], [1.119 * s, h + .067, z])
      }
    }
    // A stiff rubber apron left on the nearest hook. Its waist ties drop
    // nearly to the floor on the outside of the pen.
    m.at([-.213, 0, 0], 0, () => {
      m.box(bark, -1.01, 1.413, -3.881, .107, 1.361, .14)
      m.box(K.steel, -1.01, 2.037, -3.97, .084, .074, .214)
      for (const s of sides) {
        m.beam('#75472c', [-1.01, 2.076, -4.029], [-1.01 + s * .131, 1.694, -4.022], .041)
        m.beam('#75472c', [-1.01 + s * .24, 1.185, -4.033], [-1.011 + s * .309, .381, -4.07], .038)
      }
      for (let j = 0; j < 5; j++) {
        const x = -.5 + j / 5, z = j % 2 ? -4.055 : -4.017, u = j % 2 ? -4.017 : -4.055
        m.quad(j % 2 ? '#875734' : '#a58555', [-1.01 + x * .602, .38, z], [-1.01 + (x + .2) * .602, .38, u],
          [-1.01 + (x + .2) * .313, 1.72, u], [-1.01 + x * .313, 1.72, z])
      }
      m.panel('#724227', -1.01, 1.208, -4.06, .523, .059)
      m.panel(K.bone, -.879, 1.208, -4.066, .094, .072)
      for (let j = 0; j < 3; j++) m.tri(bark, [-1.21 + j * .09, .376, -4.066], [-1.137 + j * .09, .376, -4.066], [-1.279 + j * .09, .653 + j * .048, -4.066])
    })
    // The spill starts inside the open gate.
    for (let j = 0; j < 11; j++) {
      const r = .089 + .066 * Math.sin(1.84 * j)
      m.disc('#b5ad86', 2.147 + Math.cos(j * .87) * .076, .015, -3.936 - .127 * j, r, .13, 8, .159)
    }
    for (let j = 0; j < 52; j++) {
      const x = 1.55 + .8 * Math.sin(j * 5.71), z = -3.994 - .722 * Math.sin(j * 4.9) ** 2
      m.tri(chaff, [x, .027, z], [x + .042, .027, z], [x + .12 * Math.sin(j), .027, z - .196])
    }
    m.disc('#d5cc9f', 2.1, .018, -5.134, .489, .265, 13, .31)
    m.at([2.056, .578, -3.35], -.36, () => {
      m.lathe((_, j) => [K.steel, K.bright, K.iron, K.shade][j]!, [[-.22, .15, .15], [.172, .211, .211], [.207, .223, .223], [.207, .197, .197], [-.206, .14, .14]], 10)
    }, 1, 0, -1.608)
  },
  lamps: () => [lamp(-2.3, 1.083, .9, 'brood', .72)],
  piece: milk,
  stirs: {
    at: [2.987, 0, -3.939],
    draw: wicket,
    pose(it, t) {
      // The gate starts to close, sticks, and inches open again.
      const u = (t + 27) % 63
      it.rotation.y = 1.33 - .418 * ease(u / 2.4) + .046 * ease((u - 2.4) / .25) + .372 * ease((u - 4.17) / 1.98)
    },
  },
}

// Pieces laid back together on a former. The missing wedge faces the light.
// Inside, the fibres go on across the break.
function specimen(m: Cut, missing: number) {
  const bands = [[0, .264], [.142, .421], [.438, .507], [.747, .463], [1.061, .329], [1.239, .151], [1.292, .018]] as const
  for (let i = 0; i < 12; i++) {
    const p = (k: number, j: number, trim = 0): [number, number, number] => {
      const [y, r] = bands[j]!, a = (i + k + .21 * Math.sin(i + k + j * 2)) * PI / 6
      return [(r - trim) * Math.sin(a), y + .036 * Math.sin((i + k) * PI / 3 + j), (r - trim) * Math.cos(a)]
    }
    for (let j = 0; j < bands.length - 1; j++) {
      if (i >= missing && i < missing + 3 && j > 0 && j < 5) continue
      m.quad((i + j) % 4 ? '#ddd5af' : '#a9b399', p(.026, j), p(.985, j), p(.985, j + 1), p(.026, j + 1))
      m.quad('#734937', p(0, j, .032), p(1, j, .032), p(1, j + 1, .032), p(0, j + 1, .032))
      m.quad(ivory, p(.985, j), p(.985, j + 1), p(.985, j + 1, .032), p(.985, j, .032))
    }
  }
  if (missing === 4) {
    // From the other side the crack has been sewn shut in five places.
    for (let i = 0; i < 5; i++) {
      const y = .337 + i * .129, z = [.493, .51, .497, .479, .443][i]!, x = .054 * Math.cos(4 * i)
      m.beam('#4d3124', [x - .102, y, z - .061], [x + .105, y + .036, z + .053], .031)
      m.beam('#4d3124', [x + .102, y + .036, z + .053], [x + .116, y + .047, z - .061], .031)
      m.beam('#4d3124', [x - .102, y, z - .061], [x - .101, y, z + .045], .031)
      m.beam('#4d3124', [x - .101, y, z + .045], [x + .105, y + .036, z + .053], .031)
    }
    for (let k = 0; k < 5; k++) {
      m.beam(k % 2 ? '#c08754' : '#976950', [.33, .277 + k * .063, -.306], [-.159, .671 + k * .062, -.229], .012)
    }
  }
}

function wash(m: Cut) {
  m.box(teal, 0, .467, .447, 2.24, .926, .884)
  m.box(K.iron, 0, 1.688, .122, 2.303, 1.643, .231)
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 5; j++) m.panel((i + j) % 3 ? K.bright : '#9caa99', i * .325, 1.046 + j * .322, .243, .31, .31)
  for (const s of sides) {
    m.box(K.steel, 1.111 * s, .959, .5, .129, .127, .978)
    m.box(K.steel, 0, .959, .511 + .426 * s, 2.304, .128, .121)
    m.box(K.green, s * .559, .482, .899, 1.042, .775, .055)
    m.box(K.bright, s * .126, .654, .95, .064, .207, .06)
    m.box(K.iron, s * .428, 1.31, .425, .099, .097, .376)
    m.box(s < 0 ? clay : K.mint, s * .428, 1.31, .65, .215, .065, .099)
  }
  flat(m, K.water, 0, .937, .614, 2.094, .531)
  pipe(m, K.steel, -.445, .445, 1.31, .373, .068)
  m.post(K.steel, 0, 1.631, .377, .067, .689)
  m.beam(K.bright, [0, 1.923, .377], [0, 1.838, .763], .117)
  m.post(K.iron, 0, 1.79, .735, .093, .137)
  for (let j = 0; j < 8; j++) {
    const x = -.99 + .124 * j
    m.tri(K.bone, [x, .946, .441], [x + .126, .95, .661], [x + .173, 1.068, .496])
  }
}

// A slipping joint. The inspection light turns a little further with
// each slip. Every other time the arm goes back the other way.
function swing(t: number) {
  const u = (t + 11) % 116, a = u % 58
  const turn = .163 * ease(a / 1.6) + .214 * ease((a - 2.8) / 1.91)
  return u < 58 ? turn : .377 - turn
}

export const shells: LaterRoom = {
  shell(m) {
    courses(m, 'shells', K.joint, '#3a5253', ['#425958', '#536865', '#526362', '#506761'], 24, 17)
    for (const z of [-2.25, -.15]) m.box(K.joint, 0, 4.872, z, 17, .239, .236)
    m.at([0, 0, -1.2], 0, () => {
      flat(m, '#293031', 0, .008, 0, 7.228, 1.529)
      // The flush gutter runs along the edge on the sorter's side.
      flat(m, night, 0, .013, .836, 6.853, .23)
      for (let j = -28; j <= 28; j++) flat(m, K.steel, j * .118, .016, .836, .076, .22)
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.392
        m.box(teal, x, .549, 0, 1.367, .878, 1.215)
        for (const s of sides) {
          m.box(K.iron, x, .172, s * .52, 1.303, .339, .123)
          for (let k = 0; k < 2; k++) {
            const y = .484 + .292 * k
            m.panel('#678c80', x, y, .621 * s, 1.296, .267)
            m.box(K.steel, x, y, s * .658, .419, .05, .082)
          }
        }
      }
      m.box(K.steel, 0, 1.017, 0, 7.046, .146, 1.318)
      flat(m, K.bright, 0, 1.096, 0, 6.988, 1.294)
      for (const s of sides) m.box(K.iron, 0, 1.11, .637 * s, 6.994, .056, .032)
      m.lathe((_, j) => [K.iron, teal, K.iron][j]!, [[1.11, .501, .501], [1.167, .472, .472], [1.272, .357, .357], [1.322, .416, .416]], 12)
      m.at([0, 1.287, 0], -.205, () => specimen(m, 4))
      for (const s of sides) {
        m.box(K.iron, 2.327 * s, 1.146, 0, 1.993, .093, 1.156)
        flat(m, '#77978c', 2.327 * s, 1.194, 0, 1.902, 1.067)
      }
      for (let i = -2; i <= 2; i++) {
        const a = .942 * i, x = .527 * Math.sin(a), z = .527 * Math.cos(a)
        m.beam(K.steel, [x * .68, 1.297, z * .68], [x, 1.655, z], .048)
        m.box(K.ochre, x, 1.68, z, .093, .099, .093)
      }
      m.at([-2.24, 1.217, 0], -.76, () => specimen(m, 1), .783, .063)
      // Shards graded by thickness. The outer skin is still on the first few.
      const rand = random(631)
      for (let i = 0; i < 5; i++) {
        const x = 1.429 + .419 * i
        m.box(K.bright, x, 1.294, 0, .038, .196, 1.011)
        for (let j = 0; j < 6; j++) {
          const z = -.461 + j * .146, h = rand() * .245
          m.at([x + .201, 1.208, z + .04], rand() - .5, () => {
            const col = i < 2 ? '#ab7955' : ivory
            m.quad(col, [-.142, 0, -.065], [-.077, .146 + h, -.059], [.059, .112 + h, .068], [.142, .006, .041])
            m.tri('#b6956d', [.142, .006, .041], [-.013, .062 + h, -.049], [-.142, 0, -.065])
            m.tri(K.bone, [-.077, .146 + h, -.059], [.049, .133 + h, .014], [.059, .112 + h, .068])
          })
        }
      }
      for (let k = 0; k < 40; k++) {
        const x = 1.19 + rand() * 1.967, z = .753 + rand() ** 3 * .903
        m.tri(k % 3 ? K.bone : K.shade, [x, .022, z], [x + .073, .026, z + .057], [x, .029, z + rand() * .136])
      }
      // A jointed surgical lamp on the far edge.
      m.post(K.iron, -.93, 1.984, .492, .073, 1.794)
      m.beam(teal, [-.93, 2.711, .492], [-.41, 3.389, -.244], .114)
      m.post(teal, -.41, 3.373, -.241, .132, .194)
      m.at([-.931, 2.714, .491], 0, () => m.post(teal, 0, 0, 0, .124, .196), 1, 0, PI / 2)
      m.at([-.936, 2.55, .486], .71, () => {
        m.box(K.iron, .124, 0, 0, .299, .073, .063)
        for (const s of sides) m.beam(K.steel, [.227, 0, 0], [.227 + s * .043, -.632, 0], .027)
        m.box(clay, .227, -.37, 0, .114, .054, .045)
      })
    })
  },
  lamps(t) {
    const a = swing(t), c = Math.cos(a), s = Math.sin(a)
    return [lamp(-.41 + .967 * c - .332 * s, 2.244, -1.441 - .967 * s - .332 * c, 'cold', .79)]
  },
  piece: wash,
  stirs: {
    at: [-.41, 3.375, -1.441],
    draw(m) {
      m.at([.41, -3.375, .241], 0, () => {
        pipe(m, K.steel, -.443, .887, 3.375, -.241, .071)
        m.at([.827, 3.377, -.246], 0, () => {
          m.post(teal, 0, 0, 0, .124, .196)
          m.post(K.ochre, 0, -.105, 0, .073, .033)
        }, 1, 0, PI / 2)
        m.beam(K.steel, [.827, 3.375, -.241], [.905, 2.813, -.499], .082)
        m.at([.827, 2.738, -.524], -.655, () => {
          m.lathe((_, j) => j ? teal : K.iron, [[-.106, .579, .579], [.024, .576, .576], [.238, .238, .238]], 12)
          for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3, () => {
            lens(m, () => m.post('#93caca', 0, -.139, .335, .141, .069, .171))
          })
          m.post(K.iron, 0, -.18, 0, .056, .225)
        }, 1, -.743, -.31)
      })
    },
    pose(it, t) { it.rotation.y = swing(t) },
  },
}
