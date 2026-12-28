/**
 * The card of a place one of his has left (R391): whose it was, where it lives now, and a button that takes the place up. It stands where the card of a
 * sale stands. Until he takes it up himself nothing of it changes: "the coldest second of the game" was that it had (day-5, 2026-12-26).
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { signHangs, type EmptyPen } from '../../core/frontback/left.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { PLACE } from '../../core/view/runWords.ts'
import { createPanel, esc } from '../builder/panels.ts'
import { windowPlace } from '../bar/window.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { createTwice, steady } from './twice.ts'


export interface PlaceCard {
  readonly el: HTMLElement
  open(id: number): void
  close(): void
  isOpen(): boolean
  /** `of`: the place it is about, by its number; null once it is no more. `box`: where that is on the page. */
  frame(of: (id: number) => EmptyPen | null, box: (g: EmptyPen) => Rect | null, seconds: number): void
  dispose(): void
}

export function placeHtml(g: EmptyPen, asks: boolean): string {
  const { pen, to } = g.empty, coat = pen.coat ?? bornCoat(pen.genes)
  return `<div class="head">${animalHead(pen.species, coat ?? null, pen.genes)}<b>${esc(PLACE.of(pen.name))}</b><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div><p>${esc(PLACE.says(pen.name, to ?? null))}</p>`
    + (to ? `<button data-action="sign" data-up="${signHangs(g) ? '' : '1'}">${esc(signHangs(g) ? PLACE.signDown : PLACE.signUp)}</button>` : '')
    + `<button class="up ${asks ? 'sure' : ''}" data-action="up">${asks ? steady(esc(PLACE.sure), esc(PLACE.up)) : steady(esc(PLACE.up), esc(PLACE.sure))}</button>`
}

export function createPlaceCard(overlay: HTMLElement, up: (id: number) => void, sign: (id: number, up: boolean) => void): PlaceCard {
  const twice = createTwice()
  let on: number | null = null
  const panel = createPanel(overlay, 'run-place', (action, data) => {
    if (action === 'x') { on = null; return twice.letGo() }
    if (action === 'sign') { if (on !== null) sign(on, data.up === '1'); return twice.letGo() }
    if (on !== null && twice.pressed('up', true)) { const id = on; on = null; up(id) }
  })
  panel.el.hidden = true
  const stands = windowPlace(panel.el, '.head', true)
  return {
    el: panel.el,
    open(id) { on = id; twice.letGo() },
    close() { on = null; twice.letGo() },
    isOpen: () => on !== null,
    frame(of, box, seconds) {
      const g = on === null ? null : of(on)
      if (!g) on = null
      panel.el.hidden = !g
      if (!g) return stands.shut()
      panel.set(placeHtml(g, twice.asks('up')))
      stands.at(String(on), box(g), seconds)
    },
    dispose() { stands.dispose(); panel.dispose(); },
  }
}
