// Numbers only: why a line over the rightmost of the six is not seen, and where the view is as one that went is spoken of: node .audit/see.ts OUT plan-stands.ts 'seed=2&played=careful&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2) })
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  const at = (i: number): Promise<any> => h.js((run, n: number) => run.keeperAt(n), i)
  for (let k = 0; k < 12; k++) { if (/keepers are at/.test(await h.says('.dp-advisor .say'))) await h.click('.dp-advisor .say'); await h.step(1.6); const [a, b] = [await at(0), await at(1)]; if (a && b && b.x - a.x > 60) break }
  const five = await at(5)
  await h.click([five.x, five.y])
  await h.step(0.3)
  const boxes = (): Promise<any> => h.js(() => ['.run-said', '.run-post', '.run-money', '.run-ask', '.run-came', '.dp-advisor'].map((s) => { const e = document.querySelector<HTMLElement>(s), r = e?.getBoundingClientRect(); return [s, e?.hidden, e?.style.visibility, r && [r.left, r.top, r.right, r.bottom].map(Math.round)] }))
  h.log('five', JSON.stringify([five, await boxes()]), await h.js(() => document.querySelector('.run-said')?.textContent))
  await h.click([five.x, five.y])
  await h.js((run) => { run.run().park.pens.forEach((p: any, i: number) => run.act({ type: 'carer', id: p.id, who: [2, 5, 4, 0, 1, 3][i % 6] })) })
  const look = (cell: number, step: number): Promise<any> => h.js((run, [c, s]: [number, number]) => {
    const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
    run.look((c % 30 - mean((i) => i % 30)) * 24, (Math.floor(c / 30) - mean((i) => Math.floor(i / 30))) * 24, s)
    const all: any[] = []
    for (let i = 0; i < 6; i++) { run.step(0.3); const v = run.viewNow(); all.push([Math.round(v.half), Math.round(v.x), Math.round(v.z)]) }
    return { wants: [(c % 30) * 24, Math.floor(c / 30) * 24, s], went: all }
  }, [cell, step] as [number, number])
  const pens = await h.js((run) => run.run().park.pens.map((p: any) => ({ id: p.id, name: p.name, corner: p.corner, back: run.run().park.laneParent[p.corner] }))) as any[]
  h.log('pens', JSON.stringify(pens))
  h.log('look', JSON.stringify(await look(pens[2].corner + 62, 5)))
  await h.js((run, id: number) => { run.act({ type: 'rename', id, name: 'Olga' }); run.act({ type: 'sell', id, back: true, to: { kind: 'park', nth: 0 } }) }, pens[2].id)
  for (let i = 0; i < 36; i++) { await h.step(1); if (i % 4 === 0) h.log(i, JSON.stringify(await h.js((run) => [run.viewNow(), run.standsNow()])), '|', await h.js(() => { const e = document.querySelector<HTMLElement>('.run-said'); return `${e?.hidden} ${e?.style.visibility} ${e?.textContent}` }), '|', await h.says('.dp-advisor .say')) }
}
