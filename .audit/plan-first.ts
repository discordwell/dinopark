// day-6's first days on the page (seed 15): the question under a stamp, whom he has asked, THREAT with the map standing still, the gold from afar and under the assistant's words, the gold stepped back.
// node .audit/see.ts OUT plan-first.ts 'seed=15'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.page.evaluate(() => { try { localStorage.clear() } catch { /* */ } })
  await h.step(1)
  const pen = (species: string, corner: number, turn: string): Promise<boolean> => h.js((run, a: any) => run.act({ type: 'pen', species: a.species, fence: 'wire', corner: a.corner, turn: a.turn }), { species, corner, turn })
  h.log('two pens', await pen('stegosaurus', 361, 'south'), await pen('triceratops', 396, 'west'))
  const till = (what: string): Promise<unknown> => h.js((run, w: string) => { for (let i = 0; i < 4000; i++) { const r = run.run(); if (r.events.some((e: any) => e.kind === w)) break; run.skip(5); run.step(0.01) } run.step(0.4); return { day: run.run().park.day + 1, tick: run.run().tick % 1080, further: run.run().further } }, what)
  await h.click('.run-post button')
  await h.step(1)
  h.log('met', JSON.stringify(await till('stamp')))
  await h.step(1.2)
  await h.shot('question')
  h.log('post', await h.says('.run-post'), '| strip', await h.says('.strip'), '| slows', await h.js(() => document.querySelectorAll('.run-post button').length))
  await h.click('[data-further=come]')
  await h.step(1.5)
  h.log('after yes: strip', await h.says('.strip'), '| assistant', await h.says('.dp-advisor'), '| money', await h.says('.run-money'))
  // Again from the strip, and the money after all; then come once more.
  await h.click('.run-ask .open')
  await h.step(1)
  h.log('again', await h.says('.run-post'))
  await h.shot('asked')
  await h.click('.run-post .go')
  await h.step(0.6)
  h.log('further', JSON.stringify(await h.js((run) => run.run().further)))
  await h.skipTo(9)
  await h.step(1)
  h.log('next morning: strip', await h.says('.strip'), '| money', await h.says('.run-money'), '| assistant', await h.says('.dp-advisor'))
  await h.shot('morning')

  // THREAT, with the view gone over to one side: the map stands still.
  const at = (): Promise<any> => h.js((run) => { const p = run.run().park.pens[0]; return run.screenAt(p.corner) })
  const was = await at()
  await h.click('.threat')
  await h.step(1.2)
  const now = await at()
  h.log('THREAT moved the map by', was && now ? [now.x - was.x, now.y - was.y] : [was, now], '|', await h.says('.run-threatens'))
  await h.shot('threat')
  await h.page.keyboard.press('Escape')
  await h.step(0.3)

  // An animal in hand, from as far as the wheel goes: the gold square's mark.
  await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
  await h.step(0.2)
  await h.click('.fb-pal [data-id^="pen.gallimimus"]')
  for (let i = 0; i < 3; i++) { await h.page.mouse.move(700, 420); await h.page.mouse.wheel(0, 100); await h.step(0.3) }
  await h.hover([720, 560])
  await h.step(0.5)
  await h.shot('gold-far')
  const pin = await h.js(() => { const b = document.querySelector<HTMLElement>('.fb-marks .dp-edge:not([hidden])'); return b && { cls: b.className, x: b.getBoundingClientRect().left + 15, y: b.getBoundingClientRect().top + 15 } }) as any
  h.log('pin', JSON.stringify(pin))
  if (pin) {
    // A click on the mark itself is for the ground under it.
    const n = await h.js((run) => run.run().park.pens.length)
    await h.hover([pin.x, pin.y + 30])
    await h.click([pin.x, pin.y + 30])
    h.log('pens', n, await h.js((run) => run.run().park.pens.length))
  }
  // For whoever does as well without it.
  await h.js(() => localStorage.setItem('dinopark.ownWay', '3'))
}
