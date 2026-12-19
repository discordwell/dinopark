import { Cut, define, instance, lettering, paper, tile, type V } from '../kit.ts'
import { readMemorial } from '../memorial.ts'
import { planPrint } from '../sign-spacing.ts'
import { round } from '../signs.ts'

// Reverse the flag's loop on the black enamel. A fine cream line keeps
// the edge visible against a roof. Two columns keep the cap height.
export default define('prop.sign.memorial', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.lit
  const black = '#231d32'
  const names = readMemorial(variant)
  const cols = names.length > 2 ? 2 : 1
  const rows = names.length > 1 ? 2 : 1
  const width = cols === 2 ? 11.4 : Math.min(11.4, 3.4 + Math.max(...names.map(n => n.length)) * 1.02)
  const left = -width / 2
  const height = 3.8
  m.panel(black, 0, 0.45, -0.09, 0.34, 0.9)
  m.panel(paper, 0, 0.45, -0.08, 0.13, 0.9)
  const supports = m.vertexCount
  for (const [i, c] of [black, paper, black].entries()) {
    const w = width - i * 0.28, h = height - i * 0.28
    const r = 0.4 - i * 0.08, z = i * 0.04
    m.panel(c, 0, height / 2, z, w - 2 * r, h)
    for (const s of [-1, 1]) {
      const p = (x: number, y: number): V => [s * (w / 2 - x), height / 2 + y, z]
      m.quad(c, p(r, h / 2), p(0, h / 2 - r), p(0, r - h / 2), p(r, -h / 2))
    }
  }
  const loop = left + 1.53
  round(m, paper, loop, 2.45, 0.1, 0.79, 0.86)
  round(m, black, loop, 2.45, 0.12, 0.35, 0.4)
  for (const s of [-1, 1]) {
    const p = (x: number, y: number): V => [loop + s * x, y, 0.14]
    m.quad(paper, p(0.72, 2.16), p(0.29, 2.27), p(-0.99, 0.88), p(-0.63, 0.55))
  }
  const step = (width - 3.1) / cols
  for (const [i, name] of names.entries()) {
    const x = left + 2.72 + step * (i % cols + 0.5)
    const y = height / 2 + ((rows - 1) / 2 - Math.floor(i / cols)) * 1.53
    lettering(m, name, x, y, 0.12, Math.min(step - 0.18, name.length * 1.05), rows === 2 ? 1.2 : 1.52)
  }
  const sign = m.finish(false)
  if (!press.night) planPrint(sign, width / 2, supports, false, false, height)
  return instance(sign, { idle: 1 })
})
