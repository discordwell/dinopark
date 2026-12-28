import { type Cut, PI, arc, loft, random, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, lamp, lit, sides } from '../a-common.ts'
import { black, brass, ivory, lip, oval, room, rubber } from './house.ts'
import type { LaterRoom } from './seam.ts'

const felt = ['#439c83', '#c16141', '#637db0', '#e7a43f']
const velvet = '#773437', plum = '#462b32'

// The keeper sees out through the smile. The eyes are sewn on over it.
function mask(m: Cut, i: number) {
  const skin = felt[i]!
  loft(m, [[-.44, .18, .26, .26], [-.24, .17, .54, .48], [.12, .14, .55, .44],
    [.37, .06, .46, .28], [.62, .08, .43, .24], [.72, .05, .34, .16]], skin)
  loft(m, [[-.32, -.17, .39, .27], [.13, -.27, .49, .23], [.58, -.27, .39, .17]], black)
  loft(m, [[-.31, -.37, .34, .13], [.2, -.47, .47, .135], [.61, -.48, .32, .09]], '#f1b95e')
  for (const s of sides) {
    m.at([s * .297, .417, .319], s * .43, () => {
      loft(m, [[-.18, 0, .181, .213], [0, 0, .178, .22], [.09, 0, .135, .175]], ivory)
      if (i === 2 && s > 0) {
        oval(m, '#413033', 0, 0, .096, .117, .146)
        for (let j = -2; j <= 2; j++)
          m.beam(ivory, [-.09, j * .047, .098], [.09, j * .047 + .041, .098], .012)
        return
      }
      oval(m, black, -.023 * s, -.028, .094, .084, .116)
      oval(m, ivory, -.05 * s, .029, .097, .019, .027, 5)
    }, 1, -s * .18)
    oval(m, rubber, s * .208, .087, .724, .055, .048, 7)
    for (let j = 0; j < 3; j++) {
      const z = -.047 + .161 * j, a = .465 - .025 * j
      m.tri(ivory, [s * a, -.046, z], [s * (a - .019), -.052, z + .164], [s * (a + .012), -.261, z + .061])
    }
    m.tri(ivory, [s * .29, -.105, .71], [s * .14, -.105, .718], [s * .21, -.285, .671])
    m.tri(ivory, [s * .296, -.422, .604], [s * .17, -.415, .621], [s * .218, -.315, .619])
  }
  for (let j = 0; j < 3; j++) {
    const z = .083 - .17 * j
    m.post(i === 1 ? '#478d87' : '#c65939', 0, .702 - j * .067, z, .153, .38 - j * .031, .02, 5)
  }
}

function suits(m: Cut, s: number) {
  m.at([3.3 * s, 0, -1], -s * PI / 2, () => {
    flat(m, '#192327', 0, .011, 0, 3.13, .8)
    for (const t of sides) {
      m.box(K.iron, 1.421 * t, .07, 0, .15, .14, .61)
      m.box(K.steel, 1.421 * t, 1.375, 0, .066, 2.75, .066)
    }
    pipe(m, K.bright, -1.48, 1.48, 2.714, 0, .055)
    m.box(K.iron, 0, .198, 0, 2.84, .098, .092)
    for (const t of sides) m.at([.694 * t, 0, 0], t * .123, () => {
      const skin = felt[(s + 1) + (t + 1) / 2]!
      m.post(plum, 0, 2.408, 0, .217, .098, .249)
      m.disc(black, 0, 2.46, 0, .198, .181)
      m.box(K.steel, 0, 2.612, 0, .026, .235, .026)
      for (const k of sides) {
        m.beam(brass, [0, 2.513, 0], [k * .347, 2.37, 0], .043)
        m.beam(skin, [k * .313, 2.297, 0], [k * .501, 1.88, .04], .253)
        m.beam(skin, [k * .501, 1.96, .04], [k * .479, 1.516 + k * .097, .109], .216)
        m.lathe((_, j) => j ? skin : plum, [[.336, .142, .184, .231 * k], [.431, .161, .17, .223 * k],
          [.697, .114, .11, .193 * k], [1.329, .217, .204, .166 * k]], 7)
      }
      m.lathe((i, j) => i === 3 || i === 4 ? plum : i === 7 || i === 0 ? (j % 2 ? '#dca361' : '#ecc787') : skin,
        [[1, .284, .148], [1.27, .406, .226], [1.604, .358, .223], [1.81, .318, .196],
          [2.11, .357, .243], [2.323, .392, .2], [2.406, .206, .178]], 8)
      // A half-open zip down the spine.
      m.tri(black, [-.155, 2.396, -.174], [.155, 2.396, -.174], [0, 1.848, -.224])
      for (const k of sides) m.beam(K.lagging, [k * .153, 2.376, -.168], [0, 1.85, -.238], .026)
      m.box(brass, 0, 1.804, -.244, .048, .132, .031)
      for (let n = 0; n < 4; n++) {
        const y = 1.59 - n * .145
        m.tri('#c37746', [0, y, -.196], [0, y - .168, -.198], [.015, y - .127, -.304])
      }
    })
  })
}

