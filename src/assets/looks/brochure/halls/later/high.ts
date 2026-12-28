import { HALL_WORK } from '../../../../../core/data/halls.ts'
import { control } from './control.ts'
import { LATER } from '../../../../../core/data/laterHalls.ts'
import { type Cut, PI, random } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { clamp, flat, lamp, part, sides } from '../a-common.ts'
import { courses, eye, lens } from './works.ts'
import type { LaterRoom } from './seam.ts'

const black = '#121b23', slate = '#364754', oxide = '#a4542b', copper = '#cb773c', green = '#347574', rope = '#4e565a', stripe = '#ebac3d'

// The two ends laid in a splicing vice. One end is unlaid.
function splice(m: Cut) {
  for (const s of sides) {
    m.box(slate, 1.014 * s, .697, .322, .271, 1.394, .42)
    m.box(black, 1.014 * s, .121, .333, .422, .242, .593)
    m.box(green, 1.014 * s, 1.477, .338, .452, .224, .603)
    m.box(K.steel, s * 1.014, 1.899, .338, .451, .236, .603)
    for (const z of [.12, .574]) m.post(K.iron, 1.014 * s, 1.783, z, .044, .626)
    m.post(copper, s * 1.014, 2.057, .337, .126, .113)
    pipe(m, K.bright, s * 1.014 - .289, s * 1.014 + .289, 2.105, .359, .034)
  }
  m.box(green, 0, .881, .325, 2.691, .171, .592)
  pipe(m, K.steel, -1.368, -.187, 1.684, .344, .112)
  pipe(m, rope, .328, 1.368, 1.684, .344, .118)
  for (let i = 0; i < 7; i++) {
    const y = Math.sin(i * .897), z = Math.cos(i * .897)
    m.beam(K.steel, [.367, 1.684 + .068 * y, .344 + .068 * z], [.118, 1.684 + .134 * y, .344 + .134 * z], .052)
    m.beam(i % 2 ? copper : K.steel, [.118, 1.684 + .134 * y, .344 + .134 * z], [-.121, 1.713 + .306 * y, .344 + .292 * z], .047)
  }
  for (let i = 0; i < 8; i++) pipe(m, i % 3 ? slate : copper, -.727 + .064 * i, -.687 + .064 * i, 1.684, .344, .119)
}

function bullwheel(m: Cut) {
  m.box(black, 0, .113, 0, 4.184, .226, 4.184)
  for (const s of sides) for (const t of sides) {
    m.box(slate, 1.736 * s, .368, 1.736 * t, .685, .402, .683)
    m.post(K.steel, 1.736 * s, .598, 1.736 * t, .237, .126, .204)
    m.post(K.iron, 1.736 * s, .691, 1.736 * t, .096, .11, .096, 6)
  }
  // Inspection pit. One half of its ring of bulbs has gone.
  m.disc('#101515', 0, .229, 0, 2.059, 2.059, 24)
  for (let i = 0; i < 16; i++) m.at([0, 0, 0], i * PI / 8, () => {
    m.box(slate, 0, .319, 1.393, .546, .17, .501)
    if ((i >= 6 && i < 12) || i === 2) lens(m, () => flat(m, '#589b83', 0, .412, 1.393, .459, .391))
    m.box(black, 0, .429, 1.39, .041, .044, .451)
  })
  // The rubbing strakes on the fixed guard catch the pit light.
  for (let i = 0; i < 9; i++) m.at([0, 0, 0], PI + (i - 4) * PI / 14, () => {
    m.box(black, 0, .516, 1.927, .433, .094, .171)
    lens(m, () => m.panel(i === 1 ? '#28443c' : '#3d7860', 0, .519, 2.016, .344, .03))
  })
  // Stationary kingpost and thrust bearing, then the square head of the drive.
  m.lathe((_, j) => [green, K.iron, K.steel, slate, copper, K.iron, green, slate, K.iron][j]!,
    [[.196, .703, .703], [.535, .705, .705], [.569, .577, .577], [1.029, .577, .577], [1.122, .686, .686], [1.244, .686, .686],
      [1.38, .441, .441], [2.619, .441, .441], [2.766, .521, .521], [3.196, .526, .526]], 16)
  m.box(slate, 0, 3.574, 0, 1.587, 1.493, 1.209)
  for (let k = -4; k <= 4; k++) m.box(green, k * .171, 3.633, 0, .079, 1.292, 1.332)
  for (const s of sides) {
    m.box(K.iron, 0, 4.646, .496 * s, 8.62, .708, .321)
    m.box(rope, 0, 4.291, .496 * s, 8.94, .076, .443)
    m.beam(K.iron, [s * .696, 3.041, 0], [s * 2.046, 4.649, 0], .316)
    m.box(copper, s * 2.046, 4.552, 0, .412, .478, 1.48)
    m.at([s * .441, 2.012, 0], s * PI / 2, () => {
      m.box(black, 0, 0, 0, .34, .82, .082)
      m.panel(K.bright, 0, 0, .049, .148, .691)
      m.panel(oxide, 0, -.113, .055, .086, .428)
    })
  }
  // Brake housings on the far side of the drive.
  for (const s of sides) {
    m.at([0, 0, 0], PI + s * .828, () => {
      m.box(slate, 0, .666, 2.251, .508, .883, .312)
      m.box(K.iron, 0, .844, 2.132, .657, .413, .144)
      m.box(copper, 0, 1.106, 2.134, .602, .083, .49)
      for (const t of sides) m.post(K.steel, .175 * t, 1.184, 2.227, .063, .096, .066, 6)

    })
  }
  // Return and haul run. Both disappear vertically into fairleads.
  for (const s of sides) {
    const x = s * 1.958
    m.beam(rope, [x, .809, -.062], [x, .809, 1.562], .119)
    m.beam(rope, [x, .809, 1.562], [x, 1.079, 1.927], .118)
    m.post(rope, x, 3.025, 1.917, .069, 3.949)
    m.beam(K.iron, [s * 1.499, .477, 1.667], [s * 1.746, 1.151, 1.569], .175)
    pipe(m, K.steel, x - (s > 0 ? .284 : .159), x + (s > 0 ? .159 : .284), 1.166, 1.569, .091)
    m.box(K.iron, x, 4.793, 1.917, .591, .413, .676)
  }
}

