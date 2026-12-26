// A gondola's posts over his own trees: where the pointer is and where the post stands.
import type { See } from './see.ts'

const W = 30
export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(9)
  const free: number[] = await h.js((run) => { const p = run.run().park; return [...p.kind.keys()].filter((c: number) => p.kind[c] === 0 && p.terrain[c] === 'open') })
  // A little wood of his own: a block of squares with a free rim.
  const block = free.filter((c) => [0, 1, 2].every((y) => [0, 1, 2].every((x) => free.includes(c + x + y * W))))
  const at = await h.js((run, cs) => cs.map((c: number) => ({ c, p: run.screenAt(c + 1 + 30) })).filter((x: any) => x.p && x.p.x > 330 && x.p.x < 900 && x.p.y > 260 && x.p.y < 620), block)
  h.log('blocks', at.length)
  const c = at[Math.floor(at.length / 2)]?.c
  if (c === undefined) return
  const trees = [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => c + x + y * W)).filter((x) => x !== c + 2 && x !== c + 2 * W)
  h.log('trees', await h.js((run, cells) => cells.map((x: number) => run.act({ type: 'decor', put: [{ kind: 'trees', spot: (Math.floor(x / 30) * 4 + 1) * 120 + (x % 30) * 4 + 1, turn: 'south', look: 1, ink: 3 }], take: [] })), trees))
  await h.click('.fb-pal button:has-text("Rides")')
  await h.click('.fb-pal .dp-tile:has-text("ondola")')
  await h.step(0.5)
  for (const x of [c + 1 + W, c, c + 1]) {
    const p = await h.js((run, cell) => run.screenAt(cell), x)
    await h.hover([p.x, p.y])
    await h.step(0.5)
    h.log('over tree', x, ':', await h.says('.run-hand'))
  }
  const mid = await h.js((run, cell) => run.screenAt(cell), c + 1 + W)
  await h.hover([mid.x, mid.y])
  await h.step(0.6)
  await h.shot('post', { x: Math.max(0, mid.x - 320), y: Math.max(0, mid.y - 200), width: 640, height: 400 })
}
