// The gold stepped back (R407), in a page that keeps its settings: node .audit/see.ts OUT plan-own.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none&headless=0'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.page.evaluate(() => localStorage.setItem('dinopark.ownWay', '3'))
  await h.page.reload()
  await h.page.waitForFunction(() => (window as any).__run !== undefined, undefined, { timeout: 600_000 })
  await h.page.keyboard.press('Space')
  await h.step(1)
  await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
  for (let i = 0; i < 4 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(1) }
  h.log('list', await h.says('.fb-pal'), '| framed:', await h.js(() => [...document.querySelectorAll<HTMLElement>('.fb-pal .wanted')].map((e) => e.innerText).join()))
  await h.click('.fb-pal [data-id^="pen.stegosaurus"]')
  await h.hover([700, 520])
  await h.step(0.5)
  h.log('in hand', await h.says('.fb-pal .turn'), '| pin', await h.js(() => document.querySelectorAll('.fb-marks .dp-edge:not([hidden])').length))
  await h.shot('no-gold')
  await h.page.keyboard.down('f')
  await h.step(0.5)
  await h.shot('key-held')
  await h.page.keyboard.up('f')
  await h.step(0.3)
  await h.click('.fb-pal .ask')
  h.log('asked', await h.says('.fb-pal .ask'))
  await h.click('.fb-pal .ask')
  h.log('asked again', await h.says('.fb-pal .ask'), await h.js(() => localStorage.getItem('dinopark.ownWay')))
  await h.page.keyboard.press('Escape')
  // By his own hand, from nothing: three set down elsewhere than on the gold, and as well.
  await h.js(() => localStorage.setItem('dinopark.ownWay', '2'))
  await h.page.reload()
  await h.page.waitForFunction(() => (window as any).__run !== undefined, undefined, { timeout: 600_000 })
  await h.page.keyboard.press('Space')
  await h.step(1)
  await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 90 } })
  for (let i = 0; i < 4 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(1) }
  for (let y = 300; y < 640; y += 40) for (let x = 330; x < 960; x += 70) {
    if ((await h.js(() => localStorage.getItem('dinopark.ownWay'))) === '3') break
    const n = await h.js((run) => run.run().park.pens.length) as number
    if (!(await h.js(() => document.querySelector('.fb-pal .dp-tile.on') !== null))) await h.click('.fb-pal [data-id^="pen.gallimimus"]')
    await h.hover([x, y])
    if (!/\$/.test(await h.says('.run-hand')) || /ungry|works/.test(await h.says('.run-hand'))) continue
    await h.click([x, y])
    if ((await h.js((run) => run.run().park.pens.length)) !== n) h.log('set down at', x, y, 'count', await h.js(() => localStorage.getItem('dinopark.ownWay')))
    await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 90 } })
  }
  for (let i = 0; i < 12 && !/do not need me/.test(await h.says('.dp-advisor .say')); i++) await h.step(1)
  h.log('assistant', await h.says('.dp-advisor .say'))
  await h.shot('said')
}
