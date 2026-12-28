// Usage: node tools/look/months.ts OUT [--zoo='seed=5&played=careful&days=13&coasters=good'] [--isle='seed=1&days=16']
// What R441 looks like on the built page: the one button for an evening and its card, a month in which one is called, by its light from day to dark and to the next month; and the great night, as it
// comes by daylight on a scripted island and the light goes while people run; and, once that night is behind him, he on his feet among his guests, by day and as the light goes on an evening he has called. `DRIVE_NO_BUILD=1` where dist/ is built.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { MONTH_TICKS, months } from '../../src/core/running/clock.ts'
import { ownDayView } from '../../src/core/view/ownDayView.ts'
import { driveBuild } from '../drive.ts'

declare global { interface Window { __run?: RunHooks; __areas?: AreasHooks } }
const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/months'
const flag = (name: string, usual: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? usual
const zoo = flag('zoo', 'seed=5&played=careful&days=13&coasters=good'), isle = flag('isle', 'seed=1&days=16')
mkdirSync(out, { recursive: true })

await driveBuild(2400, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  let n = 0
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${String(++n).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 82, timeout: 300_000 }); console.log('shot', name) }
  const press = async (sel: string): Promise<boolean> => { const b = page.locator(`${sel}:visible`).first(); if (!(await b.count())) { console.log(`NOTHING TO PRESS: ${sel}`); return false } await b.evaluate((e) => (e as HTMLElement).click()); return true }

  await page.goto(url(`index.html?day=run&headless=1&${zoo}`))
  await page.waitForFunction(() => window.__run !== undefined, undefined, { timeout: 300_000, polling: 200 })
  const step = (seconds: number): Promise<void> => page.evaluate((s) => { for (let left = s; left > 0.001; left -= 0.1) window.__run!.step(0.1) }, seconds)
  /** On to this share of a month so many on from this one, whatever got out on the way brought home. */
  const to = async (on: number, share: number): Promise<void> => {
    const at = await page.evaluate(([m, s, d]) => (Math.floor(window.__run!.run().tick / m!) + d!) * m! + s!, [MONTH_TICKS, months(share), on])
    for (let i = 0; i < 40; i++) {
      const left = await page.evaluate(async (t) => { const h = window.__run!; h.skip(t - h.run().tick); if (h.run().escape) await h.answer(); return t - h.run().tick }, at)
      if (left <= 0) break
    }
    await step(0.6)
  }
  await to(1, 0.05)
  await shot('zoo-day')
  if (await press('[data-b="book:money"]')) { await step(0.3); await shot('money'); await press('[data-b="book:money"]') }
  await press('[data-b="sign:evenings"]')
  await step(0.3)
  if (await press('[data-b="tile:evening"]')) {
    await step(0.3)
    await shot('evening-card')
    if (await press('[data-action="other"]')) { await step(0.3); await shot('evening-card-other'); await press('[data-action="other"]'); await step(0.3) }
    await press('.run-eve [data-action="night"][data-id="0"]')
    await step(0.2)
    await press('.run-eve .go')
    await step(0.3)
    console.log('hung:', await page.evaluate(() => JSON.stringify(window.__run!.run().evenings?.at(-1) ?? null)))
    for (const share of [0.6, 0.72, 0.8, 0.92, 0.985]) { await to(0, share); await shot(`evening-${share}`) }
    await to(1, 0.04)
    await shot('month-after')
  }

  // On his feet (R444), an island whose night is behind him.
  await page.goto(url(`index.html?areas=1&headless=1&${isle}`))
  await page.waitForFunction(() => window.__areas !== undefined, undefined, { timeout: 300_000, polling: 200 })
  const his = await page.evaluate(([to, m]) => { const h = window.__areas!, r = h.run(); r.isle = { ...r.isle, cashM: 900, big: { on: r.isle.day, came: r.isle.day } }; h.enter('landing'); h.skip(to! - (r.tick % m!)); h.step(0.4); return { isle: h.isle(), tick: h.run().tick } }, [months(0.2), MONTH_TICKS])
  const lays = ownDayView(his.isle, his.tick, null)
  if (lays) console.log('an evening called:', lays.refused, await page.evaluate((asked) => window.__areas!.act({ do: 'ownDay', asked }), { ...lays.asked, ahead: 2 }))
  /** On to this tick, whatever got out on the way brought home. */
  const on = (tick: number): Promise<void> => page.evaluate((t) => { const h = window.__areas!; for (let i = 0; i < 60 && h.run().tick < t; i++) { h.skip(t - h.run().tick); if (h.run().escape) h.answer() } }, tick)
  const eve = (Math.floor(his.tick / MONTH_TICKS) + 2) * MONTH_TICKS
  await on(eve + months(0.3))
  await page.evaluate(() => {
    const h = window.__areas!, all = h.seat.guests(), near = (p: { x: number; z: number }): number => all.filter((q) => Math.hypot(p.x - q.x, p.z - q.z) < 12).length
    const at = [...all].sort((a, b) => near(b) - near(a))[0]
    if (at) h.seat.stand(at.x, at.z)
    for (let k = 0; k < 60; k++) h.step(0.1)
  })
  console.log('on his feet:', await page.evaluate(() => JSON.stringify([window.__areas!.seat.on(), window.__areas!.seat.where(), window.__areas!.seat.guests().length])))
  await shot('walks-day')
  for (const share of [0.8, 0.9, 0.98]) {
    await on(eve + months(share))
    await page.evaluate(() => { for (let k = 0; k < 20; k++) window.__areas!.step(0.1) })
    await shot(`walks-${share}`)
  }

  await page.goto(url(`index.html?areas=1&headless=1&${isle}`))
  await page.waitForFunction(() => window.__areas !== undefined, undefined, { timeout: 300_000, polling: 200 })
  await page.evaluate(([to, m]) => { const h = window.__areas!, r = h.run(); r.isle = { ...r.isle, big: { on: r.isle.day + 1, came: null } }; h.enter('landing'); h.skip(to! - (r.tick % m!)) }, [months(0.2), MONTH_TICKS])
  // Until it finds a calm moment of its month: a frame of play at a time.
  let came = false
  for (let i = 0; i < 400 && !came; i++) came = await page.evaluate(() => { const h = window.__areas!; h.step(0.4); if (h.run().escape && !h.run().cut) h.answer(); return h.run().cut })
  console.log('the night came:', came, await page.evaluate((m) => (window.__areas!.run().tick % m) / m, MONTH_TICKS))
  // After that the page is the night's.
  for (let i = 0; i < 5; i++) { await shot(`night-comes-${i}`); await page.evaluate(() => { for (let k = 0; k < 10 && window.__areas; k++) window.__areas.step(0.1) }) }
})
