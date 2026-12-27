import { Cut, PI, random, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { gauge, lamp, lit, sides } from '../halls/a-common.ts'
import { line, tag } from './common.ts'
import type { Corner, Third } from './seam.ts'

const duck = '#28534f', edge = '#66968a', gasket = '#121c1c', brass = '#ad6429'
const live: V = [-.73, 1.34, -.466]

function shell(m: Cut, cold: boolean, close: boolean) {
  const inks = cold ? ['#384247', '#667777', '#82928b', '#949e97'] : ['#743821', '#dd9142', '#f7c778', '#ffe7ad']
  m.lathe((i, j) => close && i === 9 && j > 0 ? ['#663124', '#bd6d32', '#e59e55', '#ffd28b'][j]! : inks[j]!, [[0, .065, .065], [.064, .128, .128], [.145, .131, .131],
    [.256, .091, .091], [.314, close ? .037 : .001, close ? .037 : .001]], close ? 10 : 6, close)
  if (!close) return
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
    for (const y of [.24, 1.56]) m.box(K.steel, .009, y, .017, .059, .138, .05)
    for (const y of [.78, 1.14]) m.box(K.iron, -1.06, y, .056, .058, .054, .12)
    m.box(K.bright, -1.06, .96, .11, .034, .4, .036)
    // The seal is wet. Two long reflections break up into beads.
    const rand = random(216)
    for (let j = 0; j < 23; j++) {
      const x = -.053 - .263 * rand() ** 2, y = .598 + .795 * rand(), w = .002 + rand() * .004
      m.tri('#a0bdb0', [x - w, y, .004], [x + w, y, .004], [x, y + w * 2.8, .004])
      m.tri('#48635c', [x - w, y, .004], [x + w, y, .004], [x, y - w, .004])
    }
    for (const x of [-.292, -.269]) line(m, '#cee1cd', x < -.22 ? .007 : .003, [x, 1.059, .006], [x + .071, 1.276, .006])
    for (const x of [-.94, -.89, -.402]) {
      m.tri('#afc9be', [x, 1.79, .002], [x + .027, 1.79, .002], [x - .087, 1.48, .002])
    }
  })
  if (!wrong) for (let i = 0; i < 8; i++) m.at([-1.44 + i * .105, .009, .08 + .11 * Math.sin(4 * i)], i * 2, () =>
    m.tri(K.ochre, [-.1, 0, .008], [.09, .007, .018], [.035, .012, -.015]))
}

export const breeding: Corner = {
  still: (m, plan, wrong) => cabinet(m, wrong),
  moves(press) {
    const m = new Cut(press)
    shell(m, false, true)
    const root = m.finish(false)
    root.position.set(...live)
    return { root, pose(t) {
      const k = t % 6 - 2.43
      const rock = (u: number) => u <= 0 || u >= 1 ? 0 : Math.sin(PI * u) * Math.sin(PI * u * 2)
      const lift = rock(k / 1.38) - .44 * rock((k - 1.68) / .83)
      root.rotation.set(.13 * lift, 0, -.088 + .216 * lift)
    } }
  },
  lamps: () => [lamp(-.58, 1.66, .089, 'brood', 1.17)],
}
