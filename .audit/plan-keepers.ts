// R410 whole, in the zoo: the six where all are seen, one sold, one that was out: node .audit/see.ts OUT plan-keepers.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  // In the second zoo there is a yard of its own.
  if (h.page.url().includes('seed=2')) h.log('yard', JSON.stringify(await h.js((run) => { for (const turn of ['north', 'east', 'south', 'west']) for (let c = 0; c < run.run().park.kind.length; c++) if (run.run().park.kind[c] === 0 && run.act({ type: 'building', kind: 'yard', corner: c, turn })) return [c, turn]; return null })))
  const met = await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2); const r = run.run(); return { day: r.park.day + 1, yards: r.park.buildings.filter((b: any) => b.kind === 'yard').length, pens: r.park.pens.map((p: any) => `${p.name} ${p.species}`) } })
  h.log('morning', JSON.stringify(met))
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  const at = (i: number): Promise<any> => h.js((run, n: number) => run.keeperAt(n), i)
  let over: any[] = []
  for (let k = 0; k < 24; k++) {
    if (/keepers are at/.test(await h.says('.dp-advisor .say'))) { await h.click('.dp-advisor .say'); await h.step(1.6) } else await h.step(1)
    over = await Promise.all([0, 1, 2, 3, 4, 5].map(at))
    if (over[0] && over[1] && over[1].x - over[0].x > 60) { h.log('near after', k + 1); break }
  }
  // Each of them under open window: what lies over him there.
  h.log('where', JSON.stringify(await h.js((_r, all: any[]) => all.map((p) => p && [Math.round(p.x), Math.round(p.y), document.elementFromPoint(p.x, p.y)?.tagName]), over)))
  for (const i of [0, 5]) { await h.click([over[i].x, over[i].y]); await h.step(0.3); h.log(i, await h.says('.run-said')) }
  await h.shot('six')
  await h.click([over[5].x, over[5].y])
  // All but one by the rules' own act; then Dana is spoken to, and from farther out the last animal is hers.
  const last = await h.js((run) => { const pens = run.run().park.pens; pens.forEach((p: any, i: number) => { if (i) run.act({ type: 'carer', id: p.id, who: [2, 5, 4, 0, 1, 3][i % 6] }) }); return { id: pens[0].id, corner: pens[0].corner } }) as any
  await h.click([over[2].x, over[2].y])
  await h.step(0.3)
  const look = (cell: number, step: number): Promise<any> => h.js((run, [c, s]: [number, number]) => {
    const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
    run.look((c % 30 - mean((i) => i % 30)) * 24, (Math.floor(c / 30) - mean((i) => Math.floor(i / 30))) * 24, s)
    for (let i = 0; i < 4; i++) run.step(0.4)
    return run.screenAt(c)
  }, [cell, step] as [number, number])
  // Out again with the wheel, as a player does: a look never goes out.
  for (let k = 0; k < 5; k++) { await h.page.mouse.move(700, 470); await h.page.mouse.wheel(0, 100); await h.step(0.2) }
  const mid = await look(last.corner + 31, 6)
  await h.click([mid.x, mid.y])
  h.log('takes', JSON.stringify(await h.js((run) => run.run().park.pens[0].carer)), await h.says('.run-said'))
  await h.step(7.5)
  h.log('last word', await h.says('.run-said'))
  await h.step(8)
  await h.click([mid.x, mid.y])
  await h.step(0.6)
  h.log('card', await h.says('.run-animal .run-by'))
  await h.page.keyboard.press('Escape')
  await h.click('.run-animal [data-action=x]').catch(() => undefined)
  // Sold, one he made nothing of: its keeper on its ground. And one with a name of his own: the van, and what its keeper says as it is shut.
  const pens = await h.js((run) => run.run().park.pens.map((p: any) => ({ id: p.id, name: p.name, corner: p.corner }))) as any[]
  await look(pens[1].corner + 31, 6)
  h.log('sold', pens[1].name, await h.js((run, id: number) => run.act({ type: 'sell', id, back: true, to: { kind: 'park', nth: 0 } }), pens[1].id))
  await h.step(0.4)
  h.log('on its ground', await h.says('.run-said'))
  await h.step(9)
  await look(pens[2].corner + 62, 5)
  await h.js((run, id: number) => { run.act({ type: 'rename', id, name: 'Olga' }); run.act({ type: 'sell', id, back: true, to: { kind: 'park', nth: 0 } }) }, pens[2].id)
  for (let i = 0; i < 50 && !/Olga/.test(await h.says('.run-said')); i++) await h.step(1)
  h.log('goodbye', await h.says('.run-said'))
  await h.shot('goodbye')
  await h.step(9)
  // One is out, and comes home; then one that does not.
  for (const how of ['home', 'gone']) {
    const pen = await h.js((run) => { const p = run.run().park.pens[1]; run.skip(5); run.enter({ kind: 'out', case: { kind: 'first', pens: [p.id], rain: false, seed: 1 } }); run.step(0.2); return { id: p.id, corner: p.corner, name: p.name, carer: p.carer } }) as any
    if (how === 'home') await h.js((run) => run.answer())
    else await h.js((run, p: any) => run.back({ pen: p.id, billM: 1, rounds: 'stun', team: -1, hurt: 0, kind: 'first', rain: false, seconds: 60, menHurt: 0, sentHome: 0, animals: [{ pen: p.id, name: p.name, fate: 'gone', hurt: false }] }), pen)
    await look(pen.corner + 62, 5)
    await h.step(0.5)
    h.log(how, JSON.stringify(pen), '| stands:', JSON.stringify(await h.js((run) => run.standsNow())), '|', await h.says('.run-said'))
  }
}
