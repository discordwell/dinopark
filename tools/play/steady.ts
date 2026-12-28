/**
 * Does anything move under the hand? (day-4, D113 and D114.) On the page, with a real pointer that rests on a button while the clock runs at its fastest and the button
 * is clicked again and again: how far that button goes from under it, and how many others on the same card change their place. How far the map slides as each card opens, and
 * as something is taken in hand; and how far a button that asks "sure?" goes from under the click that answers.
 *
 *   node tools/play/steady.ts OUT 'QUERY' ['QUERY' ...]      zoos: 'day=run&played=optimiser&days=6&lines=good&coasters=good'
 */
import { mkdirSync } from 'node:fs'
import type { Page } from 'playwright'
import { answers, openList } from '../onBar.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild } from '../drive.ts'
declare global { interface Window { __run?: RunHooks } }

const [, , out = 'shots', ...queries] = process.argv
mkdirSync(out, { recursive: true })
const quarter = (xs: readonly number[], q: number): number => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? 0

await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const moved = new Map<string, number[]>(), others = new Map<string, number[]>(), slides = new Map<string, number[]>()
  const put = (to: Map<string, number[]>, key: string, n: number): void => void to.set(key, [...(to.get(key) ?? []), n])
  for (const query of queries) {
    await page.goto(url(`index.html?${query}&headless=1&escape=none`))
    await page.waitForFunction(() => window.__run !== undefined, undefined, { timeout: 180_000 })
    const step = (s: number): Promise<void> => page.evaluate((n) => { for (let left = n; left > 0.001;) { const d = Math.min(left, 0.2); window.__run!.step(d); left -= d } }, s)
    const middle = (): Promise<{ x: number; y: number }> => page.evaluate(() => { const p = window.__run!.run().park.pens.map((q) => window.__run!.screenAt(q.corner)).find((q) => q !== null); return p ?? { x: 0, y: 0 } })
    const at = (selector: string, i = 0): Promise<{ x: number; y: number } | null> => page.evaluate(([s, k]) => { const e = [...document.querySelectorAll<HTMLElement>(s as string)].filter((b) => b.getBoundingClientRect().width > 4)[k as number]; if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }, [selector, i])
    const click = async (selector: string, i = 0): Promise<boolean> => { const p = await at(selector, i); if (!p) return false; await page.mouse.move(p.x, p.y); await step(0.1); await page.mouse.click(p.x, p.y); await step(0.1); return true }
    /** Opens something, and says how far the map went for it. */
    const opens = async (what: string, selector: string, i = 0): Promise<boolean> => {
      const from = await middle()
      if (!(await click(selector, i))) return false
      await step(1.6)
      const to = await middle()
      put(slides, what, Math.hypot(to.x - from.x, to.y - from.y))
      return true
    }
    await step(0.6)
    await run(page, step, at, opens, click, put.bind(null, moved), put.bind(null, others))
  }
  const table = (name: string, of: Map<string, number[]>, unit: string): void => { console.log(`\n${name}`); for (const [k, xs] of [...of].sort()) console.log(`  ${k.padEnd(44)} ${String(xs.length).padStart(4)} times   ${quarter(xs, 0.5).toFixed(0)} in the middle, ${quarter(xs, 0.9).toFixed(0)} for one in ten, ${Math.max(...xs).toFixed(0)} at most ${unit}`) }
  table('How far the button under the pointer went', moved, 'pixels')
  table('Others on the card that changed their place', others, 'buttons')
  table('How far the map slid as it opened', slides, 'pixels')
})