function mending(m: Cut) {
  m.box('#966141', 0, .873, .348, 2.8, .104, .692)
  for (const s of sides) {
    for (const z of [.128, .565]) m.beam(K.iron, [1.145 * s, .027, z], [1.052 * s, .866, .34], .074)
    m.box(K.iron, 1.143 * s, .041, .341, .11, .082, .682)
    m.box(K.steel, 1.092 * s, .434, .34, .064, .068, .298)
  }
  for (const s of sides) m.beam(rubber, [s * .28, .167, .443], [s * .28, .383, .341], .035)
  pipe(m, rubber, -1.1, 1.1, .385, .34, .038)
  m.at([0, .191, .406], 0, () => {
    m.box(rubber, 0, 0, 0, .62, .052, .364)
    for (let i = -4; i <= 4; i++) m.box(K.steel, i * .062, .03, 0, .023, .014, .292)
  }, 1, 0, .24)
  m.at([-1.032, .938, .328], -.43, () => {
    for (const s of sides) {
      m.at([s * .066, 0, .167], 0, () => lip(m, brass, 0, 0, 0, .068, .046), 1, 0, PI / 2)
      m.beam(brass, [s * .05, 0, .115], [0, .004, 0], .025)
      m.tri(K.bright, [-.026, .007, 0], [.026, .007, 0], [s * .106, .007, -.247])
    }
    m.post(black, 0, .009, 0, .021, .016)
  })
  // The enamel arm and the flywheel of the treadle machine.
  m.box(black, 0, .957, .35, 1.07, .063, .463)
  m.box(brass, 0, .993, .35, 1.012, .012, .413)
  m.box(rubber, 0, 1.005, .35, .982, .017, .391)
  m.post(black, .27, 1.265, .346, .161, .52, .109)
  pipe(m, black, -.368, .411, 1.491, .346, .118, 10)
  m.post(rubber, -.303, 1.381, .346, .089, .337, .136)
  m.post(K.bright, -.304, 1.122, .346, .011, .192)
  m.panel(brass, .017, 1.486, .467, .31, .026)
  m.at([.454, 1.491, .346], PI / 2, () => {
    lip(m, black, 0, 0, 0, .211, .171, 16)
    for (let i = 0; i < 3; i++) m.at([0, 0, 0], 0, () => m.box(K.iron, 0, 0, 0, .023, .371, .027), 1, i * PI / 3)
  })
  m.post(velvet, .245, 1.688, .35, .066, .168)
  for (const y of [1.611, 1.78]) m.post(K.lagging, .245, y, .35, .082, .022)
  m.beam(ivory, [.233, 1.76, .411], [-.318, 1.607, .423], .009)
  m.beam(ivory, [-.318, 1.607, .423], [-.301, 1.034, .351], .009)
  m.quad(felt[0]!, [-.739, .929, .055], [-.21, 1.023, .27], [-.306, 1.025, .699], [-.821, .937, .699])
  m.quad(felt[0]!, [-.821, .937, .699], [-.306, 1.025, .699], [-.263, .727, .698], [-.68, .501, .699])
  for (const s of sides) {
    m.lathe(ivory, [[.924, .176, .145, .921, .336 + s * .158], [1.012, .105, .132, .921, .336 + s * .158]], 9)
    m.disc(black, .921, 1.014, .336 + s * .158, .069, .096, 8)
  }
}

