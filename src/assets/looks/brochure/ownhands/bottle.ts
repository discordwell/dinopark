import { Cut, tau, tile, type V } from '../ink.ts'

const GLASS = { milk: '#efe6cf', shade: '#d6cbb0', bare: '#74857d', dim: '#5d6d67', ring: '#b98a3a', teat: '#a84928', tip: '#c4653f', paper: '#477d77' } as const

/**
 * R433: a feeding bottle of the hatchery's hall (../halls/a-hatchery.ts has it on its shelf), as large as it is in a hand: its foot at y 0, 0.3 m to the end of the teat. `parts`: how many of its six parts, from the neck
 * down, have milk in them.
 */
export const BOTTLE = { high: 0.3, body: 0.19, wide: 0.058, parts: 6, /** Where a hand has it. */ grip: 0.1 } as const
export function cutBottle(m: Cut, parts: number): void {
  const was = m.surface, { body, wide } = BOTTLE, n = 9
  m.surface = tile.enamel
  const ring = (r: number, y: number, i: number): V => [Math.sin((tau * i) / n) * r, y, Math.cos((tau * i) / n) * r]
  const band = (a: readonly [number, number], b: readonly [number, number], colour: (i: number) => string): void => {
    for (let i = 0; i < n; i++) m.quad(colour(i), ring(a[0], a[1], i), ring(a[0], a[1], i + 1), ring(b[0], b[1], i + 1), ring(b[0], b[1], i))
  }
  for (let i = 0; i < n; i++) m.tri(GLASS.dim, [0, 0.002, 0], ring(wide * 0.86, 0, i + 1), ring(wide * 0.86, 0, i))
  band([wide * 0.86, 0], [wide, 0.012], () => GLASS.dim)
  for (let k = 0; k < BOTTLE.parts; k++) {
    const milk = k >= BOTTLE.parts - parts, at = (j: number): number => 0.012 + ((body - 0.012) * j) / BOTTLE.parts
    band([wide, at(k)], [wide, at(k + 1)], (i) => (milk ? (i % 3 ? GLASS.milk : GLASS.shade) : i % 3 ? GLASS.bare : GLASS.dim))
  }
  band([wide, body], [0.034, body + 0.03], (i) => (parts > 0 ? (i % 3 ? GLASS.milk : GLASS.shade) : GLASS.bare))
  band([0.041, body + 0.028], [0.041, body + 0.048], () => GLASS.ring)
  band([0.041, body + 0.048], [0.026, body + 0.054], () => GLASS.ring)
  m.surface = tile.enamelRed
  band([0.026, body + 0.052], [0.02, body + 0.076], () => GLASS.teat)
  band([0.02, body + 0.076], [0.011, body + 0.092], () => GLASS.teat)
  band([0.011, body + 0.092], [0.0125, body + 0.104], () => GLASS.tip)
  for (let i = 0; i < n; i++) m.tri(GLASS.tip, [0, BOTTLE.high, 0], ring(0.0125, body + 0.104, i), ring(0.0125, body + 0.104, i + 1))
  m.surface = tile.enamel
  m.panel(GLASS.paper, 0, body * 0.55, wide + 0.0015, 0.05, 0.044)
  m.surface = was
}
