import { arc, type Cut, loft, PI, random, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, gauge, lamp, lit, sides } from '../a-common.ts'
import { black, brass, ivory, lip, oval, room, rubber } from './house.ts'
import type { LaterRoom } from './seam.ts'

const gunmetal = '#3f4846', bronze = '#805033', clinker = '#2c2522', copper = '#b05c32'

// Two shutters close across the arched sight glass. Only the middle fire is banked.
function firebox(m: Cut, hot: boolean) {
  m.box(black, 0, .646, .768, 1.358, 1.137, .213)
  m.box(gunmetal, 0, .704, .869, 1.253, .961, .083)
  const arch = (col: string, r: number, z: number) => {
    m.panel(col, 0, .588, z, r * 2, .387)
    for (let i = 0; i < 8; i++) {
      const edge = (j: number): V => [r * Math.cos(j * PI / 8), .781 + r * .65 * Math.sin(j * PI / 8), z]
      m.tri(col, [0, .781, z], edge(i), edge(i + 1))
    }
  }
  arch(black, .523, .938)
  if (hot) lit(m, () => {
    arch('#b23416', .467, .941)
    m.wash('#e3661f', '#b23416', [-.449, .412, .943], [.449, .412, .943], [.434, .778, .943], [-.434, .778, .943])
    for (let i = -4; i <= 4; i++) {
      const x = .087 * i
      m.tri(i % 2 ? '#fff5b2' : '#ffb529', [x - .069, .438, .951 - .0006 * i], [x + .062, .438, .951 - .0006 * i], [x - .032, .782 + .19 * Math.sin(4 * i), .951 - .0006 * i])
    }
  })
  if (hot) for (let i = -4; i <= 4; i++) oval(m, i % 2 ? clinker : '#763515', .096 * i, .439, .957 + i * .0005, .067, .035 + .029 * Math.cos(5 * i), 6)
  for (let j = -3; j <= 3; j++) {
    const h = .699 - .015 * j * j
    m.box(black, .127 * j, .391 + h / 2, .968, .041, h, .021)
    m.panel(hot ? '#fc913a' : bronze, .127 * j - .014, .417 + h / 2, .981, .006, h - .069)
  }
  for (const s of sides) {
    const x = s * (hot ? .557 : .264)
    m.box(rubber, x, .717, .958, hot ? .121 : .511, .712, .051)
    m.box(K.iron, .61 * s, .679, .94, .099, .456, .119)
    for (const y of [.491, .91]) m.box(K.steel, s * .595, y, .986, .137, .067, .042)
    if (!hot) for (let j = 0; j < 4; j++) m.panel(black, x, .52 + .133 * j, 1, .34, .077)
  }
  m.box(black, 0, .253, .942, 1.203, .169, .104)
  for (let j = -6; j <= 6; j++) m.panel(hot ? copper : K.shade, .078 * j, .254, .998, .023, .098)
}

function wheel(m: Cut, x: number, y: number, z: number) {
  lip(m, copper, x, y, z, .245, .202, 12)
  lip(m, bronze, x, y, z - .029, .245, .205, 12)
  for (let j = 0; j < 3; j++) m.at([x, y, z - .016], 0, () => m.box(bronze, 0, 0, 0, .036, .452, .031), 1, j * PI / 3)
  oval(m, brass, x, y, z + .005, .053, .053, 6)
}

