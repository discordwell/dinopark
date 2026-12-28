/** The one window beside somebody with something of his own to do (running/folk.ts): one line, and one button with its price, which puts the thing in the player's hand. */
import type { Folk } from '../../core/data/folk.ts'
import { folkView } from '../../core/view/folkWords.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { createPanel, esc } from '../builder/panels.ts'
import { windowPlace } from '../bar/window.ts'

/** `act`, `shut`: how the page it stands on hears a press, and its key that shuts it. */
export function folkHtml(who: Folk, cashM: number, act: string, shut: string): string {
  const v = folkView(who, cashM)
  return `<div class="h head"><b>${esc(v.who)}</b>${shut}</div><p class="folk-line">“${esc(v.line)}”</p><div class="do"><button class="wide" ${act}${v.dear ? ' disabled' : ''}>${esc(v.builds)} <span class="pr${v.dear ? ' bad' : ''}">${v.price}</span></button></div>`
}

export interface FolkCard {
  readonly el: HTMLElement
  open(who: Folk): void
  close(): void
  isOpen(): boolean
  /** `of`: the money there is and where he is on the page; null once he is gone, or has it. */
  frame(of: (who: Folk) => { readonly cashM: number; readonly box: Rect | null } | null, seconds: number): void
  dispose(): void
}
export function createFolkCard(overlay: HTMLElement, build: (who: Folk) => void): FolkCard {
  let on: Folk | null = null
  const panel = createPanel(overlay, 'run-folk', (action) => { const who = on; on = null; if (action === 'build' && who) build(who) })
  panel.el.hidden = true
  const stands = windowPlace(panel.el, '.head', true)
  return {
    el: panel.el,
    open(who) { on = who },
    close() { on = null },
    isOpen: () => on !== null,
    frame(of, seconds) {
      const v = on === null ? null : of(on)
      if (!v) on = null
      panel.el.hidden = !v
      if (!v || !on) return stands.shut()
      panel.set(folkHtml(on, v.cashM, 'data-action="build"', '<button class="ghost" data-action="x" aria-label="Close">&#10005;</button>'))
      stands.at(on, v.box, seconds)
    },
    dispose() { stands.dispose(); panel.dispose() },
  }
}
