/**
 * Unit `shell`. The first screen when the page finds a save: Continue, saying where the run stands
 * and how long ago it was saved, or New run, which asks once before it discards the save. A save
 * that did not decode is already gone; this says so plainly and starts a new run.
 */
import type { DecodedSave, LiveGame, SaveRefusal } from '../../core/save.ts'
import { whereSaved } from '../../core/save.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'

const REFUSED: Readonly<Record<SaveRefusal, string>> = {
  unreadable: 'The save was damaged.',
  otherFormat: 'Dinopark has changed since then, and the save does not fit this version.',
  otherRules: "Dinopark's rules have changed since then, and the save does not fit them.",
  broken: 'This version of Dinopark cannot play it.',
}

/** How long ago, in words. */
function ago(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`
  if (minutes < 1) return 'just now'
  if (minutes < 60) return count(minutes, 'minute')
  if (minutes < 48 * 60) return count(Math.floor(minutes / 60), 'hour')
  return count(Math.floor(minutes / (24 * 60)), 'day')
}

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

type Show = (title: string, lines: readonly string[], buttons: readonly [label: string, primary: boolean, press: () => void][]) => void

/** The first screen's card: `run` gets `show` to fill it and `close` to take it away. */
function card<T>(run: (show: Show, close: (value: T) => void) => void): Promise<T> {
  const layer = element('div', 'overlay')
  const panel = element('section', 'panel card first')
  layer.append(panel)
  document.body.append(layer)
  return new Promise((done) => {
    const close = (value: T): void => {
      layer.remove()
      done(value)
    }
    const show: Show = (title, lines, buttons) => {
      const list = element('ul', 'lines')
      list.append(...lines.map((line) => element('li', '', line)))
      const row = element('div', 'choices')
      for (const [label, primary, press] of buttons) {
        const button = element('button', primary ? 'primary' : 'secondary', label)
        button.onclick = press
        row.append(button)
      }
      // Astra's emblem at 96 px beside the title (ui/emblem.ts).
      const mark = element('span', 'emblem')
      mark.innerHTML = emblem[96]
      mark.style.cssText = 'display:block;flex:none;width:96px;height:96px'
      const head = element('div', 'titled')
      head.style.cssText = 'display:flex;align-items:center;gap:14px'
      head.append(mark, element('h1', '', title))
      panel.replaceChildren(head, list, row)
      row.querySelector<HTMLButtonElement>('.primary')?.focus({ preventScroll: true })
    }
    run(show, close)
  })
}

/** Continue or New run, saying where the run stands; New run asks once before `discard`. Resolves true to continue. */
function offer(where: string, savedAt: number, now: number, discard: () => void): Promise<boolean> {
  return card<boolean>((show, close) => {
    const first = (): void =>
      show('Continue your run?', [where, `Saved ${ago(now - savedAt)}.`], [
        ['Continue', true, () => close(true)],
        ['New run', false, ask],
      ])
    const ask = (): void =>
      show('Start a new run?', ['The saved run will be lost:', where], [
        ['Keep my run', true, first],
        ['Discard it and start again', false, () => {
          discard()
          close(false)
        }],
      ])
    first()
  })
}

/** Resolves to the run to continue, or null for a new one; `discard` removes the save first. A save that could not be opened is said so, plainly. */
export async function firstScreen(found: DecodedSave, now: number, discard: () => void): Promise<LiveGame | null> {
  if (!found.ok) {
    await card<null>((show, close) => show('Your saved run could not be opened', [REFUSED[found.reason], 'It has been discarded.'], [['Start a new run', true, () => close(null)]]))
    return null
  }
  return (await offer(whereSaved(found.game), found.savedAt, now, discard)) ? found.game : null
}

/** The same for the builder's run (app/fbSaving.ts): `where` says the round and the day. */
export const firstBuilderScreen = (where: string, savedAt: number, now: number, discard: () => void): Promise<boolean> => offer(where, savedAt, now, discard)