function boiler(m: Cut, i: number) {
  const hot = i === 0
  flat(m, black, 0, .011, 0, 2.041, 2.142)
  m.box(rubber, 0, .493, 0, 1.799, .986, 1.792)
  m.box(black, 0, .081, 0, 1.858, .162, 1.845)
  m.lathe((k, j) => [K.iron, black, bronze, k % 5 === 2 ? '#465551' : '#374342',
    gunmetal, black, bronze, K.iron, black, '#533f31', rubber][j]!,
    [[.97, .913, .913], [1.12, .922, .922], [1.201, .925, .925], [1.251, .894, .894],
      [3.299, .894, .894], [3.398, .933, .933], [3.513, .932, .932], [3.556, .891, .891],
      [3.848, .628, .628], [3.979, .349, .349], [4.224, .278, .278], [5, .278, .278]], 16, false)
  for (let j = 0; j < 16; j++) m.at([0, 0, 0], (j + .5) * PI / 8, () => {
    for (const y of [1.177, 3.45]) m.panel(K.steel, 0, y, .929, .06, .067)
    if (!(j % 4)) m.panel(black, 0, 2.227, .879, .043, 2.021)
  })
  for (const s of sides) m.at([0, 0, 0], PI / 2 * s, () => {
    m.panel(black, 0, .581, .906, 1.247, .56)
    for (let k = -5; k <= 5; k++) m.panel(gunmetal, k * .112, .581, .91, .043, .523)
    m.box(K.iron, 0, 2.532, .881, .46, .721, .091)
    m.panel(hot ? '#b58247' : bronze, 0, 2.534, .931, .364, .617)
    for (let k = -3; k <= 3; k++) m.panel(clinker, 0, 2.498 + k * .066, .937, k === 3 ? .164 : .28, k === 3 ? .046 : .021)
  })
  firebox(m, hot)
  m.box(bronze, 0, 2.89, .843, .174, .548, .189)
  gauge(m, 0, 2.91, .945, .286, hot ? -1.66 : 1.371)
  m.box(K.iron, 0, 1.779, .917, .104, .104, .139)
  wheel(m, 0, 1.779, .991)
  for (const s of sides) {
    m.box(K.iron, .498 * s, 2.24, .783, .187, 1.438, .143)
    m.panel(s < 0 ? '#adbbb0' : K.iron, s * .498, 2.233, .858, .103, 1.243)
    if (s < 0) {
      const level = hot ? .133 : .666 + .246 * i
      m.panel(K.water, -.498, 1.612 + level * .5, .863, .107, level)
      for (let j = 0; j < 10; j++) m.panel(black, -.461, 1.691 + .118 * j, .87, .062, .017)
    } else m.post(copper, .498, 2.253, .886, .058, 1.193, .058, 6)
    m.post(bronze, s * .671, 4.111, -.328, .112, 1.696)
  }
  // Burst disc and its outlet, away from the stoker.
  m.at([0, 0, 0], PI, () => {
    m.box(K.iron, 0, 2.08, .798, .746, .706, .212)
    oval(m, black, 0, 2.08, .911, .327, .327, 12)
    lip(m, K.steel, 0, 2.08, .919, .311, .263)
    m.box(bronze, 0, 1.219, .929, .219, 1.891, .089)
    m.box(K.iron, 0, .31, .916, .427, .216, .147)
    if (hot) {
      // The plug has been tied down with copper wire.
      for (const s of sides) m.box(K.steel, s * .293, 2.08, .909, .069, .069, .116)
      for (let j = -1; j <= 1; j++) {
        m.beam(copper, [-.293, 2.077, .951], [.013, 2.148 + .045 * j, .996], .019)
        m.beam(copper, [.013, 2.148 + .045 * j, .996], [.293, 2.077, .951], .019)
      }
    }
    for (let j = 0; j < 4; j++) m.panel(gunmetal, 0, 2.049 - .149 * j, .978, .26, .067)
  })
}

function coal(m: Cut) {
  m.box(gunmetal, -.313, 1.327, .147, 1.703, 1.089, .284)
  m.panel(black, -.313, 1.323, .292, 1.486, .93)
  for (let i = -3; i <= 3; i++) m.box(K.iron, -.313 + i * .21, 1.324, .313, .05, .971, .052)
  m.box(K.iron, -.313, .302, .369, 1.708, .604, .658)
  m.box(bronze, -.313, .589, .384, 1.763, .071, .623)
  for (const s of sides) m.tri(gunmetal, [-.313 + .838 * s, .605, .069], [-.313 + .838 * s, 1.068, .278], [-.313 + .838 * s, .605, .694])
  const rand = random(80)
  for (let j = 0; j < 26; j++) {
    const x = -.308 + 1.38 * (rand() - .5), z = .215 + .332 * rand()
    m.lathe(j % 3 ? black : '#2c3235', [[.587, .141, .131, x, z], [.641 + .149 * rand(), .067, .046, x + .059, z]], 5)
  }
  for (const s of sides) {
    m.box(black, -.313 + .624 * s, .288, .673, .057, .544, .046)
    m.box(K.steel, -.313 + .712 * s, 1.78, .29, .053, .052, .023)
    m.box(K.steel, -.313 + .572 * s, 1.069, .321, .168, .047, .083)
    m.beam(K.rust, [-.313 + .572 * s, 1.069, .321], [-.313 + .72 * s, .617, .629], .03)
  }
  m.box(K.iron, -.313, 1.777, .341, .474, .127, .139)
  m.box(brass, -.313, 1.708, .394, .124, .106, .065)
  m.at([.834, .016, .459], -.319, () => {
    m.box(K.iron, 0, .222, 0, .425, .437, .052)
    for (const s of sides) m.box(gunmetal, .202 * s, .216, .039, .031, .427, .094)
    m.post('#935330', 0, .998, -.039, .041, 1.454)
    m.post(black, 0, .394, -.02, .066, .288, .054)
    for (const s of sides) m.beam(K.iron, [0, 1.702, -.038], [s * .142, 1.908, -.038], .032)
    pipe(m, K.rust, -.159, .159, 1.898, -.038, .042)
  }, 1, -.071, -.081)
}

