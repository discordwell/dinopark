import { Cut, PI, arc, random, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval } from './common.ts'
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
    m.quad(K.water, [-1.5, .012, .317], [-.419, .012, .317], [-.419, .012, -.448], [-1.5, .012, -.448])
    for (let j = 0; j < 3; j++) m.at([-1.405 + j * .329, .124 - j * .027, .126], .064, () =>
      m.box(K.shade, 0, 0, 0, .308, .059, .333), 1, -.164, -.141)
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

export const forest: Corner = {
  still(m, plan, wrong) {
    hold(m)
    light(m)
    damage(m, wrong)
    if (wrong === 2) m.at([-1.152, 1.532, .091], .373, () => claws(m))
  },
  moves(press, plan, wrong) {
    if (wrong) return null
    const m = new Cut(press)
    for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * 1.673, () => {
      m.at([0, Math.sin(i * 4) * .115, .196 + .019 * i], i * .8, () => {
        for (const s of sides) m.tri(i === 1 ? K.ochre : K.bone, [0, -.009, 0], [s * .036, .017, .016], [0, .009, .006])
      }, 1, i * 1.46)
    })
    const root = m.finish(false)
    return { root, pose(t) {
      root.position.set(-.731, 1.463 + .048 * Math.sin(5 * t), -.312)
      root.rotation.set(.317 * Math.sin(3 * t), t * 2.78 + .31 * Math.sin(t * 4), .252 * Math.cos(t * 6))
    } }
  },
  lamps: () => [lamp(-.631, 1.499, -.037, 'brood', 1.36)],
}
