// The slide said where a star points off the window; gold under the list; a rack's price; a guest's answer while building; a gondola's post over trees.
import type { See } from './see.ts'

const M = 24
export async function plan(h: See): Promise<void> {
  const at = async (cell: number) => h.js((run, c) => run.screenAt(c), cell)
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(11)
  await h.step(2)
  const tab = async (name: string) => { await h.click(`[data-action="tab"][data-tab="${name}"], .fb-pal button:has-text("${name === 'garden' ? 'Garden' : name === 'rides' ? 'Rides' : 'Animals'}")`) }
  h.log(await h.js((run) => JSON.stringify({ pens: run.run().park.pens.map((p: any) => `${p.id} ${p.name} ${p.corner}`), decor: run.run().park.decor?.length ?? 0, cash: run.run().park.cashM })))
  // Near by, at a corner of the zoo.
  await h.js((run) => run.look(-220, 120, 2))
  await h.step(1)
  await tab('garden')
  await h.click('.fb-pal .dp-tile:has-text("Hedge")')
  await h.page.mouse.move(760, 420)
  await h.step(1)
  h.log('star', await h.js(() => { const e = document.querySelector('.dp-edge:not([hidden])') as HTMLElement | null; return e && `${e.className} ${e.style.left} ${e.style.top}` }))
  for (let i = 0; i < 6; i++) { await h.step(0.5); const s = await h.says('.dp-advisor .say'); if (s.includes('arrow keys')) { h.log('said after', (i + 1) * 0.5, s); break } }
  await h.shot('slide-said')
  // The star goes there; then the ground is pulled until the gold lies under the list, with nothing in hand.
  if (await h.page.locator('.dp-edge:not([hidden])').count()) await h.click('.dp-edge:not([hidden])')
  await h.step(2)
  await h.shot('gold-there')
  await h.page.keyboard.press('Escape')
  await h.step(0.3)
  await h.page.mouse.move(700, 480)
  await h.page.mouse.down()
  await h.page.mouse.move(400, 470, { steps: 5 })
  await h.page.mouse.move(150, 460, { steps: 5 })
  await h.step(0.2)
  await h.page.mouse.up()
  await h.step(0.5)
  await h.shot('pulled-aside')
  await h.click('.fb-pal .dp-tile:has-text("Hedge")')
  await h.step(1.5)
  await h.page.mouse.move(760, 520)
  await h.step(0.5)
  await h.shot('gives-way')
  await h.page.keyboard.press('Escape')
  // A guest asked, and then a rack in hand.
  const guest = await h.js((run) => { const p = run.run().parties.find((x: any) => x.doing === 'walk' || x.doing === 'look'); return p ? (run.watch(p.id, 1), p.id) : null })
  await h.step(1)
  h.log('guest', guest)
  for (const [x, y] of [[640, 400], [640, 392], [648, 404], [632, 396]] as const) { await h.click([x, y]); if ((await h.says('.run-said')) !== '') break }
  h.log('asked', await h.says('.run-said'))
  await h.click('.fb-pal .dp-tile:has-text("Rack")').catch(() => h.log('no rack'))
  const pen = await h.js((run) => run.run().park.pens[0].corner)
  await h.js((run) => run.look(0, 0, 2))
  await h.step(0.6)
  const p = await at(pen + 1 + 2 * 60)
  if (p) await h.hover([p.x, p.y])
  await h.step(0.6)
  h.log('rack in hand', await h.says('.run-hand'), '| still asked:', await h.says('.run-said'))
  await h.shot('rack')
  await h.page.keyboard.press('Escape')
  void M
}