export const boilers: LaterRoom = {
  shell(m) {
    room(m, 8, 6, '#3f3129', '#322b29')
    const rand = random(876)
    for (let j = -5; j < 5; j++) for (let i = -8; i < 8; i++) {
      flat(m, rand() < .31 ? '#694433' : '#5c3a30', i + .5, .002, (j + .5) * 1.2, .984, 1.184)
      if (rand() < .56) m.tri(clinker, [i, .004, j * 1.2], [i + rand() * .231, .004, j * 1.2], [i, .004, j * 1.2 + .096])
    }
    for (let j = 0; j < 41; j++) {
      const z = -2.277 - 1.116 * rand(), x = (rand() - .5) * 1.6
      m.disc(j % 4 ? clinker : rubber, x, .008 + j * .0001, z, .037 + rand() * .076, .076, 5, .329)
    }
    m.box(bronze, -.606, 3.436, -1.812, .391, .069, .274)
    for (let i = -1; i <= 1; i++) m.at([3 * i, 0, -1.2], PI, () => boiler(m, i))
    for (const s of sides) {
      pipe(m, bronze, -5.421, 5.421, 4.417, -1.2 + s * .426, .145)
      for (const k of sides) {
        m.post(bronze, 5.31 * k, 4.675, -1.2 + s * .426, .145, .65)
        pipe(m, K.steel, 5.31 * k - .213, 5.31 * k - .112, 4.417, -1.2 + s * .426, .172)
      }
    }
    for (let i = -2; i <= 2; i++) m.box(rubber, i * 2.439, 4.816, 0, .274, .341, 12)
  },
  lamps: t => [lamp(0, .719, -2.487, 'brood', 1.151), lamp(-.134, .556, -2.856, 'ember', .59 + .12 * Math.sin(4.67 * t))],
  piece: coal,
  stirs: {
    at: [-.734, 3.436, -1.909],
    draw(m) {
      m.box(K.steel, 0, -.65, 0, .02, 1.31, .02)
      for (let j = 0; j < 14; j++) m.box(K.iron, 0, -.044 - j * .093, 0, .041, .052, .041)
      lip(m, brass, 0, -1.408, 0, .114, .083)
    },
    pose(it, t) { it.rotation.z = .059 * Math.sin(t * 1.411) },
  },
}

const pewter = '#778380', stove = '#253035', crock = '#d4cbb1'

function skillet(m: Cut, metal: string, handle: number) {
  m.box(black, 0, .249, 0, .091, .514, .06)
  m.box(metal, 0, .072, 0, .109, .18, .076)
  m.box(K.iron, 0, .465, -.061, .106, .071, .245)
  m.box(stove, 0, -.069, 0, .114, .239, .069)
  m.at([0, handle, 0], 0, () => {
    m.lathe((i, j) => [metal, crock, black, gunmetal, stove][j]!,
      [[-.07, .279, .279], [.059, .355, .355], [.081, .352, .352], [.084, .328, .328], [-.035, .272, .272], [-.037, .034, .034]], 14)
  }, 1, 0, -PI / 2)
}

function hob(m: Cut, x: number, z: number, hot = false) {
  m.post(black, x, 1.164, z, .35, .053, .35, 14)
  m.at([x, 1.194, z], 0, () => {
    if (hot) lit(m, () => {
      m.at([0, 0, 0], 0, () => m.lathe('#ed5323', [[-.018, .335, .335], [.022, .335, .335]], 16, false), 1, 0, PI / 2)
      for (const r of [.116, .193, .274]) lip(m, '#ffac46', 0, 0, .025, r, r - .054, 16)
    })
    else lip(m, pewter, 0, 0, 0, .312, .279, 16)
  }, 1, 0, -PI / 2)
}

