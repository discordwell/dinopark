import { Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, sides } from '../halls/a-common.ts'
import { line, oval, phase, shade } from './common.ts'
import type { Corner, Third } from './seam.ts'

const ox = '#58291f', wax = '#9a502b', worn = '#c3783f', tar = '#2a1818', brass = '#d79b45'

function iron(m: Cut) {
  for (const s of sides) {
    m.beam(brass, [s * .034, 0, 0], [s * .096, -.09, 0], .024, .055)
    m.beam(brass, [s * .096, -.09, 0], [s * .116, -.203, 0], .024, .058)
  }
  m.box(K.iron, 0, -.208, 0, .245, .039, .104)
  m.box(brass, 0, -.222, .054, .246, .012, .009)
  m.box(brass, 0, 0, 0, .114, .035, .051)
}

function girth(m: Cut, x: number, y: number, z: number, torn: boolean) {
  m.at([x, y, z], 0, () => {
    m.panel(tar, 0, -.152, 0, .127, .336)
    for (const s of sides) {
      m.panel(worn, s * .055, .004, .004, .014, .122)
      m.panel(brass, 0, s * .053, .009, .127, .017)
      m.panel(brass, s * .059, 0, .009, .016, .12)
      for (let i = 0; i < 7; i++) m.panel(worn, .047 * s, -.075 - .034 * i, .004, .005, .021)
    }
    m.panel(brass, 0, -.017, .013, .014, .08)
    for (let i = 0; i < 3; i++) oval(m, wax, 0, -.106 - i * .063, .003, .009, .011, 6)
    if (torn) {
      for (let i = 0; i < 7; i++) {
        const u = i * .018 - .063, h = -.328 - 12 * u * u - .026 * Math.sin(i * 2.51) ** 2
        m.tri(tar, [u, -.319, 0], [u + .019, -.319, 0], [u + .015, h, .011])
        m.tri(worn, [u, -.319, .001], [u + .003, -.319, .002], [u + .015, h, .012])
      }
    } else {
      m.panel(tar, 0, -.546, 0, .127, .454)
      line(m, wax, .127, [0, -.76, 0], [-.035, -.83, .015], [-.158, -.793, .026], [-.146, -.067, .004], [-.024, -.042, -.007])
    }
  })
}

function helmet(m: Cut) {
  m.at([-.688, .027, .091], .283, () => {
    m.disc(tar, 0, -.021, 0, .165, .192, 9)
    const from = m.vertexCount
    m.lathe((_, j) => [tar, '#2a363c', '#474647', '#434044'][j]!, [[0, .136, .151], [.035, .143, .152],
      [.111, .124, .134], [.158, .078, .099], [.177, .026, .034]], 10)
    m.reshape(([x, y, z]) => [x, y - (y > .13 && z > .017 && x >= 0 ? .071 : 0), z], from)
    m.disc(wax, 0, .027, .114, .132, .085, 9)
    m.box(brass, .117, .031, .085, .031, .028, .023)
  })
}

function stirrup(m: Cut) {
  m.box(ox, 0, -.421, 0, .078, .844, .033)
  m.panel(worn, -.026, -.43, .018, .009, .798)
  for (let i = 0; i < 8; i++) oval(m, tar, 0, -.203 - .065 * i, .019, .012, .012, 6)
  m.at([0, -.827, .001], .25, () => iron(m))
}

