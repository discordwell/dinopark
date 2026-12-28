import { Group } from 'three'
import { Cut, PI, arc, random, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { gauge, lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval, tag } from './common.ts'
import type { Corner, Third } from './seam.ts'

const duck = '#28534f', edge = '#66968a', gasket = '#121c1c', brass = '#ad6429'
const live: V = [-.73, 1.34, -.466]

function shell(m: Cut, cold: boolean, close: boolean) {
  const inks = cold ? ['#384247', '#667777', '#82928b', '#949e97'] : ['#743821', '#dd9142', '#f7c778', '#ffe7ad']
  m.lathe((i, j) => close && i === 9 && j > 0 ? ['#663124', '#bd6d32', '#e59e55', '#ffd28b'][j]! : inks[j]!, [[0, .065, .065], [.064, .128, .128], [.145, .131, .131],
    [.256, .091, .091], [.311, close ? .037 : .011, close ? .037 : .011]], close ? 10 : 6, close)
  if (!close) {
    m.disc(inks[3]!, 0, .311, 0, .011, .011, 6)
    return
  }
  const rand = random(437)
  for (let i = 0; i < 21; i++) {
    const y = .114 + rand() * .15, w = .003 + rand() ** 2 * .009
    const z = .131 - Math.max(0, y - .145) * .36
    m.at([0, 0, 0], -.71 + rand() * 2.8, () => {
      m.quad('#86421e', [-w, y - w, z + .003], [w, y - w * .33, z + .003], [.7 * w, y + w, z - .002], [-.6 * w, y + .55 * w, z - .002])
    })
  }
}

// A turned-over rim of packing straw. The eggs sit down in the dark of it.
function nest(m: Cut, x: number, y: number, z: number, empty: boolean, seed: number) {
  const rand = random(813 + seed)
  m.at([x, y, z], 0, () => {
    m.lathe('#733e20', [[-.017, .126, .126], [empty ? .014 : .052, .15, .15]], 7, false)
    if (empty || seed === 8) m.lathe('#d18a38', [[empty ? .014 : .052, .15, .15], [empty ? .008 : .032, .124, .124]], 7, false)
    if (empty) m.disc('#241514', 0, .011, 0, .128, .128, 8)
    for (let i = 0; i < (empty ? 6 : seed >= 6 && seed < 9 ? 15 : 7); i++) m.at([0, 0, 0], (i + rand()) * 2.33, () =>
      m.tri(i % 3 ? '#dd9a39' : '#ffda74', [-.066, empty ? .008 : .039, .127], [.065, empty ? .01 : .039, .136], [.034 + rand() * .058, (empty ? .009 : .052) + rand() * .043, .109]))
  })
}

function scratches(m: Cut) {
  for (let i = 0; i < 3; i++) {
    const x = i * .047, y = i * .013
    m.tri('#fff1bf', [x, y, 0], [x + .046, y + .137, 0], [x + .053, y + .136, 0])
    m.tri('#eab275', [x + .046, y + .137, 0], [x + .053, y + .136, 0], [x + .062, .207 + .036 * Math.sin(i * 4), 0])
  }
}

function coat(m: Cut) {
  const p = (j: number, i: number): V => [i * .069 + j * .015, [0, -.113, -.452 + .043 * Math.sin(i)][j]!, (i % 2 ? .033 : 0) + .037 * j]
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    m.quad(i % 2 ? '#303d38' : '#4a5852', p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i))
  }
  m.quad(K.moss, [.435, 0, .04], [.556, 0, .033], [.641, -.31, .123], [.502, -.294, .126])
  m.quad(K.lagging, [.502, -.294, .126], [.641, -.31, .123], [.639, -.37, .142], [.511, -.348, .144])
  m.panel(K.bone, .58, -.33, .142, .016, .014)
}

