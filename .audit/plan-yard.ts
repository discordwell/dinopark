// The morning at the yard (R410), the trial: node .audit/see.ts OUT plan-yard.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  const met = await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2); const r = run.run(); return { day: r.park.day + 1, hour: (r.tick % 1080) / 70 + 7, carers: r.carers, pens: r.park.pens.map((p: any) => `${p.name} ${p.species}`), stage: r.stage } })
  h.log('morning', JSON.stringify(met))
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  for (let i = 0; i < 20 && !/keepers are at/.test(await h.says('.dp-advisor .say')); i++) { await h.step(1); if (i === 4) h.log('meanwhile', await h.says('.dp-advisor .say')) }
  h.log('assistant', await h.says('.dp-advisor .say'), '|', await h.js(() => document.querySelector('.dp-advisor .say')!.className))
  await h.shot('morning')
  await h.click('.dp-advisor .say')
  for (let k = 0; k < 2; k++) { await h.page.mouse.move(700, 420); await h.page.mouse.wheel(0, -100); await h.step(0.3) }
  await h.step(2)
  const said = (): Promise<string> => h.says('.run-said')
  h.log('over their heads', await said())
  await h.shot('six')
  // Dana, where she stands on the page.
  const at = (i: number): Promise<any> => h.js((run, n: number) => run.keeperAt(n), i)
  for (const i of [0, 1, 2, 3, 4, 5]) { const p = await at(i); if (!p) { h.log('not on the page', i); continue } await h.click([p.x, p.y]); await h.step(0.4); h.log(i, await said()); if (i === 2) await h.shot('spoken') }
  const dana = await at(2)
  if (dana) { await h.click([dana.x, dana.y]); await h.step(0.3) }
  const pen = await h.js((run) => { const r = run.run().park; for (const p of r.pens) { const side = ({ gallimimus: 3, dilophosaurus: 3, velociraptor: 3, diplodocus: 5 } as any)[p.species] ?? 4, q = run.screenAt(p.corner + 31 * (side >> 1)); if (q && q.x > 260 && q.x < 1000 && q.y > 170 && q.y < 660) return { id: p.id, name: p.name, x: q.x, y: q.y } } return null }) as any
  h.log('given', JSON.stringify(pen))
  if (!pen) return
  await h.click([pen.x, pen.y])
  await h.step(2.5)
  h.log('she says', await said(), '|', JSON.stringify(await h.js((run) => run.run().park.pens.map((p: any) => [p.name, p.carer]))))
  await h.shot('given')
  await h.click([pen.x, pen.y])
  await h.step(0.6)
  h.log('card', await h.says('.run-animal .run-by'), '|', (await h.says('.run-animal')).slice(0, 300))
  await h.shot('card')
  await h.click('.run-by [data-action=carers]')
  await h.step(0.3)
  h.log('the six', await h.says('.run-animal .run-by'))
  await h.page.keyboard.press('Escape')
  await h.skipTo(8)
  await h.js((run) => { run.skip(120); run.step(0.1) })
  h.log('next morning', JSON.stringify(await h.js((run) => [run.run().carers, run.run().park.pens.map((p: any) => [p.name, p.carer]), run.run().keepers.map((k: any) => [k.who, k.route.length])])))
  await h.step(1)
  await h.shot('lane')
}
