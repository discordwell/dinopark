// The morning at the yard (R410), the trial: node .audit/see.ts OUT plan-yard.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  const met = await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2); const r = run.run(); return { day: r.park.day + 1, hour: (r.tick % 1080) / 70 + 7, carers: r.carers, pens: r.park.pens.map((p: any) => `${p.name} ${p.species}`), stage: r.stage } })
  h.log('morning', JSON.stringify(met))
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  for (let i = 0; i < 20 && !/keepers are at/.test(await h.says('.dp-advisor .say')); i++) { await h.step(1); if (i % 4 === 0) h.log('meanwhile', await h.says('.dp-advisor .say')) }
  const said = (): Promise<string> => h.says('.run-said')
  h.log('assistant', await h.says('.dp-advisor .say'), '|', await said())
  await h.shot('morning')
  await h.click('.dp-advisor .say')
  await h.step(2)
  h.log('over their heads', await said())
  const at = (i: number): Promise<any> => h.js((run, n: number) => run.keeperAt(n), i)
  h.log('where', JSON.stringify(await Promise.all([0, 1, 2, 3, 4, 5].map(at))))
  await h.shot('six')
  for (const i of [0, 1, 3, 4, 5, 2]) { const p = await at(i); if (!p) { h.log('not on the page', i); continue } await h.click([p.x, p.y]); await h.step(0.2); h.log(i, await said()) }
  await h.shot('spoken')
  // Any ground of a pen that is on the page.
  const pens = await h.js((run) => { const r = run.run().park; return r.pens.flatMap((p: any) => { for (let c = 0; c < r.owner.length; c++) { if (r.owner[c] !== p.id) continue; const q = run.screenAt(c); if (q && q.x > 230 && q.x < 1040 && q.y > 170 && q.y < 660 && document.elementFromPoint(q.x, q.y)?.tagName === 'CANVAS') return [{ id: p.id, name: p.name, x: q.x, y: q.y }] } return [] }) }) as any[]
  h.log('on the page', JSON.stringify(pens))
  const [pen] = pens
  if (!pen) return
  await h.click([pen.x, pen.y])
  await h.step(1.5)
  h.log('she says', await said(), '|', JSON.stringify(await h.js((run) => run.run().park.pens.map((p: any) => [p.name, p.carer]))))
  await h.shot('given')
  await h.step(5)
  await h.click([pen.x, pen.y])
  await h.step(0.6)
  h.log('card', await h.says('.run-animal .run-by'))
  await h.shot('card')
  await h.click('.run-by [data-action=carers]')
  await h.step(0.3)
  h.log('the six', await h.says('.run-animal .run-by'))
  await h.shot('chips')
  await h.page.keyboard.press('Escape')
  await h.js((run) => { const day = run.run().park.day; for (let i = 0; i < 400 && (run.run().park.day === day || run.run().tick % 1080 < 62); i++) { if (run.run().escape) void run.answer(); run.skip(10); if (i % 20 === 0) run.step(0.01) } run.step(0.1) })
  for (let i = 0; i < 6 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.4) }
  h.log('next morning', JSON.stringify(await h.js((run) => [run.run().carers, run.run().park.day + 1, run.run().tick % 1080, run.run().park.pens.map((p: any) => [p.name, p.carer]), run.run().keepers.map((k: any) => [k.who, k.route.length])])))
  // One of them on his way, from near.
  h.log('on the lane', JSON.stringify(await h.js((run) => {
    let k: any
    for (let i = 0; i < 60 && !k; i++) { k = run.run().keepers.find((q: any) => q.who !== undefined && q.i > 2 && q.i < q.route.length - 3); if (!k) { run.skip(4); run.step(0.01) } }
    if (!k) return null
    const c = k.route[k.i].cell, kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((s, i) => s + of(i), 0) / pens.length
    run.look((c % 30 - mean((i) => i % 30)) * 24, (Math.floor(c / 30) - mean((i) => Math.floor(i / 30))) * 24, 2)
    run.step(0.6); run.step(0.4)
    return [k.who, k.i, k.route.length]
  })))
  await h.step(0.5)
  await h.shot('lane')
}
