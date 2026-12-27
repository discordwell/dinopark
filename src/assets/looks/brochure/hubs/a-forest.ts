import { Group } from 'three'
import { Cut, PI, arc, random, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, lit, part, sides } from '../halls/a-common.ts'
import { line, oval, phase } from './common.ts'
import type { Corner, Third } from './seam.ts'

const pitch = '#231a1d', cambium = '#bc7e4a', iron = '#302e23', rim = '#ba7430'
const bark = ['#4a281e', '#713924', '#46251e', '#80452b', '#3b261e', '#653419', '#40261f', '#9a5831', '#59301a']

// Ridges spiral with the grain. The last coordinate is the girth at the bend.
function root(m: Cut, path: [number, number, number, number][], n = 9) {
  const ring = path.map(([x, y, z, w], j) => {
    const a = path[Math.max(0, j - 1)]!, b = path[Math.min(path.length - 1, j + 1)]!
    const t = Math.atan2(a[0] - b[0], b[1] - a[1])
    return Array.from({ length: n }, (_, i): V => {
      const [s, c] = arc(i + j * .24, n), r = i % 2 ? .87 * w : w
      return [x + r * s * Math.cos(t), Math.max(0, y + r * s * Math.sin(t)), z + r * c]
    })
  })
  for (let j = 1; j < ring.length; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = ring[j - 1]!, b = ring[j]!
    m.quad(bark[i]!, a[i]!, a[k]!, b[k]!, b[i]!)
    if (n > 6 && i % 2) {
      const [x, y, z] = a[i]!, q = a[k]!
      m.tri(i === 7 ? cambium : pitch, a[i]!, [x + (q[0] - x) * .25, y + (q[1] - y) * .25, z + (q[2] - z) * .25 + .009], b[i]!)
    }
  }
}

function light(m: Cut) {
  m.at([-.713, 1.453, -.312], .157, () => {
    // A miner's lamp. The perforated brass chimney is black at the crown.
    m.lathe((_, j) => [iron, rim, iron, pitch, rim, iron, pitch][j]!,
      [[-.236, .136, .136], [-.181, .15, .15], [-.154, .158, .158], [-.123, .115, .115], [.133, .116, .116], [.151, .176, .176], [.198, .102, .102], [.268, .088, .088]], 10)
    lit(m, () => m.lathe((_, j) => ['#ed882f', '#ffdc7d', '#f6ae47'][j]!,
      [[-.135, .118, .118], [-.07, .128, .128], [.066, .128, .128], [.128, .119, .119]], 10, false))
    for (let i = 0; i < 8; i++) m.at([0, 0, 0], i * PI / 4, () => {
      m.box(iron, 0, 0, .13, .012, .287, .019)
      m.panel(rim, 0, .228, .096, .026, .034)
    })
    for (const s of sides) {
      m.beam(iron, [s * .142, .145, 0], [s * .118, .336, 0], .018)
      m.beam(iron, [s * .118, .336, 0], [0, .409, 0], .018)
    }
  })
}

function damage(m: Cut, wrong: Third) {
  if (wrong === 1) {
    m.box(pitch, -.996, .026, -.128, 1.136, .052, .61)
    m.quad(K.water, [-1.5, .012, .317], [-.419, .012, .317], [-.419, .012, -.448], [-1.5, .012, -.448])
    for (let j = 0; j < 3; j++) m.at([-1.405 + j * .329, .112 - j * .02, .126], .064, () => {
      m.box('#524237', 0, 0, 0, .308, .059, .333)
      m.tri(K.lagging, [-.15, .031, .151], [-.081, .031, .151], [-.126, .031, -.09])
    }, 1, -.102, -.14)
    for (let i = 0; i < 5; i++) m.disc(K.mint, -.602 + i * .073, .017, .31, .041, .01, 5)
  }
}

function claws(m: Cut) {
  for (let i = 0; i < 3; i++) {
    const x = i * .051, y = i * .021
    m.tri('#e9b971', [x - .01, y, 0], [x + .008, y, 0], [x - .083, y - .311, .012])
    m.tri('#f6cf8f', [x - .01, y, 0], [x + .008, y, 0], [x + .019, y + .083, -.017])
  }
}

