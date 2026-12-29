import { HALL_WORK } from '../../../../../core/data/halls.ts'
import { control } from './control.ts'
import { type Cut, PI, arc, loft, random, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { clamp, part, flat, lamp, lit, sides } from '../a-common.ts'
import { black, brass, ivory, lip, oval, room, rubber } from './house.ts'
import type { LaterRoom } from './seam.ts'

const felt = ['#635c49', '#57574b', '#3e524b', '#746148']
const velvet = '#773437', plum = '#462b32', hollow = '#0b1215'

// A pair of empty shells. There is daylight through the teeth and nothing
// behind the holes where the eyes should be. The wearer looked out at the jaw.
function mask(m: Cut, skin: string, split: boolean) {
  loft(m, [[-.406, .032, .297, .314], [-.168, .143, .463, .485], [.223, .176, .452, .39],
    [.506, .097, .329, .219], [.836, .143, .307, .192], [.912, .124, .226, .102]], skin, 8)
  loft(m, [[-.33, -.251, .369, .194], [.057, -.295, .405, .119],
    [.604, split ? -.514 : -.381, .26, .085], [.824, split ? -.558 : -.377, .182, .054]], skin, 6)
  // The neck of the hood, with its underside open over the peg.
  m.lathe((j) => j === 1 ? '#303534' : skin,
    [[-.563, .315, .288, 0, -.177], [-.071, .427, .309, 0, -.127]], 8, false)
  for (const s of sides) {
    m.at([s * .35, .337, .275], s * .92, () => {
      oval(m, hollow, 0, 0, .018, .154, .126, 8)
      m.tri('#867b64', [-.16, .038, .03], [.143, .113, .025], [.032, .181, -.042])
    }, 1, -.311 * s, -.298)
    oval(m, hollow, s * .117, .144, .917, .049, .044, 5)
    for (let j = 0; j < 6; j++) {
      if (split && j === 3 && s > 0) continue
      const z = .121 + .122 * j, x = [.36, .338, .297, .269, .26, .245][j]!
      const y = -.133 - .053 * Math.sin(3.72 * j) - (j === 4 ? .134 : .063)
      m.tri('#c9b98d', [s * x, .028, z], [s * (x - .009), .014, z + .116], [s * (x + .012), y, z + .061])
      if (j > 1) {
        const jaw = -.234 - j * (split ? .053 : .017)
        m.tri(K.lagging, [s * (x - .025), jaw, z], [s * (x - .068), jaw - .024, z + .117], [s * (x - .047), jaw + .104, z + .031])
      }
    }
    m.tri('#c9b98d', [s * .19, .045, .903], [s * .067, .033, .901], [s * .141, -.159, .858])
    for (let j = 0; j < 5; j++) {
      const y = -.33 + .072 * j
      m.tri(K.lagging, [s * .371, y, -.208], [s * .369, y + .021, -.214], [s * .423, y + .038, -.121])
    }
  }
}

function suit(m: Cut, skin: string, wet: boolean, lean: number) {
  // Wooden shoulders in collapsed canvas. No cap across the neck or cuffs.
  m.box(K.steel, 0, 2.316, 0, .022, .291, .022)
  for (const s of sides) {
    const cuff = 1.302 + lean * s, x = .342 * s
    m.beam('#796349', [0, 2.198, 0], [s * .244, 2.056, 0], .035)
    m.lathe((_, j) => j === 0 ? hollow : wet && j < 3 ? '#2a3c39' : skin, [
      [cuff + .017, .083, .072, x, .096], [cuff, .102, .097, x, .096],
      [cuff + .282, .084, .085, .371 * s, .053], [1.78, .123, .119, .343 * s, .028],
      [2.09, .112, .117, .213 * s]], 6, false)
    m.disc(hollow, x, cuff + .018, .096, .083, .076, 6)
    const foot = .186 + .051 * s + lean
    m.lathe((_, j) => j === 0 ? hollow : wet && j < 3 ? '#273935' : skin, [
      [foot, .14, .134, .154 * s], [foot + .064, .128, .129, .157 * s],
      [.511, .086, .115, .13 * s, -.04], [.7, .138, .143, .134 * s, .047],
      [1.231, .162, .163, .119 * s]], 7, false)
    m.disc(hollow, .154 * s, foot + .034, 0, .12, .12, 7)
    m.tri('#424641', [.039 * s, 1.187, .137], [.256 * s, 1.124, .072], [.158 * s, .756, .173])
  }
  m.lathe((i, j) => i === 3 || i === 4 ? (wet ? '#212e2d' : '#383b35') : i === 0 || i === 7 ? (wet && j < 4 ? '#414741' : '#867e65') : skin,
    [[.969, .244, .134], [1.199, .307, .206], [1.49, .248, .167, lean / 2],
      [1.785, .268, .195], [2.046, .305, .177], [2.139, .152, .124]], 8, false)
  m.disc(hollow, 0, 2.089, 0, .174, .125, 8)
  m.tri(hollow, [-.183, 2.105, -.145], [.183, 2.105, -.145], [0, 1.451, -.216])
  for (let j = 0; j < 6; j++) m.panel('#161f20', 0, 1.06 + .051 * j, -.201, .023, .031)
  for (const s of sides) {
    m.beam('#a59777', [s * .172, 2.105, -.117], [0, 1.451, -.209], .016)
    m.tri('#363834', [s * .228, 1.995, .076], [s * .111, 1.776, .182], [s * .157, 1.93, .151])
  }
  m.box(brass, 0, 1.391, -.208, .028, .133, .018)
  if (wet) {
    for (let j = -3; j <= 3; j++) {
      const x = .027 * j, y = 1.773 + .136 * Math.cos(3 * j)
      m.tri('#253a37', [x, y, .191], [x + .043, 1.481, .182], [x - .023, 1.131, .209])
    }
    m.tri('#293f3f', [-.124, 1.5, -.202], [.101, 1.387, -.217], [.038, .803, -.167])
    for (const s of sides) {
      const x = s * .154
      m.tri('#4c696a', [x, .757, -.091], [x + .033, .722, -.111], [x - .039, .347, -.152])
      m.tri('#738388', [x, .372, -.156], [x + .015, .38, -.157], [x + .009, .255, -.149])
      m.tri('#889898', [x, .109, -.103], [x + .016, .076, -.105], [x - .011, .065, -.107])
    }
    m.disc('#1b3132', .091, .016, -.029, .507, .485, 13, .21)
    for (let j = 0; j < 6; j++) {
      const x = -.106 + .059 * j
      m.tri('#496263', [x, .018, .031], [x + .029, .018, .026], [x - .054, .018, .198])
    }
  }
}

function suits(m: Cut, s: number) {
  m.at([3.3 * s, 0, -1], -s * PI / 2, () => {
    flat(m, '#161c1d', 0, .011, 0, 3.164, .778)
    for (const t of sides) {
      m.box(K.iron, 1.421 * t, .07, 0, .15, .14, .61)
      m.box(K.steel, 1.421 * t, 1.264, 0, .066, 2.528, .066)
    }
    pipe(m, K.steel, -1.48, 1.48, 2.454, 0, .055)
    m.box(K.iron, 0, .146, 0, 2.84, .067, .067)
    for (let j = -1; j <= 1; j++) {
      const lean = .055 * Math.sin(3 * s + j * 4)
      m.at([.917 * j, 0, 0], .181 * s + lean, () => suit(m, felt[1 + j + (s > 0 ? 1 : 0)]!, s > 0 && !j, lean))
    }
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

function rack(m: Cut) {
  m.disc('#151c1e', 0, .008, 0, 1.389, 1.315, 18, .074)
  m.post(rubber, 0, .091, 0, 1.19, .175, 1.191, 14)
  m.post(K.iron, 0, 1.279, 0, .106, 2.39)
  for (let j = 0; j < 8; j++) m.at([0, 0, 0], j * PI / 4, () => {
    m.box('#384043', 0, .492, 1.127, .042, .701, .042)
    m.beam(rubber, [0, .691, 1.113], [0, 1.241, .031], .054)
  })
  for (const y of [.31, .825]) m.lathe('#454c49', [[y, 1.167, 1.167], [y + .054, 1.167, 1.167]], 16, false)
  // A damp hood has slipped off its former into the wire basket.
  m.at([-.178, .169, -.66], -.82, () => {
    m.lathe((i, j) => j > 2 ? '#222f2b' : i % 3 ? '#495952' : '#334039',
      [[0, .627, .308], [.153, .56, .355], [.41, .332, .268, .129], [.543, .229, .198, .179],
        [.534, .197, .165, .179], [.248, .17, .152, .139]], 9, false)
    m.disc(hollow, .139, .251, 0, .184, .155, 9)
  })
  // One on the lower peg, facing the corner. Two more sit above it on a shared swivel.
  m.post(K.steel, .218, .859, .589, .059, 1.443)
  m.at([.218, 1.482, .576], 1.748, () => mask(m, '#555348', true), .873, -.172, .193)
}

export const heads: LaterRoom = {
  shell(m) {
    room(m, 7, 7, '#212626', '#262e32')
    const rand = random(24)
    for (let i = -10; i <= 10; i++) for (let j = 0; j < 5; j++)
      flat(m, rand() < .5 ? '#353939' : '#383b39', i * .666, .002, -5.6 + 2.8 * j, .654, 2.779)
    for (const s of sides) {
      suits(m, s)
      m.box(K.iron, 3.3 * s, 4.866, 0, .235, .248, 14)
    }
    m.at([0, 0, -1], 0, () => rack(m))
    // A single inspection tube beyond the heads, down at the level of their mouths.
    for (const s of sides) m.box(K.iron, s * 1.909, 4.151, .894, .026, 1.698, .026)
    m.box(K.iron, 0, 3.277, .894, 4.001, .139, .193)
    lit(m, () => m.box('#77978e', 0, 3.162, .856, 3.811, .146, .093))
  },
  lamps: () => [lamp(-.187, 3.095, .826, 'cold', .664)],
  piece: mending,
  stirs: {
    at: [0, 2.806, -1],
    draw(m) {
      m.box(K.iron, 0, -.414, 0, 1.416, .081, .086)
      m.post(K.steel, 0, -.414, 0, .142, .142, .142, 8)
      for (const s of sides) {
        m.box(K.steel, .642 * s, -.217, 0, .062, .493, .062)
        m.at([s * .642, .083 + s * .137, 0], PI - s * .984, () =>
          mask(m, s < 0 ? '#646254' : '#475b56', s > 0), 1.14, .154 * s, .136 + .092 * s)
      }
    },
    pose(it, t) {
      // A stiff swivel creeps round, binds, and stays where it stopped.
      const stops = [-.448, .324, -.165, -.894, .109, .718, -.062]
      const cycle = Math.floor(t / 56.7), from = stops[cycle % stops.length]!, to = stops[(cycle + 1) % stops.length]!
      const move = clamp((t % 56.7 - 32.4) / 4.85)
      const slide = move * move * (3 - 2 * move) - .054 * Math.sin(move * 4 * PI) * Math.sin(move * PI)
      it.rotation.y = from + (to - from) * slide
    },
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
      lit(m, () => m.box('#99643e', -.211, 2.051, -.405, 1.453, .046, .09))
    }
    for (let j = -2; j <= 2; j++) for (const s of sides) {
      m.box(K.iron, 1.218 * j, 1.461, .41 * s, .089, 2.922, .08)
      for (let k = 0; k < 4; k++) m.panel(K.steel, 1.218 * j, .354 + .612 * k, s * .454, .029, .049)
    }
    for (const s of sides) {
      if (i === 2 && s > 0) continue
      m.beam(K.steel, [s * 2.43, .137, -.39], [s * 1.21, 2.769, -.39], .057)
      m.beam(K.iron, [s * 2.43, 2.769, -.39], [s * 1.21, .137, -.39], .057)
    }
    for (let j = 0; j < 5; j++) {
      const y = .123 + j * .672
      // Double-height bay for the exchange phone.
      const cut = i === 2 && j === 2 ? 1.282 : 0
      m.box('#3f534d', -cut / 2, y, 0, 5 - cut, .082, .899)
      for (const s of sides) m.panel('#b38551', -cut / 2, y + .019, .452 * s, 4.98 - cut, .027)
      if (j === 4) continue
      for (let k = 0; k < 4; k++) {
        const a = 16 * i + 4 * j + k, u = (k - 1.5) * 1.218
        if (a === 9) {
          m.box(K.iron, u, y + .604, .364, 1.14, .048, .173)
          lit(m, () => m.box('#a5c3c9', u, y + .577, .379, .932, .035, .107))
          m.at([u, y + .044, .081], .052, () => burst(m), [1, .81, 1])
          continue
        }
        if (a === 39 || a === 43) continue
        if (a === 10) {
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
    room(m, 6, 8.5, '#343836', '#343d41')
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
    flat(m, '#3c504e', -.531, 4.651, -5.689, 3.38, 1.162)
    for (let i = -6; i <= 6; i++) m.box(K.iron, -.531 + i * .247, 4.589, -5.689, .086, .144, 1.222)
  },
  lamps: () => [lamp(-.351, 1.989, -4.856, 'cold', .495), lamp(1.108, 2.008, -.56, 'sodium', .46)],
  piece: scale,
  thing(p) {
    const root = control('lost')
    part(root, p, [0, 0, 0], m => {
      m.box('#41362a', .067, 1.436, -.33, 1.14, 1.259, .071)
      m.box(black, 0, 1.354, -.215, .614, 1.044, .194)
      m.box(rubber, 0, .862, .124, .718, .107, .624)
      m.box('#253130', 0, 1.036, .077, .638, .294, .465)
      // A finger wheel on a sloping face.
      m.at([0, 1.025, .359], 0, () => {
        m.box(black, 0, 0, -.049, .616, .299, .128)
        oval(m, '#ac8b57', 0, 0, .019, .137, .137, 20)
        oval(m, black, 0, 0, .022, .077, .077)
        oval(m, K.bone, 0, 0, .025, .05, .05)
        for (let i = 0; i < 10; i++) {
          const [x, y] = arc(i, 11)
          oval(m, black, .106 * x, .106 * y, .023, .022, .022, 7)
        }
        m.box(K.steel, -.101, -.076, .033, .069, .016, .028)
      }, 1, 0, -.451)
      for (const s of sides) {
        m.box(K.iron, .184 * s, 1.197, .309, .039, .123, .166)
        m.box(brass, .184 * s, 1.237, .416, .039, .087, .029)
        const x = .162 * s
        loft(m, [[-.122, 1.684, .125, .125, x], [-.05, 1.684, .134, .134, x],
          [.017, 1.684, .098, .098, x], [.052, 1.684, .042, .042, x]], (j, i) => j === 0 ? K.iron : i % 4 ? '#96613c' : '#d9a65d', 12)
        oval(m, black, x, 1.684, .055, .024, .024, 6)
      }
      m.box(brass, 0, 1.463, -.074, .081, .071, .123)
      m.box(K.iron, .344, .933, .263, .079, .105, .243)
      // The broken line is only visible on the way back past the rack.
      m.box(K.iron, -.227, 1.57, -.409, .276, .19, .091)
      for (const s of sides) oval(m, brass, -.227 + s * .092, 1.61, -.46, .019, .019, 6)
      m.beam(black, [-.186, 1.53, -.429], [-.168, 1.221, -.479], .049)
      m.beam(black, [-.168, 1.221, -.479], [-.074, 1.143, -.493], .049)
      m.beam(black, [.423, 2.102, -.39], [.443, 1.34, -.398], .047)
      m.beam(black, [.443, 1.34, -.398], [.288, 1.21, -.435], .047)
      m.box(K.steel, .428, 1.829, -.407, .093, .045, .081)
      for (const s of sides) {
        m.beam('#c28850', [-.075, 1.143, -.493], [-.002, 1.09 + s * .033, -.498], .013)
        m.beam('#c28850', [.286, 1.21, -.435], [.218, 1.151 + s * .033, -.434], .013)
      }
      // The old index slip is blank except for its two drawing pins.
      m.panel(K.lagging, .446, 1.565, -.288, .192, .239)
      for (const s of sides) oval(m, K.rust, .446 + s * .066, 1.657, -.281, .013, .013, 6)
    })
    const handset = part(root, p, [0, 1.316, .356], m => {
      pipe(m, '#654127', -.207, .207, 0, 0, .065)
      pipe(m, '#d89b42', -.161, .161, 0, 0, .067)
      m.panel(ivory, .018, .017, .067, .143, .02)
      for (const s of sides) {
        m.beam(black, [s * .172, 0, 0], [s * .283, -.059, 0], .105, .116)
        m.lathe((_, j) => j === 1 ? K.rust : black,
          [[-.138, .094, .095, s * .302], [-.101, .107, .107, s * .302], [-.087, .104, .104, s * .302],
            [.017, .064, .062, s * .269]], 10)
        m.disc(K.steel, .302 * s, -.14, 0, .064, .064, 10)
      }
    })
    const flex = part(root, p, [.371, .933, .318], m => {
      const point = (k: number): V => [.044 * Math.sin(k * PI / 24) + .019 * Math.sin(k * PI / 2),
          k * .013, .035 + .021 * Math.cos(k * PI / 2)]
      for (let j = 0; j < 24; j++) {
        m.beam(rubber, point(j), point(j + 1), .014)
      }
    })
    const hammer = part(root, p, [0, 1.46, -.03], m => {
      m.box(K.steel, 0, .149, 0, .017, .297, .023)
      m.post('#b88b53', 0, .292, 0, .033, .061)
    })
    return { root, pose(share, since) {
      const t = since ?? 0
      // Lift, slam home, then only the striker between the bells keeps moving.
      const lift = since === null ? share : Math.max(0, 1 - (t / .22) ** 2)
      handset.position.y = 1.316 + .167 * lift
      handset.position.z = .356 + .069 * lift
      handset.rotation.z = -.096 * lift
      flex.scale.y = 1 + .41 * lift
      flex.rotation.x = .154 * lift
      hammer.rotation.z = .235 * Math.sin(t * 30) * clamp((1.65 - t) * 2)
    } }
  },
}

const porcelain = '#c6d8cd', enamel = '#5d9392', grime = '#3b676b'

function washer(m: Cut, loaded: boolean) {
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
  oval(m, K.iron, .191, 2.364, .887, .043, .043)
  m.box(K.steel, -.807, 1.226, .939, .177, .507, .14)
  m.box(K.iron, .784, 1.226, .965, .143, .271, .128)
  m.box(K.bright, .789, 1.126, 1.031, .077, .385, .062)
  if (!loaded) {
    // Small enough to miss in the lip of the unloaded machine.
    m.quad('#b0a076', [.095, .713, .934], [.144, .812, .934], [.286, .754, .934], [.228, .67, .934])
    m.tri(K.bone, [.144, .811, .934], [.106, .713, .934], [-.132, .762, .934])
    m.tri(K.lagging, [.144, .811, .935], [-.132, .762, .935], [-.201, .85, .935])
    oval(m, '#263f4e', 0, 1.224, .921, .567, .567, 20)
    for (let i = 0; i < 3; i++) m.at([0, 1.224, .925], 0, () => m.panel(rubber, 0, .473, 0, .083, .181), 1, i * 2 * PI / 3)
  }
  if (loaded) {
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
  for (let k = 0; k < (loaded ? 7 : 2); k++) {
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
  if (!loaded) for (let i = 0; i < 6; i++) m.panel(K.steel, 0, 1.813 - i * .139, -.884, 1.39, .071)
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
      flat(m, rand() < .23 ? '#445657' : '#344b51', x + .5, .001, z + .5, .98, .98)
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
    for (const s of sides) m.at([s * 1.8, 0, -3.6], PI, () => washer(m, s < 0))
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
      lit(m, () => m.box(x < 0 ? '#233849' : '#9cc1cd', x, 3.219, -5.393, 2.289, .109, .324))
    }
  },
  lamps(t) {
    const phase = t % 13.12
    return [lamp(1.672, 3.023, -5.541, 'tube', .74), lamp(-1.835, 3.031, -5.521, 'cold', phase < 2.3 || phase > 12.82 ? .375 : .023)]
  },
  piece: chute,
  thingLamps: (_, since) => since !== null && since < HALL_WORK.runs.drum ? [lamp(-1.8, 1.861, -2.418, 'glass', .22)] : [],
  thing(p) {
    const root = control('wash')
    part(root, p, [0, 1.224, 0], m => {
      oval(m, black, 0, 0, .291, .641, .641, 24)
      lip(m, K.steel, 0, 0, .304, .627, .58, 24)
      // Fixed bars over the drum pulley. The switch box bridges the guard.
      for (let j = -3; j <= 3; j++) {
        const x = j * .153, h = Math.sqrt(.613 ** 2 - x ** 2)
        m.box(K.iron, x, 0, .381, .023, 2 * h, .033)
        for (const s of sides) oval(m, K.bright, x, h * s, .402, .024, .024, 6)
      }
      m.box(rubber, 0, 0, .382, 1.169, .101, .059)
      m.box('#3d5753', -.061, -.032, .4, .782, .361, .061)
      m.panel(black, -.052, -.032, .433, .674, .284)
      oval(m, K.steel, -.232, -.015, .438, .097, .097)
      for (const s of sides) for (const k of sides) oval(m, K.bright, -.061 + s * .361, -.031 + k * .143, .436, .016, .016, 6)
      // Bare metal where the bottom of the handle has dragged through the paint.
      const wear = (a: number, r: number): V => [r * Math.cos(a) - .232, -.015 - r * Math.sin(a), .435]
      for (let i = 0; i < 7; i++) {
        const a = i * .124
        m.quad(i % 3 ? '#675943' : '#9c9377', wear(a, .166), wear(a, .183), wear(a + .115, .18), wear(a + .115, .166))
      }
      m.box(K.iron, .011, .659, .355, .23, .105, .144)
      m.panel(black, .011, .659, .432, .185, .072)
    })
    const pulley = part(root, p, [0, 1.224, .325], m => {
      lip(m, grime, 0, 0, 0, .544, .417, 24)
      lip(m, K.steel, 0, 0, .006, .52, .48, 24)
      for (let j = 0; j < 5; j++) m.at([0, 0, 0], 0, () => {
        m.box(K.steel, 0, .239, 0, .085, .393, .037)
        m.panel(j ? K.iron : K.bone, 0, .441, .022, .073, .144)
      }, 1, .4 * PI * j)
      oval(m, K.iron, 0, 0, .021, .159, .159)
    })
    const lever = part(root, p, [-.232, 1.209, .452], m => {
      m.box('#87532c', .178, 0, 0, .397, .083, .047)
      m.box('#e8a33e', .244, 0, .024, .277, .128, .081)
      m.panel('#f9cc78', .244, .021, .068, .223, .054)
      m.panel(K.bone, .222, .036, .071, .095, .018)
      for (const x of [.115, .373]) m.box(K.rust, x, 0, .026, .024, .136, .088)
      oval(m, K.iron, 0, 0, .033, .049, .049, 6)
    })
    const pilot = part(root, p, [0, 0, 0], m => lit(m, () => {
      m.panel('#9df3c4', .011, 1.883, .436, .144, .042)
      oval(m, '#b8e297', -.191, 2.364, -1.487, .035, .035)
    }))
    pilot.visible = false
    const load = part(root, p, [0, 1.224, -1.523], m => {
      oval(m, '#273949', 0, 0, 0, .571, .57, 24)
      for (let j = 0; j < 3; j++) m.at([0, 0, -.002 * (j + 1)], 0, () => {
        const cloth = [K.steel, '#395c65', '#9b8351'][j]!
        m.quad(cloth, [-.166, .46, 0], [.263, .446, 0], [.126, .191, 0], [-.332, .24, 0])
        m.quad(cloth, [.126, .191, 0], [.263, .446, 0], [.424, .132, 0], [.188, -.243, 0])
        m.tri(black, [.196, .314, -.001], [.306, .188, -.001], [.216, -.114, -.001])
        m.tri(porcelain, [-.13, .421, -.001], [.115, .377, -.001], [.203, .244, -.001])
      }, 1, 2.094 * j)
      lip(m, rubber, 0, 0, -.008, .616, .508, 24)
      m.at([-.182, .302, -.01], 0, () => {
        for (const s of sides) {
          m.box(brass, .122 * s, 0, 0, .032, .153, .004)
          m.box(K.lagging, 0, s * .081, 0, .276, .021, .004)
        }
        m.panel(K.ochre, -.048, .002, -.004, .129, .021)
      }, 1, -.64)
    })
    return { root, pose(share, since) {
      const duration = HALL_WORK.runs.drum
      const t = Math.min(since ?? 0, duration)
      // One second each to spin up and coast. An integral number of turns at rest.
      const ramp = (x: number) => x < 1 ? x * x * .5 : x - .5
      const travel = t < duration / 2 ? ramp(t) : duration - 1 - ramp(duration - t)
      const angle = travel * 2 * PI * 47 / (duration - 1)
      pulley.rotation.z = load.rotation.z = angle
      lever.rotation.z = -.94 * (since === null ? share : clamp(duration - t))
      pilot.visible = since !== null && t < duration
    } }
  },
}
