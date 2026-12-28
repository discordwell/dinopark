/**
 * Unit `shell`. The first screen when the page finds a save: Continue, saying where the run stands
 * and how long ago it was saved, or New run, which asks once before it discards the save. A save
 * that did not decode is already gone; this says so plainly and starts a new run.
 */
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { ago } from '../front/ago.ts'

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
export function offerRun(where: string, savedAt: number, now: number, discard: () => void): Promise<boolean> {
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

/**
 * An island begun before land was sold by the square (R449) is not carried over: he is told so, and what becomes of the zoo. `next`: the game of his in another place that opens after this card,
 * by where it stands; null, and he begins anew.
 */
export const refusedIsle = (next: 'zoo' | 'island' | null): Promise<void> => card((show, close) => {
  const [zoo, on] = next === 'zoo' ? ['Your other zoo goes on, and will move to the new island.', 'Open that zoo'] : next === 'island' ? ['Your other game opens next.', 'Go on'] : ['The zoo you moved from is closed, so you begin with a new one.', 'Begin a new zoo']
  show('Your island is from before the squares', ['You now buy land square by square, so this island cannot go on. It stays in this browser.', zoo!], [[on!, true, () => close()]])
})
/** A save that could not be opened (R337): said plainly, once, and a new zoo begins. */
export const refusedRun = (): Promise<void> =>
  card((show, close) => show('Your saved game is too old', ['It was left in a Dinopark this one cannot read any more.', 'It stays in this browser, and you begin with a new zoo.'], [['Begin', true, () => close()]]))
