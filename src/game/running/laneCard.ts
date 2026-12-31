/**
 * A staff path he has pressed: whom it feeds, and all of it put underground at one price, from the yard to each gate it leads to over that square (core/frontback/serves.ts laneDug). He had looked for that on the road and on the
 * animal's card, and found the tile "Tunnel", which put a part of it under (a newcomer, 2026-12-31). The zoo and the island have the same.
 */
import { WAY_NAMES } from '../../core/view/runWords.ts'
import { bringsHtml } from '../bar/brings.ts'
import { windowPlace } from '../bar/window.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'

export interface LaneView {
  readonly key: string
  /** What it is, and whom it feeds (core/view/layWay.ts wayNamed). */
  readonly says: readonly string[]
  /** What all of it costs underground, and guests a month more or fewer; null where it cannot be, or somebody would go hungry for it. */
  readonly dug: { readonly priceM: number; readonly guests: number } | null
  readonly cashM: number
}
export interface LaneCard { readonly el: HTMLElement; frame(v: LaneView | null, of: Rect | null, seconds: number): void; dispose(): void }

export function createLaneCard(overlay: HTMLElement, on: { digs(): void; close(): void }): LaneCard {
  const panel = createPanel(overlay, 'run-sold run-lane', (action) => (action === 'digs' ? on.digs() : on.close()))
  panel.el.hidden = true
  const stands = windowPlace(panel.el, '.head', true)
  return {
    el: panel.el,
    frame(v, of, seconds) {
      panel.el.hidden = v === null
      if (!v) return stands.shut()
      const [name, ...more] = v.says, { dug } = v
      panel.set(`<div class="head"><b>${esc(name!)}</b><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>${more.map((t) => `<small>${esc(t)}</small>`).join('')}` +
        (dug ? `<button data-action="digs" ${dug.priceM > v.cashM + 1e-9 ? unpaid(dug.priceM) : ''}>${esc(WAY_NAMES.tunnel)}${Math.round(dug.guests) === 0 ? '' : bringsHtml(Math.round(dug.guests))} ${money(dug.priceM)}</button>` : ''))
      stands.at(v.key, of, seconds)
    },
    dispose() { stands.dispose(); panel.dispose() },
  }
}