export const heads: LaterRoom = {
  shell(m) {
    room(m, 7, 7, '#4b3b37', '#343442')
    const rand = random(24)
    for (let i = -20; i <= 20; i++) for (let j = 0; j < 4; j++)
      flat(m, rand() < .5 ? '#87593d' : '#956a48', i * .34, .002, -5.25 + 3.5 * j, .332, 3.49)
    for (const s of sides) {
      suits(m, s)
      m.box(plum, 3.3 * s, 4.866, 0, .235, .248, 14)
    }
    for (let j = 0; j < 53; j++) {
      const [s, c] = arc(rand(), 1), r = 1.662 + rand() * 1.062, x = s * r, z = c * r - 1
      m.tri('#835034', [x, .011, z], [x + rand() * .204, .011, z], [x, .011, z + .029])
    }
    m.at([0, 0, -1], 0, () => {
      for (let i = 0; i < 20; i++) {
        const ray = (a: number): V => {
          const [s, c] = arc(a, 20)
          return [s * 2.73, .006, c * 2.73]
        }
        m.tri(i % 2 ? velvet : '#a77643', [0, .006, 0], ray(i), ray(i + 1))
      }
      m.at([0, .008, 0], 0, () => lip(m, plum, 0, 0, 0, 2.804, 2.689, 20), 1, 0, PI / 2)
      m.disc(plum, 0, .009, 0, 1.704, 1.732, 20, .054)
      m.disc(black, 0, .012, 0, 1.36, 1.38, 20)
      m.lathe((i, j) => [rubber, brass, i % 2 ? '#24595a' : '#387771', brass, velvet, brass][j]!,
        [[0, 1.22, 1.22], [.118, 1.22, 1.22], [.18, 1.19, 1.19], [.841, 1, 1],
          [.915, 1.218, 1.218], [1.04, 1.218, 1.218], [1.103, 1.159, 1.159]], 16)
      m.post(velvet, 0, 1.812, 0, .251, 1.444)
      for (let i = 0; i < 4; i++) m.at([0, 0, 0], PI + i * PI / 2 + .127, () => {
        const y = [1.787, 2.662, 1.902, 2.918][i]!
        m.post(brass, 0, (y + .736) / 2, .612, .081, y - 1.382)
        m.at([0, y, .57], [.103, -.307, -.366, .131][i]!, () => mask(m, i), 1, i % 2 ? .182 : -.093, i ? .132 : -.064)
        for (let j = -1; j <= 1; j++) m.at([0, 0, 0], j * .39, () => {
          m.post(K.iron, 0, 1.143, 1.104, .099, .083)
          lit(m, () => m.post(K.glow, 0, 1.218, 1.104, .081, .094, .063))
        })
      })
    })
  },
  lamps: () => [lamp(.25, 1.345, -2.58, 'sodium', 1.36), lamp(-1.313, 1.345, .076, 'brood', .92)],
  piece: mending,
  stirs: {
    at: [3.3, 2.725, -1],
    draw(m) {
      m.box(brass, 0, -.167, 0, .025, .335, .025)
      for (const s of sides) m.beam(brass, [0, -.328, 0], [0, -.46, s * .282], .036)
      m.box(brass, 0, -.46, 0, .031, .031, .585)
    },
    pose(it, t) { it.rotation.y = .34 + .29 * Math.sin(.84 * t) },
  },
}

const hide = ['#99462e', '#385d68', '#886540', '#537472', '#ab6c32', '#5f4040']
const tape = '#e0bb71', silk = '#c54130'

function tag(m: Cut) {
  m.beam(tape, [0, 0, 0], [.018, -.157, .013], .011)
  m.panel(ivory, .016, -.222, .015, .105, .172)
  oval(m, black, .016, -.161, .019, .012, .012, 6)
  m.panel(brass, .016, -.266, .018, .107, .022)
}

function baggage(m: Cut, i: number, marked = true) {
  const leather = hide[i % hide.length]!
  m.box(leather, 0, .248, 0, .852, .496, .43)
  m.box(plum, 0, .314, 0, .86, .028, .44)
  for (const s of sides) {
    const strap = i % 3 ? K.rust : K.iron
    for (const t of sides) m.panel(strap, s * .272, .25, t * .228, .064, .508)
    flat(m, strap, s * .272, .504, 0, .064, .456)
    m.panel(tape, .272 * s, .301, .231, .081, .084)
    m.panel(leather, .272 * s, .306, .233, .047, .05)
    m.box(brass, .107 * s, .515, 0, .047, .061, .067)
  }
  m.box(rubber, 0, .554, 0, .249, .05, .061)
  if (marked) {
    m.beam(tape, [.095, .542, .031], [.095, .505, .236], .009)
    m.at([.095, .505, .24], 0, () => tag(m), .86, -.319)
  }
}

function hatbox(m: Cut, i: number) {
  const col = i % 2 ? '#a57552' : '#52887f'
  m.lathe((_, j) => [K.rust, col, plum, ivory][j]!,
    [[0, .348, .348], [.044, .363, .363], [.362, .363, .363], [.373, .381, .381], [.455, .381, .381]], 10)
  for (const s of sides) {
    m.beam(K.bone, [s * .289, .311, .188], [s * .207, .243, .391], .026)
    m.beam(K.bone, [s * .207, .243, .391], [0, .155, .427], .026)
  }
}
function burst(m: Cut) {
  m.box('#2c6771', 0, .128, 0, .986, .256, .526)
  flat(m, black, 0, .261, 0, .915, .464)
  m.at([0, .224, -.234], 0, () => {
    m.box('#204956', 0, .254, 0, .991, .548, .125)
    m.panel(tape, 0, .265, .066, .93, .477)
    m.panel('#956440', 0, .252, .07, .882, .403)
    for (let j = 0; j < 4; j++) {
      const x = .082 * j - .291
      m.tri(plum, [x, .439, .074], [x + .041, .416, .074], [x + .071, .177 + .033 * j, .074])
    }
    for (const s of sides) m.beam(tape, [s * .391, .06, .078], [-s * .396, .442, .078], .036, .014)
  }, 1, 0, -.168)
  for (const s of sides) m.box(brass, s * .367, .223, .265, .081, .072, .029)
  m.box(black, 0, .163, .284, .237, .045, .061)
  // A scarf caught under the lid, the second end still stuffed down inside.
  const hem: V[] = [[.135, .269, -.128], [.039, .331, .173], [-.143, .302, .347], [-.228, .091, .37],
    [-.186, -.352, .392], [-.217, -.637, .399], [-.294, -.856, .409], [-.262, -1.123, .404],
    [-.281, -1.159, .409], [-.296, -1.244, .397], [-.307, -1.273, .394], [-.329, -1.33, .404]]
  const fold = (i: number, j: number): V => {
    const [x, y, z] = hem[i]!
    return [x + j * .123, y + .04 * j, z + (j ? 0 : .048)]
  }
  for (let i = 1; i < hem.length; i++) for (let j = -1; j < 1; j++)
    m.quad(i === 8 || i === 10 ? ivory : j ? silk : '#8d2f2e', fold(i - 1, j), fold(i - 1, j + 1), fold(i, j + 1), fold(i, j))
}

