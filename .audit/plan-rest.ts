// What was not looked at: the look over the fence from near, a tower's sign clicked and pointed at, a plate's count, a ride's colour page.
import type { See } from './see.ts'

const W = 30
export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(9)
  await h.step(1)
  // A viewing tower wherever one is offered.
  const tower = await h.js((run) => { for (const p of run.run().park.pens) if (run.act({ type: 'tower', id: p.id })) return p.name; return null })
  h.log('tower', tower, await h.js((run) => run.run().park.pens.map((p: any) => `${p.name}${p.tower ? ` tower ${p.tower}` : ''}`).join()))
  // A statue with a plate.
  const spot = await h.js((run) => { const p = run.run().park; for (let c = 0; c < 600; c++) if (p.kind[c] === 0 && p.terrain[c] === 'open') { const s = (Math.floor(c / 30) * 4 + 1) * 120 + (c % 30) * 4 + 1; const at = run.screenAt(c); if (at && at.x > 420 && at.x < 900 && at.y > 250 && at.y < 560 && run.act({ type: 'decor', put: [{ kind: 'statue', spot: s, turn: 'south', look: 1, ink: 0, of: p.pens[0].id }], take: [] })) return c } return null })
  h.log('statue on', spot)
  await h.step(0.5)
  if (spot !== null) {
    const at = await h.js((run, c) => run.screenAt(c), spot)
    for (const [dx, dy] of [[0, 0], [0, -12], [6, 4], [-8, 0]] as const) { await h.click([at.x + dx, at.y + dy]); if (await h.page.locator('.gd-plate').count()) break }
    if (await h.page.locator('.gd-plate').count()) {
      await h.page.locator('.gd-plate').click()
      await h.page.keyboard.type('She tried the fence once. Then she had', { delay: 5 })
      await h.step(0.2)
      h.log('count', await h.says('.dp-full'))
      await h.page.keyboard.type(' lunch.', { delay: 5 })
      await h.step(0.2)
      h.log('count', await h.says('.dp-full'), '|', await h.js(() => (document.querySelector('.gd-plate') as HTMLInputElement)?.value))
      await h.shot('plate')
      await h.page.keyboard.press('Enter')
      await h.page.keyboard.press('Escape')
    }
  }
  // The tower's sign.
  const pen = await h.js((run) => { const p = run.run().park.pens.find((x: any) => x.tower); return p ? { corner: p.corner, name: p.name } : null })
  if (pen) {
    const at = await h.js((run, c) => run.screenAt(c), pen.corner + 1 + W)
    let seen = false
    for (let y = -120; y < 90 && !seen; y += 8) for (let x = -110; x < 130 && !seen; x += 10) {
      await h.page.mouse.move(at.x + x, at.y + y)
      await h.js((run) => run.step(0.05))
      const s = await h.says('.run-tip')
      if (s.includes('viewing tower')) { seen = true; h.log('sign', s); await h.page.mouse.click(at.x + x, at.y + y); await h.step(0.6); h.log('its card', (await h.says('.run-animal')).slice(0, 90)); await h.shot('leaf') }
    }
  }
  await h.page.keyboard.press('Escape')
  // A ride's card and its colours.
  await h.click('.fb-pal button:has-text("Rides")')
  await h.step(0.4)
  const row = h.page.locator('.fb-pal .dp-tile')
  h.log('rides', await row.allInnerTexts())
  const own = h.page.locator('.fb-pal .dp-tile[data-id^="coaster:"], .fb-pal .dp-tile[data-id^="line:"]')
  if (await own.count()) {
    await own.last().click()
    await h.step(1)
    const colours = h.page.locator('.run-ride button:has-text("colours")')
    if (await colours.count()) await colours.first().click()
    await h.step(0.6)
    h.log('name at', await h.js(() => { const b = document.querySelector('.run-ride input')?.getBoundingClientRect(); return b && [b.left, b.top, b.right, b.bottom].map(Math.round).join() }))
    await h.shot('colours')
  }
}