export const windlass: LaterRoom = {
  shell(m) {
    courses(m, 'windlass', '#1c2a33', black, [slate, '#455660', '#4f6065', '#44515c'], 12, 12)
    m.at([0, 0, -1], 0, () => bullwheel(m))
    m.disc('#16232a', -1.801, .012, .996, .731, .462, 13, .247)
    m.disc('#294142', -1.886, .014, 1.072, .563, .284, 10, .33)
    for (let i = 0; i < 9; i++) {
      const x = -2.041 + i * .043
      m.tri(black, [x, .551, 1.084], [x + .036, .551, 1.084], [x + .018, .148 + .109 * Math.cos(i), 1.11])
    }
    // The oil can at the other bearing is still upright.
    m.lathe((_, j) => [black, stripe, oxide, copper][j]!, [[.572, .104, .104, 1.531, .966], [.62, .1, .1, 1.531, .966],
      [.814, .096, .096, 1.531, .966], [.869, .037, .037, 1.531, .966], [1.106, .014, .014, 1.441, .937]], 8)
    eye(m, K.steel, 1.618, .742, .968, .073, .026)
    for (let j = 0; j < 28; j++) m.at([0, .01, -1], j * PI / 14, () => flat(m, K.ochre, 0, 0, 3.275, .463, .074))
  },
  lamps: () => [lamp(-.982, .648, -1.98, 'glass', .85), lamp(1.117, .565, -.234, 'glass', .53)],
  piece: splice,
  thing(press) {
    const root = control('windlass')
    part(root, press, [0, 0, 0], m => {
      m.box(black, .414, .63, .304, .526, .827, .159)
      m.box(slate, .414, .696, .391, .414, .601, .057)
      for (const s of sides) {
        m.box(K.bright, .412 + s * .158, .593, .428, .033, .602, .046)
        m.post(oxide, .412 + s * .158, .961, .423, .048, .153)
      }
      m.at([.41, .682, .463], 0, () => m.post(copper, 0, 0, 0, .169, .153), 1, 0, PI / 2)
    })
    const lever = part(root, press, [.41, .682, .426], m => {
      m.beam(K.steel, [0, 0, 0], [-.411, .471, 0], .084)
      m.beam(stripe, [-.149, .177, 0], [-.411, .471, 0], .089)
      pipe(m, stripe, -.616, -.204, .471, 0, .074)
      for (const s of sides) {
        const x = -.41 + s * .177
        pipe(m, black, x - .039, x + .039, .471, 0, .083)
        pipe(m, K.bright, x - s * .064 - .017, x - s * .064 + .017, .471, 0, .079)
      }
      lens(m, () => m.panel('#98733d', -.411, .477, .076, .177, .061))
    })
    const wheel = part(root, press, [0, 0, -1.8], m => {
      m.lathe((_, j) => [black, oxide, rope, K.bright, rope, oxide, copper, slate, black][j]!,
        [[.58, 1.688, 1.688], [.58, 2.029, 2.029], [.697, 2.064, 2.064], [.739, 1.948, 1.948],
          [.869, 1.948, 1.948], [.908, 2.064, 2.064], [1.017, 2.051, 2.051], [1.046, 1.747, 1.747], [.981, 1.688, 1.688], [.58, 1.688, 1.688]], 28, false)
      for (let k = 0; k < 10; k++) m.at([0, .814, 0], k * PI / 5, () => {
        m.box(oxide, 0, 0, 1.144, .161, .311, 1.174)
        m.box(copper, 0, .149, 1.141, .211, .052, 1.147)
        m.box(K.steel, 0, .179, 1.548, .094, .038, .107)
        flat(m, k ? black : stripe, 0, .235, 1.873, .147, .218)
        m.panel(k ? K.iron : stripe, 0, .149, 2.072, .113, .095)
      })
    })
    // The return runs in the opposite direction.
    const guides = sides.map(s => part(root, press, [s * 1.958, 1.166, -.231], m => {
      pipe(m, black, -.121, .121, 0, 0, .365, 12)
      pipe(m, copper, -.132, .132, 0, 0, .262, 12)
      m.box(slate, 0, 0, 0, .277, .085, .432)
    }))
    const spliceMark = part(root, press, [1.958, 2.8, .117], m => {
      for (const y of [-.11, 0, .11]) m.post(stripe, 0, y, 0, .081, .061)
      for (let i = 0; i < 4; i++) {
        const x = -.081 - i * .019
        m.beam(K.bright, [0, .081, 0], [x, .196, .024 * i], .017)
        m.beam(K.steel, [x, .196, .024 * i], [x - .049, .432, .012 * i], .016)
      }
    })
    return { root, pose(share, since) {
      const end = HALL_WORK.runs.drum, t = Math.min(end, since ?? 0)
      // Integrate a one-second run-up and two seconds of braking. Complete
      // turns keep the witness mark where it belongs for the next start.
      const travel = t < 1 ? .5 * t * t : t - .5 - Math.max(0, t - end + 2) ** 2 / 4
      const turns = 20 * travel / (end - 1.5)
      lever.rotation.z = -1.484 * (since === null ? share : clamp((end - t) / 1.1))
      wheel.rotation.y = 2 * PI * turns
      guides.forEach((guide, i) => { guide.rotation.x = -sides[i]! * 11 * PI * turns })
      spliceMark.position.y = 1.3 + ((1.5 + turns * 12) % 4)
      spliceMark.visible = spliceMark.position.y > 1.42 && spliceMark.position.y < 4.976
    } }
  },
}

