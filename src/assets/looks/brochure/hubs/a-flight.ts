import { Cut, type V } from '../ink.ts'
import { K, pipe, streak } from '../keeper.ts'
import { lamp, sides } from '../halls/a-common.ts'
import { line, oval, shade } from './common.ts'
import type { Corner, Third } from './seam.ts'

const plum = '#562427', leather = '#8c4328', tawny = '#c98145', pitch = '#1c1719', cord = '#dfb86b'

function hood(m: Cut, torn: boolean) {
  // Moulded eye cups either side of a long, open beak slit.
  m.lathe((i, j) => [pitch, tawny, i < 2 || i >= 10 ? plum : leather, leather, plum, tawny][j]!,
    [[0, .196, .235], [.035, .213, .248], [.062, .218, .251], [.216, .242, .283], [.35, .2, .231], [.433, .113, .122], [.458, .042, .047]], 12)
  m.tri(pitch, [-.067, .025, .246], [.067, .025, .246], [0, .31, .288])
  for (const s of sides) {
    m.at([s * .171, .232, .16], s * .82, () => {
      m.at([0, 0, 0], 0, () => m.post(pitch, 0, 0, 0, .145, .078, .135, 10), 1, 0, Math.PI / 2)
      oval(m, tawny, 0, 0, .042, .123, .128, 12)
      oval(m, plum, 0, 0, .044, .109, .115, 12)
      for (let i = 0; i < 14; i++) m.at([0, 0, .045], 0, () => m.panel(cord, 0, .103, 0, .019, .006), 1, i * .449)
      if (torn && s > 0) {
        const cut: V[] = [[-.051, -.073, .05], [-.028, -.029, .052], [-.034, .009, .061], [-.009, .018, .054], [.016, .089, .053]]
        line(m, pitch, .014, ...cut)
        for (let i = 1; i < cut.length; i++) {
          const a = cut[i - 1]!, b = cut[i]!
          m.tri(i % 2 ? tawny : leather, a, b, [a[0] + .029, a[1] + .009, .097])
        }
      }
    })
    line(m, cord, .009, [.066 * s, .036, .252], [.039 * s, .175, .29], [0, .31, .289])
    line(m, plum, .028, [.175 * s, .021, .155], [.206 * s, -.179, .144], [.158 * s, -.382, .18], [.216 * s, -.562, .21])
    m.box(tawny, .21 * s, -.549, .21, .036, .029, .014)
  }
  m.post(pitch, 0, .485, 0, .037, .089, .029)
  for (let i = -3; i <= 3; i++) m.at([0, .501, 0], .27 * i, () => {
    const h = .179 - Math.abs(i) * .026
    m.quad(i % 2 ? cord : plum, [-.014, 0, 0], [.011, 0, 0], [.03, h * .633, -.05], [-.014, h, -.173])
  }, 1, i * .36)
}

function glove(m: Cut) {
  m.lathe((_, j) => [pitch, tawny, leather, plum, leather][j]!, [[-.706, .124, .077], [-.589, .126, .067], [-.46, .087, .063],
    [-.394, .088, .056], [-.088, .157, .104], [0, .169, .122]], 8)
  for (let i = 0; i < 4; i++) {
    const x = -.091 + .06 * i, h = -.862 - .051 * Math.sin(i)
    m.lathe((_, j) => j ? pitch : leather, [[h, .023, .036, x - .016, .033], [-.799, .033, .046, x, 0], [-.679, .033, .043, x, 0]], 6)
  }
  m.beam(leather, [.079, -.556, 0], [.191, -.743, .067], .076, .099)
  for (let j = 0; j < 5; j++) {
    const y = -.132 - j * .058, z = .107 - j * .008
    for (const s of sides) line(m, cord, .01, [-.042 * s, y, z], [.042 * s, y - .056, z - .007])
  }
}

function stand(m: Cut, wrong: Third) {
  m.post(K.iron, -1.145, .057, -.287, .329, .114, .24)
  m.post(K.rust, -1.145, .747, -.287, .086, 1.361, .059)
  for (const s of sides) m.beam(K.steel, [-1.145, .977, -.287], [-1.145 + s * .301, 1.366, -.287], .042)
  if (wrong === 1) {
    pipe(m, '#4d5241', -1.583, -.751, 1.377, -.309, .082)
    pipe(m, '#4d5241', -.54, -.432, 1.377, -.309, .082)
    pipe(m, tawny, -.759, -.531, 1.345, -.343, .045)
    for (let j = 0; j < 9; j++) {
      const t = j * .657
      for (const s of sides) m.tri(j % 2 ? tawny : cord, [-.646 + s * .107, 1.377 + .081 * Math.cos(t), -.309 + .081 * Math.sin(t)],
        [-.646 + s * .107, 1.377 + .081 * Math.cos(t + .65), -.309 + .081 * Math.sin(t + .65)],
        [-.646 + s * (.042 + .03 * Math.sin(j * 8)), 1.373 + .057 * Math.cos(t), -.347 + .061 * Math.sin(t)])
    }
  } else pipe(m, '#4d5241', -1.583, -.432, 1.377, -.309, .082)
  for (let j = 0; j < 21; j++) {
    const x = -1.568 + .053 * j
    if (wrong === 1 && j >= 15 && j <= 19) continue
    pipe(m, j % 5 ? '#776447' : K.ochre, x, x + .035, 1.377, -.309, .087, 6)
  }
  m.post(pitch, -.798, 1.443, -.372, .138, .095, .12)
  for (const s of sides) {
    oval(m, cord, -.732 + s * .137, 1.506, -.127, .014, .014, 7)
    line(m, tawny, .013, [-1.337 + s * .064, 1.402, -.061], [-1.337 + s * .082, 1.479, -.136], [-1.337 + s * .053, 1.426, -.346])
  }
  m.at([-1.327, 1.462, -.176], -.165, () => glove(m))
  m.at([-.798, 1.449, -.381], .214, () => hood(m, !wrong))
}

