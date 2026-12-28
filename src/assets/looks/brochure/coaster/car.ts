// Two benches in one little speedboat. The rolled edge of the cockpit is also the sill of the bonnet.
import { Cut, ink, instance, paper, type Press, type V } from '../ink.ts'
import type { CoasterHand, CoasterInks } from './seam.ts'

const tyre = '#192d3b', cushion = '#274c5b', chrome = '#bde6eb'
const rows = [-0.04, -1.44]
export const seats: V[] = rows.flatMap(z => [-0.68, 0.68].map((x): V => [x, 0.53, z]))
export const nose: V = [0, 1.53, 0.18]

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

function bench(m: Cut, z: number, trim: string, barred: boolean) {
  const back = z - 0.24
  m.quad(cushion, [-1.25, 0.69, back], [1.25, 0.69, back], [1.21, 1.83, back - 0.16], [-1.21, 1.83, back - 0.16])
  m.quad(ink, [-1.25, 0.69, back - 0.2], [1.25, 0.69, back - 0.2], [1.21, 1.83, back - 0.36], [-1.21, 1.83, back - 0.36])
  for (const side of [-1, 1]) {
    const a = side * 0.065, b = side * 1.22
    m.quad(trim, [a, 1.83, back - 0.16], [b, 1.83, back - 0.16], [b, 1.83, back - 0.36], [a, 1.83, back - 0.36])
    m.quad(cushion, [a, 0.98, back - 0.06], [b, 0.98, back - 0.06], [b, 0.98, z + 0.26], [a, 0.98, z + 0.26])
  }
  if (!barred) return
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

export const car: CoasterHand['car'] = (press, front, ink) => cut(press, front ? 'front' : 'behind', ink)
/** The front car as he sees it who sits in it (R405): the same boat, its bow drawn down out of his sight of the rails, and nothing on it. */
export const seat: CoasterHand['seat'] = (press, ink, barless = false) => cut(press, 'seat', ink, barless)

function cut(press: Press, as: 'front' | 'behind' | 'seat', { train, rails }: CoasterInks, barless = false) {
  const front = as === 'front', m = new Cut(press)
  const flash = train === paper ? ink : paper
  const star = rails === paper ? ink : paper
  // Each gunwale follows the half-width, coach line and top edge at six points along the car.
  const bow = as === 'seat' ? [
    [1.27, 1.49, 0.8, 1.26], [1.92, 1.34, 0.6, 0.9], [2.28, 1.0, 0.36, 0.64], [2.4, 0.56, 0.3, 0.56],
  ] as const : front ? [
    [1.27, 1.49, 0.91, 1.62], [1.92, 1.36, 0.94, 1.56], [2.28, 1.01, 0.98, 1.46], [2.4, 0.56, 1.02, 1.39],
  ] as const : [
    [1.62, 1.49, 0.91, 1.62], [2.1, 1.45, 0.94, 1.62], [2.32, 1.32, 0.98, 1.62], [2.4, 1.08, 1.02, 1.62],
  ] as const
  const edge = [[-2.4, 1.16, 1.06, 1.81], [-2.04, 1.49, 1.06, 1.81], ...bow] as const
  function outline(at: (x: number, z: number, line: number, top: number) => V, n: number = edge.length) {
    const side = edge.slice(0, n).map(([z, x, line, top]) => at(x, z, line, top))
    return [...side, ...side.slice().reverse().map(([x, y, z]): V => [-x, y, z])]
  }
  const pan = outline((x, z, h) => [x * 0.9, Math.min(0.43, h - 0.08), z * 0.89])
  const chine = outline((x, z, h) => [x, Math.min(0.7, h - 0.04), z * 0.985])
  const line = outline((x, z, h) => [x, h, z])
  const lip = outline((x, z, h) => [x, h + 0.22, z])
  const top = outline((x, z, _, h) => [x - 0.08, h, z])
  lid(m, pan, ink)
  join(m, pan, chine, rails)
  join(m, chine, line, train)
  join(m, line, lip, flash)
  join(m, lip, top, train)
  const rim = outline((x, z, _, h) => [x - 0.08, h, z], 3)
  const inside = outline((x, z, _, h) => [x - 0.3, h, z > 0 ? 0.99 : z * 0.91], 3)
  const floor = inside.map(([x, , z]): V => [x, 0.53, z])
  join(m, rim, inside, rails)
  join(m, inside, floor, ink)
  lid(m, floor, tyre)
  lid(m, top.slice(2, -2), train)
  rows.forEach((z, k) => bench(m, z, rails, !(barless && k === 0)))
  for (const s of [-1, 1]) {
    for (const z of [-1.49, 1.49]) wheel(m, s, z, chrome)
    // Swept tips on the coach line, like the fins of a '59 convertible.
    m.tri(rails, [s * 1.5, 1.28, -2.04], [s * 1.47, 1.66, -2.04], [s * 1.5, 1.18, 0.38])
  }
  if (front) {
    // A rising lip catches the jaw even on heads whose plumes reach far behind the skull.
    // When the train goes out bare the same socket carries the star from the marquee.
    m.at([0, 1.96, 1.76], 0, () => {
      m.lathe(rails, [[-0.7, 1.04, 0.61, 0, -0.16], [0, 0.93, 0.63]], 8)
      for (const s of [-1, 1]) {
        m.tri(star, [-0.23, 0.02, 0], [0.23, 0.02, 0], [0, 0.02, s * 0.51])
        m.tri(star, [0, 0.03, -0.15], [0, 0.03, 0.15], [s * 0.78, 0.03, 0])
      }
    }, 1, 0, -0.23)
    for (const s of [-1, 1]) {
      m.at([s * 0.89, 1.30, 2.329], s * 0.26, () => {
        m.panel(ink, 0, 0, 0, 0.43, 0.31)
        m.panel(paper, 0, 0, 0.02, 0.33, 0.21)
      })
    }
  } else if (as === 'seat') {
    // The star of the marquee, let into the bonnet.
    m.at([0, 1.1, 1.62], 0, () => { for (const s of [-1, 1]) { m.tri(star, [-0.16, 0.02, 0], [0.16, 0.02, 0], [0, 0.02, s * 0.42]); m.tri(star, [0, 0.03, -0.12], [0, 0.03, 0.12], [s * 0.62, 0.03, 0]) } }, 1, 0, 0.52)
  } else {
    for (const s of [-1, 1]) {
      m.quad(rails, [s * 0.58, 1.64, 1.61], [s * 1.20, 1.64, 1.61], [0, 1.64, 2.31], [0, 1.64, 1.99])
      m.tri(flash, [0, 1.66, 2.29], [0, 1.66, 2.12], [s * 1.09, 1.66, 1.65])
    }
  }
  return instance(m.finish())
}