type Go = (selector: string, i?: number) => Promise<boolean>
async function run(page: Page, step: (s: number) => Promise<void>, at: (selector: string, i?: number) => Promise<{ x: number; y: number } | null>, opens: (what: string, selector: string, i?: number) => Promise<boolean>, click: Go, moved: (k: string, n: number) => void, others: (k: string, n: number) => void): Promise<void> {
  /** The pointer rests on each of these buttons of a card, clicks it three times with the clock going, and stays. */
  const rests = async (card: string, on: string, name: string, clicks: number): Promise<void> => {
    const p = await at(`${card} ${on}`)
    if (!p) return
    await page.mouse.move(p.x - 5, p.y)
    await page.mouse.move(p.x, p.y)
    await step(0.1)
    const places = (): Promise<{ on: number | null; all: Record<string, number> }> => page.evaluate(([c, s]) => {
      const key = (b: HTMLElement): string => { const { no: _a, needs: _b, ...d } = b.dataset as Record<string, string>; return JSON.stringify(d) }, b = document.querySelector<HTMLElement>(`${c} ${s}`)
      return { on: b ? b.getBoundingClientRect().top : null, all: Object.fromEntries([...document.querySelectorAll<HTMLElement>(`${c} button, ${c} select`)].filter((x) => x.getBoundingClientRect().width > 0).map((x) => [key(x), Math.round(x.getBoundingClientRect().top)])) }
    }, [card, on])
    const from = await places()
    let far = 0, other = 0, went = ''
    for (let k = 0; k < 14; k++) {
      if (k < clicks) await page.mouse.click(p.x, p.y)
      await step(1)
      const now = await places()
      if (from.on !== null && now.on !== null) far = Math.max(far, Math.abs(now.on - from.on))
      const off = Object.entries(now.all).flatMap(([key, y]) => (from.all[key] !== undefined && Math.abs(from.all[key]! - y) > 1 ? [{ key, by: y - from.all[key]! }] : []))
      if (off.length > other) { other = off.length; went = `${off[0]!.by} px: ${off.slice(0, 3).map((o) => o.key).join(' ')}` }
    }
    moved(name, far)
    others(name, other)
    if (went) console.log(`${name}: ${went}`)
  }
  await page.evaluate(() => window.__run!.speed(2))
  // By their ground, on a mark put there for it: from far few of them wear a board.
  await page.evaluate(() => { for (const p of window.__run!.run().park.pens.slice(0, 5)) { const at = window.__run!.screenAt(p.corner + 1), e = document.createElement('i'); if (!at) continue; e.className = 'pen-mark'; e.style.cssText = `position:fixed;left:${at.x - 4}px;top:${at.y - 4}px;width:8px;height:8px;pointer-events:none`; document.body.append(e) } })
  const pens = await page.evaluate(() => document.querySelectorAll('.pen-mark').length)
  for (let i = 0; i < pens; i++) {
    if (!(await opens("an animal's card", '.pen-mark', i))) continue
    await page.keyboard.press('Tab')
    await rests('.run-animal', '[data-action="fence"],.run-animal [data-action="paint"]', "an animal's card: its fence or a colour", 0)
    if (await opens('its pen laid open', '.run-animal [data-action="leaf"][data-of="pen"]')) await rests('.run-animal', '[data-action="dress"][data-of="ground"]:not(:disabled)', 'its pen: a ground', 1)
    await page.keyboard.press('Escape')
    await step(0.3)
  }
  for (const [what, tab, tile] of [['a first piece for the garden in hand', 'garden', '[data-id="hedge"]'], ['a pen in hand', 'animals', '[data-id^="pen."]']] as const) {
    await openList(page, tab, () => step(0.2))
    await opens(what, `.fb-pal ${tile}`)
    await page.keyboard.press('Escape')
    await step(0.2)
  }
  // Whatever asks twice: its button before the first click and after it, and the list of what goes along open for its own.
  await answers(page, 'closing', 'list', () => step(0.3))
  for (const on of ['.run-pack [data-action="ship"]', '.run-pack [data-action="ahead"]', '.b-letter [data-b="answer:lobby:closing"]', '.b-letter [data-b^="answer:yes:offer"]']) {
    const box = (): Promise<number[] | null> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); if (!b || b.getBoundingClientRect().width < 4 || b.matches(':disabled,[data-needs]')) return null; const r = b.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }, on), from = await box()
    if (!from) continue
    await page.mouse.click(from[0]! + from[2]! / 2, from[1]! + from[3]! / 2)
    await step(0.8)
    const to = await box()
    if (to) moved(`asks "sure?": ${on}`, Math.max(...from.map((x, i) => Math.abs(x - to[i]!))))
    await page.mouse.move(640, 760)
    await step(0.2)
  }
  await page.keyboard.press('Escape')
  await step(0.3)
  await openList(page, 'rides', () => step(0.2))
  for (let i = 0; i < 3; i++) {
    const kind = await page.evaluate((k) => ([...document.querySelectorAll<HTMLElement>('.fb-pal [data-id^="line:"], .fb-pal [data-id^="coaster:"]')].filter((b) => /:\d+$/.test(b.dataset.id ?? ''))[k]?.dataset.id ?? null), i)
    if (kind === null) break
    const line = kind.startsWith('line'), what = line ? "a gondola's card" : "a coaster's card"
    if (!(await opens(what, `.fb-pal [data-id="${kind}"]`))) continue
    await rests('.run-ride', `[data-action="${line ? 'cabins' : 'trains'}"][data-by="1"]`, `${what}: one more, three times`, 3)
    await rests('.run-ride', '[data-action="fare"][data-by="1"]', `${what}: the fare, three times`, 3)
    await rests('.run-ride', '.strip', `${what}: beside the buttons`, 0)
    await page.keyboard.press('Escape')
    await step(0.3)
    await openList(page, 'rides', () => step(0.2))
  }
}
