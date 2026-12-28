/**
 * A kept game opened as its player opens it, and what is there of those he let loose on a range (R425): the line, the list, the card, one fetched home and let run
 * somewhere else, the range's own card.
 *   OUT=shots SAVE=island.txt MORE=Nettle,Wren node tools/look/loose.ts [name] [kind of zone whose range takes it next]    SAVE: the browser's items as JSON, between SAVE and END or bare;
 *   MORE: others held over that range after it, once a herd has been bought to it
 * On a machine with a build (dinopark's worker), never beside another one; `DRIVE_NO_BUILD=1` where dist/ is built.
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SAID } from '../onBar.ts'
import { looseIn } from '../../src/core/areas/roamers.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { groundOf } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { areaSpec, type HeartId, type Kind } from '../../src/core/data/areas.ts'
import { hisZone } from '../../src/core/testing/isleWith.ts'
import { W } from '../../src/core/frontback/park.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild } from '../drive.ts'

declare global { interface Window { __areas?: AreasHooks } }
const out = process.env.OUT ?? 'shots', [name = 'Robin', kind = 'safari'] = process.argv.slice(2) as [string?, Kind?]
const items = JSON.parse(readFileSync(process.env.SAVE!, 'utf8').replace(/^SAVE/, '').replace(/END\s*$/, '')) as Record<string, string>
const isle = openIsle((JSON.parse(items['dinopark.game']!) as { stands: { isle: string } }).stands.isle)!.run.isle, to = hisZone(isle, kind).id
mkdirSync(out, { recursive: true })

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  const go = page.locator('.plate button.go')
  await go.waitFor()
  await go.evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => window.__areas !== undefined)
  const step = (s: number): Promise<void> => page.evaluate((n) => { for (let left = n; left > 0.001; left -= 0.05) window.__areas!.step(0.05) }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim().replace(/\s+/g, ' ')).join(' | '), q)
  const shot = async (n: string): Promise<void> => { await page.screenshot({ path: join(out, `${n}.jpg`), type: 'jpeg', quality: 82 }); console.log('shot', n) }
  const press = async (q: string, has = ''): Promise<void> => {
    const p = await page.evaluate(([s, h]) => { const e = [...document.querySelectorAll<HTMLElement>(s!)].find((b) => b.getBoundingClientRect().width > 0 && (b.textContent ?? '').includes(h!)); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } }, [q, has])
    if (!p) { console.log('NOTHING TO PRESS', q, has); return }
    await page.mouse.move(p.x - 9, p.y - 4); await page.mouse.move(p.x, p.y); await step(0.15); await page.mouse.down(); await page.mouse.up(); await step(0.4)
  }
  const over = async (id: HeartId): Promise<{ x: number; y: number }> => {
    const a = areaOf(isle, id)!, cells = groundOf(a, a.ranges[0]!.id)!.cells, c = cells[cells.length >> 1]!, s = areaSpec(id)
    return page.evaluate(([x, z]) => window.__areas!.pageOf(x!, z!), [s.x + ((c % W) + 0.5) * 24, s.z + (Math.floor(c / W) + 0.5) * 24])
  }
  // YOUNG=Pim: a young one of theirs on `to`'s range given that name; `name` where it runs, and in the hand where no pen of its size has ground.
  if (process.env.YOUNG) {
    await step(3); await page.keyboard.press('Space')
    console.log('said:', await words(SAID))
    await page.evaluate((id) => window.__areas!.enter(id as never), to); await step(2)
    const id = areaOf(isle, to)!.ranges[0]!.id
    await page.evaluate((q) => document.querySelector<HTMLElement>(q)?.click(), `.ar .chip[data-kind="range"][data-id="${id}"]`); await step(0.6)
    console.log('range:', await words('.ar .card'))
    await shot('20-range')
    await page.locator('.ar .card .calf input').first().click(); await page.keyboard.type(process.env.YOUNG); await step(0.3); await page.keyboard.press('Enter'); await step(1.5)
    console.log('card:', await words('.run-animal'))
    await shot('21-named')
    await page.keyboard.press('Escape'); await step(0.5)
    await press('.ar .crates .tile', name); await step(2.5)
    await shot('22-seen')
    await press('.run-animal [data-action="home"]'); await step(4)
    console.log('room:', await words('.ar .tools .room'))
    await shot('23-in-the-hand')
    return
  }
  console.log('kept with names:', isle.areas.flatMap(looseIn).map((l) => `${l.who.name} (${l.area.id}, ${l.who.coat ?? 'as it came'}, keeper ${l.who.carer})`).join(', '))
  for (let i = 0; i < 40 && !(await words(SAID)).includes('asking for you'); i++) await step(1)
  console.log('said:', await words(SAID))
  await shot('01-opened')
  // The clock stands from here on: in this game two of them try their fence that morning.
  await page.keyboard.press('Space')
  await press('.b-news [data-b="news"]'); await step(2.5)
  console.log('list:', await words('.ar .tools'))
  console.log('card:', await words('.run-animal'))
  await shot('02-card')
  await press('.run-animal .glass'); await step(4)
  await shot('03-close')
  await page.keyboard.press('Escape'); await step(1.5)
  await press('.ar .crates .tile', name); await step(2.5)
  await shot('04-found-in-the-list')
  await press('.run-animal [data-action="home"]')
  console.log('in the hand:', await words('.ar .tools .crates'), '|', await words('.ar .tools .crated'))
  await page.evaluate((id) => window.__areas!.enter(id as never), to); await step(2)
  const at = await over(to)
  await page.mouse.move(at.x - 12, at.y); await page.mouse.move(at.x, at.y); await step(0.4)
  console.log('hand says:', await words('.ar .tip'))
  await shot('05-over-the-other-range')
  await page.mouse.down(); await page.mouse.up(); await step(3)
  await shot('06-runs-there')
  // The one that runs there, then its range's own card: by their signs, whatever lies over them on the page.
  const sign = (q: string): Promise<void> => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), q)
  await sign('.ar .chip.named'); await step(1)
  console.log('card there:', await words('.run-animal'))
  await shot('07-card-there')
  await page.keyboard.press('Escape'); await step(0.5)
  const range = areaOf(isle, to)!.ranges[0]!, onRange = `.ar .chip[data-kind="range"][data-id="${range.id}"]`
  // A herd bought to it; one of another kind and one that hunts, each held over it from its crate or its range.
  console.log('a lot:', await page.evaluate(([area, id]) => window.__areas!.act({ do: 'lot', area, range: id, kind: 'gallimimus' } as never), [to, range.id] as const)); await step(0.5)
  for (const [i, who] of (process.env.MORE ?? '').split(',').filter((w) => w).entries()) {
    await press('.ar .crates .tile', who); await step(2)
    await press('.run-animal [data-action="home"]')
    await page.evaluate((id) => window.__areas!.enter(id as never), to); await step(2)
    const p = await over(to)
    await page.mouse.move(p.x - 12, p.y); await page.mouse.move(p.x, p.y); await step(0.4)
    console.log(who, 'hand says:', await words('.ar .tip'))
    await shot(`1${i}-${who}`)
    await page.mouse.down(); await page.mouse.up(); await step(2)
  }
  await sign(onRange); await step(1)
  console.log('range:', await words('.ar .card'))
  await shot('08-range')
  await page.keyboard.press('Escape'); await page.keyboard.press('Tab'); await step(2.5)
  await shot('09-island')
})
