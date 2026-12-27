/** R418. The wiper of the fourth jeep goes once, by itself. */
import { type Cut, PI, type V } from '../ink.ts'
import { K } from '../keeper.ts'

const rubber = '#0d1217', metal = '#394852', nickel = '#d8e4dd'

/** From the spindle at the origin, up the pane. The driver's eye is at -Z. */
export function wiper(m: Cut): void {
  // Hex nut on the spindle, its old paint worn away at the corners.
  m.at([0, 0, 0], 0, () => {
    m.lathe((i, j) => j === 0 ? K.iron : i % 3 ? K.steel : nickel,
      [[-.017, .029, .029], [.014, .027, .027], [.023, .019, .019]], 6)
    m.disc(rubber, 0, .024, 0, .012, .012, 6)
  }, 1, 0, -PI / 2)
  m.panel(K.bright, 0, 0, -.025, .015, .004)

  // A pressed channel. The fold leaves a narrow edge of nickel facing him.
  function channel(a: V, b: V, foot: number, tip: number, light: string) {
    function side([x, y, z]: V, width: number, s: number): V {
      return [x + width * (s === 0 ? -.055 : s * .5), y, z + (s === 0 ? -.005 : .003)]
    }
    m.quad(light, side(a, foot, -1), side(b, tip, -1), side(b, tip, 0), side(a, foot, 0))
    m.quad(metal, side(a, foot, 0), side(b, tip, 0), side(b, tip, 1), side(a, foot, 1))
    m.quad(K.soot, side(a, foot, 1), side(b, tip, 1), side(b, tip, -1), side(a, foot, -1))
  }

  // The heavy sprung heel, then the thinner strip across to the swivel.
  const elbow: V = [-.027, .116, -.013], joint: V = [.018, .3, -.016]
  channel([0, 0, -.007], elbow, .034, .022, nickel)
  channel(elbow, joint, .017, .014, K.bright)
  m.box(K.iron, -.026, .112, -.013, .028, .023, .019)
  m.panel(K.bright, -.026, .108, -.023, .024, .006)

  // The rubber lies on the glass. Two bows press the shoe against it.
  m.beam(rubber, [.03, .1, .019], [.006, .5, .019], .021, .012)
  m.beam(K.soot, [.029, .111, .011], [.007, .489, .011], .014, .008)
  for (const s of [-1, 1]) {
    const x = .018 - s * .0093, y = .3 + s * .155
    const seat: V = [.018, .3, -.009], end: V = [x, y, .006]
    if (s > 0) channel(seat, end, .018, .014, nickel)
    else channel(end, seat, .014, .018, K.bright)
    // A folded clip each side of the centre bearing.
    m.panel(K.soot, x, y, -.002, .024, .016)
    for (const t of [-1, 1]) {
      const u = x + t * .012
      m.quad(K.iron, [u, y - .008, -.002], [u, y + .008, -.002], [u, y + .008, .016], [u, y - .008, .016])
    }
    m.panel(K.bright, x, y, -.003, .021, .006)
  }
  m.box(K.iron, .018, .3, -.011, .031, .035, .028)
  m.at([.018, .3, -.026], 0, () => m.disc(K.steel, 0, 0, 0, .011, .011, 6), 1, 0, -PI / 2)
  m.panel(nickel, .018, .304, -.027, .015, .006)
  // Two patches of bare steel where the black has come off the shoe.
  m.tri(K.steel, [-.0005, .483, .006], [.004, .483, .006], [.001, .462, .006])
  m.tri(K.bright, [.022, .136, .006], [.027, .119, .006], [.023, .112, .006])
}
