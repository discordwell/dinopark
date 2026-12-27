// a plan played on the real page: node .audit/see.ts OUT PLAN 'seed=5&played=careful&days=6' [WIDTHxHEIGHT]
// PLAN is a module in .audit that exports `plan(h)`; h: page, run hooks by js(), shot(name), step(seconds), skipTo(hour), click(selector|x,y), hover(...), says(selector)
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Page } from 'playwright'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/see', plan = '', query = '', size = '1280x800'] = process.argv
const [width, height] = size.split('x').map(Number)
mkdirSync(out, { recursive: true })

export interface See {
  readonly page: Page
  js<T, A>(f: (run: any, arg: A) => T, arg?: A): Promise<T>
  shot(name: string, clip?: { x: number; y: number; width: number; height: number }): Promise<void>
  step(seconds: number): Promise<void>
  /** On to this hour of the day, or of the next where it is past. */
  skipTo(hour: number): Promise<void>
  click(what: string | readonly [number, number]): Promise<void>
  hover(at: readonly [number, number]): Promise<void>
  says(selector: string): Promise<string>
  log(...x: unknown[]): void
}

await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: width!, height: height! })
  await page.addInitScript(() => { const w = window as any; w.__errs = []; console.error = (...a: unknown[]) => { w.__errs.push(`${a.map(String).join(' ').slice(0, 160)} ${new Error().stack?.split('\n').slice(2, 11).map((l) => l.trim().replace(/https?:\S+\/assets\//, '')).join(' < ')}`) } })
  const isle = query.startsWith('areas=1')
  await page.goto(url(`index.html?${isle ? '' : 'day=run&'}${query}&headless=1`))
  await page.waitForFunction(() => { const w = window as any; if (w.__areas && !w.__run) w.__run = w.__areas; return w.__run !== undefined }, undefined, { timeout: 600_000 })
  // FROM=20 numbers a second run's pictures apart: `boat-run.sh get` takes a file by its bare name.
  let n = Number(process.env.FROM ?? 0)
  const h: See = {
    page,
    js: (f, arg) => page.evaluate(`(${f.toString()})(window.__run, ${JSON.stringify(arg ?? null)})`) as never,
    async shot(name, clip) { const file = `${String(++n).padStart(2, '0')}-${name}.jpg`; await page.screenshot({ path: join(out, file), type: 'jpeg', quality: 80, ...(clip ? { clip } : {}) }); console.log('shot', file) },
    async step(seconds) { for (let s = 0; s < seconds; s += 0.5) await page.evaluate((d) => { const n = Math.max(1, Math.round(d / 0.12)); for (let i = 0; i < n; i++) (window as any).__run.step(d / n) }, Math.min(0.5, seconds - s)) },
    async skipTo(hour) { await page.evaluate((hour) => { const run = (window as any).__run, day = 1080, t = run.run().tick % day, at = Math.round((hour - 7) * 70); run.skip(((at - t) % day + day) % day); run.step(0.05) }, hour) },
    async click(what) { if (typeof what === 'string') await page.locator(what).first().click({ timeout: 30_000 }); else await page.mouse.click(what[0]!, what[1]!); await h.step(0.3) },
    async hover(at) { await page.mouse.move(at[0], at[1], { steps: 4 }); await h.step(0.3) },
    says: (selector) => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden").map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), selector),
    log: (...x) => console.log(...x),
  }
  const { plan: play } = (await import(resolve(import.meta.dirname, plan))) as { plan(h: See): Promise<void> }
  const errs = async (at: string): Promise<void> => { for (const x of (await page.evaluate(() => { const w = window as any, out = [...new Set(w.__errs)]; w.__errs = []; return out })) as string[]) console.log('ERROR', at, x.slice(0, 900)) }
  await errs('as it opened')
  try { await play(h) } catch (e) { console.log('THE PLAN BROKE', String(e).slice(0, 600)) }
  await errs('by the end')
})