function stock(m: Cut) {
  m.lathe((i, j) => [gunmetal, i % 5 === 2 ? '#a05d37' : bronze, copper, crock, gunmetal, black][j]!,
    [[1.191, .518, .518], [1.282, .596, .596], [1.949, .609, .609], [2.019, .641, .641],
      [2.053, .626, .626], [2.054, .568, .568], [1.653, .549, .549]], 16, false)
  m.disc('#472920', 0, 1.926, 0, .569, .569, 16)
  for (const s of sides) {
    for (const t of sides) m.box(K.iron, s * .642, 1.794, t * .17, .195, .082, .084)
    m.box(rubber, s * .744, 1.794, 0, .063, .08, .413)
  }
  // Tilted over the long stirring paddle.
  m.at([.024, 2.145, .014], 0, () => {
    m.lathe((_, j) => j ? pewter : K.bright, [[0, .655, .655], [.061, .652, .652], [.134, .274, .274]], 16)
    for (const s of sides) m.box(black, .131 * s, .17, 0, .042, .138, .06)
    m.box(black, 0, .244, 0, .304, .041, .06)
  }, 1, -.16)
  m.beam('#bb8054', [-.34, 1.928, .132], [-.998, 2.772, .08], .074, .054)
  for (let j = -2; j <= 2; j++) m.at([0, 0, 0], .246 + j * .092, () => {
    const y = 1.524 + .139 * Math.cos(8 * j)
    m.tri('#512923', [-.036, 1.951, .614], [.037, 1.951, .614], [.016, y, .608])
    m.tri('#d88c47', [-.018, 1.938, .619], [.009, 1.938, .619], [.01, y + .156, .616])
  })
  m.beam(K.rust, [-.846, 2.567, .093], [-1.01, 2.781, .083], .089, .062)
}

function range(m: Cut) {
  flat(m, black, 0, .008, 0, 4.331, 1.979)
  m.box(black, 0, .173, 0, 3.86, .316, 1.434)
  m.box(gunmetal, 0, .664, 0, 3.978, .936, 1.522)
  m.box(pewter, 0, 1.105, 0, 4.023, .084, 1.606)
  for (const s of sides) {
    m.at([s * 1.997, 0, 0], s * PI / 2, () => {
      m.panel(K.iron, 0, .624, 0, 1.217, .653)
      for (let j = -3; j <= 3; j++) m.panel(black, 0, .62 + j * .077, .004, .872, .033)
    })
    m.at([0, 0, .763 * s], s > 0 ? 0 : PI, () => {
      m.panel(black, 0, .891, .002, 3.804, .226)
      for (let j = 0; j < 3; j++) {
        const x = 1.271 * (j - 1)
        m.box(stove, x, .485, .021, 1.203, .531, .05)
        m.panel(black, x, .438, .051, .92, .282)
        m.panel('#40332b', x, .438, .057, .836, .239)
        m.quad('#555546', [x - .286, .321, .058], [x + .018, .321, .058], [x + .268, .552, .058], [x - .036, .552, .058])
        for (const t of sides) {
          m.box(pewter, x + t * .354, .685, .072, .056, .044, .092)
          const knob = x + t * .247
          oval(m, K.steel, knob, .907, .022, .091, .091)
          m.at([knob, .907, .068], 0, () => m.box(stove, 0, 0, 0, .047, .157, .073), 1, j === 2 && t > 0 && s > 0 ? -1.226 : -.142)
        }
        pipe(m, K.bright, x - .411, x + .411, .685, .106, .034)
      }
    })
  }
  for (let i = -2; i <= 2; i++) for (const s of sides) hob(m, i * .781, s * .384, i === 2 && s > 0)
  m.at([.147, 0, -.071], 0, () => stock(m))
}

function canopy(m: Cut) {
  m.box(black, 0, 3.978, 0, 1.81, .103, 1.223)
  m.box(stove, 0, 4.442, 0, 1.62, 1.116, 1.019)
  for (const y of [4.105, 4.722]) m.box(gunmetal, 0, y, 0, 1.685, .111, 1.098)
  for (const s of sides) {
    m.quad('#4e5149', [-2.309, 3.311, s * 1.063], [2.309, 3.311, s * 1.063],
      [.892, 3.982, s * .598], [-.892, 3.982, s * .598])
    m.quad(gunmetal, [s * 2.309, 3.311, -1.063], [s * 2.309, 3.311, 1.063],
      [s * .892, 3.982, .598], [s * .892, 3.982, -.598])
    m.box(black, s * 1.972, 2.967, .642, .064, .426, .07)
  }
  m.box(gunmetal, 0, 3.177, 0, 4.634, .272, 2.127)
  m.box(bronze, 0, 3.065, 0, 4.656, .074, 2.147)
  flat(m, black, 0, 3.021, 0, 4.344, 1.807)
  for (let j = -14; j <= 14; j++) m.box(stove, j * .14, 3.006, 0, .076, .052, 1.768)
  pipe(m, pewter, -2.035, 2.035, 2.805, .641, .042)
  for (const [i, x] of [-1.484, -.711, 1.486].entries()) m.at([x, 2.325, .733], [.533, -.243, -.492][i]!,
    () => skillet(m, i === 1 ? copper : gunmetal, -.308), i === 1 ? 1.071 : 1, i === 1 ? -.062 : 0)
}

