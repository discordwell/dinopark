// The moment of the animal he drew (R392): an egg that is it is laid down at the lamp, hatches, is gone to, is grown.
// node .audit/see.ts OUT plan-own.ts 'areas=1&seed=5&days=14&player=sensible&breeds=careful'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(2)
  // On till eggs lie on a lamp.
  h.log('eggs after', await h.js((run) => { for (let i = 0; i < 200; i++) { if (run.isle().areas.some((a: any) => a.brood?.clutches.length)) return i; run.skip(36); run.step(0.01) } return -1 }))
  /** Of all that lies on a lamp, the egg that shows most: what he draws is what is in it, so that it is his. */
  const drawn = await h.js((run) => {
    const isle = run.isle()
    const eggs = isle.areas.flatMap((a: any) => (a.brood?.clutches ?? []).flatMap((c: any) => c.eggs.map((e: any, i: number) => ({ area: a.id, clutch: c.key, i, of: c.eggs.length, settled: c.settled, species: c.species, genes: e.genes, n: Object.keys(e.genes).length }))))
    eggs.sort((x: any, y: any) => Number(x.settled) - Number(y.settled) || y.n - x.n)
    return { all: eggs.length, best: eggs[0], day: isle.day, areas: isle.areas.map((a: any) => `${a.id}:${a.brood ? a.brood.young.length : '-'}`), bred: { clutches: isle.bred.clutches, want: isle.bred.want } }
  })
  h.log(JSON.stringify(drawn))
  if (!drawn.best) return
  const { best } = drawn as any
  h.log('drawn', await h.js((run, b: any) => run.act({ do: 'want', want: { species: b.species, name: 'KEVZILLA', genes: b.genes } }), best))
  if (!best.settled) h.log('kept', await h.js((run, b: any) => run.act({ do: 'egg', area: b.area, clutch: b.clutch, egg: b.i }), best))
  await h.js((run) => run.speed(2))
  /** On at the fastest, a frame at a time, till the card is up. */
  const wait = async (most: number): Promise<number> => {
    for (let i = 0; i < most; i++) {
      await h.js((run) => { for (let k = 0; k < 10; k++) run.step(0.1); if (run.run().escape) run.answer() })
      if (await h.js(() => { const e = document.querySelector<HTMLElement>('.own-moment'); return !!e && !e.hidden })) return i
    }
    return -1
  }
  const now = (): Promise<unknown> => h.js((run) => ({ day: run.isle().day, tick: run.run().tick, said: document.querySelector<HTMLElement>('.ar .say .t')?.innerText ?? null, sayHidden: document.querySelector<HTMLElement>('.ar .say')?.hidden, on: [...document.querySelectorAll('.keys button')].findIndex((b) => b.classList.contains('on')) }))
  h.log('up after', await wait(240), JSON.stringify(await now()), await h.says('.own-moment'))
  await h.step(1.2)
  await h.shot('hatched')
  await h.step(12)
  h.log('twelve seconds on', JSON.stringify(await now()), await h.says('.own-moment'))
  await h.click('.own-moment .go')
  await h.step(2.4)
  await h.shot('there')
  await h.step(3)
  await h.shot('along')
  h.log('there', JSON.stringify(await now()), await h.says('.ar .card'))
  await h.js((run) => run.speed(2))
  h.log('grown after', await wait(500), JSON.stringify(await now()), await h.says('.own-moment'))
  await h.step(1.2)
  await h.shot('grown')
  await h.click('.own-moment .go')
  await h.step(3)
  await h.shot('grown-there')
  // An egg that is it by nature, on a lamp: a second drawing of what the next clutch holds.
  h.log('done', JSON.stringify(await now()))
}