const car = '#c24b24', vermilion = '#ea7336', cream = '#f5d295'

// Eight faces at every height. The opening in the long face is where
// the sliding leaf was taken off. Leave the threshold and runners.
function coach(m: Cut) {
  for (const z of [-1.273, 1.273]) {
    m.box(black, 0, .553, z, 2.32, .17, .219)
    for (const s of sides) {
      m.beam(stripe, [s * 1.055, .063, z], [s * .681, .59, z], .146)
      m.box(slate, s * 1.055, .062, z, .275, .121, .407)
      m.beam(slate, [s * .866, .318, z], [0, .554, z], .103)
    }
  }
  m.box(black, 0, .661, 0, 2.099, .175, 3.446)
  m.box('#735342', 0, .772, 0, 2.19, .094, 3.38)
  for (let j = -6; j <= 6; j++) flat(m, '#3e3533', j * .157, .824, 0, .024, 3.278)
  function skin(w: number, cut = false) {
    for (const [y, h, col] of [[.798, .185, black], [.976, .217, car], [1.289, .432, vermilion],
      [1.526, .096, cream], [1.634, .136, car], [1.748, .113, black], [2.85, .148, black], [2.997, .192, cream]] as const) {
      if (cut && y > .87 && y < 2.828) {
        for (const s of sides) m.box(col, s * (w + 1.16) / 4, y, 0, (w - 1.16) / 2, h, .08)
      } else m.box(col, 0, y, 0, w, h, .09)
    }
    for (const s of sides) {
      m.box(black, s * (w / 2 - .029), 2.281, 0, .078, 1.144, .095)
      if (w > 2.4) m.box(cream, s * .593, cut ? 1.852 : 2.3, 0, .091, cut ? 2.044 : 1.156, .109)
    }
  }
  for (const s of sides) {
    m.at([0, 0, 1.736 * s], s < 0 ? PI : 0, () => {
      skin(1.716)
      m.box(cream, 0, 2.287, 0, .065, 1.099, .114)
      m.box(black, 0, .769, .05, 1.87, .147, .084)
      // A little sunburst left of the old livery.
      for (let i = 0; i < 7; i++) m.at([0, 1.154, .05], 0, () => {
        m.tri(cream, [-.029, .119, 0], [.029, .119, 0], [0, .322, 0])
      }, 1, (i - 3) * .411)
      m.at([0, 1.136, .054], 0, () => m.disc(cream, 0, 0, 0, .112, .112, 10), 1, 0, PI / 2)
    })
    m.at([s * 1.146, 0, 0], s * PI / 2, () => skin(2.896, s > 0))
    for (const t of sides) m.at([s * 1.002, 0, t * 1.592], s * (t > 0 ? .785 : 2.356), () => skin(.415))
    // Benches under the end windows with tubular grab bars.
    m.box(green, 0, 1.068, s * 1.381, 1.911, .476, .528)
    m.box('#579585', 0, 1.317, s * 1.361, 1.977, .111, .542)
    m.box(green, 0, 1.637, s * 1.589, 1.886, .577, .133)
    pipe(m, K.steel, -.937, .937, 1.963, 1.581 * s, .049)
    for (let j = -3; j <= 3; j++) {
      m.box(black, j * .258, 1.619, s * 1.521, .019, .489, .021)
      flat(m, black, j * .258, 1.376, s * 1.317, .019, .413)
    }
  }
  for (const y of [.816, 2.916]) m.box(K.steel, 1.185, y, .419, .073, .061, 1.993)
  m.box(slate, 0, 3.107, 0, 2.363, .135, 3.559)
  m.box(cream, 0, 3.243, 0, 1.961, .158, 3.31)
  m.box(black, 0, 3.388, 0, .613, .216, 2.572)
  // Broken hanger. The opposing grip jaws are empty.
  for (const z of [-1.13, 1.13]) m.beam(green, [0, 3.413, z], [0, 4.176, 0], .156)
  pipe(m, K.iron, -.3, .3, 4.166, 0, .19)
  for (const s of sides) {
    m.beam(copper, [0, 4.131, 0], [s * .25, 4.51, 0], .151)
    m.box(K.steel, s * .205, 4.574, 0, .154, .082, .26)
  }
  m.box(cream, -.424, 3.021, -.13, .354, .123, 1.356)
  lens(m, () => m.box('#ddb37a', -.424, 2.946, -.13, .281, .058, 1.223))
  for (const s of sides) m.box(K.steel, .394, 2.916, 1.291 * s, .053, .268, .053)
  m.box(K.bright, .394, 2.798, 0, .054, .054, 3.461)
  // Green laminated glass in the four small corner lights. One has
  // splintered into the frame. Only its teeth remain in the channel.
  for (const s of sides) for (const t of sides) m.at([s * 1.002, 0, t * 1.592], s * (t > 0 ? .785 : 2.356), () => {
    if (s > 0 && t < 0) {
      for (let i = 0; i < 5; i++) {
        const x = -.161 + i * .063
        m.tri('#92c9b8', [x, 1.776, 0], [x + .068, 1.776, 0], [x + .034, 2.16 - .082 * i, 0])
      }
    } else {
      m.panel('#34626a', 0, 2.293, 0, .361, 1.04)
      m.quad('#85aaa5', [-.161, 2.041, .005], [.16, 2.426, .005], [.16, 2.544, .005], [-.161, 2.195, .005])
    }
  })
  // A mitten caught between the cushions. The wool still runs up to the rail.
  m.at([-.504, 1.392, 1.357], .76, () => {
    m.box('#d96926', 0, 0, 0, .145, .06, .204)
    m.box(cream, 0, 0, .097, .154, .068, .046)
    m.box(oxide, -.072, 0, -.038, .092, .055, .071)
  })
  m.beam(oxide, [-.437, 1.411, 1.427], [-.379, 1.998, 1.54], .018)
  m.beam(oxide, [-.379, 1.998, 1.54], [-.266, 1.967, 1.587], .018)
  for (const s of sides) {
    m.at([0, 0, s * 1.788], s > 0 ? 0 : PI, () => {
      for (const t of sides) {
        m.box(black, t * .69, 1.183, 0, .148, .131, .037)
        m.panel(K.bone, t * .69, 1.194, .021, .097, .052)
        m.box(K.steel, .82 * t, 1.722, 0, .058, 1.796, .048)
      }
      for (let i = 0; i < 9; i++) m.panel(oxide, i * .153 - .614, .938, 0, .032, .034)
    })
  }
  // End blind half torn off the spring roller.
  pipe(m, K.steel, -.853, .853, 2.741, 1.655, .066)
  for (let j = 0; j < 7; j++) {
    const x = -.811 + j * .231
    m.quad(j % 2 ? '#95744a' : '#ae8954', [x, 1.761 + j * .086, 1.618], [x + .231, 1.847 + j * .086, 1.618], [x + .231, 2.741, 1.649], [x, 2.741, 1.649])
  }
}