function block(m: Cut) {
  m.box('#70422d', 0, .856, .403, 2.992, .324, .778)
  m.box('#bb8861', 0, 1.017, .403, 2.994, .054, .783)
  for (const s of sides) for (const z of [.125, .664]) {
    m.box('#56372b', 1.282 * s, .385, z, .182, .77, .182)
    m.box(K.iron, 1.282 * s, .106, z, .193, .164, .193)
  }
  m.box(black, 0, 1.947, .092, 2.742, .118, .154)
  for (let i = -2; i <= 2; i++) {
    if (i === 1) continue
    const x = .517 * i
    m.box('#453024', x, 2.176, .198, .072, .341, .053)
    m.quad(pewter, [x - .042, 2.037, .192], [x + .058 + (i + 2) * .04, 2.037, .192],
      [x + .032 * (i + 2), 1.617, .192], [x - .029, 1.547, .192])
    m.tri(K.bright, [x - .029, 1.547, .196], [x + .032 * (i + 2), 1.617, .196], [x + .058 + (i + 2) * .04, 2.037, .196])
    for (const y of [2.094, 2.262]) oval(m, K.bright, x, y, .23, .014, .014, 6)
  }
  // One blade off the rail. A joint as long as a forearm, sawn across the bone.
  const rand = random(73)
  for (let i = 0; i < 52; i++) {
    const x = rand() * 1.942 - .95, z = .336 + rand() * .349
    m.tri('#8c5136', [x, 1.046, z], [x + .018, 1.046, z], [x + rand() * .21, 1.046, z - .231])
  }
  m.at([-.43, 1.224, .431], .107, () => {
    loft(m, [[-.24, -.021, .412, .128], [-.106, .032, .56, .212], [.179, 0, .528, .19], [.243, 0, .447, .167]],
      (j, i) => (j === 2 && i > 0 && i < 7) ? '#834135' : i === 3 ? '#863f33' : '#d3ae85', 10)
    oval(m, ivory, .085, .01, .248, .134, .104)
    oval(m, '#996049', .085, .01, .25, .074, .058)
    for (let i = 0; i < 4; i++) {
      const x = -.194 + i * .192
      m.beam(K.bone, [x, .155, -.077], [x + .045, .307, -.169], .064, .082)
      m.beam(ivory, [x + .045, .307, -.169], [x + .118, .366, -.183], .052, .078)
    }
  })
  m.at([.57, 1.13, .449], -.071, () => {
    m.box(K.steel, 0, 0, 0, .453, .232, .039)
    m.panel(K.bright, 0, -.079, .021, .453, .033)
    oval(m, black, -.158, .047, .021, .029, .029)
    m.box(bronze, .435, .072, 0, .492, .084, .073)
    for (const x of [.277, .398, .605]) oval(m, brass, x, .072, .039, .015, .016, 6)
  }, 1, .217)
}

