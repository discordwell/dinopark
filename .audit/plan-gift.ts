// The closing year: a sign promised, taken back, promised again and fetched; a month not passed over a card that still asks; the lobbyists' letter; a bed over the walk's own things; THREAT's card.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.step(1)
  h.log('stage', await h.js((run) => `${run.run().stage} month ${run.run().move?.month} day ${Math.floor(run.run().tick / 1080)}`))
  // A bed drawn slowly along the walks, till something of the walk's own makes way.
  await h.click('[data-action="tab"][data-tab="garden"], .fb-pal button:has-text("Garden")')
  await h.step(0.4)
  await h.click('.fb-pal .dp-tile:has-text("Bench")').catch(async () => h.click('.fb-pal .dp-tile >> nth=1'))
  let found = false
  for (let y = 180; y < 620 && !found; y += 9) for (let x = 380; x < 1000 && !found; x += 11) {
    await h.page.mouse.move(x, y)
    await h.js((run) => run.step(0.02))
    const s = await h.says('.run-hand')
    if (/make[s]? way/.test(s)) { found = true; h.log('makes way:', s); await h.step(0.3); await h.shot('makes-way', { x: Math.max(0, x - 260), y: Math.max(0, y - 170), width: 560, height: 360 }) }
  }
  h.log('something made way', found)
  await h.page.keyboard.press('Escape')
  await h.page.keyboard.press('Escape')
  // Somebody asks for a sign.
  const pen = await h.js((run) => { for (const p of run.run().park.pens) if (p.look?.sign || run.act({ type: 'dress', id: p.id, look: { ...(p.look ?? { ground: 0, plants: 0, fence: 0, sign: 0 }), sign: 2 } })) return { id: p.id, species: p.species, name: p.name }; return null })
  h.log('sign of', pen)
  const put = (kind: string) => h.js((run, a) => { const r = run.run(); r.offer = { kind: a.kind, month: r.move.month, until: r.tick + 900, pen: a.pen.id, species: a.pen.species, m: 0.6, nth: 0 } }, { kind, pen })
  await put('sign')
  await h.step(0.4)
  h.log('1', await h.says('.run-offer'))
  await h.click('.run-offer [data-do="yes"]')
  h.log('2 promised', await h.says('.run-offer'))
  await h.shot('promised', { x: 880, y: 0, width: 400, height: 420 })
  await h.click('.run-offer [data-do="no"]')
  h.log('3 taken back', await h.says('.run-offer'))
  await h.click('.run-offer [data-do="yes"]')
  await h.click('.run-offer [data-do="no"]')
  // A buyer, pressed once; on to next month.
  await put('buyer')
  await h.step(0.4)
  await h.click('.run-offer [data-do="yes"]')
  h.log('4 asks', await h.says('.run-offer'))
  const month = await h.js((run) => run.run().move.month)
  await h.click('.pass')
  await h.step(0.6)
  h.log('5 the month', month, await h.js((run) => run.run().move.month), await h.says('.run-no, .fb-no, .run-say, .run-tip'))
  await h.shot('asks')
  await h.click('.run-offer [data-do="no"]')
  await put('sign')
  await h.step(0.3)
  await h.click('.run-offer [data-do="yes"]')
  await h.js((run) => { run.run().move.lobbied ?? null })
  h.log('6 lobby', await h.js((run) => run.enter({ kind: 'lobby' })))
  for (let i = 0; i < 3; i++) {
    await h.click('.pass').catch(() => h.log('no pass'))
    await h.step(5)
    h.log('7 month', await h.js((run) => run.run().move?.month), 'sign', await h.js((run, id) => run.run().park.pens.find((p: any) => p.id === id)?.look?.sign, pen!.id), '|', await h.says('.run-chat, .run-says'), '|', await h.says('.run-card'))
    if ((await h.says('.run-card')).includes('lobbyists')) { await h.shot('letter'); break }
  }
  // THREAT's card: the odds by the button.
  await h.click('[data-do="threat"], .run-threat, button:has-text("THREAT")').catch(() => h.log('no THREAT'))
  await h.step(0.5)
  h.log('threat', await h.says('.run-threatens'))
}
