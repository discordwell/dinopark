// Points 1 to 4 on day-7's island of day 6: the resort's name, the pairs that rest, the list's tabs, a press while the map glides.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const land = 'landing'
  await h.step(6)
  h.log('areas', await h.js((g) => g.isle().areas.map((a: any) => `${a.id}: ${a.resorts.map((r: any) => `${r.id} ${r.name} at ${r.corner % 30},${Math.floor(r.corner / 30)} ${r.turn}`)}`)))
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  await h.page.keyboard.press('Space')
  // The two resorts, near and from over the area, and the card of one of them.
  await h.look(land, 28.5, 16.5, 90)
  await h.step(3)
  await h.shot('resort-near')
  await h.look(land, 18.5, 7.5, 90)
  await h.step(3)
  await h.shot('resort-near2')
  const at = await h.at(land, 18.5, 7.5)
  await h.page.mouse.move(at.x, at.y); await h.step(1); await h.page.mouse.click(at.x, at.y); await h.step(4)
  h.log('card', await h.says('.ar .card'), '| field', await h.js(() => document.querySelector<HTMLInputElement>('.ar .card input')?.value))
  await h.shot('resort-card')
  await h.page.locator('.ar .card input').fill('Lake House & Bramble')
  await h.page.keyboard.press('Enter')
  await h.step(4)
  h.log('named', await h.js((g) => g.isle().areas[0].resorts.map((r: any) => r.name)), await h.js(() => document.querySelector<HTMLInputElement>('.ar .card input')?.value))
  await h.page.locator('.ar .card input').fill('  ')
  await h.page.keyboard.press('Enter')
  await h.step(4)
  h.log('none', await h.js((g) => g.isle().areas[0].resorts.map((r: any) => r.name)), await h.js(() => document.querySelector<HTMLInputElement>('.ar .card input')?.value), await h.says('.dp-no'))
  await h.press('.ar .card .x')
  // From over the whole landing.
  await h.look(land, 15, 10, 260)
  await h.step(3)
  await h.shot('landing')
  // The Young list: the pairs, one let rest and back; then a full yard.
  await h.press('.ar .tabs button', 'Young'); await h.step(3)
  h.log('young', await h.says('.ar .tools'))
  await h.shot('young')
  h.log('rest', await h.press('.ar .couple .lets')); await h.step(3)
  h.log('rests', await h.says('.ar .couple'), JSON.stringify(await h.js((g) => g.isle().areas[0].brood.courting)))
  h.log('lay', await h.press('.ar .couple .lets')); await h.step(3)
  await h.js((g) => { const r = g.run(), a = r.isle.areas[0], y = a.brood.young[0]; r.isle = { ...r.isle, areas: [{ ...a, brood: { ...a.brood, young: [...a.brood.young, { ...y, key: 9000, name: 'Third', days: 0 }] } }, ...r.isle.areas.slice(1)] } })
  await h.step(3)
  h.log('full', await h.says('.ar .couple'), JSON.stringify(await h.js((g) => g.isle().areas[0].brood.courting)), 'want', JSON.stringify(await h.js((g) => g.isle().bred.want)))
  await h.shot('young-full')
  // The card of one of the two, and their page.
  const pen = await h.js((g) => { const a = g.isle().areas[0], c = a.brood.courting[1], p = a.site.pens.find((x: any) => x.id === c.a); return { x: (p.corner % 30) + 2, y: Math.floor(p.corner / 30) + 2, name: p.name } })
  await h.look(land, pen.x, pen.y, 110)
  const on = await h.at(land, pen.x, pen.y)
  await h.page.mouse.click(on.x, on.y); await h.step(6)
  h.log('animal', pen.name, await h.says('.run-animal'))
  await h.shot('animal-card')
  h.log('page', await h.press('.run-animal [data-b="match"]')); await h.step(4)
  h.log('match', (await h.says('.breed.match')).slice(-200))
  await h.shot('pair-page')
  await h.page.keyboard.press('Escape'); await h.step(2)
  await h.page.keyboard.press('Escape'); await h.step(2)
  // The list scrolled: its tabs stay.
  await h.press('.ar .tabs button', 'Animals'); await h.step(3)
  await h.page.mouse.move(100, 400); await h.page.mouse.wheel(0, 500); await h.page.waitForTimeout(300); await h.step(3)
  h.log('tabs', JSON.stringify(await h.js(() => { const t = document.querySelector('.ar .tabs')!.getBoundingClientRect(), l = document.querySelector('.ar .tools')!; return { tabs: Math.round(t.top), list: Math.round(l.getBoundingClientRect().top), scrolled: l.scrollTop } })))
  await h.shot('list-scrolled')
  // A press while the map glides: the crate in the hand, the other land clicked for.
  const crates = await h.js((g) => g.isle().crates.map((c: any) => `${c.key} ${c.name}`))
  h.log('crates', crates, await h.press('.ar .crates .tile') ?? await h.press('.ar .tools .tile', 'aptor'))
  await h.step(3)
  const pens = (): Promise<number> => h.js((g) => g.isle().areas.reduce((n: number, a: any) => n + a.site.pens.length, 0))
  const was = await pens()
  await h.js((g) => { g.enter('safari'); g.step(0.05); g.step(0.05) })
  for (const [x, y] of [[640, 420], [560, 500], [700, 360]] as const) { await h.page.mouse.move(x, y); await h.page.mouse.click(x, y) }
  h.log('pens', was, await pens(), 'said', await h.says('.dp-no'))
  await h.shot('early')
  await h.step(30)
  let set = false
  for (let y = 250; y < 650 && !set; y += 60) for (let x = 420; x < 1000 && !set; x += 60) { await h.page.mouse.move(x, y); await h.step(2); await h.page.mouse.click(x, y); await h.step(1); set = await pens() > was }
  h.log('at rest', was, await pens())
}
