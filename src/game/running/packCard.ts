/**
 * What goes with him (R329): the closing year's list, opened from the strip, and the place where he makes more of it. Each animal
 * with how its pen looks, its statues and its crate, which a click paints; a click on its name goes to it. DinoTopia's animal of
 * the month, straight into a crate; and each coaster, of which the drawing goes along and, for a price, all of it (day-1 had $65M
 * and "nothing I wanted that would not stay behind"). It draws core's closingView and decides nothing.
 */
import { px, words } from '../front/words.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { CRATE_INKS } from '../../assets/looks/brochure/crate-look.ts'
import { CRATE_WOODS } from '../../core/data/theMove.ts'
import type { Action } from '../../core/frontback/actions.ts'
import { animalName } from '../../core/view/fbWords.ts'
import type { ClosingView } from '../../core/view/runView.ts'
import { gardenRows } from '../../core/view/broughtWords.ts'
import { CALLED, CRATED, capital } from '../../core/view/gardenWords.ts'
import { LEAVE, PACK_WORDS } from '../../core/view/runWords.ts'
import { unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { PEN_SWATCHES } from './animalCard.ts'
import { SURE, createTwice, steady } from './twice.ts'
import { GARDEN_ICON } from './gardenIcons.ts'

const CSS = `
.run-pack{left:50%;transform:translateX(-50%);width:430px;box-sizing:border-box;padding:10px 12px 12px;display:flex;flex-direction:column;gap:7px;z-index:3}
.run-pack[hidden]{display:none!important}
.run-pack .head{display:flex;align-items:center;gap:8px;font:700 17px Georgia,serif}
.run-pack .head span{flex:1}
.run-pack .head button{padding:0 8px;height:26px}
.run-pack .list{display:flex;flex-direction:column;gap:4px;flex:0 1 auto;min-height:96px;overflow:auto}
.run-pack .list>*,.run-pack>:not(.list){flex-shrink:0}
.run-pack .row{display:grid;grid-template-columns:1fr 40px;gap:4px}
.run-pack .row button.look{display:grid;grid-template-columns:30px 88px 1fr auto;align-items:center;gap:8px;text-align:left;padding:4px 9px 4px 5px}
.run-pack .row button.crate{padding:2px 4px}
.run-pack .row button.crate svg{width:30px;height:24px}
.run-pack .more{display:flex;flex-direction:column;gap:5px}
.run-pack .buy{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:8px;padding:5px 5px 5px 6px;border:1.5px dashed #12384966;border-radius:7px}
.run-pack .buy svg{width:28px;height:23px;display:block}
.run-pack .buy b{display:block;font-size:14px}
.run-pack .buy small{display:block;font-size:12px;line-height:1.25;color:#45616a}
.run-pack .buy button{white-space:nowrap;background:var(--gold);border-color:var(--ink)}
.run-pack .buy button:disabled{background:none}
.run-pack .list svg{width:28px;height:23px;display:block}
.run-pack .list b{font-size:14px;overflow:hidden;text-overflow:ellipsis}
.run-pack .list i{display:flex;gap:4px;align-items:center;font:600 12px system-ui,sans-serif;color:#45616a}
.run-pack .list i u{width:18px;height:18px;border-radius:50%;border:1.5px solid #123849}
.run-pack .grows{display:grid;grid-template-columns:30px 88px 1fr;align-items:center;gap:8px;padding:2px 9px 2px 5px}
.run-pack .grows.said{grid-template-columns:30px 1fr auto}
.run-pack .rest{font-size:13px;line-height:1.35;color:#45616a}
`

export interface PackCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  /** `top`: pixels from the window's top; null: it cannot be open now. */
  frame(closing: Shown | null, top: number, cashM: number): void
  dispose(): void
}

/** A crate from the front, in the colour it is painted. */
const crateIcon = (wood: number): string => {
  const { board, panel } = CRATE_INKS[CRATE_WOODS[wood] ?? 'plain']
  return `<svg viewBox="0 0 30 24" aria-hidden="true"><path d="M2 5h26v17H2z" fill="${board}" stroke="#123849" stroke-width="2"/><path d="M6 9h18v9H6z" fill="${panel}"/><path d="M2 5h26M7 5v17M23 5v17" stroke="#123849" stroke-width="1.6"/><path d="M10 11h10v5H10z" fill="#fff5d5"/></svg>`
}

