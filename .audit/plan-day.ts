// A day of his own: the button, the card with the rehearsal beside it, clicks on the island, naming it, and its evening.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { const r = run.run(); r.isle = { ...r.isle, cashM: 700, big: null } })
  await h.js((run) => run.enter('landing'))
  await h.step(4)
  const isle = () => h.js((run) => { const i = run.run().isle; return JSON.stringify({ day: i.day, areas: i.areas.map((a: any) => `${a.id}:${a.site.pens.length}`), cash: Math.round(i.cashM), own: i.ownDays ?? null }) })
  h.log(await isle())
  h.log('under the clock', await h.says('.run-money'))
  await h.click('[data-do="lastDay"]')
  await h.step(1.5)
  h.log('card', await h.says('.own-day'))
  await h.step(8)
  await h.shot('rehearsal')
  await h.step(14)
  await h.shot('rehearsal-later')
  // Rockets on a pen, by the ground.
  await h.click('.own-day [data-action="points"][data-id="sky"]')
  const pen = await h.js((run) => { const a = run.run().isle.areas.find((x: any) => x.id === 'landing'), p = a.site.pens[0]; return { corner: p.corner, id: p.id, name: p.name } })
  const at = await h.js((run, c) => run.screenAt?.(c + 1 + 30) ?? null, pen.corner)
  h.log('pen', pen, at)
  if (at) { await h.click([at.x, at.y]); await h.step(0.9); h.log('sky', await h.says('.own-day .pick .on')); await h.shot('rocket') }
  else { await h.click('.own-day .pick button') }
  // Water.
  await h.click('.own-day [data-action="points"][data-id="water"]')
  const water = await h.js((run) => { const a = run.run().isle.areas.find((x: any) => x.id === 'landing'), out = []; for (let c = 0; c < a.site.terrain.length; c++) if (a.site.terrain[c] === 'water') { const p = run.screenAt?.(c); if (p && p.x > 420 && p.x < 980 && p.y > 160 && p.y < 700) out.push({ c, p }) } return out.slice(0, 3) })
  h.log('water', JSON.stringify(water))
  for (const w of water) await h.click([w.p.x, w.p.y])
  await h.step(10)
  await h.shot('lanterns')
  h.log('card', (await h.says('.own-day')).slice(0, 700))
  await h.click('.own-day [data-action="when"]')
  await h.click('.own-day [data-action="go"]')
  await h.step(0.5)
  h.log('named', await isle(), await h.says('.own-day'), '|', await h.says('.run-money'))
  const on = await h.js((run) => run.run().isle.ownDays.at(-1).on)
  for (let i = 0; i < 40; i++) {
    const d = await h.js((run) => { const r = run.run(); return { day: r.isle.day, t: r.tick % 1080, stands: r.escape !== null } })
    if (d.day >= on && d.t >= 770) break
    await h.js((run) => run.skip(120))
    if (d.stands) await h.js((run) => run.answer?.())
  }
  h.log('before they set out', await h.js((run) => { const r = run.run(); return `${r.isle.day} ${r.tick % 1080}` }), await isle())
  for (let i = 0; i < 26; i++) {
    await h.step(6)
    const t = await h.js((run) => run.run().tick % 1080)
    if ([1, 5, 9, 13, 16, 19].includes(i)) await h.shot(`evening-${t}`)
    const bar = await h.says('.run-walk')
    if (i % 3 === 0) h.log(i, 'tick', t, '|', bar.slice(0, 120), '|', await h.says('.run-print'))
    if (t > 1000 || t < 700) break
  }
  await h.shot('after')
  h.log(await isle())
}