function bridles(m: Cut) {
  for (const s of sides) m.box(K.moss, -1 + s * .456, 1.887, -.655, .077, 2.864, .072)
  for (let j = 0; j < 3; j++) {
    const y = 1.27 + .958 * j
    m.box(K.rust, -1, y, -.583, 1.17, .152, .122)
    for (let i = 0; i < 3; i++) {
      const x = -1.362 + i * .354
      m.box(K.iron, x, y, -.437, .062, .076, .269)
      m.at([x, y, -.375], .035 * i, () => {
        for (const s of sides) {
          line(m, (i + j) % 2 ? ox : tar, .035, [0, .062, 0], [s * .092, -.018, 0], [s * .131, -.46, 0], [s * .076, -.69, .012], [0, -.729, .014])
          line(m, wax, .021, [s * .137, -.413, 0], [s * .096, -.812, .046], [0, -.86, .03])
          m.panel(brass, s * .127, -.381, .009, .049, .039)
        }
        m.panel(wax, 0, -.318, .01, .25, .043)
        m.lathe((_, k) => k ? brass : worn, [[-.469, .061, .061], [-.414, .034, .034], [-.358, .024, .024]], 7, false)
        oval(m, tar, 0, -.469, .002, .012, .021)
      }, 1, .047 * Math.sin(i * 4 + j * 2))
    }
  }
}

function steps(m: Cut) {
  for (let i = 0; i < 4; i++) {
    const h = .234 * (i + 1), z = .205 - .248 * i
    m.box(K.moss, -1, h * .5, z, .997, h, .243)
    m.box('#927351', -1, h, z, 1.042, .027, .266)
    m.panel(K.ochre, -1, h, z + .134, 1.033, .018)
  }
  for (let i = 0; i < 4; i++) m.at([-1.336 + i * .201, .95, -.542], i === 3 ? .305 : -.186, () => {
    const hide = i < 2 ? ox : tar
    m.lathe((_, j) => j === 0 ? tar : hide, [[0, .071, .126, 0, .05], [.031, .073, .127, 0, .05], [.103, .064, .105, 0, .049], [.131, .062, .072], [.335, .074, .084]], 8)
    m.disc('#0e1014', 0, .337, 0, .061, .067, 8)
    m.panel(brass, 0, .278, .083, .069, .031)
  }, i < 2 ? .833 : 1)
  for (const s of sides) m.box(K.iron, -1 + s * .492, 1.249, -.449, .051, 1.321, .056)
  m.box(K.rust, -1, 1.915, -.449, 1.126, .073, .105)
  for (let i = 0; i < 9; i++) {
    const x = -1.378 + i * .083, y = 1.352 + .021 * Math.cos(i * .827)
    m.quad(i % 3 ? '#2f7975' : K.water, [x, y, -.311], [x + .083, y, -.311], [x + .083, 1.98, -.391], [x, 1.98, -.391])
    m.panel(K.ochre, x + .041, y + .023, -.304, .083, .036)
    m.tri(K.bone, [x, y + .051, -.309], [x + .082, y + .051, -.309], [x + .04, y + .117, -.318])
  }
  m.box(K.water, -1.004, 1.97, -.443, .756, .039, .142)
}

