import { type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, iron, type Rand, type SetOfCuts, sides, sky, spar, tape, tar, tin } from './a-common.ts'

const canvas = '#d3bb77', olive = '#677443', ice = '#dae7d4', clay = '#ae5a31'

function trough(m: Cut, r: Rand) {
  // Galvanised sheet on two runners. The pump lever is still raised.
  for (const s of sides) m.box(iron, s * 1.51, .21, 0, .37, .42, .81)
  m.box(olive, 0, .546, 0, 4.357, .428, .736)
  for (const s of sides) {
    m.box(tin, 0, .766, s * .392, 4.427, .106, .086)
    m.box(tin, s * 2.158, .766, 0, .104, .106, .718)
    for (const x of [-1.83, -.71, .49, 1.771]) m.panel(iron, x, .56, s * .372, .123, .387)
    m.panel(tin, 0, .399, s * .376, 4.346, .047)
    for (const u of [-1.81, -.68, .456, 1.721]) {
      m.tri('#916339', [u - .071, .724, .382 * s], [u + .105, .73, .382 * s], [u, .44 + .134 * r(), .383 * s])
    }
  }
  m.box('#284546', 0, .778, 0, 4.2, .023, .717)
  m.disc('#738d79', .764, .794, .06, .913, .115, 7, .15)
  const x = -1.855
  m.post(iron, x, .873, 0, .179, .257, .129, 6)
  m.post(canvas, x, .893, 0, .188, .083, .177, 6)
  m.box(iron, x + .804, .886, 0, .255, .113, .141)
  m.beam(canvas, [x, .974, 0], [x + .878, .86 + r() * .067, .052], .078)
  m.beam(iron, [x - .04, .94, 0], [x - .36, .857, 0], .111)
  // One wet field towel caught over the rolled lip.
  const u = .3 + r()
  m.quad(canvas, [u, .83, .314], [u + .65, .83, .314], [u + .623, .83, .442], [u, .83, .442])
  m.quad(canvas, [u + .13, .409, .419], [u + .678, .366, .436], [u + .623, .83, .442], [u, .83, .442])
}

function chests(m: Cut, r: Rand) {
  for (const x of [-1.22, 0, 1.22]) {
    m.box(x ? ice : olive, x, .395, 0, 1.185, .79, 1.155)
    m.box(chalk, x, .8, 0, 1.205, .161, 1.193)
    for (const t of sides) {
      m.panel(tar, x, .784, t * .61, .186, .26)
      m.panel(iron, x + t * .433, .543, .58, .089, .321)
      m.panel(iron, x + t * .433, .543, -.58, .089, .321)
    }
  }
  // Long gun cases with brass catches. Canvas peeled back off one end.
  for (const i of [0, 1]) m.at([-.835, .984 + i * .202, 0], (r() - .5) * .184, () => {
    m.box(tar, 0, 0, 0, 1.883, .217, 1.026)
    for (const s of sides) {
      m.panel(tin, 0, 0, s * .52, 1.868, .025)
      for (const t of sides) m.panel(canvas, t * .768, 0, s * .53, .109, .149)
      m.panel(iron, 0, 0, s * .542, .481, .093)
    }
  })
  m.box(olive, .927, 1.035, 0, 1.546, .331, 1.092)
  for (const t of sides) {
    const p = (i: number, j: number): V => {
      const x = -.529 + i * .455, wr = i % 2
      if (!j) return [x, 1.311 + wr * .036, 0]
      if (j === 1) return [x + .053, 1.296 - wr * .044, t * .589]
      return [x + .117, .437 + wr * .13 + (5 - i) * .105, t * (.639 + wr * .056)]
    }
    for (let i = 0; i < 5; i++) {
      m.quad(canvas, p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0))
      m.tri(i % 2 ? '#a79254' : canvas, p(i, 1), p(i, 2), p(i + 1, 2))
      m.tri(i % 2 ? canvas : '#86723f', p(i, 1), p(i + 1, 2), p(i + 1, 1))
    }
    tape(m, tar, [1.334, .499, t * .679], [1.314, 1.287, t * .592], .085)
  }
}