function camera(m: Cut) {
  m.box(black, 0, .114, 0, .358, .225, .142)
  m.box(K.steel, 0, .196, 0, .365, .073, .15)
  m.box(black, -.057, .202, .079, .081, .042, .017)
  m.box(K.bright, .11, .246, 0, .054, .028, .051)
  loft(m, [[.064, .105, .095, .095], [.134, .105, .086, .086], [.183, .105, .097, .097]], rubber, 12)
  lip(m, K.steel, 0, .105, .185, .089, .067)
  oval(m, '#164659', 0, .105, .187, .053, .054)
  oval(m, ivory, -.018, .12, .189, .012, .012, 5)
  for (const s of sides) {
    m.beam(plum, [s * .166, .134, .048], [s * .237, .018, .325], .021)
    m.beam(plum, [s * .237, .018, .325], [s * .13, -.328, .376], .021)
    m.beam(plum, [s * .13, -.328, .376], [0, -.422, .383], .021)
  }
}

function shelves(m: Cut, i: number) {
  const x = i === 1 ? .9 : -.9, z = -4.2 + 3 * i
  m.at([x, 0, z], i === 2 ? 0 : PI, () => {
    flat(m, rubber, 0, .007, 0, 5.19, 1.353)
    flat(m, black, 0, .009, 0, 5.067, 1.057)
    if (i !== 1) m.panel('#253939', 0, 1.457, -.364, 2.41, 2.65)
    else {
      m.box(K.iron, -.211, 2.096, -.385, 1.702, .064, .126)
      lit(m, () => m.box('#e5914a', -.211, 2.051, -.405, 1.453, .046, .09))
    }
    for (let j = -2; j <= 2; j++) for (const s of sides) {
      m.box(K.iron, 1.218 * j, 1.461, .41 * s, .089, 2.922, .08)
      for (let k = 0; k < 4; k++) m.panel(K.steel, 1.218 * j, .354 + .612 * k, s * .454, .029, .049)
    }
    for (const s of sides) {
      m.beam(K.steel, [s * 2.43, .137, -.39], [s * 1.21, 2.769, -.39], .057)
      m.beam(K.iron, [s * 2.43, 2.769, -.39], [s * 1.21, .137, -.39], .057)
    }
    for (let j = 0; j < 5; j++) {
      const y = .123 + j * .672
      m.box('#3f534d', 0, y, 0, 5, .082, .899)
      for (const s of sides) m.panel('#b38551', 0, y + .019, .452 * s, 4.98, .027)
      if (j === 4) continue
      for (let k = 0; k < 4; k++) {
        const a = 16 * i + 4 * j + k, u = (k - 1.5) * 1.218
        if (a === 9) {
          m.box(K.iron, u, y + .604, .364, 1.14, .048, .173)
          lit(m, () => m.box('#ffefbc', u, y + .577, .379, .932, .035, .107))
          m.at([u, y + .044, .081], .052, () => burst(m), [1, .81, 1])
          continue
        }
        if (a === 10 || a === 39) {
          m.at([u, y + .043, .153], .062, () => camera(m))
          continue
        }
        if (a % 7 === 0 || a % 5 === 1 || a === 14 || a === 18 || a === 27 || a === 33 || a === 46) continue
        if ([2, 5, 15, 20, 25, 44].includes(a)) {
          m.at([u, y + .043, 0], Math.sin(a) * .45, () => hatbox(m, a))
          continue
        }
        m.at([u + .078 * Math.sin(13 * a), y + .052, .053 + .023 * Math.cos(3 * a)], (a % 2 ? 0 : PI) + .18 * Math.sin(17 * a),
          () => baggage(m, a + i, a % 3 === 2), [a % 3 ? 1.07 : .866, a % 4 === 2 ? .767 : .974, 1.11])
      }
    }
  })
}