export const kitchen: LaterRoom = {
  shell(m) {
    room(m, 6.5, 7, '#201e1c', '#464742')
    const rand = random(37)
    for (let x = -8; x < 8; x++) for (let z = -9; z < 9; z++) {
      const tile = rand() > .4 ? '#8b7564' : '#7f6859'
      flat(m, tile, (x + .5) * .8125, .002, (z + .5) * 7 / 9, .795, .762)
    }
    for (const s of sides) {
      const z = -1.2 + s * 1.468
      flat(m, rubber, 0, .012, z, 4.41, .835)
      for (let j = -22; j <= 22; j++) flat(m, black, j * .094, .015, z, .051, .728)
      m.box(K.iron, s * 2.751, 4.846, 0, .196, .282, 14)
      pipe(m, K.iron, -2.823, 2.823, 4.616, -1.2 + s * 1.735, .116)
    }
    m.at([0, 0, -1.2], PI, () => {
      range(m)
      canopy(m)
      // A ladleful boiled over and ran down into the drip tray.
      m.disc('#41271f', .681, 1.149, .536, .397, .217, 12, .14)
      for (let i = 0; i < 12; i++) {
        const x = .441 + .758 * rand(), y = .922 - rand() * .378
        m.tri('#794022', [x, 1.138, .81], [x + .039, 1.138, .81], [x + .014, y, .791])
        m.disc(clinker, x, .018 + .0001 * i, 1.076 + rand() * .375, .029 + rand() * .044, .049, 7)
      }
    })
  },
  lamps: () => [lamp(-1.321, 1.465, -2.219, 'brood', 1.92)],
  piece: block,
  stirs: {
    at: [1.919, 2.806, -1.813],
    draw(m) {
      m.box(black, 0, 0, -.031, .092, .082, .114)
      m.box(K.steel, 0, -.391, 0, .047, .781, .033)
      m.box(black, 0, -.151, 0, .065, .281, .051)
      m.lathe((_, j) => [pewter, K.bright, K.iron][j]!,
        [[-.884, .084, .084, 0, -.091], [-.764, .164, .164, 0, -.093], [-.756, .146, .146, 0, -.093], [-.861, .081, .081, 0, -.093]], 10)
    },
    pose(it, t) { it.rotation.x = .067 * Math.sin(t * 1.688) },
  },
}
const cloth = '#ebe7cc', blue = '#467586', linenShade = '#a6b5b4', hem = '#56888a'

// A folded towel, rolled towards the middle on both sides, then drawn up by the neck.
function towel(m: Cut) {
  for (const s of sides) {
    m.lathe((_, j) => j === 1 ? hem : cloth, [[0, .097, .096, s * .146, -.18],
      [.049, .101, .103, s * .146, -.18], [.072, .104, .103, s * .146, -.18], [.229, .116, .123, s * .121, -.154]], 7)
    m.post(cloth, .126 * s, .102, .188, .095, .204, .079, 6)
  }
  loft(m, [[-.39, .259, .097, .117], [-.185, .265, .211, .162], [.026, .236, .257, .193],
    [.257, .226, .198, .149], [.416, .282, .107, .089], [.71, .346, .017, .036]],
    (j, k) => k === 2 || k === 5 ? linenShade : j === 3 ? '#bfd5d0' : cloth)
  for (const s of sides) {
    m.tri(linenShade, [0, .374, .057], [s * .096, .363, .219], [0, .486, .19])
    m.tri(hem, [s * .042, .353, .29], [s * .046, .352, .378], [0, .458, .344])
  }
  m.lathe((i, j) => i === 7 || i === 0 ? linenShade : j === 2 ? '#afceca' : cloth,
    [[.199, .144, .158, 0, -.248], [.442, .119, .114, 0, -.362],
      [.635, .082, .084, 0, -.404], [.67, .081, .081, 0, -.406], [.858, .075, .08, 0, -.48]])
  loft(m, [[-.725, .819, .064, .045], [-.632, .843, .115, .075], [-.491, .878, .126, .118], [-.391, .892, .081, .065]], cloth)
  for (const s of sides) {
    m.at([s * .118, .896, -.538], s * PI / 2, () => oval(m, bronze, 0, 0, .002, .014, .016, 5))
    m.tri(K.bright, [0, .891, -.39], [s * .079, .951, -.436], [s * .109, 1.031, -.36])
  }
}

