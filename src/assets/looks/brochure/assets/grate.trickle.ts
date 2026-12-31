import { Cut, define, instance, random, tile } from '../kit.ts'
import { ACROSS, ALONG, SOIL, TOP } from '../caveIn.ts'

// Earth that trickles through an iron grate as it gives way under something heavy, down to the floor at 0: a thread or two of it first, then more of them, and clods. `on`: seconds since it began.
export default define('grate.trickle', (press) => {
  const next = random(5), root = new Cut(press).finish()
  // Each a few crumbs that fall together; a thread has two of them, one after the other. And some clods.
  const falls = Array.from({ length: 20 }, (_, k) => {
    const clod = k >= 14, thread = clod ? next() * 7 : k >> 1, c = new Cut(press)
    c.surface = tile.outcrop
    for (let n = 0; n < (clod ? 1 : 6); n++) { const r = clod ? 0.05 + 0.05 * next() : 0.014 + 0.018 * next(); c.box(SOIL[(k + n) % 4]!, clod ? 0 : (next() - 0.5) * 0.16, clod ? 0 : n * 0.12 * next(), clod ? 0 : (next() - 0.5) * 0.16, r * 2, clod ? r * 1.6 : r * (3 + 5 * next()), r * 2) }
    const mesh = c.finish(false)
    root.add(mesh)
    return { mesh, x: (((thread * 0.618) % 1) * 2 - 1) * ACROSS * 0.8, z: (((thread * 0.414 + 0.2) % 1) * 2 - 1) * ALONG * 0.75, from: Math.floor(thread) * 0.38 + (clod ? 1.2 : 0), at: clod ? next() : (k % 2) / 2, every: clod ? 1.15 : 0.72 }
  })
  return instance(root, { on: 1e9 }, (_clip, t) => {
    for (const p of falls) { const s = t - p.from - p.at * p.every, f = s < 0 ? -1 : s % p.every, y = TOP - 0.1 - 5.2 * f * f; p.mesh.visible = f >= 0 && y > 0.02; p.mesh.position.set(p.x, p.mesh.visible ? y : 0.1, p.z) }
  })
})
