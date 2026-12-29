/**
 * The Threat window, beside the shield it is opened by (R376): a row for everybody that may escape within two months, the soonest first, with a fence for each and one button for all.
 * It draws what the ground's own view says (core/view/threatRows.ts) and decides nothing.
 *
 * Nothing in it moves under the pointer: whoever it named as it was opened keeps his row till it is shut, with a tick once he is fenced, and whoever comes to it meanwhile waits until the
 * pointer has gone. It had grown by a row under the hand, and then took no click where the last row had come, for as long as it was open: five dead buttons (two strangers, 2026-12-29).
 */
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { CARD_WORDS } from '../../core/view/runWords.ts'
import { THREAT_WORDS as SAYS, type StormRow, type ThreatRow } from '../../core/view/threatRows.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import { windowPlace } from '../bar/window.ts'
import { unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'

const CSS = `
.run-threatens.run-threatens{overflow:hidden!important;gap:0!important}
.run-threatens .rows{flex:0 1 auto!important;min-height:0;overflow:hidden auto;scrollbar-width:thin;margin:0 -10px;padding:0 10px}
.run-threatens .who{display:grid;grid-template-columns:34px minmax(0,1fr) auto;column-gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--b-rule)}
.run-threatens .who>svg{width:34px;height:28px;grid-row:1/3}
.run-threatens .who .name.name.name{justify-self:start;min-height:0;padding:0;background:none;box-shadow:none;font-weight:700;text-decoration:underline;text-decoration-color:var(--b-faint);text-underline-offset:3px}
.run-threatens .who .lacks.lacks.lacks{min-height:0;padding:0;background:none;box-shadow:none;color:var(--b-low);text-decoration:underline;text-underline-offset:3px}
.run-threatens .who .is{grid-column:2;display:flex;flex-wrap:wrap;column-gap:5px;color:var(--b-dim);min-height:1.3em}
.run-threatens .who .is .zone{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.run-threatens .who .is :is(.when,.eater){white-space:nowrap}
.run-threatens .who .is :is(.soon,.eater){color:var(--b-low);font-weight:600}
.run-threatens .who .pay{grid-column:3;grid-row:1/3;min-width:92px}
.run-threatens .who .pay small{display:block;opacity:.85}
.run-threatens .storm{flex:none}
.run-threatens .storm>svg{color:var(--b-dim)}
.run-threatens .storm .is{grid-column:2/4}
.run-threatens .storm .two{grid-column:2/4;display:flex;flex-wrap:wrap;gap:6px;padding-top:5px}
.run-threatens .foot{flex:none;display:flex;flex-direction:column;gap:7px;padding-top:8px}
.run-threatens .foot button{width:100%}
.run-threatens .calm{padding-top:8px;font-weight:600}
`

/** A cloud with its lightning. */
const CLOUD = '<svg viewBox="0 0 34 28" fill="currentColor"><path d="M9 18a6 6 0 0 1 .6-12A8.5 8.5 0 0 1 26 7.6 5.3 5.3 0 0 1 26 18z"/><path d="M18.5 14l-5 7h4l-2 6 6.5-8h-4l2-5z" fill="#e9a800"/></svg>'

export interface ThreatCardView {
  /** Everybody it names now, the soonest first. */
  readonly rows: readonly ThreatRow[]
  /** One that it named before, by its key; null once it is gone. */
  of(key: string): ThreatRow | null
  readonly cashM: number
  /** The storm that is told, over all of them. */
  readonly storm: StormRow | null
}

export interface ThreatCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  isOpen(): boolean
  /** Null: it cannot be open now. */
  frame(view: ThreatCardView | null, seconds: number): void
  dispose(): void
}

export interface ThreatCardDoes {
  /** An electric fence round each of these. */
  fence(keys: readonly string[]): void
  /** Its own card. */
  open(key: string): void
  /** What ends its danger where no fence does: a keeper yard in the hand, or its own card, on which it is moved. */
  helps(key: string, how: 'feed' | 'move'): void
  /** The zone of the storm closed for it, or open again; and a security station for it in the hand. */
  closes(shut: boolean): void
  station(): void
}