function leaf(m: Cut) {
  // The removed door. One rubber seal pulled through the missing glass.
  for (const s of sides) {
    m.box(green, s * 1.184, .618, .295, .181, 1.236, .424)
    m.box(K.iron, s * 1.184, .148, .386, .313, .289, .741)
  }
  m.box(slate, 0, .766, .304, 2.914, .217, .502)
  m.at([-.341, .85, .382], 0, () => {
    m.box(car, 0, .48, 0, 1.299, .939, .142)
    m.box(cream, 0, .711, 0, 1.315, .095, .157)
    for (const s of sides) {
      m.box(vermilion, .59 * s, 1.556, 0, .115, 1.279, .143)
      m.box(black, .521 * s, 1.539, 0, .039, 1.137, .063)
      m.box(black, 0, 1.536 + .57 * s, 0, 1.067, .054, .077)
    }
    m.box(car, 0, 2.16, 0, 1.279, .104, .14)
    m.box(K.steel, -.487, .587, .125, .107, .423, .11)
    m.beam(black, [.478, 2.036, .089], [.111, 1.445, .257], .044)
    m.beam(black, [.111, 1.445, .257], [.002, .645, .236], .041)
  }, 1, 0, -.091)
  for (let i = 0; i < 2; i++) {
    const x = .709 + i * .36
    m.at([x, 1.029, .351], 0, () => m.post(K.iron, 0, 0, 0, .156, .229), 1, 0, PI / 2)
    eye(m, K.steel, x, 1.029, .492, .129, .035)
    m.box(K.ochre, x, 1.031, .497, .068, .066, .093)
  }
}