function cabinet(m: Cut, wrong: Third) {
  m.box(gasket, -1, .057, -.45, 1.07, .114, .4)
  m.box(duck, -1, .23, -.443, 1.16, .25, .482)
  m.box(duck, -1, 2.32, -.443, 1.16, .26, .482)
  m.box(gasket, -1, 1.27, -.665, 1.13, 1.87, .05)
  for (const s of sides) {
    m.box(duck, -1 + s * .55, 1.27, s < 0 ? -.438 : -.604, .06, 1.85, s < 0 ? .47 : .15)
    if (s < 0) m.box(edge, -1.566, 1.266, -.215, .024, 2.32, .014)
  }
  for (let i = 0; i < 4; i++) {
    const y = .42 + i * .46, cold = wrong === 1 && i === 1
    m.quad(K.iron, [-1.52, y - .014, -.292], [-.48, y - .014, -.292], [-.48, y - .014, -.639], [-1.52, y - .014, -.639])
    m.panel(gasket, -1, y - .046, -.292, 1.035, .065)
    m.panel(K.steel, -1, y - .023, -.29, 1.03, .015)
    m.panel(cold ? '#253138' : '#3c2018', -1, y + .19, -.638, 1.039, .409)
    if (!cold) lit(m, () => {
      m.panel('#ffb64b', -1, y + .356, -.316, .95, .028)
      m.quad('#f7a13c', [-1.47, y + .342, -.316], [-.53, y + .342, -.316], [-.53, y + .342, -.37], [-1.47, y + .342, -.37])
      m.panel('#ffefad', -1, y + .355, -.314, .884, .016)
    })
    for (let j = 0; j < 3; j++) {
      const x = live[0] + (j - 2) * .306, z = j === 2 ? live[2] : -.462 + Math.sin(i + j * 9) * .019
      const empty = wrong === 0 && i === 2 && j === 1
      nest(m, x, y, z, empty, i * 3 + j)
      if (!empty && !(i === 2 && j === 2)) m.at([x, y, z], j, () => shell(m, cold, false), .91 + .063 * Math.sin(i * 7 + j * 2), .17 * Math.cos(14 * i + j * 5))
      if (empty) tag(m, x + .023, y - .019, -.28, -.27, .87)
      else m.panel(K.lagging, x, y - .05, -.288, .121, .042)
      if (empty) continue
      m.panel(brass, x - .041, y - .05, -.286, .014, .042)
      m.panel(K.joint, x + .006, y - .05, -.286, .051, .006)
    }
  }
  // Channels of the side window. A little light leaks past each tray.
  for (let i = 0; i < 4; i++) {
    const y = .374 + .46 * i
    m.box(duck, -.467, y, -.444, .036, .045, .367)
    if (!(wrong === 1 && i === 1)) lit(m, () => line(m, '#ffbb61', .007, [-.445, y + .007, -.491], [-.437, y + .019, -.265]))
  }
  // Mouth of the compressor, bellows thermostat and two ivory switches.
  for (let j = 0; j < 5; j++) {
    m.panel(gasket, -.98, .15 + j * .038, -.198, .75, .021)
    m.panel(gasket, -1.245, 2.246 + j * .036, -.198, .426, .022)
  }
  gauge(m, -.608, 2.322, -.19, .106, wrong === 1 ? 1.62 : -.27)
  m.box(K.iron, -.876, 2.32, -.185, .206, .12, .036)
  for (const s of sides) m.box(s < 0 ? brass : K.bone, -.876 + .046 * s, 2.32, -.154, .059, .084, .04)
  // Door hinged at the right. Leave the glass clear between the reflections.
  m.at([-.448, .35, -.252], wrong === 0 ? .295 : 0, () => {
    for (const x of [0, -1.068]) {
      m.box(gasket, x, .92, 0, .065, 1.87, .04)
      m.panel(edge, x, .92, .021, .037, 1.848)
      m.panel(K.bright, x - .014, .92, .023, .006, 1.83)
    }
    for (const y of [.013, 1.827]) m.box(duck, -.534, y, 0, 1.06, .054, .046)
    for (const y of [.24, 1.56]) m.box(K.steel, .004, y, .017, .059, .138, .05)
    for (const y of [.78, 1.14]) m.box(K.iron, -1.06, y, .056, .058, .054, .12)
    m.box(K.bright, -1.06, .96, .11, .034, .4, .036)
    if (wrong === 1) m.at([-.86, .985, .027], 0, () => coat(m))
    if (wrong === 2) m.at([-.301, .92, -.005], 0, () => scratches(m), 1.14, -.28)
    // The seal is wet. Two long reflections break up into beads.
    const rand = random(216)
    for (let j = 0; j < 23; j++) {
      const x = -.053 - .263 * rand() ** 2, y = .598 + .795 * rand(), w = .002 + rand() * .004
      m.tri('#a0bdb0', [x - w, y, .004], [x + w, y, .004], [x, y + w * 2.8, .004])
      m.tri('#48635c', [x - w, y, .004], [x + w, y, .004], [x, y - w, .004])
    }
    if (wrong !== 2) for (const x of [-.292, -.269]) line(m, '#cee1cd', x < -.28 ? .007 : .003, [x, 1.059, .006], [x + .071, 1.276, .006])
    for (const x of [-.94, -.89, -.402]) {
      m.tri('#afc9be', [x, 1.79, .002], [x + .027, 1.79, .002], [x - .087, 1.48, .002])
    }
  })
  if (!wrong) for (let i = 0; i < 8; i++) m.at([-1.44 + i * .105, .009, .08 + .11 * Math.sin(4 * i)], i * 2, () =>
    m.tri(K.ochre, [-.1, 0, .008], [.09, .007, .018], [.035, .012, -.015]))
}

