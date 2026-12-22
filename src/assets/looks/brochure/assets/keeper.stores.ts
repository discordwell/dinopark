import { Cut, define, instance } from '../kit.ts'
import { K, stencil } from '../keeper.ts'

// What came down the week before: crates of darts stacked three high, one broken open on its straw, two gas bottles
// chained to the wall, a drum. Origin on the wall, front +Z.
export default define('keeper.stores', (press) => {
  const m = new Cut(press)
  const wood = ['#8a6a3c', '#7a5c34', '#96754a']
  const crate = (x: number, y: number, z: number, w: number, h: number, d: number, k: number) => {
    m.box(wood[k % 3]!, x, y + h / 2, z, w, h, d)
    for (const s of [-1, 1]) {
      m.box('#5f4626', x + s * (w / 2 - 0.05), y + h / 2, z + d / 2 + 0.012, 0.09, h, 0.024)
      m.box('#5f4626', x, y + h / 2 + s * (h / 2 - 0.045), z + d / 2 + 0.012, w, 0.08, 0.024)
    }
    // A dart, painted on: the one mark a keeper looks for.
    const [u, v, f] = [x, y + h / 2, z + d / 2 + 0.014]
    m.panel('#d8cfae', u - 0.02, v, f, w * 0.42, 0.045)
    m.tri('#d8cfae', [u - w * 0.36, v, f], [u - w * 0.23, v + 0.05, f], [u - w * 0.23, v - 0.05, f])
    m.panel('#ffd23f', u + w * 0.25, v, f, w * 0.12, 0.13)
  }
  crate(-0.55, 0, 0.5, 1.0, 0.56, 0.8, 0)
  crate(-0.6, 0.57, 0.46, 0.92, 0.52, 0.72, 1)
  crate(-0.42, 1.1, 0.44, 0.78, 0.44, 0.62, 2)
  // The open one.
  m.box(wood[1]!, 0.42, 0.22, 0.56, 0.86, 0.44, 0.7)
  m.box('#c5b06a', 0.42, 0.45, 0.56, 0.78, 0.06, 0.62)
  for (let i = 0; i < 5; i++) m.box('#ffd23f', 0.12 + i * 0.15, 0.51, 0.5 + (i % 2) * 0.14, 0.09, 0.07, 0.1)
  m.at([0.95, 0.34, 0.72], 0.3, () => m.box(wood[0]!, 0, 0, 0, 0.05, 0.8, 0.7), 1, 0.42)
  for (const [x, col] of [[0.92, K.green], [0.64, K.steel]] as const) {
    m.post(col, x, 0.8, 0.2, 0.13, 1.6, 0.13, 9)
    m.post(K.bright, x, 1.68, 0.2, 0.06, 0.16)
    m.box(K.ochre, x, 1.3, 0.32, 0.18, 0.12, 0.02)
  }
  m.box(K.iron, 0.78, 1.15, 0.34, 0.66, 0.05, 0.03)
  stencil(m, '3', -0.42, 1.68, 0.02, 0.4, 0.5, 0.1, K.shade)
  return instance(m.finish(false))
})
