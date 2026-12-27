// A plan played on the real page, on a kept island: node .audit/see.ts OUT SAVE.json PLAN.ts [WIDTHxHEIGHT]
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Page } from 'playwright'
import { AREAS } from '../src/core/data/areas.ts'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/see', save = '', plan = '', size = '1280x800'] = process.argv
const [width, height] = size.split('x').map(Number)
mkdirSync(out, { recursive: true })
const items = JSON.parse(readFileSync(save, 'utf8')) as Record<string, string>
const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))

export interface See {
  readonly page: Page
  js<T>(f: (run: any, arg: any) => T, arg?: unknown): Promise<T>
  shot(name: string, clip?: { x: number; y: number; width: number; height: number }): Promise<void>
  step(n: number, seconds?: number): Promise<void>
  look(area: string, x: number, y: number, half: number): Promise<void>
  /** The page's pixel over a point of an area, in squares. */
  at(area: string, x: number, y: number): Promise<{ x: number; y: number }>
  press(selector: string, has?: string): Promise<string | null>
  says(selector: string): Promise<string>
  log(...x: unknown[]): void
}

await driveBuild(2400, async (page, url) => {
  await page.setViewportSize({ width: width!, height: height! })
  await page.addInitScript(() => {
    const w = window as any, raf = window.requestAnimationFrame.bind(window), parked: FrameRequestCallback[] = []
    w.__held = false
    window.requestAnimationFrame = (f) => (w.__held ? (parked.push(f), 0) : raf(f))
    w.__free = () => { w.__held = false; for (const f of parked.splice(0)) raf(f) }
  })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as any).__areas !== undefined, undefined, { timeout: 600_000 })
  await page.waitForTimeout(2500)
  await page.evaluate(() => { (window as any).__held = true })
  await page.waitForTimeout(300)
  let n = Number(process.env.FROM ?? 0)
  const h: See = {
    page,
    js: (f, arg) => page.evaluate(`(${f.toString()})(window.__areas, ${JSON.stringify(arg ?? null)})`) as never,
    async shot(name, clip) { const file = `${String(++n).padStart(2, '0')}-${name}.jpg`; await page.screenshot({ path: join(out, file), type: 'jpeg', quality: 80, ...(clip ? { clip } : {}) }); console.log('shot', file) },
    step: (k, seconds = 0.1) => page.evaluate(({ k, s }) => { const g = (window as any).__areas; for (let i = 0; i < k; i++) { if (g.run().escape) g.answer(); g.step(s) } }, { k, s: seconds }),
    async look(area, x, y, half) { await page.evaluate(({ area, x, z, half }) => { const g = (window as any).__areas; g.enter(area); g.step(0.1); g.look({ x, z, half }); for (let i = 0; i < 4; i++) g.step(0.1) }, { area, x: AT[area]![0] + x * 24, z: AT[area]![1] + y * 24, half }) },
    at: (area, x, y) => page.evaluate(({ x, z }) => (window as any).__areas.pageOf(x, z), { x: AT[area]![0] + x * 24, z: AT[area]![1] + y * 24 }),
    press: (sel, has = '') => page.evaluate(({ sel, has }) => { const b = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getClientRects().length > 0 && e.innerText.includes(has)); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, { sel, has }),
    says: (selector) => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), selector),
    log: (...x) => console.log(...x),
  }
  const { plan: play } = (await import(resolve(plan))) as { plan(h: See): Promise<void> }
  try { await play(h) } catch (e) { console.log('THE PLAN BROKE', String(e).slice(0, 700)) }
})