// The same clutch fits the two older machines. The drum runs round a
// level tray on trunnions. A low glass windbreak keeps the crate warm.
function clutch(m: Cut, wrong: Third) {
  for (let j = 0; j < 3; j++) {
    const x = live[0] - j * .272
    nest(m, x, live[1], live[2], j === 1 && !wrong, 8 - j)
    if (j === 2 || j === 1 && wrong) m.at([x, live[1], live[2]], j, () => shell(m, wrong === 1, false), .852, j === 2 ? .193 : -.112)
  }
  m.box(brass, -1, 1.289, -.449, .869, .088, .368)
  for (const x of [-1.27, -1, -.73]) tag(m, x, 1.315, -.255, x === -1 && !wrong ? .277 : 0, .741)
  if (wrong === 1) {
    m.box(K.iron, -1.153, 1.34, -.187, .571, .032, .128)
    m.at([-1.403, 1.352, -.134], 0, () => coat(m), .923)
  }
  if (wrong === 2) m.at([-.851, 1.344, -.219], 0, () => scratches(m), 1.14, -.29)
  for (const x of [-1.266, -1.234, -.807]) m.tri('#bdd3ba', [x, 1.724, -.224], [x + .019, 1.725, -.224], [x - .048, 1.53, -.224])
}

function hoop(m: Cut, r: number, w: number, col: string) {
  const p = (i: number, d: number): V => {
    const [s, c] = arc(i, 24)
    return [d * s, d * c, 0]
  }
  for (let i = 0; i < 24; i++) m.quad(col, p(i, r), p(i + 1, r), p(i + 1, r - w), p(i, r - w))
}

function drum(m: Cut, wrong: Third) {
  for (const s of sides) {
    m.box(duck, -1 + s * .404, .647, -.418, .094, 1.294, .111)
    m.box(gasket, -1 + s * .404, .039, -.348, .176, .077, .635)
    m.beam(K.steel, [-1 + s * .397, .202, -.418], [-1 - s * .378, .969, -.418], .036)
  }
  m.at([-1, 1.54, -.417], 0, () => {
    m.at([0, 0, 0], 0, () => m.lathe((_, j) => [gasket, duck, edge][j]!, [[-.248, .546, .546], [-.184, .588, .588], [.141, .588, .588], [.176, .568, .568]], 24, false), 1, 0, PI / 2)
    oval(m, '#532917', 0, 0, -.232, .557, .557, 24)
    m.at([0, 0, .175], 0, () => hoop(m, .571, .096, gasket))
    lit(m, () => m.at([0, 0, .181], 0, () => hoop(m, .489, .013, K.amber)))
    m.box(K.iron, 0, .784, -.066, .36, .196, .243)
    m.box(duck, 0, .634, -.066, .233, .163, .223)
    gauge(m, .04, .784, .059, .08, wrong === 1 ? 1.98 : .28)
    m.box(K.iron, -.536, -.018, .193, .074, .166, .109)
    for (const s of sides) m.box(K.iron, .452, s * .289, .193, .083, .102, .109)
    m.box(K.bright, -.521, 0, .266, .036, .242, .068)
  })
  clutch(m, wrong)
}