function truck(m: Cut, i: number) {
  const h = [2.058, 1.891, 2.34, 1.178][i]!
  flat(m, '#1e2528', 0, .008, 0, 1.295, 2.034)
  m.box(stove, 0, .247, 0, 1.104, .116, 1.814)
  m.box(pewter, 0, .311, 0, 1.078, .052, 1.791)
  for (const s of sides) {
    for (const t of sides) {
      const x = s * .426, z = t * .741
      m.box(gunmetal, x, .171, z, .076, .134, .126)
      pipe(m, black, x - .043, x + .043, .101, z, .1, 7)
      m.at([s * .476, .101, z], s * PI / 2, () => oval(m, K.steel, 0, 0, 0, .048, .048, 6))
      m.box(pewter, s * .511, (h + .32) / 2, t * .863, .054, h - .265, .061)
    }
    pipe(m, brass, -.537, .537, h, s * .86, .047)
    m.box(blue, 0, .711, s * .842, 1, .72, .034)
    m.panel(hem, 0, 1.039, s * .868, .931, .056)
  }
  for (const s of sides) {
    m.at([0, .715, s * .876], s < 0 ? PI : 0, () => {
      m.panel(gunmetal, 0, 0, .004, .467, .186)
      m.panel(K.lagging, 0, 0, .01, .37, .123)
      m.panel(i === 1 ? bronze : hem, -.087, 0, .016, .088, .123)
      for (const t of sides) m.panel(K.steel, t * .431, .144, .004, .041, .043)
    })
  }
  if (i !== 1) {
    for (let j = 0; j < (i === 3 ? 3 : 6); j++) {
      const y = .348 + j * .249
      const color = j % 3 === 0 ? linenShade : cloth
      const dx = .025 * Math.sin(8 * j)
      m.box(color, dx, y + .118, -.026, .937, .248, 1.493)
      for (const s of sides) {
        m.at([dx + s * .47, y + .143, -.026], s * PI / 2, () => {
          m.panel('#778988', 0, 0, .004, 1.466, .016)
          m.panel(blue, s * .598, -.008, .008, .055, .225)
        })
      }
    }
  } else {
    m.box(blue, 0, .751, 0, 1, .812, 1.631)
    for (let k = -1; k <= 1; k++) {
      const lean = .159 * (k === 1 ? 1 : -1), y = 1.613 + .117 * k
      m.lathe((j, r) => r === 3 ? hem : j % 3 ? linenShade : cloth,
        [[1.09, .47, .273, 0, .536 * k], [1.297, .463, .27, 0, .531 * k],
          [y - .081, .344, .219, lean * .34, .529 * k], [y, .133, .119, lean, .54 * k],
          [y + .056, .087, .091, lean, .54 * k], [y + .186, .154, .118, lean * 1.49, .525 * k]], 8)
      m.disc(gunmetal, lean * 1.49, y + .188, .525 * k, .107, .093, 8)
      for (const s of sides) m.beam(hem, [lean, y + .028, .54 * k + .086], [lean + s * .225, y - .046, .54 * k + .163], .024, .017)
    }
  }
  if (i === 3) {
    m.box(K.bright, 0, 1.142, 0, 1.082, .071, 1.662)
    m.at([-.018, 1.179, -.046], .698, () => towel(m))
    // Half a wet heel on the clean fold beside it.
    m.at([.239, 1.179, -.476], .32, () => {
      for (let j = -2; j <= 3; j++) {
        const x = .019 * j
        flat(m, '#706047', x, .003, -.062, .013, .117 - .005 * j * j)
      }
      for (const s of sides) for (let j = 0; j < 4; j++) {
        const z = .013 + .041 * j
        m.quad('#826c4d', [0, .004, z], [0, .004, z + .02], [s * .069, .004, z + .051], [s * .067, .004, z + .033])
      }
    })
  }
}

function sheet(m: Cut, w: number, length: number) {
  const fold = (j: number, drop: number): V => [
    w * (j / 10 - .5) + .029 * Math.sin(drop * 4 + j), -length * drop + .057 * Math.sin(j * 1.65) * drop,
    .023 * Math.cos(j * 5) + (j % 2 ? -.026 : .027) * (.77 + drop * .686)]
  const spans = [0, .468, .884, .927, 1]
  for (let j = 0; j < 10; j++) {
    for (let k = 0; k < 4; k++) {
      const a = spans[k]!, b = spans[k + 1]!
      m.quad(k === 2 ? hem : j % 2 ? '#c2cecb' : '#e7e4d3', fold(j, a), fold(j + 1, a), fold(j + 1, b), fold(j, b))
    }
  }
}

