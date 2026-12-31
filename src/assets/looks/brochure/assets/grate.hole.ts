import { Cut, define, instance, random, tile, type V } from '../kit.ts'
import { ACROSS, ALONG, IRON, RUST, SOD, SOIL, STONE, TOP } from '../caveIn.ts'

// The hole a heavy one has made of an iron grate over a keepers' tunnel: earth and torn sods round its edge, a stone of its frame gone here and there, two bars that hang from it still, roots. The floor of the tunnel is at 0.
export default define('grate.hole', (press) => {
  const m = new Cut(press), next = random(409)
  const side = (t: number): readonly [x: number, z: number, ox: number, oz: number] => {
    const [w, l] = [2 * ACROSS, 2 * ALONG], round = 2 * (w + l), s = ((t % 1) + 1) % 1 * round
    if (s < l) return [ACROSS, -ALONG + s, 1, 0]
    if (s < l + w) return [ACROSS - (s - l), ALONG, 0, 1]
    if (s < 2 * l + w) return [-ACROSS, ALONG - (s - l - w), -1, 0]
    return [-ACROSS + (s - 2 * l - w), -ALONG, 0, -1]
  }
  const n = 26
  m.surface = tile.outcrop
  // The edge: a bank of raw earth over the frame, uneven, that hangs into the opening by a hand's breadth.
  const p = (i: number, out: number, y: number): V => { const [x, z, ox, oz] = side(i / n), j = i % n, r = Math.sin(j * 12.9) * 0.5 + Math.sin(j * 5.3) * 0.5; return [x + ox * (out + 0.07 * r), TOP + y + (y > 0.05 ? 0.07 * r : 0), z + oz * (out + 0.07 * r)] }
  for (let i = 0; i < n; i++) {
    const ink = SOIL[i % 4]!, rows: readonly (readonly [out: number, y: number])[] = [[-0.13, -0.32], [-0.17, 0.04], [0.12, 0.24], [0.42, 0.13], [0.74, 0.015]]
    for (let k = 0; k + 1 < rows.length; k++) { const [a, b, c, d] = [p(i, ...rows[k]!), p(i + 1, ...rows[k]!), p(i + 1, ...rows[k + 1]!), p(i, ...rows[k + 1]!)], what = k === 3 && i % 3 === 0 ? SOD[i % 2]! : ink; m.quad(what, a, b, c, d); m.quad(what, d, c, b, a) }
  }
  for (let k = 0; k < 22; k++) { const [x, z, ox, oz] = side(next()), out = 0.15 + 0.7 * next(), r = 0.05 + 0.09 * next(); m.at([x + ox * out, TOP + 0.12, z + oz * out], next() * 6, () => m.lathe(SOIL[k % 4]!, [[-r, r, r * 0.8], [0.3 * r, r * 0.8, r], [r, 0.02, 0.02]], 5)) }
  m.surface = tile.enamel
  for (const [t, a, up] of [[0.12, 0.5, 0.22], [0.41, -0.7, 0.16], [0.78, 1.9, 0.2]] as const) { const [x, z, ox, oz] = side(t); m.at([x + ox * 0.35, TOP + up, z + oz * 0.35], a, () => m.box(STONE[1], 0, 0, 0, 0.5, 0.14, 0.25), 1, 0.3, 0.25) }
  // Two bars and the end of a beam that did not come down; and roots.
  m.beam(RUST, [-ACROSS, TOP - 0.02, 0.62], [-0.42, TOP - 0.78, 0.86], 0.05)
  m.beam(IRON, [-ACROSS, TOP - 0.02, 0.18], [-0.72, TOP - 0.86, 0.02], 0.05)
  m.beam(IRON, [0.55, TOP - 0.05, -ALONG], [0.47, TOP - 0.62, -ALONG + 0.5], 0.06)
  for (let k = 0; k < 9; k++) { const [x, z, ox, oz] = side(k / 9 + 0.03), long = 0.3 + 0.45 * next(); m.beam(SOIL[2], [x - ox * 0.08, TOP - 0.14, z - oz * 0.08], [x - ox * (0.14 + 0.1 * next()), TOP - 0.14 - long, z - oz * 0.12], 0.02) }
  // And what of its edge lies about below.
  m.surface = tile.outcrop
  for (let k = 0; k < 9; k++) { const [x, z] = side(next()), r = 0.04 + 0.06 * next(); m.at([x * 0.85, 0, z * 0.85], next() * 6, () => m.lathe(SOIL[k % 4]!, [[0, r, r * 0.8], [0.6 * r, r * 0.8, r], [r * 1.2, 0.02, 0.02]], 5)) }
  return instance(m.finish(false))
})
