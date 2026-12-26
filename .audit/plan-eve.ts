// The evening of his day, put on by the rules and not by clicks: in the area with most to see, eight from three areas, two on floats, a place in the sky, two waters, words of his own.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { const r = run.run(); r.isle = { ...r.isle, cashM: 700, big: null, letter: { ...r.isle.letter, decided: [{ id: 'paper', day: 2, how: 'met' }, { id: 'cruise', day: 3, how: 'met' }, { id: 'television', day: 4, how: 'met' }] } } })
  await h.js((run) => run.enter('landing'))
  await h.step(3)
  await h.click('.run-money [data-do="pause"]')
  await h.click('[data-do="lastDay"]')
  await h.step(1)
  await h.click('.own-day [data-action="area"][data-id="landing"]')
  await h.step(3)
  h.log('where', await h.says('.own-day .pick .on'))
  const water = await h.js((run) => { const a = run.run().isle.areas.find((x: any) => x.id === 'landing'); return a.site.terrain.flatMap((t: string, c: number) => (t === 'water' ? [c] : [])) })
  h.log('waters', JSON.stringify(water))
  await h.js((run) => run.ownDay?.())
  await h.click('.own-day [data-action="points"][data-id="water"]')
  const sweep = async (most: number): Promise<void> => { let was = await h.says('.own-day .go'), n = 0; for (let y = 200; y < 720 && n < most; y += 40) for (let x = 440; x < 960 && n < most; x += 48) { await h.page.mouse.click(x, y); await h.js((run) => run.step(0.02)); const now = await h.says('.own-day .go'); if (now !== was) { n++; was = now; h.log('answered at', x, y, now) } } }
  await sweep(2)
  await h.step(7)
  await h.shot('lanterns')
  await h.click('.own-day [data-action="points"][data-id="who"]')
  for (let i = 0; i < 3; i++) await h.click('.own-day .pick[data-scrolls="who"] button')
  await h.click('.own-day .row [data-action="how"]')
  await h.page.locator('.own-day input.words').fill('Nobody got out today')
  await h.step(0.3)
  await h.click('.own-day [data-action="points"][data-id="sky"]')
  h.log('card', (await h.says('.own-day')).slice(-420))
  await h.click('.own-day [data-action="when"]')
  await h.click('.own-day [data-action="go"]')
  await h.step(0.3)
  h.log('named', await h.js((run) => JSON.stringify(run.run().isle.ownDays)), '|', await h.says('.run-money .act'))
  await h.click('.run-money [data-do="pause"]')
  const on = await h.js((run) => run.run().isle.ownDays.at(-1).on)
  for (let i = 0; i < 60; i++) {
    const d = await h.js((run) => { const r = run.run(); return { day: r.isle.day, t: r.tick % 1080 } })
    if (d.day >= on && d.t >= 790) break
    await h.js((run, n) => { run.skip(n); if (run.run().escape) run.answer() }, d.day >= on && d.t > 600 ? 40 : 160)
  }
  await h.step(1)
  h.log('guests', await h.js((run) => run.run().isle.guests), 'before', await h.js((run) => JSON.stringify(run.run().isle.nights.slice(-2))))
  let last = ''
  for (let i = 0; i < 60; i++) {
    await h.js((run) => { for (let k = 0; k < 10; k++) run.step(0.3) })
    const t = await h.js((run) => run.run().tick % 1080), said = await h.says('.run-says, .run-say')
    if (said && said !== last) { last = said; h.log('tick', t, 'says', said) }
    if ([6, 13, 20, 26, 30, 34, 38].includes(i)) await h.shot(`evening-${t}`)
    if (await h.says('.run-print')) { h.log('print', await h.says('.run-print')); await h.shot('print'); break }
    if (t < 700) break
  }
  h.log('bar', await h.says('.run-walk'))
}
