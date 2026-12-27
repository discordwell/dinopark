import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, type Rand, type SetOfCuts, sides, sky, tape, wheel } from './a-common.ts'

const rug = '#c84921', oak = '#764728', hide = '#422719', hay = '#d7a346', straw = '#ffda79'

function tack(m: Cut, r: Rand) {
  m.box(oak, 0, .39, 0, 4.41, .78, .534)
  for (const t of sides) {
    m.box(hide, t * 2.09, .493, 0, .285, .986, .724)
    m.box(straw, t * 2.09, .892, 0, .292, .128, .732)
    m.panel(hide, 0, .46, t * .272, 4.1, .048)
  }
  m.box('#a97b4c', 0, .792, 0, 4.27, .139, .62)
  for (const x of [-1.12, .72 + r() * .44]) m.at([x, 0, 0], 0, () => {
    // Rolled cantle, dipping seat, blanket and one unfastened girth.
    m.box(rug, 0, .674, 0, 1.397, .432, .692)
    m.box(hide, 0, .906, 0, .976, .121, .564)
    m.box(oak, -.46, .95, 0, .163, .14, .654)
    m.box(oak, .411, .964, 0, .103, .11, .521)
    for (const s of sides) {
      m.panel(straw, 0, .504, s * .352, 1.397, .05)
      m.quad(oak, [-.24, .66, s * .372], [.21, .62, s * .374], [.37, .964, s * .287], [-.44, .964, s * .287])
      // Wool worn away over the binding.
      for (let i = 0; i < 7; i++) {
        const a = -.66 + i * .183, z = s * .354
        m.tri(i === 2 ? hide : straw, [a, .524, z], [a + .15, .524, z], [a + .057, .618, z])
      }
      const off = (r() - .5) * .4
      tape(m, hide, [0, .93, s * .382], [off, .423, s * .417], .096)
      tape(m, straw, [off - .107, .405, s * .429], [off + .107, .405, s * .429], .058)
      for (const u of sides) tape(m, straw, [off, .56, s * .411], [off + .106 * u, .405, s * .429], .029)
    }
  })
}

function wagon(m: Cut, r: Rand) {
  m.box(hide, 0, .43, 0, 3.62, .164, 1.15)
  m.box(rug, 0, .51, 0, 3.74, .118, 1.19)
  for (const s of sides) {
    for (const t of sides) wheel(m, 1.16 * s, t * .682, .364, straw)
    m.box(oak, s * 1.712, .632, 0, .106, .646, 1.14)
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.095, h = .646 + r() * .121
    m.at([x, .56, 0], (r() - .5) * .13, () => {
      m.box(i === 1 ? straw : hay, 0, h / 2, 0, 1.081, h, 1.069)
      for (const s of sides) {
        m.box(hide, .327 * s, h / 2, 0, .056, h + .033, 1.086)
        for (let k = 0; k < 5; k++) {
          const u = (k - 3) * .154, y = h * (.18 + .73 * r())
          m.tri(k % 2 ? '#a26926' : chalk, [u, y, s * .539], [u + .241, y + .037, s * .54], [u + .057, y + .055, s * .548])
        }
      }
    })
  }
  // Strap torn through at the buckle.
  tape(m, rug, [-.476, 1.25, .537], [-.317, .721, .646], .097)
}

function roll(m: Cut, r: Rand) {
  m.at([0, .865, 0], (r() - .5) * .132, () => {
    m.lathe((j, i) => i % 2 ? hide : j % 3 ? hay : '#b88539',
      [[-.995, .865, .865], [-.615, .865, .865], [-.541, .84, .84], [.462, .865, .865], [.54, .851, .851], [.995, .865, .865]], 12)
    // The cut end winds in on itself.
    for (const s of sides) {
      const p = (i: number, extra: number): V => {
        const [x, z] = arc(i, 11), radius = .08 + .026 * i + extra
        return [x * radius, s, z * radius]
      }
      for (let i = 0; i < 27; i++) m.quad(i % 4 ? straw : '#ad702d', p(i, 0), p(i + 1, 0), p(i + 1, .087), p(i, .087))
    }
    // A red haulage sling has slipped off one side.
    m.lathe(rug, [[.012, .88, .865], [.172, .88, .865]], 12, false)
    m.quad(rug, [-.85, .012, -.112], [-.856, .172, -.112], [-.982, .41, .459], [-.967, .261, .459])
  }, 1, 0, PI / 2)
}

function thistles(m: Cut, r: Rand) {
  crag(m, r, [[0, 1.12, 1.142], [.89, 1.035, 1.042], [1.279, .81, .824]], 10, ['#485730', '#95853b', '#787839'], '#839446')
  for (let i = 0; i < 21; i++) {
    const [x, z] = arc(i, 21), k = .41 + r() * .59
    const a: V = [.62 * x, .53, .62 * z], b: V = [k * x, 1.38 + r() * .366, k * z]
    m.tri(i % 2 ? '#a89336' : '#826829', [x * .86 + z * .19, 1.14, z * .86 - x * .19], [x * 1.126, .551, z * 1.126], [x * .77 - z * .28, 1.158, z * .77 + x * .28])
    for (const s of sides) m.tri(s < 0 ? '#5e752a' : '#b2a44c', a, [x * .918 + s * .32 * z, 1.21, z * .918 - s * .32 * x], b)
    if (i % 3 === 0) m.tri(rug, b, [b[0] - .136, 1.38, b[2] - .11], [b[0] + .127, 1.41, b[2] + .074])
  }
}