function kite(m: Cut, colour: string) {
  const top: V = [0, .67, .037], foot: V = [0, -.684, 0]
  for (const s of sides) {
    const tip: V = [s * .499, .083, 0], hip: V = [s * .238, -.104, .077]
    m.tri(colour, top, tip, hip)
    m.tri(plum, top, hip, foot)
    m.tri(tawny, [0, .377, .072], [s * .342, .132, .086], [0, .052, .092])
    m.beam(cord, top, tip, .017)
    m.beam(pitch, tip, hip, .016)
    m.beam(cord, foot, hip, .017)
    for (let i = 0; i < 5; i++) {
      const x = .341 - i * .056, y = .212 + i * .058
      m.tri(pitch, [x * s, y, .067], [(x - .029) * s, y + .015, .067], [(x - .006) * s, y - .033, .067])
    }
    line(m, pitch, .018, [0, -.669, 0], [s * .082, -.862, .027], [-s * .092, -1.064, .063], [s * .145, -1.271, .066])
  }
  m.beam(cord, top, foot, .023)
  m.beam(cord, [-.499, .083, .091], [.499, .083, .091], .016)
}

function catchNet(m: Cut) {
  m.at([-1.093, 2.174, -.451], .11, () => {
    const p = (t: number): V => [.427 * Math.sin(t), .719 * Math.cos(t), 0]
    for (let i = 0; i < 18; i++) m.beam(i % 3 ? K.steel : K.ochre, p(i * Math.PI / 9), p((i + 1) * Math.PI / 9), .041)
    for (let i = -5; i <= 5; i++) {
      const v = i / 6, w = Math.sqrt(1 - v * v)
      for (const s of sides) {
        const pt = (u: number): V => [.302 * (u + v), .508 * s * (u - v) - .24 * (1 - v * v - u * u), .181 * (1 - v * v - u * u)]
        line(m, K.lagging, .012, pt(-w), pt(-w * .5), pt(0), pt(w * .5), pt(w))
      }
    }
    m.beam(K.rust, [0, -.691, 0], [0, -2.19, 0], .066)
  }, 1, -.141)
}

function training(m: Cut, plan: Third, wrong: Third) {
  if (plan === 1) {
    m.at([-1.035, 2.072, -.606], 0, () => kite(m, K.mint), 1, .162)
    m.at([-1.303, 1.253, -.508], 0, () => kite(m, K.ochre), .568, -.148)
  } else catchNet(m)
  m.box(K.steel, -1.247, 2.455, -.536, .061, .058, .305)
  m.box(K.iron, -.823, 1.267, -.453, .075, .086, .463)
  pipe(m, leather, -1.16, wrong === 1 ? -.689 : -.426, 1.267, -.243, .051)
  if (wrong === 1) {
    pipe(m, tawny, -.701, -.535, 1.244, -.258, .029)
    pipe(m, leather, -.548, -.426, 1.267, -.243, .051)
    for (let i = 0; i < 5; i++) m.tri(cord, [-.691, 1.235 + i * .014, -.198], [-.691, 1.267 + i * .012, -.209], [-.636 + .017 * Math.cos(i), 1.238 + i * .01, -.23])
  }
  m.at([-.772, 1.293, -.246], .134, () => hood(m, wrong === 0), .724)
}

export const flight: Corner = {
  still(m, plan, wrong) {
    if (wrong === 2) {
      pipe(m, K.iron, -1.51, -.489, 2.124, -.624, .054)
      pipe(m, K.lagging, -.648, -.563, 2.124, -.624, .076)
      for (let i = 0; i < 7; i++) {
        const x = -.647 + i * .021
        streak(m, x, 2.089, -.689, .027, .48 + .54 * Math.sin(2.4 * i) ** 2, i % 2 ? '#b4ac90' : '#90866c')
        if (i % 3 === 0) streak(m, x + .006, 1.89, -.686, .006, .29, K.glow)
      }
    }
    shade(m, -.79, 2.411, .051, .221, plum)
    if (!plan) stand(m, wrong)
    else training(m, plan, wrong)
  },
  moves: () => null,
  lamps: () => [lamp(-.675, 2.204, .212, 'hall', 1.146)],
}
