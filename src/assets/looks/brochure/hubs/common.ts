import { arc, type Cut, type V } from '../ink.ts'
import { lit } from '../halls/a-common.ts'
import { K } from '../keeper.ts'

// Strokes in the plane of the wall, from a shackle down to a hairline on glass.
export function line(m: Cut, ink: string, w: number, ...path: V[]) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!, dx = b[0] - a[0], dy = b[1] - a[1]
    const f = .5 * w / (Math.hypot(dx, dy) || 1)
    const edge = ([x, y, z]: V, side: number): V => [x - side * dy * f, y + side * dx * f, z]
    m.quad(ink, edge(a, 1), edge(a, -1), edge(b, -1), edge(b, 1))
  }
}

export function oval(m: Cut, ink: string, x: number, y: number, z: number, w: number, h: number, n = 10) {
  const p = (i: number): V => { const [s, c] = arc(i, n); return [x + w * s, y + h * c, z] }
  for (let i = 2; i < n; i++) m.tri(ink, p(0), p(i), p(i - 1))
}

// A waxed card and the brass eye in it. Pivot at the hole.
export function tag(m: Cut, x: number, y: number, z: number, roll = 0, size = 1) {
  m.at([x, y, z], 0, () => {
    m.panel(K.bone, 0, -.058, 0, .078, .1)
    m.quad(K.bone, [-.039, -.009, 0], [.039, -.009, 0], [.019, .016, 0], [-.019, .016, 0])
    oval(m, K.rust, 0, 0, .002, .008, .008, 6)
    m.panel(K.ochre, 0, -.087, .002, .077, .011)
    m.panel(K.joint, -.008, -.043, .002, .042, .006)
    m.panel(K.joint, -.015, -.056, .002, .028, .005)
  }, size, roll)
}
// A local task light. The enamel shade screens the bulb from across the room.
export function shade(m: Cut, x: number, y: number, z: number, r: number, colour: string) {
  m.box(K.iron, x, y + .16, (z - .69) / 2, .043, .046, z + .69)
  m.box(K.soot, x, y + .16, -.667, .114, .172, .058)
  m.at([x, y, z], 0, () => {
    m.lathe((_, j) => [K.ochre, colour, K.soot][j]!, [[0, r, r], [.023, r, r], [.125, r * .33, r * .33], [.194, .036, .036]], 9, false)
    lit(m, () => m.post(K.glow, 0, .006, 0, .045, .078, .084, 7))
  })
}
// The keeper's idle clip starts again on the minute. Whole turns keep
// the loose hardware in the same place on both sides of that join.
export const phase = (seconds: number) => Math.PI * seconds / 30
