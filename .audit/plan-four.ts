// The player on 221: one man given four animals within a minute, their cards opened one after another, on that day and the days after: node .audit/see.ts OUT plan-four.ts 'seed=2&played=optimiser&days=8&lines=good&escape=none'
import type { See } from './see.ts'

const NAMES = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']
export async function plan(h: See): Promise<void> {
  await h.step(1)
  await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers?.over; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2) })
  const away = async (): Promise<void> => { for (let i = 0; i < 6 && (await h.says('.run-post button')); i++) { await h.js(() => document.querySelector<HTMLElement>('.run-post button')?.click()); await h.step(0.1) } }
  await away()
  const open = async (id: number): Promise<string> => {
    const corner = await h.js((run, id: number) => run.run().park.pens.find((p: any) => p.id === id).corner, id) as number
    await h.js((run, c: number) => {
      const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
      run.look((c % 30 + 1.5 - mean((i) => i % 30)) * 24, (Math.floor(c / 30) + 1.5 - mean((i) => Math.floor(i / 30))) * 24, 3)
      for (let k = 0; k < 5; k++) run.step(0.3)
    }, corner)
    await away()
    const at = await h.js((run, c: number) => run.screenAt(c + 31) ?? run.screenAt(c), corner) as any
    if (!at) return 'not on the page'
    await h.page.keyboard.press('Escape')
    await h.js((run) => { document.querySelector<HTMLElement>('.run-animal [data-action=x]')?.click(); run.step(0.1) })
    await h.page.mouse.click(at.x, at.y)
    // No longer than somebody looks who only wants to hear them.
    await h.step(1.4)
    return h.says('.run-animal .run-by')
  }
  for (const who of [3, 1]) {
    const pens = (await h.js((run) => run.run().park.pens.map((p: any) => p.id)) as number[]).slice(who === 3 ? 0 : 4, who === 3 ? 4 : 8)
    await h.skipTo(10)
    h.log(NAMES[who], 'is given', JSON.stringify(await h.js((run, v: any) => { run.step(0.1); return v.pens.map((id: number) => { const p = run.run().park.pens.find((x: any) => x.id === id); return [p.name, p.carer === v.who ? 'his already' : run.act({ type: 'carer', id, who: v.who })] }) }, { pens, who } as any)))
    for (let day = 0; day < 4; day++) {
      const said: string[] = []
      for (const id of pens) said.push(`${await h.js((run, id: number) => run.run().park.pens.find((p: any) => p.id === id).name, id)}: ${(await open(id)).replace('Looked after by ', '')}`)
      h.log('day', day, '\n   ' + said.join('\n   '))
      if (day === 0) await h.shot(`four-${NAMES[who]!.toLowerCase()}`)
      await h.skipTo(20.5); await h.step(4); await h.skipTo(10); await h.step(0.3)
    }
  }
}
