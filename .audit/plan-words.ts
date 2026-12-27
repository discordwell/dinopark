// Why a press on the assistant's words does not lead to the yard: node .audit/see.ts OUT plan-words.ts 'seed=2&played=careful&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  if (h.page.url().includes('seed=2')) h.log('yard', JSON.stringify(await h.js((run) => { for (let c = 0; c < run.run().park.kind.length; c++) if (run.run().park.kind[c] === 0 && run.act({ type: 'building', kind: 'yard', corner: c, turn: 'north' })) return c; return null })))
  await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2) })
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  const word = (): Promise<string> => h.js(() => { const s = document.querySelector('.dp-advisor .say') as HTMLElement, a = document.querySelector('.dp-advisor') as HTMLElement; return `${s.className} | ${a.className} | ${s.innerText.replace(/\s+/g, ' ')}` })
  for (let k = 0; k < 8; k++) {
    const a = await h.js((run) => run.keeperAt(0)) as any
    h.log(k, await word(), JSON.stringify(a && [Math.round(a.x), Math.round(a.y)]))
    if (/keepers are at/.test(await word())) { const b = await h.page.locator('.dp-advisor .say').first().boundingBox(); await h.page.mouse.click(b!.x + b!.width / 2, b!.y + b!.height / 2) }
    await h.step(0.05)
    h.log('  just after', await word())
    await h.step(1.6)
  }
  h.log('hand', await h.js(() => [...document.querySelectorAll<HTMLElement>('.overlay > *')].filter((e) => e.getClientRects().length).map((e) => e.className).join(' ; ')))
}
