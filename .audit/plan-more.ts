// Gold under the list gives way; a rack's price; a post over trees; the animal looking over its fence, near, and its card; an escape with everybody sent out, and what is said of it.
import type { See } from './see.ts'

const W = 30
export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(10.2)
  await h.step(2)
  const tab = (name: string) => h.click(`.fb-pal button:has-text("${name}")`)
  await tab('Garden')
  await h.click('.fb-pal .dp-tile:has-text("Hedge")')
  await h.step(1)
  if (await h.page.locator('.dp-edge:not([hidden])').count()) { await h.click('.dp-edge:not([hidden])'); await h.step(1.5) }
  const gold = await h.js((run) => run.screenAt(362))
  await h.page.keyboard.press('Escape')
  await h.step(0.3)
  if (gold) {
    await h.page.mouse.move(700, 560)
    await h.page.mouse.down()
    await h.page.mouse.move(700 - (gold.x - 110) / 2, 560, { steps: 5 })
    await h.page.mouse.move(700 - (gold.x - 110), 560, { steps: 5 })
    await h.step(0.2)
    await h.page.mouse.up()
    await h.step(0.5)
  }
  h.log('gold before', JSON.stringify(await h.js((run) => run.screenAt(362))))
  await h.click('.fb-pal .dp-tile:has-text("Hedge")')
  await h.step(1.5)
  h.log('gold after', JSON.stringify(await h.js((run) => run.screenAt(362))))
  await h.hover([760, 520])
  await h.shot('gives-way')
  await h.page.keyboard.press('Escape')
  // A rack over a pen: what it costs and brings.
  await h.js((run) => run.look(0, 0, 4))
  await h.step(0.6)
  await h.click('.fb-pal .dp-tile:has-text("Rack")')
  const pens = await h.js((run) => run.run().park.pens.map((p: any) => ({ id: p.id, corner: p.corner, name: p.name })))
  for (const p of pens) {
    const at = await h.js((run, c) => run.screenAt(c), p.corner + 1 + W)
    if (!at || at.x < 260 || at.x > 1040 || at.y < 170 || at.y > 700) continue
    await h.hover([at.x, at.y])
    await h.step(0.4)
    h.log('rack in', p.name, ':', await h.says('.run-hand'))
  }
  await h.shot('rack')
  await h.page.keyboard.press('Escape')
  // Whoever goes next, near, and its card.
  const next = await h.js((run) => { const r = run.run(); return r.lastOut })
  h.log('last out', next)
  await h.click('.threat')
  await h.step(4)
  h.log('threat', await h.says('.run-threatens'))
  await h.shot('looks-over')
  const named = ((await h.says('.run-threatens .who b')).split(' | ')[0] ?? '').trim(), pen = pens.find((p: any) => p.name === named)
  await h.click('.run-threatens [data-action="x"]')
  if (pen) {
    const at = await h.js((run, c) => run.screenAt(c), pen.corner + 1 + W)
    if (at) await h.click([at.x, at.y])
    await h.step(5)
    h.log('card', await h.says('.run-animal'))
    await h.shot('card')
  }
}
