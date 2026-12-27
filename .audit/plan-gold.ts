// The gold tower where none stands as he points, and the ride's card under the board, on day-7's island of day 6.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const land = 'landing'
  await h.step(6)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  await h.page.keyboard.press('Space')
  await h.page.waitForTimeout(12_500)
  await h.look(land, 15, 10, 250)
  await h.press('.ar .tabs button', 'Rides'); await h.step(3)
  await h.press('.ar .tools .dp-tile', 'Four Seasons'); await h.step(6)
  await h.press('.run-ride [data-action="ride"]'); await h.step(12)
  h.log('board', await h.js(() => (document.querySelector('.run-ask') as HTMLElement).style.clipPath), JSON.stringify(await h.js(() => [document.querySelector('.run-ask')!, document.querySelector('.run-ride')!].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round) }))))
  await h.shot('riding')
  await h.press('.run-ride [data-action="skip"]'); await h.step(3)
  await h.press('.run-ride [data-action="x"]'); await h.step(3)
  await h.look(land, 15, 10, 250)
  await h.press('.ar .tools .dp-tile', 'One more'); await h.step(4)
  const words = (): Promise<string> => h.says('.fb-tip, .dp-tip, .run-hand, .ar .tip')
  const clear = (p: { x: number; y: number }): boolean => p.x > 240 && p.x < 1050 && p.y > 180 && p.y < 690
  let first = false
  for (let y = 17; y > 5 && !first; y--) for (let x = 8; x < 24 && !first; x++) { const p = await h.at(land, x + 0.5, y + 0.5); if (!clear(p)) continue; await h.page.mouse.move(p.x, p.y); await h.step(1); const t = await words(); if (!t || /no ground|in the way|wants flat/i.test(t)) continue; await h.page.mouse.click(p.x, p.y); await h.step(2); first = /so far/.test(await h.says('.ar .tools')) }
  h.log('first', first)
  const seen = new Set<string>()
  let shots = 0
  for (let round = 0; round < 3; round++) {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) {
      const p = await h.at(land, x + 0.5, y + 0.5)
      if (!clear(p)) continue
      await h.page.mouse.move(p.x, p.y); await h.step(1)
      const t = await words()
      if (/gold tower|Nothing in reach/.test(t)) { const k = t.replace(/\$[\d.]+[MK]/g, '$'); if (!seen.has(k)) { seen.add(k); h.log('round', round, x, y, t); if (shots++ < 4) await h.shot(`gold-${round}-${x}-${y}`) } }
    }
    // One tower more, somewhere to the side, and again.
    let set = false
    for (let y = 4; y < 18 && !set; y++) for (let x = 6 + round * 5; x < 26 && !set; x += 3) { const p = await h.at(land, x + 0.5, y + 0.5); if (!clear(p)) continue; await h.page.mouse.move(p.x, p.y); await h.step(1); const t = await words(); if (/so far/.test(t) && !/beside the path|last station/.test(t)) { await h.page.mouse.click(p.x, p.y); await h.step(2); set = true; h.log('a tower at', x, y) } }
  }
  h.log('refusals seen', seen.size)
}
