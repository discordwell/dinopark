// The gold square from as far as the wheel goes, with its mark, and under the assistant's words; the third kind set down by a press on it; and the evening they come.
// node .audit/see.ts OUT plan-been.ts 'seed=15'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  const pen = (species: string, corner: number, turn: string): Promise<boolean> => h.js((run, a: any) => run.act({ type: 'pen', species: a.species, fence: 'wire', corner: a.corner, turn: a.turn }), { species, corner, turn })
  await pen('stegosaurus', 361, 'south')
  await pen('triceratops', 396, 'west')
  await h.click('.run-post button')
  await h.step(1)
  await h.js((run) => { for (let i = 0; i < 4000 && !run.run().further; i++) { run.skip(5); run.step(0.01) } run.step(0.4) })
  await h.step(1)
  await h.click('[data-further=come]')
  await h.step(1)
  await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
  await h.step(0.3)
  await h.click('.fb-pal [data-id^="pen.gallimimus"]')
  for (let i = 0; i < 8; i++) { await h.page.mouse.move(700, 420); await h.page.mouse.wheel(0, 100); await h.step(0.2) }
  await h.hover([900, 420])
  await h.step(0.5)
  const pin = (): Promise<any> => h.js(() => { const b = document.querySelector<HTMLElement>('.fb-marks .dp-edge:not([hidden])'); return b && { cls: b.className, x: b.getBoundingClientRect().left + 15, y: b.getBoundingClientRect().top + 15 } })
  h.log('pin from afar', JSON.stringify(await pin()))
  await h.shot('gold-farthest')
  // Nearer again, and the map pulled down until the gold lies under his words.
  for (let i = 0; i < 6; i++) { await h.page.mouse.move(700, 420); await h.page.mouse.wheel(0, -100); await h.step(0.2) }
  await h.step(0.3)
  for (let i = 0; i < 14; i++) {
    const box = await h.js(() => { const a = document.querySelector('.dp-advisor')!, b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, faint: a.className } }) as any
    if (box.faint.includes('faint')) break
    await h.page.keyboard.down('w'); await h.step(0.12); await h.page.keyboard.up('w'); await h.step(0.1)
  }
  await h.step(0.4)
  h.log('under his words', JSON.stringify(await pin()), await h.js(() => document.querySelector('.dp-advisor')!.className))
  await h.shot('gold-under')
  // A press where the gold is, through his words.
  const gold = await h.js(() => { const b = document.querySelector('.dp-advisor .say')!.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }) as [number, number], n = await h.js((run) => run.run().park.pens.length)
  await h.hover(gold)
  await h.click(gold)
  h.log('pens', n, await h.js((run) => run.run().park.pens.length), 'kinds', JSON.stringify(await h.js((run) => run.run().park.pens.map((p: any) => p.species))), '|', await h.says('.run-money .comes'))
  if ((await h.js((run) => run.run().park.pens.length)) === n) await h.js((run) => { const r = run.run(); for (let c = 0; c < 900 && r.park.pens.length < 3; c++) for (const turn of ['south', 'west', 'north', 'east']) if (run.act({ type: 'pen', species: 'gallimimus', fence: 'wire', corner: c, turn })) return c; return -1 })
  await h.page.keyboard.press('Escape')
  await h.js((run) => { for (let i = 0; i < 9000 && !(run.run().further?.shown !== undefined); i++) { if (run.run().escape) void run.answer(); run.skip(5) } run.step(0.2) })
  for (let i = 0; i < 6 && !(await h.says('.run-card.party')); i++) await h.step(1)
  await h.step(0.6)
  h.log('they have been', JSON.stringify(await h.js((run) => run.run().further)), '|', await h.says('.run-post'))
  await h.shot('been')
  await h.skipTo(8)
  await h.step(1)
  h.log('the morning after', await h.says('.run-came'), '|', await h.says('.run-money'))
}
