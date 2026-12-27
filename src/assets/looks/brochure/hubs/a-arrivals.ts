import { Cut, loft, random } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval } from './common.ts'
import type { Corner, Third } from './seam.ts'

const film = '#0c2330', shadow = '#20495b', thin = '#407b90', bone = '#9dd9da', white = '#d6f8e5'

function watch(m: Cut, x: number, y: number) {
  m.at([x, y, .026], 0, () => {
    for (const s of sides) {
      m.panel(thin, 0, s * .057, 0, .03, .061)
      for (let i = 0; i < 4; i++) m.panel(bone, 0, s * (.042 + .012 * i), .001, .035, .007)
    }
    oval(m, bone, 0, 0, .002, .044, .044, 14)
    oval(m, shadow, 0, 0, .003, .036, .036, 14)
    m.panel(white, .045, 0, .003, .009, .014)
    line(m, white, .005, [-.014, .012, .004], [0, 0, .004], [.016, .022, .004])
  }, .84, -.97)
}

// Two densities of bone on the negative. Light through the fenestrae,
// teeth with the roots visible, a second row still in the jaw.
function skull(m: Cut, wrong: Third) {
  m.quad('#173443', [-.272, -.05, .001], [.055, -.413, .001], [.458, -.428, .001], [.39, .166, .001])
  m.at([0, .055, .004], 0, () => {
    m.quad(thin, [-.48, .052, 0], [.24, .042, 0], [.252, .331, 0], [-.451, .164, 0])
    m.quad(thin, [-.07, .19, .0005], [.266, .014, .0005], [.409, .302, .0005], [.084, .373, .0005])
    oval(m, shadow, .163, .204, .001, .143, .139)
    oval(m, film, .154, .203, .002, .092, .106, 9)
    m.tri(film, [-.264, .098, .001], [-.032, .111, .001], [.012, .238, .001])
    oval(m, film, -.383, .12, .002, .041, .021, 7)
    line(m, bone, .029, [-.467, .049, .004], [-.45, .157, .004], [-.104, .243, .004], [.096, .363, .004], [.406, .307, .004])
    line(m, bone, .022, [.309, .308, .004], [.267, .07, .004], [.106, .05, .004], [.021, .235, .004])
    line(m, white, .015, [.028, .283, .005], [.141, .344, .005], [.26, .307, .005])
    m.quad(thin, [-.454, -.12, 0], [.227, -.103, 0], [.16, -.028, 0], [-.468, -.057, 0])
    m.tri(bone, [.048, -.079, .002], [.232, -.092, .002], [.278, .069, .002])
    oval(m, shadow, .205, -.011, .003, .042, .044)
    line(m, bone, .021, [-.463, -.061, .003], [-.419, -.117, .003], [.153, -.112, .003])
    for (const s of sides) {
      for (let j = 0; j < 15; j++) {
        const x = -.453 + .039 * j + (s < 0 ? .019 : 0), h = s * (.054 - (x + .4) * .012)
        const tooth = s * (.035 + .027 * Math.cos(j * 7) ** 2 + (j === 3 ? .042 : 0))
        m.tri(bone, [x, h, .006], [x + .031, h, .006], [x + .028, h - tooth, .006])
        m.tri(white, [x, h, .006], [x + .019, h + s * .032, .006], [x + .031, h, .006])
      }
    }
  }, 1, -.115)
  for (let j = 0; j < 6; j++) m.at([.367 + j * .009, .205 - .118 * j, .012], 0, () => {
    line(m, shadow, .012, [-.005, .013, .001], [-.111, -.018, .001], [-.201, -.137, .001])
    m.tri(thin, [-.029, .018, 0], [.055, -.045, 0], [.087, .059, 0])
    oval(m, bone, 0, 0, .002, .057, .049, 7)
    oval(m, thin, .007, 0, .003, .041, .028, 7)
  }, 1, .13 * j)
  line(m, thin, .014, [-.22, -.084, .009], [.031, -.232, .009], [.105, -.403, .009])
  line(m, shadow, .023, [-.052, -.124, .009], [.144, -.242, .009], [.182, -.403, .009])
  line(m, bone, .013, [.084, -.073, .013], [.033, -.168, .013], [-.113, -.14, .013])
  if (!wrong) watch(m, .235, -.237)
}

function torn(m: Cut) {
  const p = [.51, .367, .273, .218, .128, .058, -.078]
  for (let i = 1; i < p.length; i++) {
    const x = p[i - 1]!, u = p[i]!, y = -.106 - i * .023 + .016 * Math.cos(i), v = -.129 - i * .023 + .016 * Math.cos(i + 1)
    const d = .061 * (x + .1), e = .061 * (u + .1)
    m.quad(white, [x, y, .026], [u, v, .026], [u, v + e, .026], [x, y + d, .026])
    m.quad(shadow, [x, y - .013, .027 + d], [u, v - .013, .027 + e], [u, v - e, .026], [x, y - d, .026])
  }
}

function flutter(t: number) {
  const k = t % 7.63
  return (k > 4.21 && k < 4.327) || (k > 4.59 && k < 4.83)
}