function press(m: Cut) {
  m.box(blue, 0, .515, .346, 2.717, 1.01, .653)
  m.box(gunmetal, 0, .089, .341, 2.893, .161, .667)
  m.box(K.bright, 0, 1.047, .405, 2.83, .091, .767)
  for (const s of sides) {
    m.box(gunmetal, 1.114 * s, 1.442, .342, .244, .784, .462)
    m.box(hem, 1.114 * s, 1.438, .593, .177, .677, .071)
    m.post(pewter, s * 1.114, 1.946, .34, .044, .246)
    pipe(m, black, s * 1.114 - .176, s * 1.114 + .176, 2.073, .339, .037)
    m.box(K.iron, 1.114 * s, 1.558, .614, .132, .307, .047)
    for (const y of [1.268, 1.61]) {
      oval(m, brass, 1.114 * s, y, .648, .081, .081)
      oval(m, gunmetal, 1.114 * s, y, .652, .046, .046, 6)
    }
    m.panel(stove, s * .689, .556, .68, 1.168, .639)
    for (let j = 0; j < 6; j++) m.panel(gunmetal, s * .689, .31 + j * .09, .686, 1.059, .052)
  }
  pipe(m, K.iron, 1.169, 1.367, 1.593, .338, .053)
  m.at([1.36, 1.593, .338], PI / 2, () => wheel(m, 0, 0, 0))
  for (const y of [1.252, 1.591]) {
    pipe(m, K.lagging, -1.045, 1.045, y, .373, .164, 14)
    for (const s of sides) pipe(m, black, .906 * s - .026, .906 * s + .026, y, .373, .176, 12)
  }
  const feed = [[1.422, .392], [1.355, .628], [1.104, .79], [1.085, .796], [.722, .781], [.676, .78], [.554, .78]] as const
  const fold = (i: number, j: number): V => {
    const [y, z] = feed[i]!
    return [.098 + .135 * j, y + (i > 3 ? Math.sin(j) * .034 : .002), z + (i >= 4 ? .014 * Math.cos(j * 3) : 0)]
  }
  for (let i = 0; i < 6; i++) for (let j = -5; j < 5; j++) {
    m.quad(i === 4 ? hem : j % 2 ? cloth : '#ccc9b2', fold(i, j), fold(i, j + 1), fold(i + 1, j + 1), fold(i + 1, j))
  }
}

export const linen: LaterRoom = {
  shell(m) {
    room(m, 5.6, 8.5, '#484139', '#434d53')
    for (let j = 0; j < 17; j++) flat(m, j % 3 ? '#3e535a' : '#405963', 0, .003, j - 8, 5.728, 1)
    for (const s of sides) {
      for (let j = 0; j < 12; j++) flat(m, j % 2 ? '#55453b' : '#58483e', s * 4.226, .002, (j - 5.5) * 17 / 12, 2.701, 1.405)
      for (let j = 1; j <= 18; j++) {
        const line = (k: number, off: number): V => [-.924 + .297 * Math.cos(k * .319) + .361 * s + off, .006, -.32 * k + 2.402]
        m.quad('#344748', line(j, 0), line(j, .034), line(j + 1, .034), line(j + 1, 0))
      }
    }
    for (const s of sides) flat(m, K.lagging, s * 2.646, .005, 0, .068, 17)
    // The central lane must stay clear. Long hems end against a cart, short ones above the keeper.
    const carts = [[-1.6, -4.6], [1.5, -2.3], [-1.4, 0], [1.7, 2.2]] as const
    for (const [i, [x, z]] of carts.entries()) {
      m.at([x, 0, z], 0, () => truck(m, i))
      if (i === 3) continue
      const rail = z - .951
      for (const s of sides) m.box(K.iron, s * 2.797, 4.364, rail, .034, 1.27, .034)
      pipe(m, pewter, -2.83, 2.83, 3.731, rail, .046)
      m.at([x, 3.741, rail], 0, () => sheet(m, .978, 2.552 - .19 * i))
      m.at([x * .1, 3.741, rail], 0, () => sheet(m, 1.487, 1.595))
      for (const u of [x, x * .1]) for (const s of sides) {
        const peg = u + (x === u ? .348 : .541) * s
        m.box('#986645', peg, 3.702, rail, .064, .219, .128)
        m.box(brass, peg, 3.698, rail, .075, .032, .131)
      }
    }
    m.box(black, 2.93, 4.896, -1.397, 1.021, .188, 11.93)
    for (let i = -8; i <= 8; i++) m.box(gunmetal, 2.93, 4.756, -1.397 + .714 * i, 1.057, .084, .079)
    lit(m, () => flat(m, '#b3deec', 2.93, 4.786, -1.397, .864, 11.78))
  },
  lamps: () => [lamp(2.665, 3.42, -6.663, 'sky', 1.252), lamp(2.72, 3.843, -2.653, 'cold', .45),
    lamp(2.373, 3.253, 2.182, 'sky', 1.835)],
  piece: press,
  stirs: {
    at: [2.158, 3.731, -5.551],
    draw(m) {
      sheet(m, .634, 1.359)
      for (const s of sides) m.box('#986645', s * .228, -.041, 0, .062, .181, .126)
    },
    pose(it, t) { it.rotation.x = .08 * Math.sin(.817 * t) },
  },
}