function crate(m: Cut, wrong: Third) {
  for (const s of sides) {
    for (const z of [-.59, -.117]) m.box(K.rust, -1 + s * .472, .655, z, .064, 1.31, .07)
    m.box(duck, -1 + s * .481, 1.643, -.587, .057, 1.24, .067)
    m.box(K.iron, -1 + s * .539, 1.569, -.237, .036, .449, .042)
    m.box(K.steel, -1 + s * .277, 2.067, -.407, .023, .363, .023)
    m.lathe((_, j) => j ? duck : brass, [[1.807, .205, .205], [1.833, .205, .205], [1.986, .069, .069]].map(([y, w, d]) => [y!, w!, d!, -1 + s * .277, -.407]), 10, false)
    if (s > 0 || wrong !== 1) lit(m, () => m.post(K.amber, -1 + s * .277, 1.8, -.407, .108, .056, .144, 8))
  }
  m.panel('#522916', -1, 1.612, -.659, 1.036, .734)
  for (let j = 0; j < 11; j++) m.panel('#713c20', -1.445 + .089 * j, 1.612, -.654, .015, .732)
  m.box(K.iron, -1, .216, -.311, 1, .057, .589)
  for (let i = 0; i < 3; i++) m.box(i % 2 ? '#92582f' : '#ab703e', -1, .998 + i * .108, -.365, 1.117, .099, .575)
  m.box(K.steel, -1, 1.781, -.237, 1.115, .038, .044)
  m.box(duck, -1, 1.305, -.197, 1.114, .087, .066)
  for (const x of [-1.27, -1, -.73]) tag(m, x, 1.319, -.159, .084)
  const rand = random(41)
  for (let i = 0; i < 76; i++) m.at([-1.479 + rand() * .957, 1.306, -.276 + rand() * .077], rand() * 2, () =>
    m.tri(i % 3 ? K.ochre : K.amber, [-.054, 0, 0], [.076, .037, .007], [.029, .086 * rand(), .071]))
  clutch(m, wrong)
  // Quilting sewn in narrow channels over the round bows.
  const pad = (i: number, j: number, puff: number): V => [-1.554 + i * .139, 2.303 - .014 * (i - 4) ** 2 - .114 * Math.max(0, j - 3) + puff, -.67 + .167 * Math.min(j, 3) + .098 * Math.max(0, j - 3) + puff]
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
    const a = pad(i, j, 0), b = pad(i + 1, j, 0), c = pad(i + 1, j + 1, 0), d = pad(i, j + 1, 0), mid = pad(i + .5, j + .5, .051)
    m.tri('#96572e', a, b, mid)
    m.tri('#b9784c', b, c, mid)
    m.tri('#7b3b25', c, d, mid)
    m.tri('#cf8753', d, a, mid)
  }
}

export const breeding: Corner = {
  still: (m, plan, wrong) => [cabinet, drum, crate][plan]!(m, wrong),
  moves(press, plan) {
    const m = new Cut(press)
    shell(m, false, true)
    const root = new Group(), egg = m.finish(false)
    egg.position.set(...live)
    root.add(egg)
    const band = new Cut(press)
    if (plan === 1) {
      hoop(band, .557, .058, edge)
      for (let i = 0; i < 12; i++) band.at([0, 0, .003], 0, () => {
        band.panel(i % 3 ? duck : brass, 0, .528, 0, .047, .058)
        band.panel(K.bright, 0, .528, .001, .013, .016)
      }, 1, i * PI / 6)
    }
    const rim = plan === 1 ? band.finish(false) : null
    if (rim) {
      root.add(rim)
      rim.position.set(-1, 1.54, -.225)
    }
    return { root, pose(t) {
      const k = t % 6 - 2.43
      const rock = (u: number) => u <= 0 || u >= 1 ? 0 : Math.sin(PI * u) * Math.sin(PI * u * 2)
      const lift = rock(k / 1.38) - .44 * rock((k - 1.68) / .83)
      if (rim) rim.rotation.z = t * PI / 15
      egg.rotation.set(.13 * lift, 0, -.088 + .216 * lift)
    } }
  },
  // Out before the glass, on the side his arm goes by: it is on his sleeve as it goes in.
  lamps: () => [lamp(-.55, 1.5, .24, 'brood', .36)],
}
