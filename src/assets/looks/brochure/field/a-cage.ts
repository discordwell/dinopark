import { arc, type Cut, ring, type V } from '../ink.ts'
import { ash, brass, chalk, cord, iron, join, rail, sides, tape, tar, wrap } from './a-common.ts'

const enamel = '#377778', wire = '#dfd4a8'
const floor = 1.185, sill = 1.425, spring = 1.975

export function cage(m: Cut) {
  wrap(m, ash, 0, .449, 0, .168, 1.303, .168)
  wrap(m, tar, 0, .162, 0, .18, .465, .18)
  wrap(m, enamel, 0, 1.005, 0, .195, .179, .195)
  m.lathe((_, i) => i ? brass : enamel, [[1.068, .396, .284], [1.146, .527, .379], [floor, .527, .379]], 12)

  // The two jambs meet the flat face of the door at x ±.2, z .3.
  const bars = ring(12, (s, c, i) => i === 1 || i === 11
    ? [Math.sign(s) * .2, 0, .3] : [s * .477, 0, Math.min(.3, c * .347)])
  const hoop = (y: number, h: number): void => {
    const rim = (at: number): V[] => bars.map(([x, , z]) => [x * 1.018, at, z * 1.018])
    join(m, enamel, rim(y - h / 2), rim(y + h / 2), true)
  }
  hoop(sill, .039)
  hoop(spring, .053)
  for (const [i, [x, , z]] of bars.entries()) {
    // Two strips crossing on each wire keep the crown fine even in profile.
    const [s, c] = arc(i, 12), tint = c < -.01 ? '#969988' : wire
    const section = (y: number, scale: number, out: number, up: number): V[] => {
      const a = x * scale, b = z * scale, r = .017
      return [[a - c * r, y, b + s * r], [a + c * r, y, b - s * r],
        [a - s * out, y - up, b - c * out], [a + s * out, y + up, b + c * out]]
    }
    const rib = (a: V[], b: V[]) => {
      m.quad(tint, a[0]!, a[1]!, b[1]!, b[0]!)
      m.quad(tint, a[2]!, a[3]!, b[3]!, b[2]!)
    }
    let a = section(spring, 1, .017, 0)
    if (i === 0) m.panel(wire, 0, (floor + sill) / 2, .306, .032, sill - floor)
    else rib(section(floor, 1, .017, 0), a)
    for (let j = 1; j <= 4; j++) {
      const [u, v] = arc(j * .93, 16)
      const b = section(spring + .386 * u, v, .017 * v, .017 * u)
      rib(a, b)
      a = b
    }
  }
  rail(m, ash, [-.477, 1.533, 0], [.477, 1.533, 0], .043, .052)
  m.post(enamel, 0, 2.351, 0, .085, .076, .051, 5)
  const loop = (r: number) => ring(8, (s, c) => [s * r, 2.421 + c * r, s * r * .42])
  join(m, brass, loop(.052), loop(.079), true)
}

export function door(m: Cut) {
  // Even the return gust leaves the door ajar.
  m.at([0, 0, 0], 2.23, () => {
    const frame: V[] = [[0, -.268, 0], [-.395, -.268, 0], [-.395, .177, 0],
      [-.325, .238, 0], [-.068, .238, 0], [0, .177, 0], [0, -.268, 0]]
    cord(m, brass, frame, .038)
    for (const x of [-.271, -.134]) wrap(m, chalk, x, -.014, 0, .026, .507, .025)
    for (const s of sides) m.post(iron, 0, -.046 + s * .176, 0, .037, .092, .037, 5)
    m.box(iron, -.403, -.038, 0, .096, .064, .061)
    cord(m, brass, [[-.434, -.038, 0], [-.467, -.106, 0], [-.438, -.147, 0]], .024)
    // A single flight feather caught on the hook.
    m.at([-.447, -.132, 0], .43, () => {
      const root: V = [-.005, -.019, 0], notch: V = [-.035, -.086, 0], tip: V = [-.081, -.193, 0]
      m.quad('#81bdc0', root, [-.069, -.06, .013], [-.09, -.128, .009], tip)
      m.tri(chalk, root, notch, [.018, -.081, .018])
      m.tri(chalk, notch, tip, [.012, -.111, .017])
      tape(m, '#ffefc6', [.008, .012, -.002], tip, .012)
    })
  })
}
