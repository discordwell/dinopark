import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, iron, type Rand, type SetOfCuts, sides, sky, tape, tar, tin, wheel } from './a-common.ts'

const signal = '#f76b27', leather = '#783d29', blue = '#286679'

// Transfer train. The end gates are down, the trunks slipping towards the open ends.
function train(m: Cut, r: Rand) {
  m.box(iron, 0, .407, 0, 4.54, .114, .64)
  for (const s of sides) {
    const x = 1.13 * s
    m.box(signal, x, .56, 0, 2.15, .31, .72)
    for (const t of sides) {
      wheel(m, x, .436 * t, .347, tin)
      m.panel(chalk, x, .642, .365 * t, 2.13, .083)
      m.box(tar, x - .98, .733, .333 * t, .067, .55, .069)
    }
    m.box(tin, x - .98, .968, 0, .073, .078, .734)
    m.at([x + (s > 0 ? .27 : .138), .715, 0], (r() - .5) * .18, () => {
      m.box(s === 1 ? blue : leather, 0, .139, 0, 1.61, .278, .68)
      for (const z of [-.349, .349]) m.panel(tar, 0, .134, z, .342, .073)
      for (const u of sides) {
        for (const t of sides) m.panel(chalk, u * .54, .141, t * .345, .097, .278)
      }
    })
  }
}

function luggage(m: Cut, r: Rand) {
  const bag = (x: number, y: number, w: number, h: number, d: number, ink: string, turn: number) => {
    m.at([x, y, 0], turn, () => {
      m.box(ink, 0, h / 2, 0, w, h, d)
      for (const s of sides) {
        m.box(ink === leather ? chalk : tar, s * w * .318, h / 2, 0, .094, h + (y ? .018 : 0), d + .024)
        m.panel(tin, s * w * .318, h * .72, d * .5 + .019, .132, .089)
        // Corners worn through to the canvas.
        const u = s * w / 2, z = d / 2 + .006
        m.tri('#c09365', [u, h, z], [u - s * .171, h, z], [u, h - .155, z])
        m.panel(tar, 0, h * .71, s * (d / 2 + .013), .364, .082)
      }
    })
  }
  bag(-1.22, 0, 1.23, .69, 1.18, leather, -.064)
  bag(.085, 0, 1.3, .535, 1.25, blue, .04)
  bag(1.3, 0, 1.055, 1.12, 1.13, leather, -.104)
  bag(-1.147, .69, 1.205, .545, 1.07, blue, r() * .36 - .18)
  // A transfer tag hangs by the handle.
  tape(m, tar, [1.259, .812, .588], [1.346, .661, .635], .032)
  m.quad(signal, [1.282, .64, .629], [1.404, .702, .633], [1.575, .454, .602], [1.395, .382, .611])
  // A sprung lid, the lining and a sleeve trapped in the seam.
  m.box(signal, .109, .735, 0, 1.218, .4, 1.045)
  m.box(chalk, .109, .967, 0, 1.12, .143, .99)
  m.at([.109, .963, -.509], 0, () => {
    m.box(signal, 0, 0, .532, 1.24, .125, 1.074)
    m.panel(tar, 0, -.013, 1.075, .351, .072)
  }, 1, 0, -.19 - r() * .1)
  m.quad(chalk, [-.31, .97, .48], [.3, .97, .48], [.44, .788, .66], [-.26, .76, .63])
  m.quad(chalk, [-.26, .76, .63], [.44, .788, .66], [.27, .395, .684], [-.1, .471, .684])
}

// Four aviation drums lashed on a single skid. The top turn has slipped.
function fuel(m: Cut, r: Rand) {
  m.box(iron, 0, .264, 0, 2.176, .528, 2.166)
  for (const s of sides) for (const t of sides) {
    const x = .515 * s, z = .515 * t, y = 1.613 + r() * .082
    m.lathe((_, i) => i === 1 ? chalk : signal, [[.523, .5, .5, x, z], [.91, .5, .5, x, z], [1.2, .5, .5, x, z], [y, .5, .5, x, z]], 7)
    m.disc(tar, x + .238, y + .006, z, .102, .102, 6)
  }
  for (let k = 0; k < 4; k++) m.at([0, 0, 0], k * PI / 2, () => {
    for (const y of [.661, 1.29]) {
      const drop = k === 0 && y > 1 ? .385 : 0
      tape(m, '#ddaf65', [-.54, y, 1.026], [.54, y - drop, 1.026], .082)
      for (const s of sides) tape(m, '#ddaf65', [.54 * s, y - (s > 0 ? drop : 0), 1.026], [.88 * s, y, .88], .082)
    }
  })
}

