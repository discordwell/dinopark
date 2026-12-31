import { Cut, define, instance, random, tile } from '../kit.ts'
import { ACROSS, ALONG, SOIL, TOP } from '../caveIn.ts'

// Earth that trickles through an iron grate as it gives way under something heavy, down to the floor at 0: a thread or two of it first, then more of them, and clods. `on`: seconds since it began.
export default define('grate.trickle', (press) => {
  const next = random(5), root = new Cut(press).finish()
  const threads = Array.from({ length: 7 }, (_, n) => ({ x: (next() * 2 - 1) * ACROSS * 0.8, z: (next() * 2 - 1) * ALONG * 0.75, from: n * 0.38 }))
  const parts = Array.from({ length: 66 }, (_, k) => {
    const c = new Cut(press), clod = k % 9 === 8, r = clod ? 0.05 + 0.05 * next() : 0.014 + 0.018 * next(), thread = threads[k % threads.length]!
    c.surface = tile.outcrop
    c.box(SOIL[k % 4]!, 0, 0, 0, r * 2, clod ? r * 1.6 : r * (3 + 5 * next()), r * 2)
    const mesh = c.finish(false)
    root.add(mesh)
    return { mesh, x: thread.x + (next() - 0.5) * 0.16, z: thread.z + (next() - 0.5) * 0.16, from: thread.from + (clod ? 1.2 : 0), at: next(), every: clod ? 1.15 : 0.72 }
  })
  return instance(root, { on: 1e9 }, (_clip, t) => {
    for (const p of parts) { const s = t - p.from - p.at * p.every, f = s < 0 ? -1 : s % p.every, y = TOP - 0.1 - 5.2 * f * f; p.mesh.visible = f >= 0 && y > 0.02; p.mesh.position.set(p.x, p.mesh.visible ? y : 0.1, p.z) }
  })
})