/** What stands while it asks, and what else: both keep their room. */
const turns = (asks: boolean, sure: string, plain: string): string => (asks ? steady(esc(sure), esc(plain)) : steady(esc(plain), esc(sure)))
type Shown = Pick<ClosingView, 'packing' | 'sale' | 'ships'>
/** All that stands on the list. `asks`: which button waits for its second press. */
export function packRows(closing: Shown, asks: (key: string) => boolean): string {
  const { packing: p, sale, ships } = closing
  const crate = (id: number, wood: number, ahead = false): string => `<button class="crate" data-action="wood" data-id="${id}" data-wood="${wood}" ${ahead ? 'data-ahead="1"' : ''} title="${esc(PACK_WORDS.paint)}" aria-label="${esc(PACK_WORDS.paint)}">${crateIcon(wood)}</button>`
  const rows = p.animals.map((a) => {
    const swatches = a.look ? `<i>${PEN_SWATCHES.map(([of, inks]) => `<u style="background:${inks[a.look![of]] ?? inks[0]}"></u>`).join('')}</i>` : `<i>${esc(PACK_WORDS.plain)}</i>`
    return `<div class="row"><button class="look" data-action="look" data-pen="${a.pen}">${glyph({ tool: 'pen', species: a.species }) ?? '<span></span>'}<b>${esc(a.name)}</b>${swatches}<i>${a.casts.length ? `${GARDEN_ICON.statue}${a.casts.length > 1 ? a.casts.length : ''}` : esc(PACK_WORDS.noStatue)}</i></button>${crate(a.pen, a.wood)}</div>`
  }).join('') + p.ahead.map((a) => `<div class="row"><button class="look" disabled>${glyph({ tool: 'pen', species: a.species }) ?? '<span></span>'}<b>${esc(a.name)}</b><i>${esc(PACK_WORDS.ahead)}</i></button>${crate(a.key, a.wood ?? 0, true)}</div>`).join('') +
    // R420: what has his words on it, and then his garden, a line for each kind. There is nothing to do about it.
    p.kept.filter((d) => !p.crated.some((c) => c.id === d.id)).map((d) => `<div class="grows said">${GARDEN_ICON[d.kind]}<b>${esc(capital(CALLED(d)))}</b><i>${esc(PACK_WORDS.crated)}</i></div>`).join('') +
    gardenRows(p.garden).map((g) => `<div class="grows">${GARDEN_ICON[g.kind]}<b>${esc(g.name)}</b><i>${esc(g.says)}</i></div>`).join('')
  const buy = (icon: string, name: string, does: string, button: string): string => `<div class="buy">${icon}<span><b>${esc(name)}</b><small>${does}</small></span>${button}</div>`
  const more = p.crated.map((d) => buy(GARDEN_ICON[d.kind], capital(CALLED(d)), esc(CRATED.listed), `<button data-action="stand" data-id="${d.id}">${esc(CRATED.stand)}</button>`)).join('') + (sale ? buy(glyph({ tool: 'pen', species: sale.species }) ?? '<span></span>', PACK_WORDS.sale(animalName(sale.species).toLowerCase()), turns(asks('ahead:'), LEAVE.notYet, PACK_WORDS.saleDoes), `<button data-action="ahead" ${sale.affordable ? '' : unpaid(sale.priceM)}>${turns(asks('ahead:'), SURE(money(sale.priceM)), PACK_WORDS.take(money(sale.priceM)))}</button>`) : '') +
    ships.map((c) => buy('<svg viewBox="0 0 32 32" fill="none" stroke="#123849" stroke-width="2.6"><path d="M2 27C8 27 8 7 15 7s6 16 15 16"/><path d="M8 27v-7M15 27V8M23 27v-6" stroke-width="1.8"/></svg>', c.name, turns(asks(`ship:${c.id}`), LEAVE.notYet, PACK_WORDS.shipDoes), `<button data-action="ship" data-id="${c.id}" ${c.paid ? 'disabled' : c.affordable ? '' : unpaid(c.priceM)}>${c.paid ? esc(PACK_WORDS.shipped) : turns(asks(`ship:${c.id}`), SURE(money(c.priceM)), PACK_WORDS.ship(money(c.priceM)))}</button>`)).join('')
  return `<div class="head"><span>${esc(PACK_WORDS.title)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div><div class="list" data-scrolls="crates">${rows}</div>${more ? `<div class="more">${more}</div>` : ''}<div class="rest">${esc(PACK_WORDS.rest(p.gondola, p.garden.length > 0))}</div>`
}

/** `look`: an animal of the list was clicked; `act`: something of it bought or painted; `stand`: a piece out of its crate into the hand. */
export function createPackCard(overlay: HTMLElement, look: (pen: number) => void, act: (action: Action) => void, stand: (piece: number) => void): PackCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false
  const twice = createTwice()
  let cashM = 0
  const panel = createPanel(overlay, 'run-pack', (action, data) => {
    // Every row that costs takes two clicks, whatever it costs: of two coasters one had gone along by the first, the other had not (day-3, D80).
    if (!twice.pressed(`${action}:${data.id ?? ''}`, action === 'ahead' || action === 'ship')) return
    if (action === 'x') open = false
    else if (action === 'look') { open = false; look(Number(data.pen)) }
    else if (action === 'stand') { open = false; stand(Number(data.id)) }
    else if (action === 'wood') act({ type: 'wood', id: Number(data.id), ...(data.ahead ? { ahead: true } : {}), wood: (Number(data.wood) + 1) % CRATE_WOODS.length })
    else if (action === 'ahead') act({ type: 'ahead' })
    else if (action === 'ship') act({ type: 'coaster', do: 'ship', id: Number(data.id) })
  })
  const { el } = panel
  el.hidden = true
  return {
    el,
    toggle() { open = !open },
    close() { open = false },
    frame(closing, top, purse) {
      cashM = purse
      if (!closing) open = false
      el.hidden = !open
      if (!closing || !open) return
      el.style.top = px(top)
      // Down to where the assistant speaks: the animals scroll, what can be bought stands under them.
      el.style.maxHeight = px(innerHeight - top - 84 * words())
      panel.set(packRows(closing, twice.asks))
    },
    dispose() {
      panel.dispose()
      style.remove()
    },
  }
}
