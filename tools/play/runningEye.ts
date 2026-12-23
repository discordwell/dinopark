/**
 * The running zoo looked at closely, headless and as fast as the page draws: what is done and shot is said in order.
 *
 *   node tools/play/runningEye.ts <outDir> '<query>' step:8 near:cabin shot:riders click:640,400 js:'__run.run().parties.length' ...
 *
 * step:<seconds> of the page; tick:<n> the clock alone; shot:<name>; click, right and move at <x>,<y>; wheel:<dy>,<x>,<y>;
 * key:<key>; drag:<x>,<y>,<x>,<y>; js:<expression> printed; near:cabin zooms in to a cabin with people in it.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild } from '../drive.ts'

declare global {
  interface Window { __run?: RunHooks }
}
const [out = 'shots/eye', query = 'day=run', ...acts] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
await driveBuild(3100 + (process.pid % 300), async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(url(`index.html?${query}&headless=1`))
  await page.waitForFunction(() => window.__run !== undefined, undefined, { timeout: 120_000 })
  const step = (s: number): Promise<void> => page.evaluate((sec) => { for (let t = 0; t < sec; t += 0.1) window.__run!.step(Math.min(0.1, sec - t)) }, s)
  await step(0.3)
  let n = 0
  for (const a of acts) {
    const [verb = '', rest = ''] = [a.slice(0, a.indexOf(':')), a.slice(a.indexOf(':') + 1)]
    const [p = 0, q = 0, r = 0, s = 0] = rest.split(',').map(Number)
    if (verb === 'step') await step(p)
    else if (verb === 'tick') await page.evaluate((k) => window.__run!.skip(k), p)
    else if (verb === 'shot') { await step(0.05); const file = join(out, `${String(++n).padStart(2, '0')}-${rest}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 86 }); console.log(file) }
    else if (verb === 'move') { await page.mouse.move(p, q); await step(0.15) }
    else if (verb === 'click') { await page.mouse.move(p, q); await step(0.1); await page.mouse.click(p, q); await step(0.15) }
    else if (verb === 'right') { await page.mouse.click(p, q, { button: 'right' }); await step(0.1) }
    else if (verb === 'wheel') { await page.mouse.move(q, r); await page.mouse.wheel(0, p); await step(0.15) }
    else if (verb === 'key') { await page.keyboard.press(rest); await step(0.1) }
    else if (verb === 'drag') { await page.mouse.move(p, q); await step(0.1); await page.mouse.down(); await page.mouse.move((p + r) / 2, (q + s) / 2, { steps: 4 }); await step(0.1); await page.mouse.move(r, s, { steps: 4 }); await step(0.15); if (!process.env.HOLD) await page.mouse.up(); await step(0.1) }
    else if (verb === 'js') console.log(rest, '=', JSON.stringify(await page.evaluate(rest)))
    else if (verb === 'near') {
      // A cabin with people in it, brought to the middle and gone in on.
      const at = await page.evaluate(() => { const r = window.__run!.run(), p = r.parties.find((x) => x.doing === 'ride'); return p ? window.__run!.riderAt(p.id) : null })
      console.log('near', JSON.stringify(at))
      if (!at) continue
      for (let k = 0; k < p || k < 3; k++) { const now = await page.evaluate(() => { const r = window.__run!.run(), x = r.parties.find((y) => y.doing === 'ride'); return x ? window.__run!.riderAt(x.id) : null }) ?? at; await page.mouse.move(now.x, now.y); await page.mouse.wheel(0, -100); await step(0.05) }
    }
  }
})
