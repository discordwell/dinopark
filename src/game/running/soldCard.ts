/**
 * What has just been sold, on a small card where the cards of rides stand: for what, and a button that takes it back (D68). It stands until it is put
 * away, another card is opened or the day is over; the key that takes back what was last laid takes back a sale as well.
 */
import type { Sold } from '../../core/frontback/park.ts'
import { soldName } from '../../core/frontback/sold.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { SOLD } from '../../core/view/runWords.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { px } from '../front/words.ts'

const CSS = `
.run-sold{z-index:3;width:248px;box-sizing:border-box;padding:9px 11px 11px;display:flex;flex-direction:column;gap:8px}
.run-sold[hidden]{display:none!important}
.run-sold .head{display:flex;align-items:center;gap:8px}
.run-sold .head svg{width:34px;height:28px;flex:none}
.run-sold .head b{flex:1;font:700 15px/1.25 Georgia,serif}
.run-sold .head button{padding:0 8px;height:26px;align-self:flex-start}
.run-sold button.back{min-height:34px;background:var(--gold);border-color:var(--ink)}
.run-sold small{font-size:12px;line-height:1.3;color:#45616a}
`

export interface SoldCard {
  readonly el: HTMLElement
  /** Something was sold: its card comes up. */
  show(s: Sold): void
  close(): void
  /** `s`: the last thing sold that can be taken back still, `priceM` what that costs on this ground, asked once for each; null puts the card away. `left` and `top` in pixels of the page. */
  frame(s: Sold | null, priceM: () => number, left: number, top: number): void
  dispose(): void
}

export function createSoldCard(overlay: HTMLElement, back: () => void): SoldCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let up: Sold | null = null, asked: { readonly of: Sold; readonly m: number } | null = null
  const panel = createPanel(overlay, 'run-sold', (action) => { if (action === 'back') back(); else up = null })
  panel.el.hidden = true
  return {
    el: panel.el,
    show(s) { up = s },
    close() { up = null },
    frame(s, priceM, left, top) {
      if (s === null || s !== up) up = null
      panel.el.hidden = up === null
      if (!up) return
      if (asked?.of !== up) asked = { of: up, m: priceM() }
      const { m } = asked
      panel.set(`<div class="head">${up.pen ? glyph({ tool: 'pen', species: up.pen.species }) ?? '' : ''}<b>${esc(SOLD.says(soldName(up) || SOLD.house, money(m)))}</b><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>` +
        `<button class="back" data-action="back">${esc(SOLD.back)} −${money(m)}</button><small>${esc(SOLD.until(KEY.undo))}</small>`)
      panel.el.style.left = px(left)
      panel.el.style.top = px(top)
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