function scale(m: Cut) {
  m.box(K.green, 0, .118, .346, 2.36, .236, .678)
  m.box(rubber, 0, .265, .402, 2.218, .069, .578)
  for (let i = -12; i <= 12; i++) m.box(K.steel, i * .086, .296, .406, .032, .016, .561)
  m.box('#315453', -.681, 1.064, .158, .328, 1.656, .259)
  m.box(K.iron, -.681, 1.072, .291, .157, 1.426, .036)
  m.at([-.681, 1.848, .277], 0, () => {
    m.post('#384d50', 0, 0, 0, .491, .265, .491, 24)
    m.disc(brass, 0, .134, 0, .453, .453, 24)
    m.disc(K.bone, 0, .136, 0, .414, .414, 24)
    for (let i = -14; i <= 14; i++) m.at([0, .141, 0], i * .164, () => flat(m, i < -11 ? velvet : black, 0, 0, -.351, .016, i % 2 ? .054 : .093))
    m.tri(velvet, [.021, .15, -.048], [-.045, .15, .022], [.285, .15, .237])
    m.disc(K.iron, 0, .154, 0, .047, .047)
  }, 1, 0, PI / 2)
  m.at([.433, .308, .372], -.064, () => {
    baggage(m, 0)
    oval(m, '#dde3c7', -.124, .155, .218, .105, .086)
    oval(m, '#437488', -.124, .155, .219, .092, .073)
    m.tri(ivory, [-.213, .136, .221], [-.136, .198, .221], [-.053, .144, .221])
    m.panel(tape, -.12, .118, .222, .138, .018)
  }, [1.33, 1.57, 1.114])
  m.box(K.iron, -.66, .119, .688, .592, .158, .02)
  for (let j = -3; j <= 3; j++) m.panel(K.steel, -.66 + j * .067, .119, .699, .024, .106)
}

export const lost: LaterRoom = {
  shell(m) {
    room(m, 6, 8.5, '#57554d', '#485456')
    for (let i = -3; i <= 3; i++) {
      m.box(K.iron, 0, 4.894, 2.26 * i, 12, .202, .118)
      flat(m, K.iron, 0, .002, i * 2.26, 12, .026)
    }
    for (const s of sides) flat(m, '#b28b4d', s * 3.77, .004, 0, .077, 17)
    for (let i = 0; i < 3; i++) shelves(m, i)
    m.box(brass, -.318, 2.137, -1.653, .057, .061, .055)
    // The exit end of the last rack has been struck repeatedly by trolley wheels.
    const rand = random(45)
    for (let i = 0; i < 49; i++) {
      const x = 1.593 + rand() * 1.067, z = 1.367 + rand() * 2
      m.tri(K.joint, [x, .008, z], [x + .052, .008, z], [x + .252, .008, z - rand() * .604])
    }
    for (const s of sides) for (const z of [-4.2, -1.2, 1.8]) {
      const x = (z === -1.2 ? .9 : -.9) + s * 2.49
      m.at([x, 0, z], s * PI / 2, () => {
        m.panel('#876232', 0, .241, 0, .881, .443)
        for (let i = -1; i <= 1; i++) m.quad(rubber, [i * .254 - .163, .02, .004], [i * .254 - .05, .02, .004],
          [i * .254 + .172, .462, .004], [i * .254 + .057, .462, .004])
      })
    }
    m.box(rubber, -.531, 4.82, -5.689, 3.5, .328, 1.231)
    lit(m, () => flat(m, '#8cbcca', -.531, 4.651, -5.689, 3.38, 1.162))
    for (let i = -6; i <= 6; i++) m.box(K.iron, -.531 + i * .247, 4.589, -5.689, .086, .144, 1.222)
  },
  lamps: () => [lamp(-.66, 3.612, -5.68, 'sky', 1.25), lamp(-.351, 1.989, -4.981, 'cold', 1.2), lamp(1.108, 2.104, -.54, 'sodium', 1.45)],
  piece: scale,
  stirs: {
    at: [-.318, 2.137, -1.674],
    draw: tag,
    pose(it, t) {
      it.rotation.z = .09 + .135 * Math.sin(2.04 * t)
      it.rotation.y = 2.82 + .344 * Math.sin(1.73 * t)
    },
  },
}
const porcelain = '#c6d8cd', enamel = '#5d9392', grime = '#3b676b'

