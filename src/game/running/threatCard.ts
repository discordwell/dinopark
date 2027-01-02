/**
 * The Threat window, beside the shield it is opened by (R376): a row for everybody that may escape within two months, the soonest first, with a fence for each and one button for all.
 * It draws what the ground's own view says (core/view/threatRows.ts) and decides nothing.
 *
 * Nothing in it moves under the pointer: whoever it named as it was opened keeps his row till it is shut, with a tick once he is fenced, and whoever comes to it meanwhile waits until the
 * pointer has gone. It had grown by a row under the hand, and then took no click where the last row had come, for as long as it was open: five dead buttons (two strangers, 2026-12-29).
 */
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { CARD_WORDS } from '../../core/view/runWords.ts'
import { THREAT_WORDS as SAYS, putsOff, stationWay, type Later, type StormRow, type ThreatRow } from '../../core/view/threatRows.ts'
import type { Pressed } from '../../core/view/penReason.ts'
import { wayHtml, wayOf } from './wayOut.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import type { Ended } from '../../core/control/result.ts'
import { GUARDS_NEED, OUT_WAS, asHead, whyAll } from '../../core/view/outWords.ts'
import { windowPlace } from '../bar/window.ts'
import { unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'

const CSS = `
/* Level with a tray, and over it: one stays open behind it now with what he holds, and in the zoo the garden's tile "Wall" lay on the name he pressed (2026-12-31). */
.run-threatens.run-threatens{overflow:hidden!important;gap:0!important;z-index:6}
.run-threatens .rows{flex:0 1 auto!important;min-height:0;overflow:hidden auto;scrollbar-width:thin;margin:0 -10px;padding:0 10px}
.run-threatens .who{display:grid;grid-template-columns:34px minmax(0,1fr) auto;column-gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--b-rule)}
.run-threatens .who>svg{width:34px;height:28px;grid-row:1/3}
.run-threatens .who .name.name.name{justify-self:start;min-height:0;padding:0;background:none;box-shadow:none;font-weight:700;text-decoration:underline;text-decoration-color:var(--b-faint);text-underline-offset:3px}
.run-threatens .who .whose{grid-column:2/4;display:flex;align-items:center;gap:7px}
.run-threatens .two>i{grid-row:1/3;display:flex;flex-direction:column}.run-threatens .two>i svg{width:30px;height:21px}.run-threatens .two .whose{flex-wrap:wrap}.run-threatens .two .whose .name{display:inline}
.run-threatens .who .next{padding:0 6px;border-radius:var(--b-round-key);background:var(--b-low);color:#fff;font-size:.86em}
.run-threatens .who .is{grid-column:2;align-self:start;display:flex;flex-wrap:wrap;column-gap:5px;color:var(--b-dim);min-height:1.3em}
.run-threatens .who .whose .name{flex:none}.run-threatens .who .zone{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--b-dim)}
.run-threatens .who .is .when{white-space:nowrap}
.run-threatens .who .is :is(.soon,.eater){color:var(--b-low);font-weight:600}
.run-threatens .who .pay{grid-column:3;grid-row:2;align-self:start;min-width:92px;max-width:128px;white-space:normal}
.run-threatens .who .pay small{display:block;opacity:.85}
.run-threatens .who .pays{grid-column:3;grid-row:2;align-self:start;display:grid;gap:4px}.run-threatens .who .pays .pay{grid-area:auto}
.run-threatens .storm{flex:none}
.run-threatens .storm>svg{color:var(--b-dim)}
.run-threatens .storm .is{grid-column:2/4}
.run-threatens .storm .two{grid-column:2/4;display:flex;flex-wrap:wrap;gap:6px;padding-top:5px}
.run-threatens .foot{flex:none;display:flex;flex-direction:column;gap:7px;padding-top:8px}
.run-threatens .foot button{width:100%}
.run-threatens .calm{padding:8px 0 4px;font-weight:600}
.run-threatens .done{flex:1 1 100%;padding:2px 0}
.run-threatens .last.last.last{flex:none;margin-top:8px;padding:8px 0 0;min-height:0;border-top:1px solid var(--b-rule);background:none;box-shadow:none;border-radius:0;text-align:left;font-weight:400;color:inherit;white-space:normal}.run-threatens .last:hover{text-decoration:underline}
`

/** A cloud with its lightning. */
const CLOUD = '<svg viewBox="0 0 34 28" fill="currentColor"><path d="M9 18a6 6 0 0 1 .6-12A8.5 8.5 0 0 1 26 7.6 5.3 5.3 0 0 1 26 18z"/><path d="M18.5 14l-5 7h4l-2 6 6.5-8h-4l2-5z" fill="#e9a800"/></svg>'

export interface ThreatCardView {
  /** Everybody it names now, the soonest first. */
  readonly rows: readonly ThreatRow[]
  /** While it names nobody: every pen there is, the weakest fence first. */
  pens(): readonly ThreatRow[]
  /** One that it named before, by its key; null once it is gone. */
  of(key: string): ThreatRow | null
  readonly cashM: number
  /** The storm that is told, over all of them; `guards`: seconds till they are at the one it lets out. */
  readonly storm: (StormRow & { readonly guards?: number | null }) | null
  /** None has been out here yet. */
  readonly noneYet?: boolean
  /** The first who will go later than it names anybody, as they are kept now. */
  readonly later?: Later | null
  /** The last escape, in a line (outWords.ts OUT_WAS): a press opens its closing card. */
  readonly last?: string | null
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
  /** What ends its danger where no fence does, or brings guards where no road leads (threatRows.ts ENDS). */
  helps(key: string, way: Pick<Pressed, 'action' | 'data'>): void
  /** The zone of the storm closed for it, or open again; and a security station for it in the hand. */
  closes(shut: boolean): void
  station(): void
  /** The closing card of the last escape. */
  last?(): void
}

/** The last escape in a line, from its result. */
export const lastSays = (of: Ended | undefined): string | null => (of ? OUT_WAS(of.result.animals.map((a) => a.name), of.when, { why: whyAll(of.result.animals.flatMap((a) => a.why ?? [])) ?? undefined, killed: of.result.killed, hurt: of.result.menHurt, billM: of.result.billM }) : null)

/** Seconds within which it is opened again for what he has just read in it. */
const AGAIN = 60

export function createThreatCard(overlay: HTMLElement, on: ThreatCardDoes): ThreatCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false
  /** Whom it has named since it was opened, in the order of their rows; null: it has just been opened. And whether it had a button for all of them. */
  let named: string[] | null = null, all = false
  /**
   * The pens it lists while it names nobody, in the order they had as it was opened: the one he fences would go from under the pointer. Shut and opened again within a minute they have it still: he had
   * fenced the first of two, and pressed the second row for the second (a 44 of the fourth jobs, 2026-12-30).
   */
  let quiet: readonly string[] | null = null, listed = false, shutFor = 0
  /** The two that go together: one row, where the first of them stands. */
  let pair: readonly string[] = []
  /** What that button was pressed for. */
  let wired: readonly string[] = []
  /** Those of whom it was not known yet how soon guards are there when their row was drawn: the line for that, and the button it may bring, have their place in it till the window is shut. Each that came in pushed every row under it down, up to 158 pixels (2026-12-31). */
  const waited = new Set<string>()
  const shut = (): void => { if (open) shutFor = 0; open = listed = false; named = null; pair = []; all = false; waited.clear() }
  const panel = createPanel(overlay, 'run-threatens', (action, data) => {
    if (action === 'x') shut()
    else if (action === 'open') { shut(); on.open(data.key!) }
    else if (action === 'helps') { const way = wayOf(data); if (way.action !== 'digs') shut(); on.helps(data.key!, way) }
    else if (action === 'fence') on.fence([data.key!])
    else if (action === 'all') on.fence(wired)
    else if (action === 'both') on.fence(pair)
    else if (action === 'closes') on.closes(data.shut === 'no')
    else if (action === 'station') { shut(); on.station() }
    else if (action === 'last') { shut(); on.last?.() }
  })
  panel.el.hidden = true
  const place = windowPlace(panel.el, '.head', true, 'when-animals-escape')
  /** A fence for one; `only`: it is what the window is for. Of one that it only puts off it says for how long. `whose`: of two in one row. */
  const buys = (r: ThreatRow, only = false, whose = ''): string => {
    const { priceM, affordable, costs, holds } = r.fence!
    return `<button class="pay${only ? ' buy' : ''}" data-action="fence" data-key="${esc(r.key)}" data-tip="${esc(costs ? `${CARD_WORDS.fence}. ${costs.why}` : CARD_WORDS.fence)}" ${affordable ? '' : unpaid(priceM)}>${esc(SAYS.fence)} ${whose && `${esc(whose)} `}${money(priceM)}${holds === undefined ? '' : `<small>${esc(SAYS.holds(holds))}</small>`}${costs ? `<small>${esc(SAYS.fewer(costs.guests))}</small>` : ''}</button>`
  }
  /** `only`: there is no button for all of them, and this one is what the window is for. */
  const row = (r: ThreatRow, only: boolean, calm = false): string => {
    const key = `data-key="${esc(r.key)}"`, lacks = lacksOf(r)
    const fence = r.lacks ? (r.lacks === 'station' && r.later ? `<button class="pay" disabled>${esc(SAYS.station)}<small>${esc(r.later)}</small></button>` : '') : r.later ? `<button class="pay" disabled>${esc(CARD_WORDS.fence)}<small>${esc(r.later)}</small></button>` : (calm && (r.fenced || r.holds)) || r.enough ? '' : r.fence ? buys(r, only) : r.fenced ? `<button class="pay" disabled>${esc(SAYS.fence)} &#10003;</button>` : ''
    return `<div class="who">${glyph({ tool: 'pen', species: r.species }) ?? ''}<div class="whose"><button class="name" data-action="open" ${key}>${esc(r.name)}</button>${zone(r)}${r.next && r.when ? `<b class="next">${esc(SAYS.next)}</b>` : ''}</div><div class="is">${r.when ?? r.then ? `<span class="when${r.soon ? ' soon' : ''}">${esc(asHead((r.when ?? r.then)!))}</span>` : calm ? `<span>${esc(SAYS.stands(r))}</span>` : ''}${lacks}${soon(r)}</div>${pays([fence, ...inOrder(r, ways(r, only && !r.fenceFirst), putsOff(r) ? [buys(r, only && r.fenceFirst)] : [])])}</div>`
  }
  /** Wire holds a fed one of its kind for good, as its card says: nothing is offered for it, and "Fence all" does not count it (the fifth jobs, 2026-12-30: "Fence $1.0M" beside each under "All fences hold."). */
  const fences = (r: ThreatRow): boolean => r.fence !== null && !r.enough && !r.lacks
  /** A button for what ends it where no fence does, and one for what brings guards where no road leads. `whose`: of two in one row. */
  const ways = (r: ThreatRow, only: boolean, whose = ''): string[] => !r.way && !r.road && !r.later && !r.never && r.lacks === 'station' && waited.has(r.key) ? [`<button class="pay" style="visibility:hidden" disabled data-action="helps" ${wayHtml(stationWay(cash), whose)}</button>`] : [r.way, r.road].flatMap((w, i, [first]) => (!w || (i > 0 && first?.action === w.action) ? [] : [`<button class="pay${only ? ' buy' : ''}" data-action="helps" data-key="${esc(r.key)}" ${wayHtml(w, whose)}</button>`]))
  /** What helps longest first. */
  const inOrder = (r: ThreatRow, ends: readonly string[], fence: readonly string[]): readonly string[] => (r.fenceFirst ? [...fence, ...ends] : [...ends, ...fence])
  const pays = (keys: readonly string[]): string => { const all = keys.filter(Boolean); return all.length > 1 ? `<div class="pays">${all.join('')}</div>` : all.join('') }
  /** How soon guards would be there, at every one of them. */
  const soon = (r: ThreatRow): string => {
    const says = r.guards === null || r.guards === undefined ? '' : esc(asHead(GUARDS_NEED(r.guards))), room = waited.has(r.key)
    return says || room ? `<span class="guards${r.guards === Infinity ? ' soon' : ''}${room ? ' b-room' : ''}" ${room ? `data-room="${esc(asHead(GUARDS_NEED(Infinity)))}"` : ''}>${room ? `<span>${says}</span>` : says}</span>` : ''
  }
  /** Behind its name: "The landing any time now" was read as something that lands. */
  const zone = (r: ThreatRow): string => (r.where ? `<span class="zone">${esc(r.where)}</span>` : '')
  const lacksOf = (r: ThreatRow): string => (r.why ? `<span class="${r.tag || r.lacks ? 'eater' : 'because'}">${esc(r.why)}</span>` : '')
  /** Both that go together, by both their names, with the fences of both behind one key; of one that is left without, that one's. */
  const both = (a: ThreatRow, b: ThreatRow, only: boolean): string => {
    const bare = [a, b].filter(fences), name = (r: ThreatRow): string => `<button class="name" data-action="open" data-key="${esc(r.key)}">${esc(r.name)}</button>`
    const m = bare.reduce((n, r) => n + r.fence!.priceM, 0), costs = bare.length > 1 ? a.fence!.bothCost : bare[0]?.fence!.costs, can = bare.length > 0 && (bare.length > 1 ? m <= cash + 1e-9 : bare[0]!.fence!.affordable)
    const fence = !bare.length ? ([a, b].some((r) => r.enough || r.lacks) ? '' : `<button class="pay" disabled>${esc(SAYS.fence)} &#10003;</button>`) : `<button class="pay${only ? ' buy' : ''}" data-action="${bare.length > 1 ? 'both' : 'fence'}" data-key="${esc(bare[0]!.key)}" data-tip="${esc(costs ? `${CARD_WORDS.fence}. ${costs.why}` : CARD_WORDS.fence)}" ${can ? '' : unpaid(m)}>${esc(bare.length > 1 ? SAYS.both : `${SAYS.fence} ${bare[0]!.name}`)} ${money(m)}${costs ? `<small>${esc(SAYS.fewer(costs.guests))}</small>` : ''}</button>`
    return `<div class="who two"><i>${[a, b].map((r) => glyph({ tool: 'pen', species: r.species }) ?? '').join('')}</i><div class="whose"><span>${name(a)} ${esc(SAYS.and)} ${name(b)}</span>${zone(a)}${a.when ? `<b class="next">${esc(SAYS.next)}</b>` : ''}</div><div class="is">${a.when ? `<span class="when${a.soon ? ' soon' : ''}">${esc(asHead(a.when))}</span>` : ''}${lacksOf(a)}${b.why === a.why ? '' : lacksOf(b)}${soon(a)}</div>${pays([fence, ...[a, b].flatMap((r) => inOrder(r, ways(r, only && !r.fenceFirst, r.name), putsOff(r) ? [buys(r, only && r.fenceFirst, r.name)] : []))])}</div>`
  }
  /** What he has, for the price of two. */
  let cash = 0
  /** `done`: nothing is left to do about it: that is said, and not a list of ticks (2026-12-30: he pressed on the ticks). It can still be opened again. */
  const storm = (s: NonNullable<ThreatCardView['storm']>, done: boolean): string => `<div class="who storm">${CLOUD}<b>${esc(s.where)}</b><div class="is"><span class="soon">${esc(SAYS.storm(s.month))}</span></div><div class="two">` +
    (done ? `<b class="done">${esc(SAYS.done(s.guards ?? null))}</b>` : s.station === null ? '' : s.station ? `<button disabled>${esc(SAYS.station)} &#10003;</button>` : `<button data-action="station" data-tip="${esc(SAYS.stationDoes)}">${esc(SAYS.station)}</button>`) +
    `<button aria-pressed="${s.shut}" data-action="closes" data-shut="${s.shut ? 'yes' : 'no'}" data-tip="${esc(SAYS.closeDoes)}">${s.shut ? `${esc(SAYS.closed)} &#10003;` : `${esc(SAYS.close)} <small>${esc(SAYS.closing(s.closingM))}</small>`}</button></div></div>`
  return {
    el: panel.el,
    toggle() { if (open) shut(); else { shut(); open = true } },
    close: shut,
    isOpen: () => open,
    frame(v, seconds) {
      if (!v) shut()
      if (!open) { shutFor += seconds; if (shutFor > AGAIN) quiet = null; place.shut() }
      panel.el.hidden = !open
      if (!v || !open) return
      const now = v.rows.map((r) => r.key)
      cash = v.cashM
      if (!named || !panel.el.matches(':hover')) {
        named = [...(named ?? []), ...now.filter((key) => !named?.includes(key))]
        // Fenced, the two keep their one row as long as nobody else is next.
        const next = v.rows.filter((r) => r.next && r.when)
        if (next.length) pair = next.length === 2 ? next.map((r) => r.key) : []
      }
      const rows = named.flatMap((key) => v.rows.find((r) => r.key === key) ?? v.of(key) ?? []), wires = rows.flatMap((r) => (fences(r) ? [{ key: r.key, ...r.fence! }] : [])), priceM = wires.reduce((m, w) => m + w.priceM, 0)
      wired = wires.map((w) => w.key)
      for (const r of rows) if (r.waits) waited.add(r.key)
      if (!rows.length && !v.storm && !listed) { const is = v.pens().map((r) => r.key); quiet = [...(quiet ?? []).filter((k) => is.includes(k)), ...is.filter((k) => !quiet?.includes(k))]; listed = true }
      const pens = rows.length || v.storm ? [] : quiet!.flatMap((key) => v.of(key) ?? [])
      const of = pair.flatMap((key) => rows.find((r) => r.key === key) ?? []), two = of.length === 2 ? rows.filter((r) => of.includes(r)) : null, rest = wires.some((w) => !pair.includes(w.key))
      // Of two alone their own key is the one for all of them.
      all ||= wires.length > 1 && (!two || rest)
      // Nor is it said that all fences hold while one stands there that no fence helps.
      const button = !all ? '' : wires.length ? `<button class="buy" data-action="all" ${priceM <= v.cashM + 1e-9 ? '' : unpaid(priceM)}>${esc(rows.some((r) => r.lacks && r.when) ? SAYS.others : SAYS.all)}: ${money(priceM)}</button>` : rows.some((r) => r.lacks && r.when) ? '' : `<p class="calm">${esc(SAYS.calm(v.noneYet === true, v.later))}</p>`
      panel.set(`<div class="head"><span>${esc(THREAT_NAME)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>` +
        (v.storm ? storm(v.storm, v.storm.station !== false && v.storm.shut && !wires.length) : '') + (rows.length ? `<div class="rows" data-scrolls="threat">${rows.map((r) => (!two ? row(r, !all) : r === two[0] ? both(two[0]!, two[1]!, !rest) : r === two[1] ? '' : row(r, !all))).join('')}</div>` : v.storm ? '' : `<p class="calm">${esc(SAYS.calm(v.noneYet === true, v.later))}</p><div class="rows" data-scrolls="threat">${pens.map((r) => row(r, false, true)).join('')}</div>`) +
        (rows.some((r) => fences(r) || r.fenced || r.first) || pens.some((r) => fences(r) && !r.holds) ? `<div class="foot">${button}${rows.some((r) => r.first && r.when) ? `<small>${esc(SAYS.first)}</small>` : ''}${rows.some((r) => fences(r) || r.fenced) || pens.length ? `<small>${esc(CARD_WORDS.fence)}: ${esc(CARD_WORDS.fenceDoes)}</small>` : ''}</div>` : '') +
        (v.last ? `<button class="last" data-action="last">${esc(v.last)} &#9656;</button>` : ''))
      place.at('threat', overlay.querySelector('.b-shield')?.getBoundingClientRect() ?? null, seconds, true)
    },
    dispose() {
      place.dispose()
      panel.dispose()
      style.remove()
    },
  }
}
