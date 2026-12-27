// A zoo further on: the gold stepped back and asked for, a gondola's tower under the pointer, a crossed eye, the assistant's long line folded, an offer nobody has read.
// node .audit/see.ts OUT plan-later.ts 'seed=4&played=optimiser&days=7&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.page.evaluate(() => localStorage.setItem('dinopark.ownWay', '3'))
  await h.page.reload()
  await h.page.waitForFunction(() => (window as any).__run !== undefined, undefined, { timeout: 600_000 })
  await h.step(1)
  await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
  for (let i = 0; i < 4; i++) { if (!(await h.says('.run-post button'))) break; await h.click('.run-post button'); await h.step(1) }
  h.log('day', await h.js((run) => [run.run().park.day + 1, run.run().stage, run.run().park.pens.length]), '| list', await h.says('.fb-pal'), '| framed', await h.js(() => [...document.querySelectorAll<HTMLElement>('.fb-pal .wanted')].map((e) => e.innerText).join()))
  await h.click('.fb-pal [data-id^="pen.stegosaurus"]')
  await h.hover([700, 520])
  await h.step(0.5)
  h.log('in hand', await h.says('.fb-pal .turn'), '| pin', await h.js(() => document.querySelectorAll('.fb-marks .dp-edge:not([hidden])').length))
  await h.shot('no-gold')
  await h.page.keyboard.down('f')
  await h.step(0.5)
  await h.shot('key-held')
  await h.page.keyboard.up('f')
  await h.click('.fb-pal .ask')
  await h.step(0.3)
  h.log('asked', await h.says('.fb-pal .ask'))
  await h.page.keyboard.press('Escape')
  await h.step(0.3)

  // A tower of the open line under the pointer, near it and not on it.
  const line = await h.js((run) => run.run().park.lines?.[0]) as any
  if (line) {
    await h.click('.fb-pal [data-tab=rides]')
    await h.click(`.fb-pal [data-id="line:${line.id}"]`)
    await h.step(1.2)
    const mast = line.posts.find((p: any) => p.what === 'mast'), at = mast && await h.js((run, c: number) => run.screenAt(c), mast.cell) as any
    if (at) {
      for (const off of [0, 14, 19, 40]) { await h.hover([at.x + off, at.y - 12]); await h.step(0.2); h.log('tower at', off, '|', await h.says('.run-tip')) }
      await h.hover([at.x + 14, at.y - 12])
      await h.step(0.2)
      await h.shot('tower')
    }
    await h.page.keyboard.press('Escape')
  }
  await h.step(0.5)

  // On into the closing year, the clock standing still over the assistant's long line.
  await h.js((run) => { for (let i = 0; i < 9000 && run.run().stage === 'rounds'; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(10); if (i % 20 === 0) run.step(0.01) } run.step(0.2) })
  for (let i = 0; i < 8; i++) { await h.step(1); if (await h.says('.run-post button')) await h.click('.run-post button') }
  await h.step(3)
  h.log('closing', await h.js((run) => [run.run().stage, run.run().move?.month]), '| says', await h.says('.dp-advisor .say'))
  await h.page.keyboard.press('Space')
  await h.step(26)
  h.log('folded', await h.js(() => document.querySelector('.dp-advisor .say')!.className), await h.js(() => { const b = document.querySelector('.dp-advisor .say')!.getBoundingClientRect(); return [b.width, b.height] }))
  await h.shot('folded')
  await h.click('.dp-advisor .say')
  await h.step(0.4)
  h.log('opened again', await h.js(() => document.querySelector('.dp-advisor .say')!.className))
  await h.page.keyboard.press('Space')

  // The month's offer, with a yard in the hand since it came.
  await h.js((run) => { for (let i = 0; i < 9000 && !(run.run().offer && run.run().tick % 1080 < 400); i++) { if (run.run().escape) void run.answer(); run.skip(5) } })
  await h.click('.fb-pal [data-tab=animals]')
  await h.click('.fb-pal [data-id="building.yard"]')
  await h.js((run) => { run.speed(2) })
  const ticks = async (): Promise<number> => { const a = await h.js((run) => run.run().tick) as number; await h.step(1); return (await h.js((run) => run.run().tick) as number) - a }
  await h.skipTo(12)
  h.log('ticks a second at noon', await ticks())
  await h.skipTo(18)
  h.log('late with the offer unseen', await ticks(), '|', await h.says('.dp-advisor .say'), '| offer card', await h.says('.run-offer'))
  await h.page.keyboard.press('Escape')
  await h.step(7)
  h.log('once it has been seen', await ticks(), '|', await h.says('.run-offer'))
}