export const cabin: LaterRoom = {
  shell(m) {
    courses(m, 'cabin', black, slate, ['#566668', '#606765', '#5f6e6c', '#565e60'], 8, 14)
    for (const s of sides) {
      m.box(K.iron, 1.729 * s, 4.873, 0, .203, .229, 16)
      flat(m, black, .86 * s, .008, -1.6, .169, 8.08)
    }
    m.disc('#192528', 0, .012, -1.6, 1.553, 2.127, 12, .103)
    m.at([0, 0, -1.6], 0, () => coach(m))
    // Oblique spill from the open door, broken on the floor joints.
    for (let j = 0; j < 4; j++) {
      const x = 1.253 + .438 * j, w = .52 + .127 * j
      m.quad(j < 2 ? '#7e6441' : '#655839', [x, .019, -1.6 - w], [x + .425, .019, -1.73 - w], [x + .425, .019, -1.516 + w], [x, .019, -1.612 + w])
    }
    const rand = random(4141)
    for (let i = 0; i < 35; i++) {
      const x = 1.049 + rand() * .725, z = -3.11 - rand() * .65
      m.tri(i % 3 ? '#7eb7b3' : K.bright, [x, .026, z], [x + rand() * .115, .026, z], [x + .057, .029, z + .119])
    }
    // Portable welding set.
    m.at([-2.4, 0, 1.9], 0, () => {
      m.box(black, 0, .187, 0, .632, .251, .573)
      m.box(green, 0, .503, 0, .571, .611, .58)
      for (const s of sides) {
        pipe(m, K.iron, .272 * s - .077, .272 * s + .077, .145, -.143, .145)
        for (let j = 0; j < 5; j++) m.panel(black, 0, .319 + j * .051, s * .295, .331, .025)
      }
      m.box(K.steel, 0, .818, 0, .098, .119, .472)
      // Heavy leads left wrapped around the case.
      for (let i = 0; i < 4; i++) eye(m, black, 0, .561 + .034 * i, -.294 - i * .017, .216, .031)
      m.box(K.steel, 0, .803, -.319, .077, .064, .113)
      m.beam(K.ochre, [.11, .376, -.336], [.276, .276, -.326], .056)
      m.box(stripe, .147, .683, .303, .076, .067, .041)
    })
  },
  lamps: () => [lamp(-.424, 2.674, -1.73, 'sodium', .773)],
  piece: leaf,
  thing(press) {
    const root = control('cabin')
    // The last side light. A conductor's bell still hangs from the lintel.
    part(root, press, [0, 2.543, .212], m => {
      m.box(black, .06, .232, 0, .529, .113, .149)
      m.box(copper, 0, .155, 0, .112, .214, .126)
      m.box(slate, -.167, -.319, 0, .061, 1.095, .117)
      m.beam(K.steel, [-.171, -.369, 0], [.016, -.369, .143], .038)
      m.box(black, .016, -.369, .148, .131, .112, .093)
    })
    const bell = part(root, press, [0, 2.631, .223], m => {
      m.lathe((k, j) => [black, copper, '#e0b371', oxide, k % 3 ? '#a77036' : '#bf864a', copper, K.iron][j]!,
        [[-.31, .151, .151], [-.438, .237, .237], [-.446, .268, .268], [-.397, .27, .27],
          [-.359, .214, .214], [-.146, .154, .154], [-.078, .114, .114], [-.027, .056, .056]], 12, false)
      pipe(m, K.bright, -.113, .113, 0, 0, .059)
    })
    const tongue = part(root, press, [0, 2.568, .227], m => {
      m.post(black, 0, -.217, 0, .023, .422)
      m.post(K.steel, 0, -.408, 0, .069, .119, .084)
    })
    const wire = part(root, press, [0, 2.175, .395], m => {
      m.box(K.bright, 0, -.153, 0, .032, .337, .032)
    })
    const pull = part(root, press, [0, 1.6, .395], m => {
      // Smooth ivory where fingers close round the steel.
      for (const s of sides) m.beam(stripe, [0, .231, 0], [s * .166, 0, 0], .047)
      pipe(m, copper, -.199, .199, 0, 0, .051)
      pipe(m, cream, -.128, .128, 0, 0, .056)
      lens(m, () => m.panel('#a58a63', 0, 0, .058, .176, .032))
      m.post(K.iron, 0, .257, 0, .068, .092)
    })
    const strap = part(root, press, [1.76, 2.798, -.506], m => {
      m.box('#633a29', 0, -.221, 0, .076, .483, .042)
      m.box(K.ochre, 0, -.093, 0, .089, .065, .057)
      eye(m, cream, 0, -.532, 0, .137, .034)
    })
    strap.rotation.set(0, -PI / 2, 0, 'YXZ')
    return { root, pose(share, since) {
      const t = since ?? 0, stroke = since === null ? share : 1 - clamp(t / .349)
      pull.position.y = 1.6 - .298 * stroke
      wire.scale.y = 1 + .298 * stroke / .316
      // The tongue strikes the far lip. The hand loop answers once the
      // striker has already settled.
      bell.rotation.z = -.108 * stroke + .117 * Math.sin(t * 21) * Math.exp(-4 * t)
      tongue.rotation.z = since === null ? share * .303 : .47 * Math.cos(t * 19) * Math.exp(-2.86 * t)
      strap.rotation.z = -.206 * Math.sin(t * 4.71) * Math.exp(-.631 * t)
    } }
  },
}
// An upright drum in a square shoe. The shiny line climbs continuously
// round the dark body of the cable. Below it the turns read as one mass.
function reel(m: Cut, i: number) {
  const h = [2.19, 2.638, 3.014, 2.05, 2.437, 2.807][i]!, empty = i === 3, r = empty ? .398 : .721
  const rim = i % 3 ? '#94704b' : '#ba8446'
  flat(m, '#131a1b', 0, .011, 0, 1.859, 1.859)
  m.box(black, 0, .133, 0, 1.665, .261, 1.665)
  m.lathe((k, j) => [black, rim, '#724a2e', k % 3 ? slate : '#4f5f65', '#52341f', rim, copper, '#60462e'][j]!,
    [[.24, .84, .84], [.27, .858, .858], [.451, .858, .858], [.476, r, r], [h - .191, r, r],
      [h - .17, .854, .854], [h, .854, .854], [h + .018, .77, .77], [h + .027, .131, .131]], 12)
  m.post(K.iron, 0, h + .097, 0, .184, .233, .186)
  m.disc(black, 0, h + .216, 0, .097, .097, 8)
  const turns = Math.floor((h - .71) * 5.6)
  const p = (k: number, offset: number): [number, number, number] => {
    const a = k * PI / 6
    return [(r + .009) * Math.sin(a), .481 + (h - .738) * k / (12 * turns) + offset, (r + .009) * Math.cos(a)]
  }
  for (let k = 0; k < turns * 12; k++) {
    m.quad(k % 5 ? '#89969a' : K.steel, p(k, 0), p(k + 1, 0), p(k + 1, .055), p(k, .055))
    const u = k + .184 + .221 * Math.sin(i + k * 2.714)
    m.tri((k + i) % 4 ? '#3e474a' : '#c2cbc4', p(u, .058), p(u + .136, .058), p(u + .33, -.018))
  }
  for (let k = 0; k < 6; k++) m.at([0, 0, 0], PI * (k + .25) / 3, () => {
    m.panel(k % 3 ? black : stripe, 0, h - .088, .831, .105, .16)
    flat(m, K.iron, 0, h + .029, .649, .077, .108)
    if (k % 2 && !empty) m.panel(i % 2 ? oxide : black, 0, h / 2 + .128, .713, .114, h - .625)
  })
  if (empty) {
    // A workman's cap still hanging under the rim. One kink of the cable
    // has drawn the chin strap up into the next turn.
    m.at([.071, 1.306, .567], -.173, () => {
      m.lathe((_, j) => [copper, stripe, '#f7be4a'][j]!,
        [[0, .196, .24], [.047, .171, .186], [.159, .137, .15], [.214, .069, .081]], 10)
      m.box(cream, 0, .129, .154, .105, .045, .032)
      for (const s of sides) m.beam(black, [s * .16, .042, 0], [0, .36, -.139], .034)
      m.beam(K.steel, [-.047, .358, -.146], [.057, .397, -.211], .032)
    }, 1, -.318)
    for (const s of sides) {
      m.beam(K.steel, [.152 * s, h - .211, .353], [.639 * s, .437, .207], .056)
      m.beam(rope, [.639 * s, .449, .207], [.353 * s, .413, .723], .057)
    }
  }
}

