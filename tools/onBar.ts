/** Where things are on the page with one bar at its foot (R442, src/game/bar), for the tools that press it as somebody plays it. */
import type { Page } from 'playwright'

type Step = () => Promise<unknown>
/** Whoever speaks, and the one thing to do next. */
export const SAID = '.b-news p'
/** The sign under which a list of the game's lies, and its page in that tray. */
const UNDER = {
  animals: ['animals', 'animals'], range: ['animals', 'range'], young: ['animals', 'young'], build: ['houses', 'build'], net: ['houses', 'net'], rides: ['rides', 'rides'], loop: ['rides', 'loop'], garden: ['garden', 'garden'],
} as const
export type List = keyof typeof UNDER

const press = (page: Page, sel: string): Promise<boolean> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); b?.click(); return b !== null }, sel)

/** Opens one of the game's lists by its sign. `step`: lets the page draw. */
export async function openList(page: Page, list: List, step: Step): Promise<void> {
  const [sign, leaf] = UNDER[list]
  await press(page, `.b-sign[data-sign="${sign}"]:not(.on)`)
  await step()
  await press(page, `.b-pages [data-b="page:${leaf}"]:not(.on)`)
  await step()
}

/** What lies in the inbox, a line each; it is open afterwards. */
export async function letters(page: Page, step: Step): Promise<readonly string[]> {
  await press(page, '.b-bar [data-b="book:inbox"]:not(.on)')
  await step()
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-letter')].map((l) => l.innerText.replace(/\s+/g, ' ')))
}
/** Opens the letter whose key begins with `letter` and gives it this answer; whether there was one. A press that asks "sure?" is pressed twice. */
export async function answers(page: Page, letter: string, what: string, step: Step): Promise<boolean> {
  await letters(page, step)
  if (!(await press(page, `.b-letter:not(.open) [data-b^="letter:${letter}"]`)) && !(await page.locator(`.b-letter.open [data-b^="letter:${letter}"]`).count())) return false
  await step()
  const answer = `[data-b^="answer:${what}:${letter}"]`, asks = await page.locator(`${answer}[data-sure]`).count()
  const there = await press(page, answer)
  await step()
  if (asks) await press(page, answer)
  await step()
  return there
}