function washer(m: Cut, running: boolean) {
  flat(m, rubber, 0, .009, 0, 2.104, 2.058)
  m.box(K.iron, 0, .165, 0, 1.88, .33, 1.894)
  m.box(enamel, 0, 1.225, 0, 1.9, 1.978, 1.747)
  m.box(porcelain, 0, 2.353, 0, 1.89, .291, 1.748)
  m.box(K.iron, 0, 2.507, 0, 1.922, .068, 1.79)
  m.box(grime, 0, 1.226, .873, 1.816, 1.858, .047)
  m.panel(K.iron, -.354, 2.356, .877, .959, .171)
  for (let i = 0; i < 5; i++) m.box(i ? K.steel : brass, i * .141 - .676, 2.352, .906, .109, .096, .064)
  for (let j = 0; j < 2; j++) {
    const x = .378 + j * .331
    oval(m, K.iron, x, 2.343, .88, .117, .117, 12)
    oval(m, K.steel, x, 2.343, .884, .088, .088, 10)
    m.at([x, 2.343, .924], 0, () => m.box(black, 0, 0, 0, .036, .146, .08), 1, j ? .82 : -.53)
  }
  // Raised rim with a compressed black seal and the latch across it.
  m.at([0, 1.224, .886], 0, () => {
    m.lathe((i, j) => j === 0 ? K.iron : j === 1 ? (i % 7 ? K.steel : porcelain) : j === 2 ? K.bright : black,
      [[0, .869, .869], [.04, .867, .867], [.099, .819, .819], [.101, .699, .699], [.051, .638, .638]], 24, false)
  }, 1, 0, PI / 2)
  oval(m, '#102330', 0, 1.224, .916, .664, .664, 24)
  for (let j = 0; j < 12; j++) {
    const [s, c] = arc(j + .5, 12)
    oval(m, K.iron, .764 * s, 1.224 + .764 * c, .992, .032, .032, 6)
  }
  for (const s of sides) for (let k = 0; k < 4; k++) m.panel(K.steel, s * .503, .14 + k * .044, .952, .553, .016)
  if (running) lit(m, () => oval(m, '#b7d94e', .191, 2.364, .887, .036, .036))
  m.box(K.steel, -.807, 1.226, .939, .177, .507, .14)
  m.box(K.iron, .784, 1.226, .965, .143, .271, .128)
  m.box(K.bright, .789, 1.126, 1.031, .077, .385, .062)
  if (!running) {
    // Small enough to miss in the lip of the unloaded machine.
    m.quad('#b0a076', [.095, .713, .934], [.144, .812, .934], [.286, .754, .934], [.228, .67, .934])
    m.tri(K.bone, [.144, .811, .934], [.106, .713, .934], [-.132, .762, .934])
    m.tri(K.lagging, [.144, .811, .935], [-.132, .762, .935], [-.201, .85, .935])
    oval(m, '#263f4e', 0, 1.224, .921, .567, .567, 20)
    for (let i = 0; i < 3; i++) m.at([0, 1.224, .925], 0, () => m.panel(rubber, 0, .473, 0, .083, .181), 1, i * 2 * PI / 3)
  }
  if (running) {
    // Water stays level as the canvas turns behind the glass.
    const rand = random(1)
    m.quad('#527f82', [-.465, .842, .94], [.465, .842, .94], [.573, 1.034, .94], [-.574, 1.034, .94])
    m.quad(grime, [-.273, .703, .941], [.272, .703, .941], [.465, .844, .941], [-.465, .844, .941])
    for (let i = 0; i < 21; i++) {
      const size = .017 + rand() * .037
      oval(m, i % 4 ? '#b3cdc0' : '#e5f8eb', .046 * (i - 10), 1.026 + .039 * rand(), .945 + .0003 * i, size, size, 6)
    }
  }
  m.quad('#8cbabd', [-.53, 1.346, .942], [-.438, 1.308, .942], [-.121, 1.787, .942], [-.312, 1.713, .942])
  m.tri('#dde5dc', [-.546, 1.375, .947], [-.472, 1.569, .947], [-.361, 1.666, .947])
  m.tri(K.mint, [.325, .787, .945], [.551, 1.096, .945], [.52, .965, .945])
  for (const s of sides) {
    m.at([s * .954, 0, 0], s * PI / 2, () => {
      m.panel(grime, 0, 1.301, 0, 1.22, 1.451)
      for (let i = 0; i < 9; i++) m.panel(K.iron, 0, 1.844 - i * .086, .004, .944, .049)
    })
    m.post(K.iron, s * .528, 3.746, -.534, .178, 2.483)
    for (const y of [2.668, 4.433]) m.post(K.steel, s * .528, y, -.534, .211, .134)
  }
  // Drain staining beneath the catch.
  for (let k = 0; k < (running ? 7 : 2); k++) {
    const x = .643 + k * .039
    m.tri('#79553c', [x, .938, .903], [x + .035, .946, .903], [x - .013, .546 + .207 * Math.sin(k + .58), .903])
  }
  m.panel(K.iron, 0, 1.179, -.88, 1.644, 1.579)
  for (const s of sides) {
    m.beam(K.iron, [s * .592, 2.341, -.921], [s * .607, .73, -.945], .098)
    m.beam(K.iron, [s * .607, .73, -.945], [s * .203, .365, -.93], .105)
    m.box(K.steel, s * .592, 2.355, -.901, .186, .148, .127)
    m.box(K.rust, s * .203, .398, -.914, .191, .162, .109)
  }
  for (let i = 0; i < 6; i++) m.panel(K.steel, 0, 1.813 - i * .139, -.884, 1.39, .071)
}

