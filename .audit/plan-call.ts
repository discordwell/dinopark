// The nurse calls, and does not call (R393): node .audit/see.ts OUT plan-call.ts 'areas=1&seed=5&days=7&player=sensible&breeds=goal'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(2)
  const looks = (l: unknown): Promise<unknown> => h.js((run, l: any) => { const i = run.run().isle; run.run().isle = { ...i, bred: { ...i.bred, clutches: 14, want: null } }; return run.act({ do: 'looks', looks: l }) }, l)
  /** On till a clutch lies that is not chosen from and came after this one; what was said on the way. */
  const next = (after: number): Promise<any> => h.js((run, after: any) => {
    const said: string[] = []
    for (let i = 0; i < 700; i++) {
      if (run.run().escape) run.answer()
      run.skip(9); run.step(0.05)
      const t = document.querySelector<HTMLElement>('.ar .say .t')?.innerText ?? ''
      if (/laid|lamp/.test(t) && said.at(-1) !== t) said.push(t)
      const a = run.isle().areas.find((a: any) => a.brood?.clutches.some((c: any) => c.key > after && !c.settled))
      if (a) { for (let k = 0; k < 160; k++) { run.step(0.25); const e = document.querySelector<HTMLElement>('.ar .say .t'), u = e && e.getClientRects().length ? e.innerText : ''; if (u && said.at(-1) !== u) said.push(u); if (/laid/.test(u)) break } return { said, area: a.id, key: Math.max(...a.brood.clutches.map((c: any) => c.key)), day: run.isle().day + 1 } }
    }
    return { said, key: after }
  }, after)
  const none = { drawn: false, letters: false, coats: [], sizes: [], pairs: [] }
  const lamp = async (name: string, at: any): Promise<void> => {
    await h.js((run, id: any) => { run.enter(id); run.step(0.1) }, at.area)
    await h.step(1.5)
    await h.js(() => { document.querySelector<HTMLElement>('.ar .tabs [data-v="young"]')?.click() })
    await h.step(0.3)
    h.log(name, 'list', await h.says('.ar .tools .brood'))
    await h.js(() => { const all = document.querySelectorAll<HTMLElement>('.ar .tools .brood[data-b="lamp"]'); all[all.length - 1]?.click() })
    await h.step(0.8)
    await h.shot(name)
    h.log(name, 'lamp', await h.says('.lampcard'))
    await h.js(() => { document.querySelector<HTMLElement>('.lampcard [data-b="shut"]')?.click() })
  }
  h.log('none', await looks(none))
  let at: any = { key: 0 }
  // The first few may each have something nobody has seen: on to one that has nothing.
  for (let n = 0; n < 4; n++) { at = await next(at.key); h.log('laid', JSON.stringify(at)); if (!at.area) break; if (!at.said.some((t: string) => /laid/.test(t))) { await lamp('quiet', at); break } }
  const couple = await h.js((run) => { for (const a of run.isle().areas) for (const c of a.brood?.clutches ?? []) return [...c.of].sort((x: number, y: number) => x - y); return null })
  h.log('pair', JSON.stringify(couple), await looks({ ...none, pairs: [couple] }))
  at = await next(at.key)
  h.log('laid', JSON.stringify(at))
  if (at.area) await lamp('called', at)
}