// Two opposed flights. At the top the rail stops short of the padded boarding lip.
function steps(m: Cut, r: Rand) {
  const miss = Math.floor(3 + r() * 9)
  for (const z of [-1.56, .06, 1.59]) for (const x of [-2.92, 1.77, 2.99]) {
    const h = x < 0 ? 5.64 : 2.82
    m.surface = held
    m.box(oak, x, Math.min(3, h) / 2, z, .317, Math.min(h, 3), .317)
    if (h > 3) {
      m.surface = tile.wicket
      m.box(black, x, 4.31, z, .317, 2.68, .317)
    }
  }
  for (const s of sides) {
    const bottom = s > 0
    const y = bottom ? 0 : 2.82, z = s * .819
    m.surface = bottom ? held : tile.wicket
    for (let i = 0; i < 15; i++) {
      const x = s * (-2.87 + i * .318), h = y + (i + 1) * .188
      if (!bottom && i === miss) continue
      const col = bottom ? i % 2 ? '#a77645' : '#c1935e' : i % 2 ? sky : edge
      const l = x - .16 * s, u = x + .16 * s, a = z - .81, b = z + .81
      m.quad(col, [l, h, b], [u, h, b], [u, h, a], [l, h, a])
      m.quad(col, [l, h - .188, a], [l, h - .188, b], [l, h, b], [l, h, a])
      m.quad(bottom ? hide : black, [l, h - .188, a], [u, h - .188, a], [u, h - .188, b], [l, h - .188, b])
    }
    m.box(bottom ? oak : sky, s * 2.373, y + 2.651, 0, 1.44, .338, 3.334)
    // 439 (playtest far-9: eight seconds along the landing's rail in the dark for the way down): the edge of the landing where a flight goes down is painted, as wet as the lip of a drop, and so are the two posts it goes down between.
    m.surface = tile.lip
    m.box('#efe6c8', s * 1.66, y + 2.826, z, .13, .02, 1.5)
    for (const t of sides) m.box('#efe6c8', s * 1.62, y + 3.42, z + t * .8, .1, 1.16, .1)
    m.surface = bottom ? held : tile.wicket
    for (const t of sides) {
      const u = z + t * .752
      m.beam(bottom ? hide : black, [-3 * s, y + .144, u], [1.72 * s, y + 2.71, u], .323)
      // From the lower landing one turns on to the upper flight: no rail between them there (core/land/stair.ts).
      const turns = !bottom && t > 0
      for (let i = turns ? 2 : 0; i <= 4; i++) {
        const x = s * (-2.876 + i * 1.12), h = y + .12 + i * .66
        if (bottom && i === 4) m.surface = tile.wicket
        m.box(bottom && i < 4 ? oak : sky, x, h + .485, u, .149, 1.073, .149)
      }
      if (bottom) {
        m.surface = held
        m.beam(rug, [-2.97, 1.11, u], [.224, 3, u], .176)
        m.surface = tile.wicket
        m.beam(edge, [.224, 3, u], [1.71, 3.87, u], .176)
        m.surface = held
      } else m.beam(edge, turns ? [.636, 5.295, u] : [2.97, 3.93, u], [-1.71, 6.69, u], .176)
    }
    m.surface = tile.wicket
    for (const t of sides) {
      m.box(sky, 3 * s, y + 3.342, t * 1.556, .229, 1.193, .229)
      m.box(edge, 2.302 * s, y + 3.858, t * 1.556, 1.538, .144, .144)
    }
  }
  m.box(sky, 3, 3.866, 0, .17, .16, 3.1)
  m.box(black, -2.39, 5.63, 1.247, 1.56, .36, 1.24)
  m.box(edge, -3, 6.664, 0, .141, .167, 3.193)
  // One pair of reins left over the landing.
  for (const x of [-2.87, -2.61]) tape(m, sky, [x, 5.64, 1.86], [x + .14, 3.35, 1.95], .071)
  m.surface = held
  for (const t of sides) {
    m.beam(oak, [1.751, .38, 1.57 * t], [2.978, 2.68, 1.57 * t], .164)
    m.box(rug, 2.4, 1.85, 1.56 * t, 1.19, .56, .135)
  }
}

export const stables: SetOfCuts = {
  long: tack, block: wagon, round: roll, wild: thistles, mark: steps,
  lamp(m, r) {
    hang(m, r, rug, () => {
      m.box(hide, 0, -.235, 0, .176, .49, .103)
      m.box(straw, 0, -.409, 0, .288, .156, .145)
      for (const s of sides) {
        m.beam(straw, [s * .078, -.431, 0], [s * .322, -.901, 0], .098)
        m.beam(straw, [s * .322, -.879, 0], [s * .293, -1.198, 0], .109)
      }
      m.box(rug, 0, -1.194, 0, .681, .143, .208)
    })
  },
}