export function createThreatCard(overlay: HTMLElement, on: ThreatCardDoes): ThreatCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false
  /** Whom it has named since it was opened, in the order of their rows; null: it has just been opened. And whether it had a button for all of them. */
  let named: string[] | null = null, all = false
  /** What that button was pressed for. */
  let wired: readonly string[] = []
  const shut = (): void => { open = false; named = null; all = false }
  const panel = createPanel(overlay, 'run-threatens', (action, data) => {
    if (action === 'x') shut()
    else if (action === 'open') { shut(); on.open(data.key!) }
    else if (action === 'helps') { shut(); on.helps(data.key!, data.how as 'feed' | 'move') }
    else if (action === 'fence') on.fence([data.key!])
    else if (action === 'all') on.fence(wired)
    else if (action === 'closes') on.closes(data.shut === 'no')
    else if (action === 'station') { shut(); on.station() }
  })
  panel.el.hidden = true
  const place = windowPlace(panel.el, '.head', true, 'when-animals-escape')
  /** `only`: there is no button for all of them, and this one is what the window is for. */
  const row = (r: ThreatRow, only: boolean): string => {
    const key = `data-key="${esc(r.key)}"`, lacks = r.lacks && r.why ? `<button class="lacks" data-action="helps" data-how="${r.lacks}" ${key} data-tip="${esc(SAYS[r.lacks])}">${esc(r.why)}</button>` : r.why ? `<span class="eater">${esc(r.why)}</span>` : ''
    const costs = r.fence?.costs, guests = costs ? `<small>${esc(SAYS.fewer(costs.guests))}</small>` : ''
    const pay = r.fence ? `<button class="pay${only ? ' buy' : ''}" data-action="fence" ${key} data-tip="${esc(costs ? `${CARD_WORDS.fence}. ${costs.why}` : CARD_WORDS.fence)}" ${r.fence.affordable ? '' : unpaid(r.fence.priceM)}>${esc(SAYS.fence)} ${money(r.fence.priceM)}${guests}</button>` : r.fenced ? `<button class="pay" disabled>${esc(SAYS.fence)} &#10003;</button>` : ''
    return `<div class="who">${glyph({ tool: 'pen', species: r.species }) ?? ''}<button class="name" data-action="open" ${key}>${esc(r.name)}</button><div class="is">${r.where ? `<span class="zone">${esc(r.where)}</span>` : ''}${r.when ? `<span class="when${r.soon ? ' soon' : ''}">${esc(r.when)}</span>` : ''}${lacks}</div>${pay}</div>`
  }
  const storm = (s: StormRow): string => `<div class="who storm">${CLOUD}<b>${esc(s.where)}</b><div class="is"><span class="soon">${esc(SAYS.storm(s.month))}</span></div><div class="two">` +
    (s.station === null ? '' : s.station ? `<button disabled>${esc(SAYS.station)} &#10003;</button>` : `<button data-action="station" data-tip="${esc(SAYS.stationDoes)}">${esc(SAYS.station)}</button>`) +
    `<button aria-pressed="${s.shut}" data-action="closes" data-shut="${s.shut ? 'yes' : 'no'}" data-tip="${esc(SAYS.closeDoes)}">${s.shut ? `${esc(SAYS.closed)} &#10003;` : esc(SAYS.close)}</button></div></div>`
  return {
    el: panel.el,
    toggle() { if (open) shut(); else { shut(); open = true } },
    close: shut,
    isOpen: () => open,
    frame(v, seconds) {
      if (!v) shut()
      if (!open) place.shut()
      panel.el.hidden = !open
      if (!v || !open) return
      const now = v.rows.map((r) => r.key)
      if (!named || !panel.el.matches(':hover')) named = [...(named ?? []), ...now.filter((key) => !named?.includes(key))]
      const rows = named.flatMap((key) => v.rows.find((r) => r.key === key) ?? v.of(key) ?? []), wires = rows.flatMap((r) => (r.fence ? [{ key: r.key, ...r.fence }] : [])), priceM = wires.reduce((m, w) => m + w.priceM, 0)
      wired = wires.map((w) => w.key)
      all ||= wires.length > 1
      const button = !all ? '' : wires.length ? `<button class="buy" data-action="all" ${priceM <= v.cashM + 1e-9 ? '' : unpaid(priceM)}>${esc(SAYS.all)}: ${money(priceM)}</button>` : `<button disabled>${esc(SAYS.all)} &#10003;</button>`
      panel.set(`<div class="head"><span>${esc(THREAT_NAME)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>` +
        (v.storm ? storm(v.storm) : '') + (rows.length ? `<div class="rows" data-scrolls="threat">${rows.map((r) => row(r, !all)).join('')}</div>` : v.storm ? '' : `<p class="calm">${esc(SAYS.calm)}</p>`) +
        (rows.some((r) => r.fence || r.fenced) ? `<div class="foot">${button}<small>${esc(CARD_WORDS.fenceDoes)}</small></div>` : ''))
      place.at('threat', overlay.querySelector('.b-shield')?.getBoundingClientRect() ?? null, seconds, true)
    },
    dispose() {
      place.dispose()
      panel.dispose()
      style.remove()
    },
  }
}
