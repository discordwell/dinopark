/**
 * The card of a place one of his has left (R391): whose it was, where it lives now, and a button that takes the place up. It stands where the card of a
 * sale stands. Until he takes it up himself nothing of it changes: "the coldest second of the game" was that it had (day-5, 2026-12-26).
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { signHangs, type EmptyPen } from '../../core/frontback/left.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { PLACE } from '../../core/view/runWords.ts'
import { createPanel, esc } from '../builder/panels.ts'
import { px } from '../front/words.ts'
import { createTwice, steady } from './twice.ts'

const CSS = `
.run-place{z-index:3;width:262px;box-sizing:border-box;padding:9px 11px 11px;display:flex;flex-direction:column;gap:8px}
.run-place[hidden]{display:none!important}
.run-place .head{display:flex;align-items:center;gap:8px}
.run-place .head svg{width:36px;height:36px;flex:none}
.run-place .head b{flex:1;font:700 16px/1.25 Georgia,serif}
.run-place .head button{padding:0 8px;height:26px;align-self:flex-start}
.run-place p{margin:0;font-size:13.5px;line-height:1.35}
.run-place button.up{min-height:32px}
.run-place button.sure{background:var(--gold);border-color:var(--ink)}
`

export interface PlaceCard {
  readonly el: HTMLElement
  open(id: number): void
  close(): void
  isOpen(): boolean
  /** `of`: the place it is about, by its number; null once it is no more. `left` and `top` in pixels of the page. */
  frame(of: (id: number) => EmptyPen | null, left: number, top: number): void
  dispose(): void
}

export function placeHtml(g: EmptyPen, asks: boolean): string {
  const { pen, to } = g.empty, coat = pen.coat ?? bornCoat(pen.genes)
  return `<div class="head">${animalHead(pen.species, coat ?? null, pen.genes)}<b>${esc(PLACE.of(pen.name))}</b><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div><p>${esc(PLACE.says(pen.name, to ?? null))}</p>`
    + (to ? `<button data-action="sign" data-up="${signHangs(g) ? '' : '1'}">${esc(signHangs(g) ? PLACE.signDown : PLACE.signUp)}</button>` : '')
    + `<button class="up ${asks ? 'sure' : ''}" data-action="up">${asks ? steady(esc(PLACE.sure), esc(PLACE.up)) : steady(esc(PLACE.up), esc(PLACE.sure))}</button>`
}

export function createPlaceCard(overlay: HTMLElement, up: (id: number) => void, sign: (id: number, up: boolean) => void): PlaceCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  const twice = createTwice()
  let on: number | null = null
  const panel = createPanel(overlay, 'run-place', (action, data) => {
    if (action === 'x') { on = null; return twice.letGo() }
    if (action === 'sign') { if (on !== null) sign(on, data.up === '1'); return twice.letGo() }
    if (on !== null && twice.pressed('up', true)) { const id = on; on = null; up(id) }
  })
  panel.el.hidden = true
  return {
    el: panel.el,
    open(id) { on = id; twice.letGo() },
    close() { on = null; twice.letGo() },
    isOpen: () => on !== null,
    frame(of, left, top) {
      const g = on === null ? null : of(on)
      if (!g) on = null
      panel.el.hidden = !g
      if (!g) return
      panel.set(placeHtml(g, twice.asks('up')))
      panel.el.style.left = px(left)
      panel.el.style.top = px(top)
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