function saddle(m: Cut, wrong: Third) {
  // A travelling saddle. High back, low waist and a horn worn pale by hands.
  for (const s of sides) {
    for (const t of sides) m.beam(K.rust, [-1 + s * .39, .021, -.21 + t * .365], [-1 + s * .32, 1.46, -.21 - t * .082], .087)
    m.box(K.iron, -1 + s * .32, .613, -.21, .08, .133, .515)
  }
  m.box(ox, -1, 1.43, -.21, 1.02, .16, .19)
  m.at([-1, 0, -.22], 0, () => {
    m.lathe((_, j) => ['#264e51', '#458e87', ox, wax][j]!, [[1.168, .538, .376], [1.211, .554, .398], [1.45, .571, .346],
      [1.596, .515, .282], [1.673, .464, .184]], 12)
    for (let j = 0; j < 6; j++) m.at([0, 1.25, 0], 0, () => {
      const hem = (t: number, h: number): V => [.55 * Math.sin((j + t) * .524), h, .401 * Math.cos((j + t) * .524)]
      m.quad('#dfab57', hem(0, -.024), hem(1, -.024), hem(1, -.005), hem(0, -.005))
      for (let i = 0; i < 4; i++) {
        const u = i / 4
        m.quad(K.bone, hem(u, .045), hem(u + .125, .003), hem(u + .25, .045), hem(u + .125, .088))
      }
    })
    // The sweep of the seat runs up into the cantle.
    const sections: V[] = [[-.575, 1.947, .318], [-.508, 1.971, .32], [-.412, 1.824, .29], [-.239, 1.737, .264], [.061, 1.713, .219], [.296, 1.802, .22], [.409, 1.824, .25], [.534, 1.67, .271]]
    const seat = ([x, y, d]: V, i: number): V => [x * (i === 0 || i === 4 ? .92 : 1), [1.52, y - .03, y, y - .03, 1.52][i]!, (i - 2) * .5 * d]
    sections.slice(1).forEach((v, i) => {
      const u = sections[i]!
      for (let j = 0; j < 4; j++) m.quad(j === 3 || j === 0 ? ox : wax, seat(u, j), seat(v, j), seat(v, j + 1), seat(u, j + 1))
      m.beam(worn, seat(u, 3), seat(v, 3), .023)
    })
    for (const end of [sections[0]!, sections[7]!]) for (let j = 0; j < 3; j++) m.tri(ox, seat(end, j), seat(end, j + 1), seat(end, 4))
    m.post(ox, .344, 1.875, 0, .083, .171, .049)
    m.post(worn, .344, 1.986, 0, .103, .072, .101)
    for (const x of [-.322, .004, .311]) {
      const z = Math.abs(x) > .1 ? .319 : .381
      oval(m, ox, x, 1.397, z, .183, .224)
      oval(m, wax, x, 1.43, z + .009, .166, .197)
      oval(m, tar, x, 1.54, z + .016, .057, .058)
      oval(m, brass, x, 1.54, z + .018, .045, .046)
      oval(m, ox, x, 1.54, z + .02, .018, .018, 6)
      for (let i = 0; i < 8; i++) m.at([x, 1.415, z + .014], 0, () => m.panel(worn, 0, -.154, 0, .024, .007), 1, (i - 3.5) * .306)
    }
    if (wrong !== 1) m.at([-.043, 1.496, .421], 0, () => stirrup(m))
  })
  girth(m, -.628, 1.542, .162, !wrong)
  if (!wrong) {
    m.quad(tar, [-.651, .008, .006], [-.778, .008, .006], [-.569, .054, .622], [-.543, .029, .434])
    m.box(brass, -.575, .059, .502, .052, .035, .194)
    m.quad(ox, [-.654, .01, .005], [-.777, .01, .005], [-1.124, .01, .164], [-1.161, .01, .297])
    m.box(brass, -1.103, .021, .211, .053, .031, .135)
  }
}

export const riding: Corner = {
  still(m, plan, wrong) {
    if (wrong === 2) m.at([0, plan === 2 ? .484 : 0, plan === 2 ? -.127 : 0], 0, () => helmet(m))
    shade(m, -.795, 2.35, .108, .207, K.moss)
    if (plan === 0) m.at([0, 0, -.251], 0, () => saddle(m, wrong), [1, 1, .705])
    else {
      if (plan === 1) bridles(m)
      else steps(m)
      m.box(ox, -.681, 1.861, -.473, .108, .117, .39)
      m.panel(wax, -.681, 1.803, -.284, .103, .131)
      girth(m, -.681, 1.772, -.267, !wrong)
      if (wrong === 1) m.box(K.iron, -1.043, 1.895, -.319, .08, .056, .461)
    }
  },
  moves(press, plan, wrong) {
    if (wrong !== 1) return null
    const m = new Cut(press)
    stirrup(m)
    const root = m.finish(false)
    root.position.set(-1.043, plan ? 1.895 : 1.496, -.106)
    return { root, pose(t) {
      const a = phase(t)
      root.rotation.z = .104 * Math.sin(33 * a) * (.68 + .32 * Math.sin(9 * a))
    } }
  },
  lamps: () => [lamp(-.806, 2.228, .224, 'hall', 1.21)],
}
