// Two benches in one little speedboat. The rolled edge of the cockpit is also the sill of the bonnet.
import { Cut, ink, instance, paper, type V } from '../ink.ts'
import type { CoasterHand } from './seam.ts'

const tyre = '#192d3b', cushion = '#274c5b', chrome = '#bde6eb'
const rows = [0.49, -1.30]
export const seats: V[] = rows.flatMap(z => [-0.65, 0.65].map((x): V => [x, 0.61, z]))
export const nose: V = [0, 1.14, 1.00]

function wheel(m: Cut, side: number, z: number, trim: string) {
  const hex = (i: number, x: number, r: number): V => {
    const a = Math.PI * i / 3
    return [side * x, 0.35 + r * Math.cos(a), z + r * Math.sin(a)]
  }
  for (let i = 0; i < 6; i++)
    m.quad(tyre, hex(i, 1.24, 0.35), hex(i + 1, 1.24, 0.35), hex(i + 1, 1.49, 0.35), hex(i, 1.49, 0.35))
  for (const [x, r, color] of [[1.49, 0.35, tyre], [1.5, 0.17, trim]] as const)
    for (let i = 1; i < 5; i++) m.tri(color, hex(0, x, r), hex(i, x, r), hex(i + 1, x, r))
}

function bench(m: Cut, z: number, trim: string) {
  const back = z - 0.38
  m.quad(cushion, [-1.25, 0.69, back], [1.25, 0.69, back], [1.21, 1.83, back - 0.16], [-1.21, 1.83, back - 0.16])
  m.quad(ink, [-1.25, 0.69, back - 0.2], [1.25, 0.69, back - 0.2], [1.21, 1.83, back - 0.36], [-1.21, 1.83, back - 0.36])
  m.quad(trim, [-1.21, 1.83, back - 0.16], [1.21, 1.83, back - 0.16], [1.21, 1.83, back - 0.36], [-1.21, 1.83, back - 0.36])
  m.quad(cushion, [-1.25, 0.98, back - 0.06], [1.25, 0.98, back - 0.06], [1.25, 0.98, z + 0.26], [-1.25, 0.98, z + 0.26])
  // The safety bar clips straight into the two sides.
  const bar = (x: number, h: number, d: number): V => [x, 1.57 + h, z + 0.34 + d]
  for (const [a, b, c, d, color] of [[-0.08, -0.08, 0.08, 0, chrome], [0.08, 0, -0.08, 0.08, paper], [-0.08, 0.08, -0.08, -0.08, ink]] as const)
    m.quad(color, bar(-1.41, a, b), bar(1.41, a, b), bar(1.41, c, d), bar(-1.41, c, d))
}

function join(m: Cut, a: V[], b: V[], color: string) {
  a.forEach((p, i) => {
    const j = (i + 1) % a.length
    m.quad(color, p, a[j]!, b[j]!, b[i]!)
  })
}

function lid(m: Cut, ring: V[], color: string) {
  for (let i = 2; i < ring.length; i++) m.tri(color, ring[0]!, ring[i - 1]!, ring[i]!)
}

export const car: CoasterHand['car'] = (press, front, { train, rails }) => {
  const m = new Cut(press)
  const flash = train === paper ? ink : paper
  // Stations along each gunwale: fore and aft, beam, height of the coach line and sheer.
  const edge = [
    [-2.4, 1.08, 1.08, 1.69], [-2.04, 1.5, 1.08, 1.69],
    [1.27, 1.5, 0.9, 1.51], [1.92, 1.36, 0.93, front ? 1.55 : 1.4],
    [2.28, 1.01, 0.96, front ? 1.45 : 1.29], [2.4, 0.56, 0.98, front ? 1.31 : 1.22],
  ] as const
  function outline(at: (x: number, z: number, line: number, top: number) => V, n = edge.length as number) {
    const side = edge.slice(0, n).map(([z, x, line, top]) => at(x, z, line, top))
    return [...side, ...side.slice().reverse().map(([x, y, z]): V => [-x, y, z])]
  }
  const pan = outline((x, z) => [x * 0.91, 0.46, z * 0.96])
  const chine = outline((x, z) => [x, 0.69, z])
  const line = outline((x, z, h) => [x, h, z])
  const lip = outline((x, z, h) => [x, h + 0.16, z])
  const top = outline((x, z, _, h) => [x - 0.06, h, z])
  lid(m, pan, ink)
  join(m, pan, chine, rails)
  join(m, chine, line, train)
  join(m, line, lip, flash)
  join(m, lip, top, train)
  const rim = outline((x, z, _, h) => [x - 0.06, h, z], 3)
  const inside = outline((x, z, _, h) => [x - 0.27, h, z * 0.9], 3)
  const floor = inside.map(([x, , z]): V => [x, 0.61, z])
  join(m, rim, inside, rails)
  join(m, inside, floor, ink)
  lid(m, floor, tyre)
  lid(m, top.slice(2, -2), train)
  for (const z of rows) bench(m, z, rails)
  for (const s of [-1, 1]) {
    for (const z of [-1.49, 1.49]) wheel(m, s, z, chrome)
    // Swept tips on the coach line, like the fins of a '59 convertible.
    m.tri(rails, [s * 1.512, 1.23, -2.04], [s * 1.49, 1.56, -2.04], [s * 1.512, 1.10, 0.38])
  }
  if (front) {
    // A low, flared socket: it wears a star when the train goes out without a figurehead.
    m.lathe(rails, [[1.42, 1.04, 0.58, 0, 1.76], [1.65, 0.85, 0.51, 0, 1.76]], 8)
    for (const s of [-1, 1]) {
      m.tri(flash, [-0.23, 1.67, 1.76], [0.23, 1.67, 1.76], [0, 1.67, 1.76 + s * 0.43])
      m.tri(flash, [0, 1.68, 1.61], [0, 1.68, 1.91], [s * 0.75, 1.68, 1.76])
      m.at([s * 0.89, 1.25, 2.335], s * 0.26, () => {
        m.panel(ink, 0, 0, 0, 0.43, 0.31)
        m.panel(paper, 0, 0, 0.02, 0.33, 0.21)
      })
    }
  }
  return instance(m.finish())
}
