/** A hand on the page for a tool that looks one thing up in a kept game: it presses, points and reads, and lets the page's own clock run a little after each. */
import type { Page } from 'playwright'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { xOf, yOf } from '../../src/core/frontback/park.ts'
import type { Hooked } from './twoRules/harness.ts'

export interface Hand {
  readonly page: Page
  step(seconds?: number): Promise<void>
  /** The clock of the game stands. */
  stops(): Promise<void>
  /** Presses the first of these that can be seen, with the words in it where some are given; false where there is none. */
  press(selector: string, words?: string | RegExp): Promise<boolean>
  key(k: string): Promise<void>
  /** A square of a zone of the island pressed, which the view goes to first. */
  on(area: HeartId, cell: number): Promise<void>
  /** One of the signs of the bar, and a leaf of its tray. */
  tray(sign: string, leaf?: string): Promise<void>
  book(name: 'inbox' | 'money' | 'guests' | 'goals'): Promise<void>
  /** The card of an animal, by its name, from the Guests window. */
  card(name: string): Promise<boolean>
  text(selector: string): Promise<string>
  /** Till this can be seen: false after `seconds` of the page's clock. */
  waits(selector: string, seconds?: number): Promise<boolean>
}
export function pageHand(page: Page): Hand {
  const step = (s = 0.3): Promise<void> => page.evaluate((n) => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let left = n; left > 0.001; left -= 0.1) g.step(Math.min(0.1, left)) }, s)
  const press = async (selector: string, words?: string | RegExp): Promise<boolean> => {
    // A tray that slides is not yet where it is pressed.
    await page.evaluate(() => { if (document.getElementById('no-slides')) return; const s = document.createElement('style'); s.id = 'no-slides'; s.textContent = '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}'; document.head.append(s) })
    const find = (): Promise<readonly [number, number] | null> => page.evaluate(([q, w, re]) => {
      const e = [...document.querySelectorAll<HTMLElement>(q!)].find((x) => x.getBoundingClientRect().width > 0 && (!w || (re ? new RegExp(w).test(x.innerText.replace(/\s+/g, ' ')) : x.innerText.replace(/\s+/g, ' ').includes(w))))
      if (!e) return null
      e.scrollIntoView({ block: 'nearest', inline: 'center' })
      const r = e.getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2] as const
    }, [selector, words === undefined ? '' : typeof words === 'string' ? words : words.source, words instanceof RegExp ? '1' : ''] as const)
    // What was brought into its list's window is shown once the page has drawn it there.
    if (await find()) await step(0.2)
    const at = await find()
    if (!at) return false
    await page.mouse.move(at[0] - 3, at[1] - 2); await page.mouse.move(at[0], at[1]); await step(0.1)
    await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.4)
    return true
  }
  const text = (selector: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ').trim()).join(' || '), selector)
  const h: Hand = {
    page, step, press, text,
    stops: async () => { await page.waitForFunction(() => (window as Hooked).__areas !== undefined || (window as Hooked).__run !== undefined); await step(1); if (await page.evaluate(() => { const w = window as Hooked; return w.__areas ? !(w.__areas as unknown as { paused?: () => boolean }).paused?.() : true })) await page.keyboard.press('Space'); await step(0.3) },
    key: async (k) => { await page.keyboard.press(k); await step(0.2) },
    on: async (area, cell) => {
      const s = areaSpec(area), x = s.x + (xOf(cell) + 0.5) * 24, z = s.z + (yOf(cell) + 0.5) * 24
      await page.evaluate(([id, a, b]) => { const g = (window as Hooked).__areas!; g.enter(id as HeartId); g.look({ x: a as number, z: b as number, half: 150 }) }, [area, x, z] as const)
      await step(1)
      const p = await page.evaluate(([a, b]) => (window as Hooked).__areas!.pageOf(a!, b!), [x, z])
      await page.mouse.move(p.x - 4, p.y - 2); await page.mouse.move(p.x, p.y); await step(0.3)
      await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.8)
    },
    tray: async (sign, leaf) => { await press(`.b-sign[data-sign="${sign}"]:not(.on)`); if (leaf) await press(`.b-pages [data-b="page:${leaf}"]:not(.on)`); await step(0.3) },
    book: async (name) => { await press(`.b-bar [data-b="book:${name}"]:not(.on)`); await step(0.4) },
    card: async (name) => { await h.book('guests'); const ok = await press('.b-win .b-pen', name); await step(1.2); return ok },
    waits: async (selector, seconds = 20) => { for (let t = 0; t < seconds; t += 0.5) { if (await text(selector)) return true; await step(0.5) } return false },
  }
  return h
}