// Two coupled spares. Big chevron shoulders, the jack lashed on in its carry position.
function spares(m: Cut, r: Rand) {
  m.at([0, .864, 0], (r() - .5) * .17, () => {
    m.lathe((_, j) => j === 2 ? iron : tar, [[-.932, .716, .716], [-.793, .862, .862], [-.057, .862, .862], [0, .79, .79], [.08, .862, .862], [.798, .862, .862], [.932, .716, .716]], 12)
    for (const s of sides) {
      m.disc(olive, 0, s * .939, 0, .531, .531, 10)
      m.disc(canvas, 0, s * .946, 0, .351, .351, 8)
      m.disc(tar, 0, s * .96, 0, .175, .175, 6)
      for (let i = 0; i < 12; i++) {
        const p = (k: number, y: number): V => [.864 * Math.sin(k * PI / 6), s * y, .864 * Math.cos(k * PI / 6)]
        m.quad(iron, p(i, .107), p(i + .257, .107), p(i + .81, .806), p(i + .5, .806))
      }
    }
  }, 1, 0, PI / 2)
  m.beam(clay, [-.946, .556, .671], [-.751, 1.59, .695], .093)
  m.box(clay, -.843, .664, .599, .272, .149, .476)
  m.box(canvas, -.818, 1.295, .649, .316, .175, .325)
}

function mound(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  const soil = ['#703d28', clay, '#cb864d']
  crag(m, r, [[0, 1.15, 1.15], [.669, 1.08, .96], [1.212, .719, .751]], 9, soil, clay)
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + r() * .52, x = Math.sin(a), z = Math.cos(a)
    crag(m, r, [[0, .463, .464, x * .682, z * .671], [.872, .328, .336, x * .654, z * .62], [i === 1 ? 1.745 : 1.14 + r() * .553, .124, .161, x * .56, z * .53]], 4, soil, canvas)
  }
}

function blind(m: Cut, r: Rand) {
  const leg = (s: number, t: number, h: number): V => [s * (1.994 - h * .152), h, t * (1.762 - h * .144)]
  for (const s of sides) for (const t of sides) {
    m.surface = held
    m.box(iron, 1.98 * s, .2, 1.74 * t, .384, .4, .384)
    spar(m, olive, leg(s, t, .369), leg(s, t, 4.82), .312)
    m.surface = held
    m.beam('#877343', leg(s, t, .42), leg(-t, s, 2.985), .156)
    m.surface = tile.wicket
    m.beam(sky, leg(s, t, 3), leg(-t, s, 4.658), .153)
    m.box(black, s * 1.193, 5.797, t * .983, .193, 2.44, .193)
  }
  m.box(sky, 0, 4.799, 0, 3.048, .286, 2.612)
  for (const s of sides) {
    m.box(edge, 0, 5.466, s * 1.09, 2.643, 1.171, .142)
    m.box(black, 0, 6.051, s * 1.091, 2.922, .139, .244)
    m.box(sky, s * 1.255, 5.463, 0, .157, 1.153, 2.1)
    m.box(black, 0, 6.932, s * .986, 3.131, .172, .171)
    m.at([0, 7.283, s * .782], 0, () => m.box(edge, 0, 0, 0, 3.768, .206, 1.831), 1, 0, s * .401)
    m.tri(sky, [s * 1.28, 6.91, -1.131], [s * 1.28, 6.91, 1.131], [s * 1.28, 7.598, 0])
    // A ladder at the back.
    m.surface = held
    m.box(iron, s * .44, .188, -2.64, .239, .376, .249)
    spar(m, canvas, [s * .44, .332, -2.596], [s * .44, 5.837, -1.109], .104)
  }
  for (let k = 1; k < 13; k++) {
    const y = k * .365
    m.surface = y > 3 ? tile.wicket : held
    m.box(y > 3 ? edge : canvas, 0, y, -2.683 + y * .27, .957, .085, .11)
  }
  m.surface = tile.wicket
  const x = -.96 + r() * .568
  m.quad(sky, [x, 6.914, 1.09], [x + .93, 6.914, 1.09], [x + .504, 6.492, 1.303], [x - .201, 5.842, 1.394])
  m.tri(edge, [x, 6.84, 1.1], [x - .18, 5.85, 1.394], [x + .23, 5.593, 1.283])
  m.box(black, 0, 6.949, 1.518, 3.719, .254, .153)
}

export const safari: SetOfCuts = {
  long: trough, block: chests, round: spares, wild: mound, mark: blind,
  lamp(m, r) {
    hang(m, r, olive, () => {
      for (const s of sides) {
        tape(m, canvas, [0, 0, 0], [s * .14, -.439, 0], .06)
        m.box(tar, s * .14, -.478, 0, .21, .236, .194)
        m.post(olive, s * .173, -.87, 0, .203, .667, .115, 6)
        m.box(canvas, s * .164, -1.144, 0, .361, .108, .363)
      }
      m.box(iron, 0, -.707, 0, .232, .191, .136)
    })
  },
}