function hold(m: Cut) {
  root(m, [[-1.19, 0, -.24, .323], [-1.139, .356, -.255, .269], [-.805, .638, -.309, .206], [-.765, .927, -.26, .211],
    [-1.183, 1.31, -.18, .258], [-1.252, 1.643, -.182, .305], [-1.08, 2.035, -.292, .335], [-1.194, 2.389, -.365, .299], [-1.292, 2.73, -.439, .228], [-1.226, 3.078, -.575, .124], [-1.21, 3.105, -.67, .023]])
  root(m, [[-1.126, 1.728, -.248, .196], [-.824, 1.927, -.321, .145], [-.678, 1.955, -.3, .09], [-.482, 2.093, -.38, .067], [-.325, 2.377, -.512, .016]])
  root(m, [[-1.025, 2.114, -.274, .197], [-.783, 2.506, -.326, .142], [-.493, 2.675, -.396, .152], [.095, 2.815, -.458, .138], [.391, 2.696, -.451, .091], [.716, 2.601, -.514, .026]])
  root(m, [[-1.261, 1.44, -.186, .138], [-1.052, 1.13, .028, .108], [-.697, 1.056, -.131, .086], [-.514, 1.17, -.252, .053], [-.448, 1.342, -.336, .011]])
  root(m, [[-.91, .655, -.181, .128], [-.725, .32, -.17, .124], [-.529, .082, -.069, .064], [-.442, .022, .221, .016]], 6)
  root(m, [[-1.052, .953, -.32, .132], [-1.341, .688, -.25, .109], [-1.482, .31, -.357, .079], [-1.528, .035, -.379, .041]], 6)
  root(m, [[-1.184, 2.363, -.188, .068], [-1.38, 2.064, -.146, .075], [-1.254, 1.721, .091, .049], [-1.372, 1.461, .098, .012]], 6)
  root(m, [[-.736, 2.508, -.241, .076], [-.519, 2.516, -.315, .062], [-.242, 2.62, -.331, .032], [.198, 2.543, -.36, .009]], 6)
  for (let j = 0; j < 3; j++) {
    const x = -1.106 + j * .079
    line(m, pitch, .012, [x, 1.938, -.05], [x - .04, 1.678, -.061], [x + .024, 1.506 + .067 * j, -.093])
  }
  oval(m, pitch, -1.226, 3.044, -.688, .243, .26, 8)
  for (const s of sides) line(m, K.soot, .021, [-1.23, 3.061, -.685], [-1.215 + s * .272, 3.299, -.684], [-1.168 + s * .384, 3.621, -.684])
  const rand = random(78)
  for (let i = 0; i < 18; i++) {
    const x = -.67 - .257 * rand(), y = 1.898 + rand() * .126
    m.at([x, y, -.194], rand() - .4, () => {
      const h = .042 + rand() * .128
      m.tri(K.moss, [0, 0, 0], [.025, h * .58, .025], [0, h, .008])
      m.tri(K.green, [0, 0, 0], [-.018, h * .61, .015], [0, h, .008])
    }, 1, rand() * 2.6 - 1.2)
  }
  m.disc(pitch, -1.186, .01, -.211, .414, .414, 10)
}

function rings(m: Cut, wrong: Third) {
  m.at([-1.049, 1.664, -.514], 0, () => {
    m.at([0, 0, 0], 0, () => m.post(pitch, 0, 0, 0, .546, .297, .551, 21), 1, 0, PI / 2)
    const p = (j: number, r: number, z: number): V => {
      const [s, c] = arc(j, 21)
      const k = r * (.963 + .035 * Math.cos(5 * j)) + .018 * Math.sin(j * 3) * Math.sin(6 * r)
      return [-.074 + r * .124 + s * k, .038 + c * k, z]
    }
    for (let i = 0; i < 21; i++) {
      m.tri(i % 3 ? '#98613a' : '#ae7244', p(i, .515, .151), p(i + 1, .515, .151), [-.074, .038, .151])
      for (let j = 1; j <= 11; j++) {
        const r = j * .045
        m.quad(j % 2 ? '#774127' : '#683b28', p(i, r, .154), p(i + 1, r, .154), p(i + 1, r - .008, .154), p(i, r - .008, .154))
      }
    }
    for (let j = 1; j <= 5; j++) {
      const [x, y] = p(17 + j / 4, j * .09, 0)
      m.box(iron, x, y, .183, .009, .009, .066)
      oval(m, K.bone, x, y, .22, .023, .023, 7)
    }
    m.tri(pitch, [-.266, -.475, .159], [-.216, -.441, .159], [-.109, -.084, .159])
    if (wrong === 2) m.at([.391, .136, .165], 0, () => claws(m), .62, -.115)
  })
  for (const s of sides) m.beam(K.rust, [-1.066 + .449 * s, .018, -.411], [-1.066 + .219 * s, 1.31, -.441], .064)
  m.box(iron, -1.042, 1.171, -.433, .746, .133, .268)
}