function sling(m: Cut) {
  m.box(K.iron, 0, .877, .6, 2.98, .178, 1.184)
  m.box(porcelain, 0, .978, .6, 3, .063, 1.2)
  flat(m, rubber, 0, .009, .6, 3.212, 1.383)
  pipe(m, K.steel, -1.397, 1.397, 2.935, .65, .081)
  for (const s of sides) {
    m.box(K.steel, s * 1.333, 1.478, .65, .104, 2.954, .104)
    m.box(K.iron, s * 1.333, .119, .65, .157, .15, 1.112)
    for (const z of [.088, 1.105]) m.beam(K.iron, [s * 1.333, .822, z], [s * 1.333, .144, .65], .074)
    m.box(K.ochre, s * .946, 2.819, .65, .196, .472, .21)
    for (const t of sides) {
      m.box(K.rust, s * .946, 2.66, .65 + t * .114, .191, .094, .038)
      m.box(K.steel, s * .946, 2.66, .65 + t * .142, .051, .049, .029)
    }
  }
  // A hoist sling, still wet. Its lifting eyes are over the bar.
  const path: V[] = [[0, 2.802, .65], [.041, 2.37, .603], [.078, 1.811, .624], [-.026, 1.017, .552],
    [.052, 1.073, .267], [-.026, 1.021, -.054], [.078, .642, -.057], [.019, .367, -.021]]
  const edge = (i: number, j: number): V => {
    const [x, y, z] = path[i]!, bow = Math.cos(j * 2.9 + .6 * i)
    return [x + j * .213, y - (i === 0 ? .024 * (25 - j * j) : 0) + (i > 3 ? .03 * (1 + bow) : 0), z + .046 * bow]
  }
  for (let i = 1; i < path.length; i++) for (let j = -5; j < 5; j++) {
    const band = j === -5 || j === 4
    const col = band ? K.ochre : i > 5 ? (j % 2 ? '#898976' : '#ada98c') : j % 2 ? '#c3bb92' : '#e4d7ab'
    if (band && i > 1) {
      const a = edge(i - 1, j), b = edge(i, j), c = edge(i, j + 1), d = edge(i - 1, j + 1)
      for (let k = 0; k < 4; k++) {
        const point = (t: number, u: number): V => {
          const lerp = (x: number, y: number, f: number) => x + (y - x) * f
          const along = (n: number) => lerp(lerp(a[n]!, b[n]!, t), lerp(d[n]!, c[n]!, t), u)
          return [along(0), along(1) + .007, along(2) - .009]
        }
        m.quad(K.rust, point(k / 4, .38), point(k / 4 + .126, .38), point(k / 4 + .126, .58), point(k / 4, .58))
      }
    }
    m.quad(col, edge(i - 1, j), edge(i - 1, j + 1), edge(i, j + 1), edge(i, j))
  }
  for (const s of sides) {
    const x = s * .942
    for (const k of sides) {
      m.box(K.iron, x + k * .121, .296, -.078, .041, .214, .064)
      m.box(K.steel, x, .296 + k * .104, -.078, .276, .044, .067)
    }
    m.box(K.iron, x, .273, -.107, .025, .169, .034)
  }
  // A patch on the underside stitched around a tear.
  m.at([-.312, 1.63, .691], 0, () => {
    m.panel('#b08e62', 0, 0, 0, .629, .38)
    for (const s of sides) {
      for (let i = -5; i <= 5; i++) m.panel(ivory, i * .055, .16 * s, .006, .034, .015)
      for (let i = -2; i <= 2; i++) m.panel(ivory, s * .277, .052 * i, .006, .014, .034)
    }
    m.tri(plum, [-.239, -.061, .011], [.129, .086, .011], [.211, .058, .011])
  }, 1, -.176, .065)
}

function chute(m: Cut) {
  m.box('#3f6964', 0, 1.429, .156, 2.795, 2.857, .309)
  for (const s of sides) m.at([s * .67, 0, 0], 0, () => {
    // The return has swallowed most of a towelling strap.
    if (s > 0) {
      for (const k of sides) m.quad(grime, [k * .513, 1.066, .336], [k * .513, 2.303, .336],
        [k * .513, 2.221, .596], [k * .513, 1.086, .366])
      for (let i = -3; i < 3; i++) {
        const p = (j: number, y: number, z: number): V => [j * .067 + .166, y + Math.cos(j * 2) * .023, z + .013 * (j % 2)]
        const fabric = i % 2 ? '#b6a985' : '#e9dec6'
        m.quad(fabric, p(i, 2.153, .377), p(i + 1, 2.153, .377), p(i + 1, 2.335, .681), p(i, 2.335, .681))
        m.quad(fabric, p(i, 2.335, .681), p(i + 1, 2.335, .681), p(i + 1, 1.969, .76), p(i, 1.969, .76))
        m.quad(K.ochre, p(i, 1.969, .76), p(i + 1, 1.969, .76), p(i + 1, 1.921, .769), p(i, 1.921, .769))
        m.quad(fabric, p(i, 1.921, .769), p(i + 1, 1.921, .769), p(i + 1, 1.744, .742), p(i, 1.744, .742))
      }
    }
    m.box(K.iron, 0, 2.608, .322, .414, .176, .071)
    for (let i = -1; i <= 1; i++) oval(m, i === s ? brass : rubber, .127 * i, 2.609, .361, .048, .048, 8)
    m.box(K.iron, 0, .217, .337, 1.316, .294, .067)
    for (let i = -6; i <= 6; i++) m.panel(K.steel, .093 * i, .212, .375, .031, .167)
    m.panel(K.steel, 0, 1.684, .317, 1.228, 1.455)
    m.panel(black, 0, 1.687, .326, 1.102, 1.334)
    m.at([0, 1.026, .366], 0, () => {
      m.box(enamel, 0, .622, 0, 1.074, 1.244, .077)
      m.panel(grime, 0, .671, .041, .916, .997)
      for (const t of sides) m.box(K.steel, t * .257, .968, .092, .062, .069, .159)
      pipe(m, porcelain, -.298, .298, .968, .172, .043)
      for (let j = 0; j < 5; j++) m.panel(rubber, 0, .358 + j * .074, .044, .591, .039)
    }, 1, 0, s < 0 ? 0 : .211)
    for (const k of sides) {
      m.box(rubber, k * .452, 1.01, .369, .141, .184, .143)
      m.box(K.bright, k * .452, 1.009, .447, .051, .048, .027)
      for (let j = 0; j < (s > 0 ? 4 : 1); j++) {
        const x = k * .452 + .019 * j
        m.tri('#97633f', [x, .924, .319], [x + .037, .924, .319], [x + .008, .72 + Math.sin(j) * .14, .319])
      }
    }
    pipe(m, K.iron, -.571, .571, 1.037, .389, .061)
  })
}

