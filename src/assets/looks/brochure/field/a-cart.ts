import { arc, type Cut, PI, ring, type V } from '../ink.ts'
import { ash, brass, chalk, dark, iron, join, oak, oval, rail, sides, tar, zinc } from './a-common.ts'

const paint = '#357772', vermilion = '#de542d'

/** Both wheels use the same pattern. The iron tyre joins two bevels on the felloe. */
export function wheel(m: Cut) {
  const rim = (x: number, r: number) => ring(16, (s, c) => [x, r * c, r * s])
  const a = rim(-.063, .724), b = rim(.063, .724), inside = rim(0, .615)
  join(m, '#963925', inside, a, true)
  // A polished patch on the tyre rises and falls even seen end on.
  join(m, i => i === 3 ? zinc : iron, a, b, true)
  join(m, vermilion, b, inside, true)
  for (let i = 0; i < 8; i++) {
    const [s, c] = arc(i, 8)
    const spoke = (r: number, w: number): V[] => [
      [-.024, c * r + s * w, s * r - c * w], [.036, c * r, s * r], [-.024, c * r - s * w, s * r + c * w],
    ]
    join(m, j => j ? '#f37838' : vermilion, spoke(.094, .055), spoke(.678, .032))
  }
  m.at([0, 0, 0], 0, () => m.post(brass, 0, 0, 0, .146, .242, .116, 6), 1, -PI / 2)
  m.box(dark, .135, 0, 0, .063, .105, .105)
}

/** What has slid down the boards and caught in the tail gate. */
function hay(m: Cut) {
  const row = (z: number, y: number): V[] => [-.618, -.418, -.148, .157, .477, .618].map((x, i) =>
    [x, y + .083 * Math.sin(12 * x + z * 9) - .146 * Math.abs(x), z + .069 * Math.sin(i * 5 + y * 17)])
  const a = row(-.415, .17), b = row(.163, .421), c = row(.71, .674), d = row(1.05, .473)
  for (const p of a) p[1] = .182
  for (const p of d) p[2] = 1.046
  const straw = ['#d69b42', '#f2c064', '#e1ae49', '#ffdc82']
  for (const [i, [lo, hi]] of ([[a, b], [b, c], [c, d]] as const).entries())
    join(m, j => straw[(i + j) % 4]!, lo, hi)
  for (const k of [0, 5]) {
    const p: V = [a[k]![0], .187, 1.046]
    m.tri('#b5752a', a[k]!, b[k]!, p)
    m.quad('#ca8836', b[k]!, c[k]!, d[k]!, p)
  }
  for (let i = 0; i < 24; i++) {
    const x = -.539 + .045 * i, z = i % 3 ? .6 : .208, y = i % 3 ? .433 : .275
    const bend = Math.sin(i * 7)
    m.tri(i % 2 ? '#ffec9b' : '#c48632', [x, y, z], [x + .071, y, z + .096 * bend],
      [x * .74 + .311 * bend, y + .287 + .082 * Math.sin(i * 4), z - .335 + .238 * Math.cos(i)])
  }
  // One poppy came in with the hay.
  m.quad('#657344', [-.306, .684, .582], [-.318, .684, .58], [-.225, .49, .784], [-.201, .49, .78])
  m.at([-.308, .684, .582], 0, () => {
    oval(m, '#f34022', 0, 0, 0, .085, .069)
    oval(m, dark, .01, -.009, .003, .031)
  }, 1, 0, -.87)
}

function shaft(m: Cut, s: number) {
  const section = (z: number, r: number): V[] => {
    const x = s * (.494 - .034 * z)
    return [[x - r, .06 - r, z], [x + r, .06 - r, z], [x + r, .06 + r, z], [x - r, .06 + r, z]]
  }
  const base = section(.971, .074), band = section(-2.126, .063), grip = section(-2.229, .068), tip = section(-2.58, .056)
  join(m, ash, base, band, true)
  join(m, brass, band, grip, true)
  join(m, tar, grip, tip, true)
  for (const end of [base, tip]) m.quad(oak, end[0]!, end[1]!, end[2]!, end[3]!)
}

export function cart(m: Cut) {
  m.at([-.86, .72, -.3], PI, () => wheel(m))
  rail(m, tar, [-.793, .72, -.3], [.793, .72, -.3], .162, .163)
  // Pitch the whole bed about the axle until the tail rests in the grass.
  m.at([0, .72, -.3], 0, () => {
    m.box(oak, 0, .159, .141, 1.309, .091, 1.981)
    m.box(paint, 0, .354, 1.074, 1.367, .321, .091)
    rail(m, ash, [-.659, .257, -.804], [.659, .257, -.804], .156, .127)
    for (const s of sides) {
      const x = s * .663
      shaft(m, s)
      for (const z of [-.757, 1.028]) m.box(oak, x, .387, z, .103, .626, .124)
      m.at([x, 0, 0], PI / 2, () => {
        for (const y of [.308, .595]) rail(m, paint, [-1.026, y, 0], [.75, y, 0], .158, .069)
      })
      m.panel(iron, s * .496, .353, 1.123, .105, .319)
      for (const y of [.237, .445]) m.panel(zinc, s * .496, y, 1.127, .046, .048)
      m.tri(chalk, [x - .036, .677, -.729], [x + .035, .677, -.735], [x, .677, .673])
    }
    hay(m)
  }, 1, 0, .821)
}
