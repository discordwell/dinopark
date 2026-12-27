// The gold stepped back (R407), in a page that keeps its settings: node .audit/see.ts OUT plan-own.ts 'seed=15&played=optimiser&days=2&escape=none&headless=0'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  // Every frame drawn, however far behind the machine's drawing is.
  await h.page.addInitScript(() => { (window as any).__handClock = undefined })
  const open = async (n: string): Promise<void> => {
    await h.page.evaluate((v) => localStorage.setItem('dinopark.ownWay', v), n)
    await h.page.reload()
    await h.page.waitForFunction(() => (window as any).__run !== undefined, undefined, { timeout: 600_000 })
    await h.page.keyboard.press('Space')
    await h.step(1)
    await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
    for (let i = 0; i < 4 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(1) }
  }
  const kept = (): Promise<string | null> => h.js(() => localStorage.getItem('dinopark.ownWay')), pens = (): Promise<number> => h.js((run) => run.run().park.pens.length)
  await open('3')
  h.log('list', await h.says('.fb-pal'), '| framed:', await h.js(() => [...document.querySelectorAll<HTMLElement>('.fb-pal .wanted')].map((e) => e.innerText).join()))
  await h.click('.fb-pal [data-id^="pen.gallimimus"]')
  await h.hover([760, 520])
  await h.step(0.5)
  h.log('in hand', await h.says('.fb-pal .turn'))
  await h.shot('no-gold')
  await h.page.keyboard.down('f')
  await h.step(0.6)
  await h.shot('key-held')
  await h.page.keyboard.up('f')
  await h.step(0.3)
  await h.click('.fb-pal .ask')
  h.log('asked', await h.says('.fb-pal .ask'))
  await h.page.keyboard.press('Escape')
  // By his own hand: the third that does as well elsewhere.
  await open('2')
  h.log('with two', await h.says('.fb-pal'), '| framed:', await h.js(() => [...document.querySelectorAll<HTMLElement>('.fb-pal .wanted')].map((e) => e.innerText).join()))
  let tries = 0
  for (let y = 260; y < 620 && (await kept()) !== '3' && tries < 12; y += 30) for (let x = 300; x < 900 && tries < 12; x += 45) {
    if ((await kept()) === '3') break
    const n = await pens()
    if (!(await h.js(() => document.querySelector('.fb-pal .dp-tile.on') !== null))) await h.click('.fb-pal [data-id^="pen.gallimimus"]')
    await h.hover([x, y])
    const says = await h.says('.run-hand')
    if (!/in all/.test(says) || /ungry|works|Spoils/.test(says)) continue
    await h.click([x, y])
    if ((await pens()) !== n) { tries++; h.log('set down at', x, y, says, '| count', await kept()) }
    await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
  }
  for (let i = 0; i < 14 && !/do not need me/.test(await h.says('.dp-advisor .say')); i++) await h.step(1)
  h.log('assistant', await h.says('.dp-advisor .say'))
  await h.shot('said')
}
