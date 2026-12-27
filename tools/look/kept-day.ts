/**
 * A player's island as the page keeps it, opened by day on the built page and gone through step by step (home/door: what is said on it is so).
 *   SAVE=island.txt node tools/look/kept-day.ts OUT STEP...
 * SAVE: the browser's items as JSON, between SAVE and END or bare, standing on the island. `DRIVE_NO_BUILD=1` where dist/ is built. The clock stands from the first; a STEP is one of
 *   area:ID  look:X,Z,HALF (metres of the area in view)  whole  wait:SECONDS (of the page, the clock standing)  run:SECONDS (the clock going)  shot:NAME
 *   click:SELECTOR  at:X,Z (a press on the ground there)  page:X,Y (a press on the window)  drag:X,Z,UP,X2,Z2 (what is UP metres over X,Z pulled till it is over X2,Z2)  key:KEY  type:TEXT  wheel:N (over the middle of the window)
 *   act:JSON (an act as he would make it)  read:SELECTOR (what is written there)  js:EXPRESSION (printed)
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { areaSpec, type AreaId } from '../../src/core/data/areas.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild } from '../drive.ts'

declare global { interface Window { __areas?: AreasHooks } }
const [out = 'shots/kept-day', ...steps] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const items = JSON.parse(readFileSync(process.env.SAVE!, 'utf8').replace(/^[^{]*/, '').replace(/[^}]*$/, '')) as Record<string, string>
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  const go = page.locator('.plate button.go')
  await go.waitFor()
  await go.evaluate((e) => (e as HTMLButtonElement).click())
  await page.waitForFunction(() => window.__areas !== undefined)
  const wait = (s: number): Promise<void> => page.evaluate((n) => { for (let left = n; left > 0.001; left -= 0.05) window.__areas!.step(0.05) }, s)
  let area: AreaId = 'landing'
  await wait(0.5)
  // The clock stands: what is looked at is the hour it was kept at.
  await page.keyboard.press('Space')
  await wait(0.5)
  const press = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 6, y - 3); await page.mouse.move(x, y); await wait(0.1); await page.mouse.down(); await page.mouse.up(); await wait(0.3) }
  for (const s of steps) {
    const colon = s.indexOf(':'), what = colon < 0 ? s : s.slice(0, colon), of = colon < 0 ? '' : s.slice(colon + 1), n = of.split(',').map(Number)
    if (what === 'area') { area = of as AreaId; await page.evaluate((id) => window.__areas!.enter(id), area); await wait(1.5) }
    else if (what === 'look') { const at = areaSpec(area); await page.evaluate((v) => window.__areas!.look(v), { x: at.x + n[0]!, z: at.z + n[1]!, half: n[2]! }); await wait(0.6) }
    else if (what === 'whole') { await page.evaluate(() => window.__areas!.look({ x: 1300, z: 800, half: 900 })); await wait(1) }
    else if (what === 'wait') await wait(n[0]!)
    else if (what === 'run') { await page.keyboard.press('Space'); await wait(n[0]!); await page.keyboard.press('Space') }
    else if (what === 'shot') await page.screenshot({ path: join(out, `${of}.jpg`), type: 'jpeg', quality: 86 })
    else if (what === 'click') { const e = page.locator(of).first(); if (await e.count()) { await e.evaluate((b) => (b as HTMLElement).click()); await wait(0.4) } else console.log('NOTHING at', of) }
    else if (what === 'at') { const s_ = areaSpec(area), p = await page.evaluate(([x, z]) => window.__areas!.pageOf(x!, z!), [s_.x + n[0]!, s_.z + n[1]!]); await press(p.x, p.y) }
    else if (what === 'drag') {
      // What is so high over a place is seen before the ground so far behind it (thirty degrees, along the diagonal).
      const s_ = areaSpec(area), back = (n[2]! * Math.sqrt(3)) / Math.SQRT2, on = (x: number, z: number) => page.evaluate(([a, b]) => window.__areas!.pageOf(a!, b!), [s_.x + x - back, s_.z + z - back]), p = await on(n[0]!, n[1]!), q = await on(n[3]!, n[4]!)
      console.log('drag from', Math.round(p.x), Math.round(p.y), 'to', Math.round(q.x), Math.round(q.y), 'over', await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x!, y!); return `${e?.tagName}.${e?.className}` }, [p.x, p.y]))
      await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await wait(0.1); await page.mouse.down()
      for (let i = 1; i <= 8; i++) { await page.mouse.move(p.x + ((q.x - p.x) * i) / 8, p.y + ((q.y - p.y) * i) / 8); await wait(0.05) }
      await page.mouse.up(); await wait(0.4)
    } else if (what === 'page') await press(n[0]!, n[1]!)
    else if (what === 'key') { await page.keyboard.press(of); await wait(0.3) }
    else if (what === 'wheel') { await page.mouse.move(640, 400); await page.mouse.wheel(0, n[0]!); await wait(0.6) }
    else if (what === 'type') await page.keyboard.type(of)
    else if (what === 'act') { console.log('act', of, await page.evaluate((a) => window.__areas!.act(a), JSON.parse(of))); await wait(0.5) }
    else if (what === 'read') console.log(`${of}:`, await page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].filter((e) => e.offsetParent !== null).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | ') || 'NOTHING', of))
    else if (what === 'js') console.log(of, '=', JSON.stringify(await page.evaluate(of)))
    else throw new Error(`no such step: ${s}`)
    if (what === 'shot') console.log('shot', of)
  }
})
