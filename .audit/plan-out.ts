// What is said after an escape in which everybody was sent out, of a hunter and of a quiet one; and the next one at its fence, near. With `&escape=hunter`.
import type { See } from './see.ts'

const W = 30
export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(10.5)
  for (let i = 0; i < 40 && !(await h.js((run) => run.run().escape !== null)); i++) await h.step(1)
  h.log('out', await h.js((run) => JSON.stringify(run.run().escape?.case)))
  await h.page.evaluate(() => (window as any).__run.answer())
  for (let i = 0; i < 5; i++) { await h.step(1); const s = await h.says('.dp-advisor .say'); h.log('says', s) }
  await h.shot('said')
  const next = await h.js((run) => { const r = run.run(), p = r.park.pens.find((x: any) => x.id === r.lastOut); return { corner: p.corner, name: p.name } })
  const at = await h.js((run, c) => run.screenAt(c), next.corner + 1 + W)
  if (at) await h.click([at.x, at.y])
  await h.step(1)
  h.log('card of', next.name, await h.says('.run-animal'))
}
