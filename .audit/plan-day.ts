// A day of his own: the button, the card with the rehearsal beside it, clicks on the island, naming it, and its evening.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { const r = run.run(); r.isle = { ...r.isle, cashM: 700, big: null } })
  // No escape comes into it.
  const calm = () => h.js((run) => { if (run.run().escape) run.answer() })
  await h.js((run) => run.enter('landing'))
  await h.step(4)
  const isle = () => h.js((run) => { const i = run.run().isle; return JSON.stringify({ day: i.day, areas: i.areas.map((a: any) => `${a.id}:${a.site.pens.length}`), cash: Math.round(i.cashM), own: i.ownDays ?? null }) })
  h.log(await isle())
  h.log('under the clock', await h.says('.run-money'))
  await h.click('[data-do="lastDay"]')
  await h.step(1.5)
  h.log('card', await h.says('.own-day'))
  await h.click('.run-money [data-do="pause"]')
  await h.step(9)
  await h.shot('rehearsal')
  // Rockets on a pen, by the ground.
  await h.click('.own-day [data-action="points"][data-id="sky"]')
  // By pointing about on the ground until something answers.
  const sweep = async (is: () => Promise<string>, most: number): Promise<void> => { const was = await is(); let n = 0; for (let y = 170; y < 720 && n < most; y += 34) for (let x = 420; x < 980 && n < most; x += 44) { await h.page.mouse.click(x, y); await h.js((run) => run.step(0.05)); if ((await is()) !== was) { n++; h.log('answered at', x, y, await is()); if (n >= most) return } } }
  await sweep(() => h.says('.own-day .pick[data-scrolls="sky"] .on'), 1)
  await h.step(0.8)
  await h.shot('rocket')
  await h.click('.own-day [data-action="points"][data-id="water"]')
  await sweep(() => h.says('.own-day .go'), 2)
  await h.step(8)
  await h.shot('lanterns')
  h.log('card', (await h.says('.own-day')).slice(0, 700))
  await h.click('.own-day [data-action="when"]')
  await h.click('.own-day [data-action="go"]')
  await h.step(0.5)
  h.log('named', await isle(), await h.says('.own-day'), '|', await h.says('.run-money'))
  await h.click('.run-money [data-do="pause"]')
  const on = await h.js((run) => run.run().isle.ownDays.at(-1).on)
  for (let i = 0; i < 40; i++) {
    const d = await h.js((run) => { const r = run.run(); return { day: r.isle.day, t: r.tick % 1080, stands: r.escape !== null } })
    if (d.day >= on && d.t >= 770) break
    await h.js((run) => run.skip(120))
    await calm()
  }
  h.log('before they set out', await h.js((run) => { const r = run.run(); return `${r.isle.day} ${r.tick % 1080}` }), await isle())
  for (let i = 0; i < 30; i++) {
    await h.js((run) => { for (let k = 0; k < 24; k++) run.step(0.25) })
    const t = await h.js((run) => run.run().tick % 1080)
    if ([4, 9, 11, 13, 15, 17].includes(i)) await h.shot(`evening-${t}`)
    const bar = await h.says('.run-walk')
    if (i % 3 === 0) h.log(i, 'tick', t, '|', bar.slice(0, 120), '|', await h.says('.run-print'))
    if (t > 1000 || t < 700) break
  }
  await h.shot('after')
  h.log(await isle())
}