function puller(m: Cut) {
  // Pinch rolls. The cable has bitten deep into the soft top one.
  m.box(green, 0, 1.025, .164, 2.526, 2.042, .31)
  m.box(black, 0, 1.22, .347, 2.381, 1.397, .067)
  for (const s of sides) {
    m.box(slate, s * .957, 1.249, .503, .349, .927, .292)
    m.box(K.steel, s * .957, 1.263, .583, .092, 1.254, .112)
    m.box(stripe, s * .957, 1.433, .609, .261, .219, .147)
    m.box(oxide, s * .957, .973, .609, .261, .219, .147)
  }
  for (const y of [.968, 1.464]) {
    pipe(m, K.steel, -.86, .86, y, .504, .154, 12)
    for (const s of sides) {
      pipe(m, y > 1 ? '#8c5531' : K.joint, .398 * s - .387, .398 * s + .387, y, .504, .18, 10)
      for (let j = 0; j < 4; j++) {
        const x = s * (.212 + j * .146)
        pipe(m, K.iron, x - .023, x + .023, y, .504, .187, 8)
      }
    }
  }
  for (let i = 0; i < 8; i++) m.panel(i % 2 ? stripe : black, -.91 + .259 * i, .363, .327, .257, .103)
}

export const drums: LaterRoom = {
  shell(m) {
    courses(m, 'drums', '#2d3c46', '#1d2c31', ['#474e4d', '#4d5353', '#585c58', '#5e6057'], 8, 10)
    LATER.drums.solids.forEach(({ x, z }, i) => m.at([x, 0, z], 0, () => reel(m, i)))
    // One side of the aisle is still lit. The fall of the feed cable
    // across the way is just high enough to walk under.
    m.box(black, 3.332, 4.839, 0, .391, .307, 17)
    for (const z of [-4.6, -1.4, 1.8]) {
      for (const s of sides) m.box(K.iron, 3.332, 3.837, z + s, .048, 1.912, .049)
      m.box(green, 3.332, 2.93, z, .339, .166, 2.398)
      lens(m, () => m.box(z < 0 ? '#6593a6' : '#2a404e', 3.332, 2.811, z, .237, .079, 2.298))
      for (const s of sides) m.box(black, 3.332, 2.826, z + 1.034 * s, .27, .128, .081)
    }
    for (const s of sides) {
      for (const t of sides) m.box(slate, s * 1.9 + t * .692, .255, -4.6, .076, .285, 1.613)
      for (let k = 0; k < 5; k++) {
        m.at([s * 1.905, 0, -4.6], PI + k * .322 * s, () => {
          m.panel(K.bright, 0, .341, .854, .034, .061)
        })
      }
    }
    // Two guide pins at the same height. A loose end snags in the
    // collar of the nearest drum.
    for (const s of sides) {
      const z = s < 0 ? -1.4 : 1.8
      m.post(K.iron, s * 1.9, 3.099, z, .083, .477)
      m.post(copper, s * 1.9, 3.25, z, .124, .083)
    }
    m.at([1.263, 2.465, -4.988], 0, () => {
      m.beam(K.steel, [.096, -.073, .066], [0, 0, 0], .043)
      m.beam(K.steel, [0, 0, 0], [-.118, -.327, -.147], .041)
      m.beam(K.steel, [-.118, -.327, -.147], [-.076, -.767, -.183], .041)
      for (let i = -3; i <= 3; i++) m.beam(i % 2 ? copper : K.bright, [-.076, -.767, -.183], [-.076 + i * .042, -1.154 + .068 * Math.cos(i), -.193 + .108 * Math.sin(i)], .017)
      m.box(stripe, -.076, -.766, -.186, .079, .136, .083)
    })
    // Offcuts bent double in the oil under the brake. Thin enough to tread on.
    m.disc('#222928', 1.29, .012, -.19, .652, .441, 12, .262)
    for (let i = 0; i < 5; i++) {
      const x = 1.172 + i * .102, z = -.317 + .112 * Math.sin(i)
      m.beam(K.steel, [x, .035, z], [x - .286, .035, z + .314], .023)
      m.beam(K.steel, [x - .286, .035, z + .314], [x - .186, .035, z + .389], .023)
      m.beam(rope, [x - .186, .035, z + .389], [x + .085, .035, z + .075], .023)
    }
    for (const s of sides) {
      flat(m, black, s * .877, .018, -1.445, .12, 9.834)
      flat(m, K.steel, s * .877, .021, -1.445, .03, 9.834)
    }
  },
  lamps: t => [
    lamp(3.334, 2.69, -4.6, 'cold', .714),
    lamp(3.334, 2.69, -1.4, 'cold', .45 - .26 * clamp(2 - Math.abs((t + 34) % 57 - 2))),
    lamp(3.334, 2.69, 1.8, 'cold', .14),
  ],
  piece: puller,
  stirs: {
    at: [0, 3.25, .2],
    draw(m) {
      for (let i = -4; i < 4; i++) {
        const a = i / 4, b = (i + 1) / 4
        m.beam(i % 2 ? rope : K.steel, [1.9 * a, .99 * (a * a - 1), 1.6 * a], [1.9 * b, .99 * (b * b - 1), 1.6 * b], .066)
      }
      // A tin crimp where the cable was repaired.
      m.at([0, -.979, 0], -.7, () => {
        pipe(m, stripe, -.111, .111, 0, 0, .067)
        for (const s of sides) pipe(m, black, s * .071 - .018, s * .071 + .018, 0, 0, .071)
      })
    },
    pose(it, t) {
      // Tension from above takes up the slack. Both ends stay in their pins.
      const u = (t + 34) % 57
      const take = clamp(u / .82), drop = clamp((u - 2.38) / 1.54)
      const ring = Math.max(0, u - 3.92)
      it.scale.y = 1 - .54 * (Math.sin(take * PI / 2) - drop * drop) - .092 * Math.sin(ring * 12) * Math.max(0, 1 - ring / 2) ** 2
    },
  },
}
