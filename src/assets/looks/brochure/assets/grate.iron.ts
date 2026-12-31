import { Cut, define, instance, tile, type V } from '../kit.ts'
import { ACROSS, ALONG, BARS, IRON, RUST } from '../caveIn.ts'

// The iron of a grate over a keepers' tunnel: bars across it on two beams along it. 0 as it was laid; 1 and 2 what something heavy has made of it, treading on it again and again: it sags, and hangs askew in its frame.
// `on`: it gives way; seconds since then.
const SAG = [0, 0.13, 0.32] as const
export default define('grate.iron', (press, variant) => {
  const m = new Cut(press), deep = SAG[Math.min(2, Math.max(0, variant))]!
  m.surface = tile.enamel
  const low = (u: number, v: number): number => -deep * (1 - (u / ACROSS) ** 2) ** 0.7 * (1 - (v / ALONG) ** 2) - (deep > 0.2 ? 0.06 * (1 + u / ACROSS) : 0)
  BARS.forEach((v, k) => {
    // A bar of a bad one has come out at one end.
    const out = deep > 0.2 && k === 9 ? -0.34 : 0, at = (u: number): V => [u, low(u, v) + (u > 0 ? out * (u / ACROSS) : 0), v], ink = deep > 0 && k % 4 === 1 ? RUST : IRON
    if (deep === 0) m.beam(ink, at(-ACROSS), at(ACROSS), 0.05)
    else for (const [a, b] of [[-ACROSS, -0.4], [-0.4, 0.4], [0.4, ACROSS]] as const) m.beam(ink, at(a), at(b), 0.05)
  })
  for (const u of [-ACROSS / 2, ACROSS / 2]) for (let k = 0; k < (deep === 0 ? 1 : 4); k++) {
    const n = deep === 0 ? 1 : 4, v = (i: number): number => -ALONG + (2 * ALONG * i) / n
    m.beam(IRON, [u, low(u, v(k)) - 0.05, v(k)], [u, low(u, v(k + 1)) - 0.05, v(k + 1)], 0.06)
  }
  const iron = m.finish(false), root = new Cut(press).finish()
  root.add(iron)
  return instance(root, { idle: 1, on: 1e9 }, (clip, t) => {
    const k = clip === 'on' ? Math.min(1, 0.25 + t / 4) : 0
    iron.position.set(0, -0.05 * k * Math.abs(Math.sin(t * 23)) - 0.1 * k * k, 0)
    iron.rotation.set(0.012 * k * Math.sin(t * 31), 0, 0.02 * k * Math.sin(t * 19))
  })
})
