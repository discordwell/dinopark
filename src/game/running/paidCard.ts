/** What he has paid for last in the zoo, and one button that gives it back for its price (the fifth jobs, 2026-12-30), over the list till he presses anything else. The island has the same (areas/paidFor.ts). */
import { boughtName } from '../../core/view/boughtWords.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { UNDO } from '../../core/view/noWords.ts'
import type { paidNow } from '../../core/running/back.ts'
import { createPanel, esc, moneyDelta } from '../builder/panels.ts'
import { BAR_HIGH, TRAY_HIGH } from '../bar/style.ts'

/** Seconds it stands while the clock goes on, as the island's. */
const STANDS = 12
export interface PaidCard {
  /** He has just done something with money. */
  up(): void
  frame(is: () => ReturnType<typeof paidNow>, shut: boolean, seconds: number): void
  dispose(): void
}
export const PAID_CSS = `.run-paid{left:8px;bottom:${BAR_HIGH + TRAY_HIGH + 34}px;width:214px;padding:6px 8px;display:flex;flex-wrap:wrap;align-items:center;gap:5px;z-index:2}.run-paid[hidden]{display:none}.run-paid small{flex:1 0 100%;font-weight:700}`
export function createPaidCard(overlay: HTMLElement, back: () => void): PaidCard {
  const style = document.createElement('style')
  style.textContent = PAID_CSS
  overlay.append(style)
  const panel = createPanel(overlay, 'run-paid', () => { left = 0; back() })
  panel.el.hidden = true
  let left = 0, asks = false
  // It goes with the next press on anything else.
  const elsewhere = (e: PointerEvent): void => { if (!(e.target instanceof Node && panel.el.contains(e.target))) left = 0 }
  window.addEventListener('pointerdown', elsewhere, { capture: true })
  return {
    up() { left = STANDS; asks = true },
    frame(is, shut, seconds) {
      left -= seconds
      if (asks && left > 0) {
        const paid = is(), name = paid && boughtName(paid.act, paid.was)
        asks = false
        if (name) panel.set(`<small>${esc(name)}</small><button data-action="takeBack">${esc(UNDO(moneyDelta(paid.backM)))} <kbd>${esc(KEY.undo)}</kbd></button>`)
        else left = 0
      }
      panel.el.hidden = left <= 0 || shut
    },
    dispose() { window.removeEventListener('pointerdown', elsewhere, { capture: true }); panel.dispose(); style.remove() },
  }
}
