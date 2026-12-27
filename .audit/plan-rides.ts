// Points 6 and 7 on day-7's island of day 6: the gondola's line, one statue a press, the drawn animal's strip, the ride's card and the board.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const land = 'landing'
  await h.step(6)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  await h.page.keyboard.press('Space')
  await h.look(land, 14, 11, 190)
  await h.step(3)
  h.log('strip new', await h.says('.wantstrip'))
  await h.shot('strip-new')
  await h.page.waitForTimeout(12_500)
  await h.step(3)
  h.log('strip', await h.says('.wantstrip'), JSON.stringify(await h.js(() => { const b = document.querySelector('.wantstrip')!.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)] })))
  await h.shot('strip-low')
  const box = await h.js(() => { const b = document.querySelector('.wantstrip')!.getBoundingClientRect(); return { x: b.left + 40, y: b.top + 20 } })
  await h.page.mouse.move(box.x, box.y); await h.step(3)
  h.log('strip under the pointer', JSON.stringify(await h.js(() => { const b = document.querySelector('.wantstrip')!.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)] })))
  await h.page.mouse.move(640, 500); await h.step(2)

  // One statue a press.
  const pieces = (): Promise<number> => h.js((g) => g.isle().areas[0].site.decor.filter((d: any) => d.kind === 'statue').length)
  await h.press('.ar .tabs button', 'Garden'); await h.step(3)
  h.log('statue', await h.press('.ar .tools .dp-tile', 'Statue')); await h.step(3)
  const was = await pieces()
  let at: readonly [number, number] | null = null
  for (let y = 300; y < 700 && !at; y += 30) for (let x = 420; x < 900 && !at; x += 40) { await h.page.mouse.move(x, y); await h.step(1); const t = await h.says('.ar .tip'); if (/\$1\.5M/.test(t) && !/no\b/.test(t)) { await h.page.mouse.click(x, y); await h.step(1); if (await pieces() > was) at = [x, y] } }
  h.log('set at', at, was, await pieces(), 'tip', await h.says('.ar .tip'), 'floats', await h.says('.ar .float'))
  await h.shot('statue-stands')
  for (const d of [0, 25, 60]) { await h.page.mouse.move(at![0] + d, at![1] + d); await h.step(1); await h.page.mouse.click(at![0] + d, at![1] + d); await h.step(1) }
  h.log('after three more presses', await pieces(), await h.says('.gd-ask'))
  await h.page.keyboard.press('Escape'); await h.step(3)

  // The test ride of a line that stands, and the board over its card.
  await h.press('.ar .tabs button', 'Rides'); await h.step(3)
  h.log('ride', await h.press('.ar .tools .dp-tile', 'Four Seasons')); await h.step(6)
  await h.shot('ride-card')
  h.log('rides', await h.press('.run-ride [data-action="ride"]')); await h.step(12)
  h.log('board', await h.js(() => (document.querySelector('.run-ask') as HTMLElement).style.clipPath), JSON.stringify(await h.js(() => [document.querySelector('.run-ask')!, document.querySelector('.run-ride')!].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round) }))))
  await h.shot('riding')
  await h.press('.run-ride [data-action="skip"]'); await h.step(3)
  await h.press('.run-ride [data-action="x"]'); await h.step(3)

  // A new line: past a path, a second press, and the gold tower.
  await h.look(land, 14, 11, 230)
  h.log('line', await h.press('.ar .tools .dp-tile', 'One more')); await h.step(4)
  const words = (): Promise<string> => h.says('.fb-tip, .dp-tip, .run-hand, .ar .tip')
  let first = false
  const seen = new Set<string>()
  const wants: Record<string, RegExp> = { beside: /beside the path/, gold: /gold tower/, whole: /last station/, nowhere: /Nothing in reach/ }
  for (let y = 520; y > 240 && !first; y -= 35) for (let x = 420; x < 760 && !first; x += 45) { await h.page.mouse.move(x, y); await h.step(1); const t = await words(); if (!t || /no ground|in the way|wants flat/i.test(t)) continue; await h.page.mouse.click(x, y); await h.step(2); first = /so far/.test(await h.says('.ar .tools')) }
  h.log('first station', first, (await h.says('.ar .tools')).slice(0, 200))
  let pressed = 0
  for (let y = 230; y < 720; y += 26) for (let x = 330; x < 960; x += 34) {
    await h.page.mouse.move(x, y); await h.step(1)
    const t = await words()
    for (const [k, r] of Object.entries(wants)) if (r.test(t) && !seen.has(k)) {
      seen.add(k); h.log(k, x, y, t); await h.shot(`line-${k}`)
      if (k === 'beside') { await h.page.mouse.click(x, y); await h.step(2); pressed++; const again = await words(); h.log('after one press there', again); await h.shot('line-second'); await h.page.mouse.click(x, y); await h.step(4); h.log('after two', (await h.says('.run-ride')).slice(0, 160)); await h.shot('line-ended'); await h.page.keyboard.press('z'); await h.step(3); h.log('Z', (await words()).slice(0, 120)) }
    }
  }
  h.log('seen', [...seen], pressed)
}