export const wash: LaterRoom = {
  shell(m) {
    room(m, 5.5, 8.5, '#354e57', '#33434d')
    const rand = random(26)
    for (let x = -5; x < 5; x++) for (let z = -8; z < 8; z++) {
      flat(m, rand() < .23 ? '#546e70' : '#426169', x + .5, .001, z + .5, .98, .98)
      if (rand() < .44) m.tri(K.joint, [x, .004, z], [x, .004, z + rand() * .21], [x + .14, .004, z])
    }
    for (const s of sides) {
      m.box(K.iron, s * 2.36, 4.841, 0, .418, .287, 17)
      for (let j = -3; j <= 3; j++) m.box(K.steel, s * 2.36, 4.813, j * 2.291, .46, .346, .137)
      m.disc('#39535e', s * .635, .007, .157, .973, .88, 14, .346)
      for (let i = 0; i < 23; i++) m.disc('#517b81', s * rand() * 1.182, .008 + i * .0001, -rand() * 1.38, .043, .068, 6, .27)
    }
    for (let i = -8; i <= 8; i++) flat(m, rubber, 0, .002, i, 11, .022)
    for (let i = -5; i <= 5; i++) flat(m, rubber, i, .003, 0, .021, 17)
    for (const s of sides) m.at([s * 1.8, 0, -3.6], PI, () => washer(m, s > 0))
    sling(m)
    for (const s of sides) {
      const x = s * 1.8
      m.disc(grime, x, .006, -4.399, 1.461, 1.378, 16, .288)
      m.disc('#426f7c', x, .007, -4.457, 1.277, 1.289, 16, .295)
      flat(m, rubber, x, .015, -4.942, 2.315, .408)
      for (let j = -11; j <= 11; j++) flat(m, K.steel, x + .098 * j, .019, -4.942, .043, .377)
    }
    for (const x of [-2.07, 1.81]) {
      for (const u of sides) m.box(K.iron, x + u * .973, 4.138, -5.393, .027, 1.724, .027)
      m.box(K.steel, x, 3.334, -5.393, 2.444, .152, .526)
      lit(m, () => m.box(x < 0 ? '#32596c' : '#bcf4ff', x, 3.219, -5.393, 2.289, .109, .324))
    }
  },
  lamps(t) {
    const phase = t % 13.12
    return [lamp(1.672, 3.023, -5.541, 'tube', 1.696), lamp(-1.835, 3.031, -5.521, 'cold', phase < 2.3 || phase > 12.82 ? .874 : .056)]
  },
  piece: chute,
  stirs: {
    at: [1.8, 1.224, -4.527],
    draw(m) {
      oval(m, '#273949', 0, 0, 0, .571, .57, 24)
      for (let j = 0; j < 3; j++) m.at([0, 0, -.002 * (j + 1)], 0, () => {
        const cloth = [K.steel, '#395c65', '#9b8351'][j]!
        m.quad(cloth, [-.166, .46, 0], [.263, .446, 0], [.126, .191, 0], [-.332, .24, 0])
        m.quad(cloth, [.126, .191, 0], [.263, .446, 0], [.424, .132, 0], [.188, -.243, 0])
        m.tri(black, [.196, .314, -.001], [.306, .188, -.001], [.216, -.114, -.001])
        m.tri(porcelain, [-.13, .421, -.001], [.115, .377, -.001], [.203, .244, -.001])
      }, 1, 2.094 * j)
      lip(m, rubber, 0, 0, -.011, .616, .508, 24)
    },
    pose(it, t) { it.rotation.z = .153 * t + .09 * Math.sin(t * 1.532) },
  },
}
