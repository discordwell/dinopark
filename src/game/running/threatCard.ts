/**
 * What the THREAT dial says when it is clicked, on a card of its own beside it (R376): who is next, and a fence for that one in the same place.
 * It had been said by the assistant while the fence stood on another card, on that card's other leaf (day-3, 2026-12-25: "how to buy it took a
 * minute"). Bought, a row stays with its tick and whoever the dial names next comes under it, so that he sees whom he has fenced and chooses how
 * far to go on. It draws what the ground's own view of the threat says and decides nothing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { CARD_WORDS, THREAT_SAYS } from '../../core/view/runWords.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import { px } from '../front/words.ts'
import { unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { isArmed } from './animalCard.ts'

const CSS = `
.run-threatens{width:272px;box-sizing:border-box;padding:9px 12px 11px;z-index:3;display:flex;flex-direction:column;gap:7px}
.run-threatens[hidden]{display:none!important}
.run-threatens .head{display:flex;align-items:center;font:700 16px Georgia,serif}
.run-threatens .head span{flex:1}
.run-threatens .head button{padding:0 8px;height:26px}
.run-threatens p{margin:0;font:600 14px/1.3 system-ui,sans-serif;min-height:55px}
.run-threatens p.well{min-height:0;font:italic 14px/1.3 Georgia,serif}
.run-threatens .who{display:grid;grid-template-columns:34px auto minmax(0,1fr);gap:8px;align-items:center;border-top:1.5px solid var(--rule);padding-top:7px}
.run-threatens .who svg{width:34px;height:28px}
/* A name is never broken: the button beside it takes two lines (day-4, D131: "St ab by"). */
.run-threatens .who b{font-size:14px;white-space:nowrap}
.run-threatens .who button{justify-self:end}
.run-threatens .who button{min-height:32px;padding:4px 9px;font-size:13px}
.run-threatens .who button.buy{background:var(--gold);border-color:var(--ink)}
.run-threatens .who button.buy:disabled{background:none}
.run-threatens small{font-size:12px;line-height:1.3;color:#45616a}
`

/** One the dial has named since the card was opened, as it is now. */
export interface Threatens {
  /** Its own on this ground, and on the island its area's with it. */
  readonly key: string
  readonly name: string
  readonly species: SpeciesId
  /** What an electric fence costs it; null where it has one, or where there is none to be had yet. */
  readonly fence: { readonly priceM: number; readonly affordable: boolean } | null
  readonly fenced: boolean
}
export interface ThreatCardView {
  readonly says: string
  /** What the keeper says of whom it names (R387). */
  readonly well: string | null
  /** Whom the dial names now. */
  readonly next: readonly string[]
  /** One of them by its key; null once it is gone. */
  of(key: string): Threatens | null
}

export interface ThreatCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  isOpen(): boolean
  /** `right` and `top`: the pixels it keeps from the window's right side, and from its top. Null: it cannot be open now. */
  frame(view: ThreatCardView | null, right: number, top: number): void
  dispose(): void
}

export function createThreatCard(overlay: HTMLElement, on: { fence(key: string): void; /** Its own card. */ open(key: string): void }): ThreatCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false
  /** Whom it has named, the first first. */
  let named: string[] = []
  /** Where the pointer was as the last row came: a second click where the last one was buys nobody a fence. */
  const pointer = { x: -1, y: -1 }
  let from = { ...pointer }
  const onPointer = (e: PointerEvent): void => { pointer.x = e.clientX; pointer.y = e.clientY }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onPointer, { capture: true })
  const panel = createPanel(overlay, 'run-threatens', (action, data) => {
    if (action === 'x') open = false
    else if (action === 'open') { open = false; on.open(data.key!) }
    else if (action === 'fence' && isArmed('fence', from, pointer)) on.fence(data.key!)
  })
  panel.el.hidden = true
  return {
    el: panel.el,
    toggle() { open = !open; named = []; from = { ...pointer } },
    close() { open = false },
    isOpen: () => open,
    frame(v, right, top) {
      if (!v) open = false
      panel.el.hidden = !open
      if (!v || !open) return
      for (const key of v.next) if (!named.includes(key)) { named.push(key); from = { ...pointer } }
      const rows = named.flatMap((key) => v.of(key) ?? [])
      panel.set(`<div class="head"><span>${esc(THREAT_NAME)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div><p>${esc(v.says)}</p>${v.well ? `<p class="well">${esc(v.well)}</p>` : ''}` +
        rows.map((r) => `<div class="who">${glyph({ tool: 'pen', species: r.species }) ?? ''}<b>${esc(r.name)}</b>${r.fence ? `<button class="buy" data-action="fence" data-key="${esc(r.key)}" ${r.fence.affordable ? '' : unpaid(r.fence.priceM)}>${esc(CARD_WORDS.fence)} ${money(r.fence.priceM)}</button>` : r.fenced ? `<button disabled>${esc(CARD_WORDS.fence)} &#10003;</button>` : `<button data-action="open" data-key="${esc(r.key)}">${esc(CARD_WORDS.itself)}</button>`}</div>`).join('') +
        (rows.some((r) => r.fence || r.fenced) ? `<small>${esc(v.says.includes(THREAT_SAYS.fenced) ? CARD_WORDS.fenceKeeps : CARD_WORDS.fenceDoes)}</small>` : ''))
      panel.el.style.right = px(right)
      panel.el.style.left = 'auto'
      panel.el.style.top = px(top)
    },
    dispose() {
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onPointer, { capture: true })
      panel.dispose()
      style.remove()
    },
  }
}
