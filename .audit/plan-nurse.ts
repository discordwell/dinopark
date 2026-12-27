// The nurse's card (R393) on the page: node .audit/see.ts OUT plan-nurse.ts 'areas=1&seed=5&days=7&player=sensible&breeds=goal'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(2)
  const till = (what: string, most = 500): Promise<number> => h.js((run, a: any) => { const so = new Function('run', `return ${a.what}`); for (let i = 0; i < a.most; i++) { if (run.run().escape) run.answer(); if (so(run)) return i; run.skip(18); run.step(0.02) } return -1 }, { most, what })
  const LIES = 'run.isle().areas.some((a) => a.brood && a.brood.clutches.some((c) => !c.settled))'
  h.log('eggs after', await till(LIES), JSON.stringify(await h.js((run) => ({ day: run.isle().day, clutches: run.isle().bred.clutches, looks: run.isle().bred.looks }))))
  const area = await h.js((run) => run.isle().areas.find((a: any) => a.brood?.clutches.some((c: any) => !c.settled)).id)
  // She offers it after ten clutches: as many as an island of two weeks has had.
  await h.js((run, id: any) => { run.run().isle = { ...run.run().isle, bred: { ...run.run().isle.bred, clutches: 14 } }; run.enter(id); run.step(0.1) }, area)
  await h.step(1.6)
  await h.js(() => { document.querySelector<HTMLElement>('.ar .tabs [data-v="young"]')?.click() })
  await h.step(0.4)
  h.log('list', await h.says('.ar .tools'))
  await h.click('.ar .tools [data-b="nurse"]')
  await h.step(0.6)
  await h.shot('card-every')
  await h.click('.nursecard [data-of="coat"][data-v="slate"]')
  await h.click('.nursecard [data-of="size"][data-v="small"]')
  await h.step(0.6)
  await h.shot('card-told')
  h.log('card', await h.says('.nursecard'), JSON.stringify(await h.js((run) => run.isle().bred.looks)))
  await h.click('.nursecard [data-b="shut"]')
  await h.step(0.4)
  h.log('list', await h.says('.ar .tools'))
  await h.shot('list-quiet')
  await h.js(() => { document.querySelector<HTMLElement>('.ar .tools .brood[data-b="lamp"]')?.click() })
  await h.step(1)
  await h.shot('lamp-quiet')
  h.log('lamp', await h.says('.lampcard'))
  await h.js(() => { document.querySelector<HTMLElement>('.lampcard [data-b="shut"]')?.click() })
  // On till she calls, by what is said.
  const said = await h.js((run) => { const out: string[] = []; for (let i = 0; i < 900 && !out.length; i++) { if (run.run().escape) run.answer(); run.skip(9); run.step(0.05); const t = document.querySelector<HTMLElement>('.ar .say .t')?.innerText ?? ''; if (/have laid/.test(t)) out.push(t) } return { out, day: run.isle().day, young: run.isle().areas.flatMap((a: any) => (a.brood?.young ?? []).map((y: any) => y.name)) } })
  h.log('called', JSON.stringify(said))
  if (said.out.length) { await h.shot('called'); await h.js(() => { document.querySelector<HTMLElement>('.ar .say .t')?.click() }); await h.step(1); await h.shot('lamp-called'); h.log('lamp', await h.says('.lampcard')) }
}