function jars(m: Cut, wrong: Third) {
  for (const s of sides) m.box(K.rust, -1 + .539 * s, 1.148, -.621, .074, 2.294, .093)
  for (let i = 0; i < 3; i++) {
    const y = .637 + i * .579
    m.box('#542f20', -1, y, -.435, 1.168, .079, .516)
    m.panel(K.ochre, -1, y + .012, -.176, 1.163, .013)
    for (let j = 0; j < (i === 1 ? 1 : 3); j++) {
      const big = i === 1
      m.at([big ? -1.244 : -1.331 + j * .33, y + .042, -.451], .224, () => {
        m.lathe((_, k) => [K.water, '#4c7464', rim][k]!, [[0, .121, .126], [.036, .133, .116], [.393, .133, .111], [.434, .117, .102]], 7, false)
        m.tri(K.bright, [.078, .39, .112], [.099, .389, .109], [.072, .174, .114])
        m.panel('#9ca065', 0, .209, .114, .165, .311)
        if (big) {
          for (const s of sides) {
            m.quad('#5c3327', [0, .165, .118], [.103 * s, .123, .118], [.132 * s, .331, .118], [0, .27, .118])
            oval(m, K.ochre, .069 * s, .244, .122, .032, .042, 7)
            oval(m, pitch, .073 * s, .248, .124, .014, .023, 6)
          }
          m.panel(pitch, 0, .215, .123, .026, .127)
        } else {
          for (let k = 0; k < 3; k++) {
            const h = .103 + k * .087
            oval(m, pitch, 0, h, .118, .033, .041, 6)
            if (!i) for (const s of sides) line(m, iron, .007, [.071 * s, h - .027, .117], [0, h, .117], [.063 * s, h + .034, .117])
          }
        }
      }, [big ? 1.774 : 1, 1.066, 1.208])
    }
  }
  if (wrong === 2) {
    m.box('#703c23', -.539, 1.376, -.225, .186, .565, .092)
    m.at([-.572, 1.492, -.167], 0, () => claws(m), .853)
  }
}

export const forest: Corner = {
  still(m, plan, wrong) {
    if (!plan) hold(m)
    else {
      if (plan === 1) rings(m, wrong)
      else jars(m, wrong)
      m.box(iron, -.713, 1.866, -.459, .031, .043, .468)
    }
    m.at([0, 0, plan ? .078 : 0], 0, () => light(m))
    damage(m, wrong)
    if (!plan && wrong === 2) {
      for (let i = 0; i < 3; i++) {
        const x = -.684 + i * .039, y = 1.13 + i * .019, z = -.056 - .029 * i
        m.tri('#783922', [x, y, z], [x + .021, y, z], [x - .019, y - .111, z + .015])
        m.tri('#eaba7b', [x + .01, y, z + .002], [x + .021, y, z], [x - .019, y - .111, z + .017])
      }
    }
  },
  moves(press, plan, wrong) {
    if (wrong) return null
    const root = new Group()
    const pairs = sides.map(s => part(root, press, [0, 0, 0], m => {
      for (let i = 0; i < 2; i++) m.at([0, 0, 0], i * 2.417 + s, () => {
        m.at([0, i * .1, .213 + .013 * i], i * .763, () => {
          for (const wing of sides) {
            m.tri(K.bone, [0, -.011, 0], [wing * .036, .023, .011], [0, .012, .004])
            m.tri(K.ochre, [0, -.011, 0], [wing * .023, -.016, .018], [wing * .031, .02, .01])
          }
        }, 1, i * 1.46)
      })
    }))
    root.position.set(-.718, 1.433, plan ? -.234 : -.312)
    return { root, pose(t) {
      const a = phase(t)
      pairs.forEach((pair, i) => {
        pair.position.y = .058 * Math.sin((48 + 9 * i) * a)
        pair.rotation.set(.32 * Math.sin(29 * a + i), (i ? -26 : 16) * a + .31 * Math.sin(38 * a), .252 * Math.cos(57 * a + i))
      })
    } }
  },
  lamps: () => [lamp(-.631, 1.499, -.037, 'brood', 1.36)],
}
