import { arc, type Cut, type V } from '../ink.ts'
import { black, bone, end, join, oval, rail, scarlet, sides, tape, tar, tin } from './a-common.ts'

function tyre(m: Cut, count: number) {
  const rim = (r: number, z: number) => Array.from({ length: count }, (_, i): V => {
    const [s, c] = arc(i, count)
    return [s * r, c * r, z]
  })
  const a = rim(.363, -.024), b = rim(.338, .028), c = rim(.301, .014)
  join(m, black, a, b, true)
  join(m, '#eee1bf', b, c, true)
  join(m, tin, c, a, true)
  for (let i = 0; i < 8; i++) {
    const [x, y] = arc(i, 8)
    tape(m, tin, [0, 0, 0], [x * .314, y * .314, 0], .031)
  }
}

export function wheel(m: Cut) {
  tyre(m, 16)
  // Amber reflector clipped across a single spoke.
  for (const side of sides) tape(m, '#ff8e20', [.174, .061, side * .009], [.174, -.061, side * .009], .071)
  m.panel(bone, .174, .038, .011, .068, .034)
}

export function bicycle(m: Cut) {
  const paint = '#109e98'
  const rear: V = [-.543, .82, 0], seat: V = [-.25, .253, 0], crank: V = [-.103, .901, 0]
  const head: V = [.315, .256, 0], crown: V = [.377, .459, 0]
  m.at(rear, 0, () => tyre(m, 14), 1, .16)
  for (const [a, b] of [[rear, seat], [rear, crank], [seat, crank], [seat, head], [head, crown], [crown, crank]] as const)
    rail(m, paint, a, b, .058, .062, false)
  for (const s of sides) {
    rail(m, paint, [.377, .443, s * .054], [.52, .828, s * .064], .047, .041, false)
    oval(m, bone, .52, .82, s * .086, .046, .046, 5)
  }
  // Pressed chain guard and pedal.
  tape(m, tar, [-.55, .82, .063], [-.109, .9, .063], .089)
  oval(m, tar, -.103, .901, .067, .112, .112, 6)
  tape(m, tin, [-.103, .901, .072], [-.022, 1.08, .11], .044)
  m.panel(black, -.022, 1.08, .121, .125, .061)

  rail(m, tin, [-.285, .054, 0], seat, .057)
  m.lathe(end, [[0, .14, .089, -.327], [.085, .181, .102, -.286]], 5)
  rail(m, tin, [.26, .047, 0], head, .052)
  m.box(tin, .26, .046, 0, .054, .054, .539)
  for (const s of sides) {
    rail(m, end, [.286, .047, s * .241], [.093, .045, s * .27], .09, .087, false)
    m.at([.093, .045, s * .27], Math.PI / 2, () => m.panel(end, 0, 0, 0, .087, .09))
  }

  // A scarf knotted under the saddle. One end has fallen across the rag.
  m.box(scarlet, -.269, .168, .053, .14, .099, .194)
  m.quad(scarlet, [-.33, .19, .12], [-.211, .18, .12], [-.355, .019, .351], [-.51, .017, .283])
  m.quad(scarlet, [-.51, .017, .283], [-.355, .019, .351], [-.429, .019, .64], [-.596, .017, .563])
  tape(m, '#bf231a', [-.288, .163, .085], [-.637, .064, .197], .124)
  m.at([.029, .01, .547], -.16, () => {
    m.quad(bone, [-.446, 0, .26], [.43, 0, .251], [.389, 0, -.208], [-.505, 0, -.183])
    m.at([0, .006, -.061], -.268, () => {
      m.quad(tar, [-.225, 0, .031], [.152, 0, .037], [.152, 0, -.033], [-.225, 0, -.031])
      for (const s of sides) m.quad(tar, [.093, 0, 0], [.144, 0, .089 * s], [.259, 0, .068 * s], [.171, 0, 0])
    })
    m.quad(tar, [-.19, .005, .18], [.255, .005, .117], [.255, .005, .075], [-.19, .005, .145])
    m.quad(paint, [-.263, .009, .199], [-.089, .009, .18], [-.105, .009, .099], [-.272, .009, .117])
  })
}