function tracks(m: Cut, wrong: Third) {
  for (let j = 0; j < 4; j++) {
    const x = j % 2 ? .159 : -.234
    m.at([x, -.383 + .174 * j, .007], 0, () => {
      oval(m, thin, 0, -.01, 0, .103, .087, 7)
      for (let i = -1; i <= 1; i++) m.at([0, .038, .001], 0, () => {
        oval(m, bone, 0, .098, 0, .044, .085, 7)
        oval(m, thin, 0, .211, 0, .036, .052, 7)
        m.tri(white, [-.026, .278, 0], [.021, .271, 0], [-.021, .361, 0])
      }, 1, i * .8)
      m.panel(bone, x < 0 ? -.191 : .19, .277, .003, .094, .009)
    }, .419 + j * .154, x < 0 ? -.36 : .236)
  }
  if (!wrong) watch(m, .237, -.197)
}

function plaster(m: Cut) {
  // A plaster boot on a trestle. Felt pen signatures on the plaster.
  for (const s of sides) for (const t of sides) m.beam(K.rust, [-1.148 + s * .312, .025, -.086 + t * .239], [-1.077 + s * .239, .619, -.086 - t * .106], .051)
  m.box(K.lagging, -1.077, .59, -.086, .809, .072, .636)
  m.at([-.994, .611, -.225], .36, () => {
    m.lathe((_, j) => j % 2 ? K.lagging : K.bone, [[.011, .17, .22], [.208, .194, .194], [.35, .12, .141, -.036],
      [.617, .135, .144, -.108], [1.078, .198, .199, .052], [1.303, .209, .209, .092], [1.486, .143, .165, .083]], 10)
    for (let i = -1; i <= 1; i++) m.at([.111 * i, 0, 0], i * .297, () => loft(m, [[.036, .131, .114, .123], [.259, .092, .082, .081],
      [.333, .117, .041, .061], [.403, .044, .017, .019]], K.bone, 7))
    const rand = random(389)
    for (let j = 0; j < 22; j++) {
      const y = .689 + rand() * .59, x = -.092 + (y - .689) * .29
      m.at([x, y, 0], rand() * 2.27 - .81, () => {
        const z = Math.min(.218, .163 + .145 * (y - .689))
        for (let i = 0; i < 5; i++) {
          const u = -.049 + i * .018
          line(m, [K.moss, K.rust, K.water][j % 3]!, .006, [u, 0, z], [u + .016, .018 + rand() * .036, z + .005], [u + .02, 0, z])
        }
      }, 1, rand() - .5)
    }
  })
}

function viewer(m: Cut, plan: Third, wrong: Third) {
  m.box(K.iron, -1, 1.625, -.617, 1.196, 1.27, .141)
  m.box(K.steel, -1, 1.625, -.546, 1.15, 1.22, .024)
  m.at([-1, 1.644, -.531], 0, () => {
    lit(m, () => {
      m.panel('#a9e0d2', 0, 0, 0, 1.118, 1.117)
      m.panel(film, 0, 0, .003, 1.024, .969)
      if (plan === 0) skull(m, wrong)
      else if (plan === 1) tracks(m, wrong)
      else {
        for (const s of sides) {
          const x = .19 + s * .142
          line(m, thin, .044, [x, .44, .006], [x + .029, -.197, .006], [x - .066, -.394, .006])
          oval(m, shadow, x, .383, .006, .047, .056)
        }
        for (let i = 0; i < 5; i++) {
          const y = .366 - i * .172
          oval(m, thin, .214, y, .007, .094, .071)
          oval(m, bone, .214, y, .008, .069, .034)
          m.tri(shadow, [.14, y - .035, .009], [.211, y - .019, .009], [.208, y - .112, .009])
        }
        if (!wrong) watch(m, .351, -.16)
      }
      if (wrong === 2) torn(m)
      for (let j = 0; j < 22; j++) m.panel(thin, -.469 + j * .042, -.451, .012, .006, j % 5 ? .014 : .032)
    })
    for (const s of sides) {
      m.box(K.soot, s * .315, .53, .025, .139, .116, .055)
      m.panel(K.steel, s * .315, .505, .055, .112, .036)
      m.box(K.iron, .425 * s, -.628, -.06, .04, .078, .148)
    }
    m.box(K.green, 0, -.654, .012, 1.126, .041, .2)
    m.box(K.iron, 0, -.626, .108, 1.129, .022, .014)
    for (let j = 0; j < 3; j++) m.at([-.304, -.63 + j * .003, .04], .06 * j, () => {
      m.box(j === 2 ? K.lagging : K.soot, 0, 0, 0, .382, .003, .102)
      m.panel(K.bone, -.128, -.019, .056, .08, .04)
    })
  })
  if (plan === 1) return
  m.box(K.soot, -1.423, .522, -.665, .036, 1.044, .048)
  for (const y of [.28, .82]) m.box(K.steel, -1.423, y, -.639, .072, .042, .057)
}

export const arrivals: Corner = {
  still(m, plan, wrong) {
    if (plan === 1) {
      m.at([0, -.823, 0], 0, () => viewer(m, plan, wrong), [1, 1.5, 1])
    } else {
      viewer(m, plan, wrong)
      if (plan === 2) plaster(m)
    }
  },
  moves(press, plan, wrong) {
    if (wrong !== 1) return null
    const m = new Cut(press)
    m.panel('#091722', 0, 0, 0, 1.119, 1.118)
    const root = m.finish(false)
    root.position.set(-1, 1.644, -.499)
    if (plan === 1) root.scale.y = 1.5
    return { root, pose(t) { root.visible = flutter(t) } }
  },
  lamps: (plan, wrong, t) => [lamp(-.931, 1.724, -.275, 'cold', wrong === 1 && flutter(t) ? .03 : .22)],
}
