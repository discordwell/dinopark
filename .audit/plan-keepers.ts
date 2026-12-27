// R410 whole, in the zoo: the six where all are seen, their faces, one sold, one that was out: node .audit/see.ts OUT plan-keepers.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  // In the second zoo there is a yard of its own.
  if (h.page.url().includes('seed=2')) h.log('yard', JSON.stringify(await h.js((run) => { for (const turn of ['north', 'east', 'south', 'west']) for (let c = 0; c < run.run().park.kind.length; c++) if (run.run().park.kind[c] === 0 && run.act({ type: 'building', kind: 'yard', corner: c, turn })) return [c, turn]; return null })))
  const met = await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2); const r = run.run(); return { day: r.park.day + 1, yards: r.park.buildings.filter((b: any) => b.kind === 'yard').length, pens: r.park.pens.map((p: any) => `${p.name} ${p.species}`) } })
  h.log('morning', JSON.stringify(met))
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  for (let i = 0; i < 20 && !/keepers are at/.test(await h.says('.dp-advisor .say')); i++) await h.step(1)
  h.log('assistant', await h.says('.dp-advisor .say'))
  await h.click('.dp-advisor .say')
  await h.step(1.6)
  const at = (i: number): Promise<any> => h.js((run, n: number) => run.keeperAt(n), i)
  const over = await Promise.all([0, 1, 2, 3, 4, 5].map(at))
  h.log('where', JSON.stringify(over.map((p) => p && [Math.round(p.x), Math.round(p.y)])))
  await h.click([over[5].x, over[5].y])
  await h.step(0.3)
  h.log('said', await h.says('.run-said'))
  await h.shot('six')
  // He is given the pen that is on the page, all others by the rules' own act; the last word is Marsh's.
  const pen = await h.js((run) => { const r = run.run().park; for (let c = 0; c < r.owner.length; c++) { if (!r.pens.some((p: any) => p.id === r.owner[c])) continue; const q = run.screenAt(c); if (q && q.x > 230 && q.x < 1040 && q.y > 170 && q.y < 660 && document.elementFromPoint(q.x, q.y)?.tagName === 'CANVAS') return { id: r.owner[c], x: q.x, y: q.y } } return null }) as any
  if (pen) { await h.click([pen.x, pen.y]); await h.step(0.4); h.log('takes', await h.says('.run-said')) } else { await h.click([over[5].x, over[5].y]); h.log('no pen on the page') }
  await h.js((run) => { run.run().park.pens.forEach((p: any, i: number) => { if (p.carer === undefined) run.act({ type: 'carer', id: p.id, who: [2, 5, 4, 0, 1, 3][i % 6] }) }) })
  await h.step(9)
  h.log('last word', await h.says('.run-said'))
  // To a cell of the zoo, from near.
  const look = (cell: number, step: number): Promise<any> => h.js((run, [c, s]: [number, number]) => {
    const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
    run.look((c % 30 - mean((i) => i % 30)) * 24, (Math.floor(c / 30) - mean((i) => Math.floor(i / 30))) * 24, s)
    for (let i = 0; i < 4; i++) run.step(0.4)
    return run.screenAt(c)
  }, [cell, step] as [number, number])
  const pens = await h.js((run) => run.run().park.pens.map((p: any) => ({ id: p.id, name: p.name, corner: p.corner, back: run.run().park.laneParent[p.corner] }))) as any[]
  const mid = await look(pens[0].corner + 31, 3)
  await h.click([mid.x, mid.y])
  await h.step(0.6)
  h.log('card', await h.says('.run-animal .run-by'))
  await h.shot('card')
  await h.click('.run-by [data-action=carers]')
  await h.step(0.3)
  await h.shot('faces')
  await h.page.keyboard.press('Escape')
  // Sold, one he made nothing of: its keeper on its ground. And one with a name of his own: the van, and what its keeper says as it is shut.
  const parted = /bucket|goodbye|ramp|a word|left at|fingers/
  h.log('sold', pens[1].name, await h.js((run, id: number) => run.act({ type: 'sell', id, back: true, to: { kind: 'park', nth: 0 } }), pens[1].id))
  await look(pens[1].corner + 31, 4)
  h.log('on its ground', await h.says('.run-said'))
  await h.step(9)
  await h.js((run, id: number) => { run.act({ type: 'rename', id, name: 'Olga' }); run.act({ type: 'sell', id, back: true, to: { kind: 'park', nth: 0 } }) }, pens[2].id)
  await look(pens[2].corner + 62, 5)
  for (let i = 0; i < 50 && !(parted.test(await h.says('.run-said')) && /Olga/.test(await h.says('.run-said'))); i++) await h.step(1)
  h.log('goodbye', await h.says('.run-said'))
  await h.shot('goodbye')
  // One is out, and comes home.
  const out = await h.js((run) => { run.skip(20); run.enter({ kind: 'out', case: { kind: 'first', pens: [run.run().park.pens[1].id], rain: false, seed: 1 } }); run.step(0.2); return run.run().escape?.case ?? null })
  h.log('out', JSON.stringify(out)?.slice(0, 200))
  if (!out) return
  await h.js((run) => run.answer())
  const back = await h.js((run, id: number) => { const p = run.run().park.pens.find((q: any) => q.id === id); return p && { corner: p.corner, name: p.name, carer: p.carer } }, (out as any).pens[0]) as any
  h.log('home', JSON.stringify(back))
  if (!back) return
  await look(back.corner + 62, 5)
  h.log('says', await h.says('.run-said'))
  await h.shot('home')
}
