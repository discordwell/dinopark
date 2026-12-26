// the card, the strip's line, the leave card, the last card and the island with the photograph, on the real page and not headless: node .audit/over.ts OUT 'QUERY'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { driveBuild } from '../tools/drive.ts'
import type { RunHooks } from '../src/game/running/runGame.ts'

type W = { __run?: RunHooks; __areas?: unknown }
const [, , out = 'shots/over', query = ''] = process.argv
mkdirSync(out, { recursive: true })
await driveBuild(2400, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  let k = 0
  const shoot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${String(++k).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 80 }) }
  await page.goto(url(`index.html?day=run&${query}&escape=none`))
  await page.waitForFunction(() => (window as W).__run !== undefined, undefined, { timeout: 900_000 })
  await page.evaluate(() => {
    const run = (window as W).__run!, r = run.run()
    let days = 0
    while ((r.stage !== 'closing' || (r.move?.month ?? 0) < 3) && days++ < 20) { run.skip(1080 - (run.run().tick % 1080) + 80); if (r.sealed) run.enter({ kind: 'open' } as never) }
    run.step(0.05)
  })
  await page.waitForTimeout(4000)
  const press = (sel: string): Promise<unknown> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); b?.click(); return b?.textContent ?? `no ${s}` }, sel)
  // Letters away first.
  for (let i = 0; i < 6; i++) { await press('.run-post button'); await page.waitForTimeout(900) }
  console.log('strip', await page.evaluate(() => document.querySelector('.run-money')?.textContent))
  console.log(await press('[data-do=lastDay]'))
  await page.waitForTimeout(2500)
  await shoot('card')
  // A float for the last, two places in the sky, the coaster, this month.
  const card = async (sel: string): Promise<void> => { console.log(sel, await press(`.run-last ${sel}`)); await page.waitForTimeout(500) }
  await card('.row.last button[data-action=how]')
  await card('.pick button[data-action=who]:not(.on)')
  await card('button[data-action=up]:last-of-type')
  await card('button[data-action=sky]:not(.on)')
  await card('button[data-action=sky]:not(.on)')
  await card('button[data-action=ride]:not(.on)')
  await card('button[data-action=month][data-id="0"]')
  await page.waitForTimeout(1500)
  await shoot('card-full')
  await card('.go')
  await page.waitForTimeout(1500)
  console.log('named', JSON.stringify(await page.evaluate(() => (window as W).__run!.run().lastDay)))
  await press('[data-do=move]')
  await page.waitForTimeout(1200)
  await shoot('leave')
  await press('.run-leave [data-action=x]')
  await page.waitForTimeout(500)
  await page.evaluate(() => { const run = (window as W).__run!; run.skip(1003 - (run.run().tick % 1080)); run.speed(0) })
  await page.waitForFunction(() => (window as W).__run!.keepsake() !== null, undefined, { timeout: 900_000 })
  const kept = await page.evaluate(() => (window as W).__run!.keepsake()!)
  console.log('kept', kept.says, kept.url.length)
  writeFileSync(join(out, '90-keepsake.jpg'), Buffer.from(kept.url.split(',')[1]!, 'base64'))
  await page.evaluate(() => { const run = (window as W).__run!; run.skip(1080 - (run.run().tick % 1080) + 40) })
  await page.waitForTimeout(5000)
  console.log('advisor', await page.evaluate(() => document.querySelector('.dp-advisor')?.textContent))
  await page.evaluate(() => (window as W).__run!.enter({ kind: 'move' } as never))
  await page.waitForSelector('.mv .card', { timeout: 600_000 })
  await page.waitForTimeout(3000)
  for (let i = 0; i < 4 && !(await page.$('.mv .photo')); i++) { await press('.mv .go'); await page.waitForTimeout(2500) }
  await shoot('last-card')
  console.log('last card', await page.evaluate(() => document.querySelector('.mv')?.textContent))
  await press('.mv .go')
  await page.waitForFunction(() => (window as W).__areas !== undefined, undefined, { timeout: 900_000 })
  await page.waitForTimeout(12_000)
  // In to the hotel, and its photograph clicked.
  console.log('view', await page.evaluate(() => { const a = (window as unknown as { __areas: { view(): { x: number; z: number; half: number }; look(v: unknown): void } }).__areas, v = a.view(); a.look({ ...v, x: v.x - 175, z: v.z - 60, half: 62 }); return JSON.stringify([v, a.view()]) }))
  await page.waitForTimeout(6000)
  await shoot('island')
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('.run-post button').forEach((b) => b.click()))
  for (const [x, y] of Array.from({ length: 48 }, (_, i) => [330 + (i % 8) * 85, 190 + Math.floor(i / 8) * 85] as const)) { await page.mouse.click(x, y); await page.waitForTimeout(500); if (await page.evaluate(() => document.querySelector<HTMLElement>('.isle-keepsake')?.hidden === false)) { console.log('held up at', x, y); break } }
  await shoot('held-up')
})
