// Good morning on a later day (crewSince): node .audit/see.ts OUT plan-late.ts 'areas=1&seed=5&days=9&player=sensible&morning=Reyes,Dana,Marsh,Abara'. Words only.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const steps = (n: number, s: number): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s })
  await steps(3, 0.4)
  await h.js((run) => { const i = run.run().isle; run.run().isle = { ...i, crew: { ...i.crew, owes: true } } })
  for (let k = 0; k < 60; k++) {
    const day = await h.js((run) => { const was = run.isle().day; for (let i = 0; i < 6 && run.isle().day === was; i++) { if (run.run().escape) run.answer(); run.skip(4) } run.step(0.05); return run.isle().day - was }) as number
    if (day > 0) break
  }
  for (let k = 0; k < 9; k++) {
    h.log('day', await h.js((run) => `${run.isle().day + 1} ${((run.run().tick % 1080) / 70 + 7).toFixed(2)}`), '| says', await h.says('.ar .say') || '-', '| cards', await h.js(() => [...document.querySelectorAll<HTMLElement>('.run-card')].filter((e) => e.getClientRects().length > 0).map((e) => e.innerText.slice(0, 40).replace(/\s+/g, ' ')).join(' / ')) || 'none', '| owes', await h.js((run) => String(run.isle().crew.owes)))
    await steps(6, 0.5)
  }
}