// Screw pine on the shore. A dense skirt of dead leaves under the new fans.
function pine(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  crag(m, r, [[0, .94, .93], [.78, 1.124, 1.12], [1.221, .712, .71]], 9, ['#533d2c', '#855432', '#996338'], '#47592c')
  for (let i = 0; i < 14; i++) {
    const [s, c] = arc(i, 14)
    m.tri(i % 3 ? '#976233' : '#b09152', [.64 * s - .21 * c, 1.24, .64 * c + .21 * s], [.64 * s + .21 * c, 1.24, .64 * c - .21 * s], [1.134 * s, .536 + r() * .23, 1.134 * c])
  }
  m.surface = tile.enamel
  for (let i = 0; i < 20; i++) {
    const [s, c] = arc(i * 7, 20), h = 1.46 + r() * .288, out = .39 + r() * .32
    const base: V = [s * .21, 1.11, c * .21], tip: V = [s * 1.13, .53 + r() * .82, c * 1.13]
    const mid: V = [s * out, h, c * out]
    for (const t of sides) {
      const side: V = [s * out + c * .283 * t, h - .163, c * out - s * .283 * t]
      m.tri(t < 0 ? '#386652' : '#75904a', base, side, mid)
      m.tri(i % 6 === 0 ? signal : t < 0 ? '#285444' : '#659450', mid, side, tip)
    }
  }
}

function sock(m: Cut, r: Rand) {
  const x = -1.84
  m.surface = held
  m.box(iron, x, .318, 0, 1.54, .636, 1.52)
  m.post(tin, x, 1.78, 0, .24, 2.46, .156)
  for (const y of [.87, 1.81, 2.75]) m.post(signal, x, y, 0, .255, .42, .226)
  for (const t of sides) {
    m.box(tar, x, .19, t * 1.45, .69, .38, .6)
    m.beam(tin, [x, .33, t * 1.45], [x, 2.58, 0], .072)
  }
  m.surface = tile.wicket
  m.post(sky, x, 4.96, 0, .184, 3.96, .174)
  m.at([x, 6.9, 0], -.29 + .55 * r(), () => {
    const fall = .66 + .53 * r()
    const at = (i: number, j: number): V => {
      const [s, c] = arc(j, 10), t = i / 5, rad = .926 - t * .54
      return [.79 + 3.98 * t + .29 * t * c, -.13 * t - t * t * fall + c * rad, rad * s - .39 * t * t]
    }
    for (let j = 0; j < 10; j++) {
      if (!(j % 2)) m.beam(sky, [0, 0, 0], at(0, j), .064)
      for (let i = 0; i < 5; i++) {
        if (i === 4 && j === 4) continue
        m.quad(i % 2 ? '#45443c' : '#321f1a', at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
      }
      m.beam(black, at(0, j), at(0, j + 1), .073)
    }
    m.tri(edge, at(5, 5), at(4, 5), [4.63, -fall - 1.15, .12])
  })
}

export const landing: SetOfCuts = {
  long: train, block: luggage, round: fuel, wild: pine, mark: sock,
  lamp(m, r) {
    // Oversized luggage tag with a punched eye and a dipped end.
    hang(m, r, signal, () => {
      m.box(iron, 0, -.14, 0, .082, .33, .052)
      m.quad(signal, [-.32, -.49, 0], [.32, -.49, 0], [.16, -.222, 0], [-.16, -.222, 0])
      m.panel(signal, 0, -.91, 0, .64, .85)
      m.panel(chalk, 0, -1.13, .01, .64, .19)
      m.panel(tar, 0, -.363, .01, .132, .113)
    })
  },
}
