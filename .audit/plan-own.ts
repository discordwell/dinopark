// The moment of the animal he drew (R392): an egg that is it is laid down at the lamp, hatches, is gone to, is grown.
// node .audit/see.ts OUT plan-own.ts 'areas=1&seed=5&days=14&player=sensible&breeds=goal'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(2)
  /** On with nothing coming over him, a little at a time, till this is so. */
  const till = (most: number, what: string): Promise<number> => h.js((run, a: any) => { const so = new Function('run', `return ${a.what}`); for (let i = 0; i < a.most; i++) { if (run.run().escape) run.answer(); run.skip(18); run.step(0.02); if (so(run)) return i } return -1 }, { most, what })
  const UP = `(() => { const e = document.querySelector('.own-moment'); return !!e && !e.hidden })()`
  h.log('eggs after', await till(400, 'run.isle().areas.some((a) => a.brood && a.brood.clutches.some((c) => !c.settled))'))
  const best = await h.js((run) => run.isle().areas.flatMap((a: any) => (a.brood?.clutches ?? []).filter((c: any) => !c.settled).flatMap((c: any) => c.eggs.map((e: any, i: number) => ({ area: a.id, clutch: c.key, i, species: c.species, genes: e.genes, n: Object.keys(e.genes).length })))).sort((x: any, y: any) => y.n - x.n)[0])
  h.log(JSON.stringify(best))
  if (!best) return
  await h.js((run, b: any) => { run.act({ do: 'want', want: { species: b.species, name: 'KEVZILLA', genes: b.genes } }); run.act({ do: 'egg', area: b.area, clutch: b.clutch, egg: b.i }); run.speed(2) }, best as any)
  const now = (): Promise<unknown> => h.js((run) => ({ day: run.isle().day, tick: run.run().tick, sayHidden: document.querySelector<HTMLElement>('.ar .say')?.hidden, on: [...document.querySelectorAll('.keys button')].findIndex((b) => b.classList.contains('on')), letter: !!document.querySelector('.run-card, .letter') }))
  h.log('up after', await till(400, UP), JSON.stringify(await now()), await h.says('.own-moment'))
  await h.step(1)
  await h.click('.own-moment .go')
  await h.step(4)
  await h.shot('there')
  await h.step(9)
  await h.shot('along')
  h.log('with it', JSON.stringify(await now()))
  await h.js((run) => { document.querySelector<HTMLElement>('.ar .card .x')?.click(); run.speed(2) })
  const up = await till(900, UP)
  h.log('grown after', up, JSON.stringify(await now()), await h.says('.own-moment'))
  if (up < 0) return
  await h.step(1.2)
  await h.shot('grown')
  await h.click('.own-moment .go')
  await h.step(4)
  await h.shot('grown-there')
  h.log(await h.says('.ar .card'))
}
