// R411, the first page: node .audit/see.ts OUT plan-page.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  const met = await h.js((run) => { for (let i = 0; i < 9000 && !run.run().page; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2); const r = run.run(); return { day: r.park.day + 1, page: r.page, pens: r.park.pens.map((p: any) => [p.name, p.carer]) } })
  h.log('morning', JSON.stringify(met))
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  for (let i = 0; i < 24 && !/paper/.test(await h.says('.dp-advisor .say')); i++) await h.step(1)
  h.log('assistant', await h.says('.dp-advisor .say'))
  await h.click('.dp-advisor .say')
  await h.step(0.6)
  h.log('open', await h.says('.run-page'))
  await h.click('.run-page .names button:nth-child(3)')
  await h.step(0.4)
  await h.page.fill('.run-page input', 'Come and see for yourself. Bring a hat.')
  await h.step(0.3)
  await h.shot('open')
  await h.click('.run-page .go')
  await h.step(0.6)
  h.log('said', JSON.stringify(await h.js((run) => run.run().page)), '|', await h.says('.dp-advisor .say'))
  // The next morning: it is out, and hangs at the gate.
  await h.js((run) => { const day = run.run().park.day; for (let i = 0; i < 400 && (run.run().park.day === day || run.run().tick % 1080 < 80); i++) { if (run.run().escape) void run.answer(); run.skip(10); if (i % 20 === 0) run.step(0.01) } run.step(0.1) })
  h.log('out', JSON.stringify(await h.js((run) => run.run().page)))
  for (let i = 0; i < 12 && !/first page/.test(await h.says('.dp-advisor .say')); i++) await h.step(1)
  h.log('assistant', await h.says('.dp-advisor .say'))
  await h.shot('gate-far')
  const gate = await h.js((run) => {
    const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
    const c = run.run().park.buildings.find((b: any) => b.kind === 'visitorCenter').corner
    run.look((c % 30 + 1 - mean((i) => i % 30)) * 24, (Math.floor(c / 30) + 1 - mean((i) => Math.floor(i / 30))) * 24, 2)
    for (let i = 0; i < 4; i++) run.step(0.4)
    return run.screenAt(c)
  })
  h.log('gate', JSON.stringify(gate))
  await h.shot('gate')
  // On to the Ministry's letter.
  await h.js((run) => { for (let i = 0; i < 2000 && run.run().stage === 'rounds'; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(10); if (i % 20 === 0) run.step(0.01) } run.step(0.3) })
  for (let i = 0; i < 12 && !(await h.says('.run-card .pinned')); i++) { h.log('card', (await h.says('.run-post')).slice(0, 160)); if (await h.says('.run-post button')) await h.click('.run-post button'); await h.step(1) }
  h.log('pinned', await h.says('.run-card'))
  await h.shot('ministry')
}
