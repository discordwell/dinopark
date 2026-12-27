/**
 * Before he goes (day-3, D80): what of his own stays behind, by name, with what it costs to take it along and a button for it. The ride he cared for
 * most had stayed in the zoo: its button on the List had waited for a second click, and "Move to the island" asked nothing. The clock stands meanwhile.
 */
import { LEAVE, PACK_WORDS } from '../../core/view/runWords.ts'
import { LAST_DAY_WORDS } from '../../core/view/lastDayView.ts'
import type { ClosingView } from '../../core/view/runView.ts'
import { unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { px } from '../front/words.ts'
import { MOVE_WORDS } from '../move/moveWords.ts'
import { SURE, createTwice, steady } from './twice.ts'

const CSS = `
.run-leave{z-index:4;width:min(430px,calc(100vw - 32px));box-sizing:border-box;padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 40px)}
.run-leave[hidden]{display:none!important}
.run-leave>b{font:700 18px/1.25 Georgia,serif}
.run-leave .rows{display:flex;flex-direction:column;gap:6px;overflow:auto;min-height:0}
.run-leave .row{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;border:2px solid var(--ink);border-radius:9px;padding:7px 9px;background:#fffaea}
.run-leave .row b{font-size:15px}
.run-leave .row small{grid-column:1;font-size:12.5px;line-height:1.3;color:#45616a}
.run-leave .row button{grid-column:2;grid-row:1/3;min-height:34px;min-width:118px}
.run-leave .row button.sure{background:var(--gold)}
.run-leave p:empty{display:none}
.run-leave p{margin:0;font-size:13.5px;line-height:1.35}
.run-leave .two{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.run-leave .two button{min-height:40px;font-size:14.5px}
.run-leave .two .go{background:var(--gold);border-color:var(--ink)}
`

/** `day`: what comes of a last day for the town that has not been yet. */
export type Going = Pick<ClosingView, 'ships' | 'hang' | 'packing' | 'early'> & { readonly day?: string | null }
export interface LeaveCard {
  readonly el: HTMLElement
  open(): void
  close(): void
  isOpen(): boolean
  /** `sums`: what he has and what the council adds, as it stands under the button that brought him here. Null: he cannot go now. */
  frame(going: Going | null, sums: string): void
  dispose(): void
}

const turns = (asks: boolean, sure: string, plain: string): string => (asks ? steady(esc(sure), esc(plain)) : steady(esc(plain), esc(sure)))
export function leaveHtml({ ships, hang, packing, early, day }: Going, sums: string, asks: (key: string) => boolean): string {
  const row = (name: string, says: string, button = ''): string => `<div class="row"><b>${esc(name)}</b><small>${says}</small>${button}</div>`
  const rides = ships.map((c) => (c.paid ? row(c.name, esc(LEAVE.comes)) : row(c.name, turns(asks(`ship:${c.id}`), LEAVE.notYet, PACK_WORDS.shipDoes),
    `<button data-action="ship" data-id="${c.id}" class="${asks(`ship:${c.id}`) ? 'sure' : ''}" ${c.affordable ? '' : unpaid(c.priceM)}>${turns(asks(`ship:${c.id}`), SURE(money(c.priceM)), PACK_WORDS.ship(money(c.priceM)))}</button>`)))
  const lines = [...(day ? [row(LAST_DAY_WORDS.leaves, esc(day))] : []), ...hang.map((name) => row(name, esc(LEAVE.hangs(packing.gondola ?? ''))))]
  const left = ships.some((c) => !c.paid) || hang.length > 0
  return `<b>${esc(left ? LEAVE.stays : LEAVE.nothing)}</b>${rides.length + lines.length ? `<div class="rows">${rides.join('')}${lines.join('')}</div>` : ''}<p>${esc(LEAVE.rest({ statues: packing.animals.some((a) => a.casts.length > 0) || packing.kept.some((d) => d.kind === 'statue'), garden: packing.garden.length > 0 || packing.kept.some((d) => d.kind !== 'statue'), early, also: left }))}</p><p>${esc(sums)}</p>` +
    `<div class="two"><button data-action="x">${esc(LEAVE.stay)}</button><button data-action="go" class="go">${esc(early ? MOVE_WORDS.leave : MOVE_WORDS.move)}</button></div>`
}

export function createLeaveCard(overlay: HTMLElement, ship: (id: number) => void, go: () => void): LeaveCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  const twice = createTwice()
  let open = false
  const panel = createPanel(overlay, 'run-leave', (action, data) => {
    if (action === 'ship') { if (twice.pressed(`ship:${data.id}`, true)) ship(Number(data.id)) } else { open = false; twice.letGo(); if (action === 'go') go() }
  })
  panel.el.hidden = true
  return {
    el: panel.el,
    open() { open = true; twice.letGo() },
    close() { open = false },
    isOpen: () => open,
    frame(going, sums) {
      if (!going) open = false
      panel.el.hidden = !open
      if (!going || !open) return
      panel.set(leaveHtml(going, sums, twice.asks))
      const { width, height } = panel.el.getBoundingClientRect()
      panel.el.style.left = px(Math.max(16, (innerWidth - width) / 2))
      panel.el.style.top = px(Math.max(16, (innerHeight - height) / 2))
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
