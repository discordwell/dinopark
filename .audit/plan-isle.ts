// R410 on the island: the six by their crates as it lands, one of theirs on its card after it stands: node .audit/see.ts OUT plan-isle.ts 'areas=1&seed=3'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  h.log('crates', JSON.stringify(await h.js((run) => run.isle().crates.map((c: any) => [c.name, c.species, c.carer]))))
  for (let i = 0; i < 6 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.5) }
  // The landing's crates stand at 2.72 cells from its left edge, 1.12 cells apart from 4.1 on.
  const at = await h.js((run) => { const v = run.view(); return v })
  h.log('view', JSON.stringify(at))
  await h.js((run) => { const o = run.pageOf(0, 0); (window as any).__o = o; for (let i = 0; i < 1; i++) run.step(0.1) })
  await h.js((run) => { run.look({ x: 100 + 2.72 * 24, z: 100 + 6 * 24, half: 60 }); run.step(0.3) })
  h.log('at 0,0', JSON.stringify(await h.js((run) => [run.view(), run.pageOf(2.72 * 24, 6 * 24)])))
  // Wherever the landing's own corner is on the island: the view is stood so that the third crate is in the middle.
  await h.js((run) => { for (let k = 0; k < 6; k++) { const p = run.pageOf(2.72 * 24, 6.3 * 24), v = run.view(), m = (2 * v.half) / innerHeight; const dx = (p.x - innerWidth / 2) * m, dy = (p.y - innerHeight / 2) * m * 2; run.look({ x: v.x + (dx + dy) / Math.SQRT2, z: v.z + (dy - dx) / Math.SQRT2, half: 60 }); run.step(0.05) } run.step(0.3) })
  await h.step(0.6)
  await h.shot('crates')
}
