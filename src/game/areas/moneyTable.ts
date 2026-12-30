/**
 * What a month brings and costs, zone by zone, and in each zone thing by thing: where he finds what loses money. Somebody who looked for it had a table that ended at the zones, all of them in
 * plus, and no row of it answered (e8, e10 of the fifteen jobs, 2026-12-29). A zone's row opens; a thing's row goes there and opens its window; the table stays, for the next of them.
 */
import { NET_ICON } from '../../assets/looks/brochure/areas/cliffs/icons.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { asWritten, eachBrings, losesMoney, type Brings, type Holding, type HoldingKind } from '../../core/areas/eachBrings.ts'
import type { IsleReading } from '../../core/areas/reading.ts'
import { areaOf, nameOf, type Area, type Isle } from '../../core/areas/state.ts'
import { LOAN, type HeartId } from '../../core/data/areas.ts'
import { PART_NAME } from '../../core/view/fbWords.ts'
import { ridesOf } from '../../core/frontback/rides.ts'
import { look } from '../bar/look.ts'
import { BAR_HIGH, NARROW, NEWS_HIGH, TOP } from '../bar/style.ts'
import { esc } from '../builder/panels.ts'
import { RANGE_OF } from './areasWords.ts'
import { EGG } from './broodUi.ts'

/** It hangs from the window's top and grows down: standing on the bar it grew up, and the row that was pressed went from under the pointer (played by hand, 2026-12-29). */
export const MONEY_CSS = `
.with-bar .ar .acct{--foot:${BAR_HIGH}px;left:8px;right:auto;top:${TOP}px;bottom:auto;width:320px;padding:0;max-height:calc(100cqh - var(--foot) - ${TOP + 8}px);display:flex;flex-direction:column;background:var(--b-paper);color:var(--b-ink);border:0;border-radius:var(--b-round);box-shadow:var(--b-shade);font:500 var(--b-size)/1.25 var(--b-type);font-variant-numeric:tabular-nums}
.ar .acct .line{display:grid;grid-template-columns:22px 1fr 48px 48px 52px;align-items:center;gap:0 4px;box-sizing:border-box;width:100%;min-height:25px;padding:1px 12px 1px 8px;text-align:right}
.ar .acct .line>:nth-child(2){text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ar .acct .line b{font-weight:600}
.ar .acct .head{flex:none;min-height:32px;background:var(--b-head);color:var(--b-head-ink)}.ar .acct .head>span{opacity:.7}.ar .acct .head>:nth-child(2){font:700 var(--b-title)/1.2 var(--b-type);opacity:1}
.ar .acct .rows{overflow:hidden auto;scrollbar-width:thin;padding-bottom:6px}
.ar .acct button.line{font:inherit;color:inherit;background:none;border:0;border-radius:0;cursor:pointer}.ar .acct button.line:hover{background:var(--b-sunk)}
.ar .acct .zone>i{justify-self:center;width:8px;height:8px;transition:rotate .1s}.ar .acct .zone.open{font-weight:600}.ar .acct .zone.open>i{rotate:90deg}
.ar .acct .thing{background:var(--b-sunk)}.ar .acct .thing>i{width:22px;height:21px}.ar .acct button:is(.loses,.losers){color:var(--b-low)}.ar .acct button.losers{font-weight:700}.ar .acct .sum{margin-top:3px;border-top:1.5px solid var(--b-ink);font-weight:700}
/* The news lies on the bar there, and lay on the table's last rows. */
@container page (max-width:${NARROW}px){.with-bar .ar .acct{--foot:${BAR_HIGH + NEWS_HIGH}px}}
`

const ARROW = '<svg viewBox="0 0 10 10" aria-hidden="true"><path fill="currentColor" d="M2 0 9 5 2 10Z"/></svg>'
export const LOSERS = (n: number): string => (n === 1 ? '1 loses money' : `${n} lose money`)

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const KIND: Readonly<Record<Exclude<HoldingKind, 'pen'>, readonly [icon: () => string, name: (a: Area, id: number) => string]>> = {
  resort: [() => buildIcon('resort'), (a, id) => a.resorts.find((r) => r.id === id)?.name ?? 'Hotel'],
  ride: [() => look().signs.rides, (a, id) => ridesOf(a.site).find((r) => r.id === id)?.name ?? ''],
  loop: [() => buildIcon('stable'), () => 'Riding trail'],
  range: [() => buildIcon('field'), (a, id) => ((r) => (r ? capital(RANGE_OF(r).replace(/^(the|your) /, '')) : ''))(a.ranges.find((r) => r.id === id))],
  net: [() => NET_ICON, () => 'Pteranodons'],
  young: [() => EGG, () => 'Babies'],
  station: [() => icons.station ?? buildIcon('station'), () => PART_NAME.station],
}
/** What a thing is called in a row of its own, and its picture. */
export function thingIs(isle: Isle, t: Holding): { readonly name: string; readonly icon: string } {
  const a = areaOf(isle, t.area)!
  if (t.kind !== 'pen') return { name: KIND[t.kind][1](a, t.id), icon: KIND[t.kind][0]() }
  const p = a.site.pens.find((x) => x.id === t.id)!
  return { name: p.name, icon: animalHead(p.species, p.coat ?? null, p.genes) }
}

/**
 * Millions to a tenth, so that they add up to `sum` as it is written: each is one of its own two nearest tenths, those with the most left over the upper one. A row and a column of numbers
 * rounded each by itself were a tenth out here and there, over a table somebody read twice for that (e13 of the fifteen jobs, 2026-12-29).
 */
export function tenths(all: readonly number[], sum: number): readonly number[] {
  const down = all.map((n) => Math.floor(n * 10 + 1e-6)), left = Math.round(sum * 10) - down.reduce((n, d) => n + d, 0)
  const up = new Set([...all.keys()].sort((a, b) => all[b]! * 10 - down[b]! - (all[a]! * 10 - down[a]!) || a - b).slice(0, Math.max(0, left)))
  return down.map((d, i) => (d + Number(up.has(i))) / 10)
}

export interface MoneyTable {
  /** It is opened: whatever loses money is seen at once, and the rest is as he left it. */
  opens(): void
  /** `loses`: why a thing loses money and what helps, under the pointer on its row (losesSays.ts). */
  draw(isle: Isle, r: IsleReading, loses?: (t: Holding) => { readonly says: string } | null): string
  /** A press on something in it. */
  press(of: DOMStringMap): void
}
/**
 * Of a zone what no row of a thing has: its houses and keeper yards; and between what is taken there and what each thing would be missed by, what comes in with any one of them gone as well, or what their
 * guests spend elsewhere. "Stables 13.6" stood over rows of -0.4, 0.3, 0.9, 1.7 and 4.0, and Cliffs' 5.0 over one of 7.4 (e of the fourth jobs, 2026-12-30).
 */
const REST = { upkeep: 'Keeper yards, upkeep', shared: 'Shared by these', away: 'Spent in other zones' } as const
const keyOf = (t: Holding): string => `${t.area}|${t.kind}|${t.id}`

export function createMoneyTable(goes: (t: Holding) => void): MoneyTable {
  const open = new Set<HeartId | 'losers'>()
  /** The place each thing has had since the month's first look, and who lost money as it was opened: a row that moves while he points at it is another one's (e 73 of the fourth jobs, 2026-12-30). */
  let places = new Map<string, number>(), month = -1, lost: readonly string[] | null = null
  const inPlace = (all: readonly Brings[]): readonly Brings[] => { for (const b of all) if (!places.has(keyOf(b))) places.set(keyOf(b), places.size); return [...all].sort((p, q) => places.get(keyOf(p))! - places.get(keyOf(q))!) }
  // What stands in "brings" can be less than nothing: "1.0 0.5 −1.5" beside the guards had lost its sign (e13).
  const m = (n: number): string => (Math.abs(n) < 0.05 ? '' : `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`), left = (n: number, bad: boolean): string => `<b class="${bad ? 'bad' : n < -0.05 ? '' : 'good'}">${n > -0.05 ? '+' : ''}${m(n) || '0.0'}</b>`
  // Of a thing red is what he can do something about, its name and its number: the hotel that came with the island cannot be sold, and both are black.
  const sums = (inM: number, outM: number, bad = inM - outM < -0.05): string => `<span>${m(inM)}</span><span>${m(outM)}</span>${left(inM - outM, bad)}`
  const own = asWritten
  const plain = (name: string, outM: number): string => `<div class="line"><i></i><span>${esc(name)}</span>${sums(0, outM)}</div>`
  const rest = (inM: number, outM: number, things: readonly Brings[]): string => {
    const more = own(inM - things.reduce((n, b) => n + own(b.bringsM), 0)), costs = own(outM - things.reduce((n, b) => n + own(b.costsM), 0))
    const line = (name: string, brings: number, cost: number): string => (brings === 0 && cost === 0 ? '' : `<div class="line thing"><i></i><span>${name}</span>${sums(brings, cost, false)}</div>`)
    return line(more > 0 ? REST.shared : REST.away, more, 0) + line(REST.upkeep, 0, costs)
  }
  const thing = (isle: Isle, b: Brings, says: string | undefined): string => { const { name, icon } = thingIs(isle, b); return `<button class="line thing${losesMoney(b) ? ' loses' : ''}" data-money="goes" data-area="${b.area}" data-kind="${b.kind}" data-id="${b.id}"${says ? ` data-tip="${esc(says)}"` : ''}><i>${icon}</i><span>${esc(name)}</span>${sums(own(b.bringsM), own(b.costsM), losesMoney(b))}</button>` }
  return {
    opens() { open.add('losers'); lost = null },
    draw(isle, r, loses) {
      const row = (b: Brings): string => thing(isle, b, losesMoney(b) ? loses?.(b)?.says : undefined)
      if (lost === null && month !== isle.day) { places = new Map(); month = isle.day }
      const all = inPlace(eachBrings(isle))
      lost ??= all.filter(losesMoney).sort((p, q) => p.leavesM - q.leavesM).map(keyOf)
      const losers = lost.flatMap((k) => all.find((b) => keyOf(b) === k) ?? [])
      const loanM = isle.loanM ? isle.loanM * LOAN.dayShare : 0, inM = own(r.takesM), outM = own(inM - own(r.takesM - r.costsM)), takes = tenths(r.areas.map((a) => a.takesM), inM), costs = tenths([...r.areas.map((a) => a.costsM), r.leaseM, loanM], outM), [lease, loan] = costs.slice(r.areas.length) as [number, number]
      return `<div class="line head"><i></i><span>$M a month</span><span>brings</span><span>costs</span><i></i></div><div class="rows">` +
        (losers.length ? `<button class="line zone losers${open.has('losers') ? ' open' : ''}" data-money="open" data-area="losers" aria-expanded="${open.has('losers')}"><i>${ARROW}</i><span>${LOSERS(losers.filter(losesMoney).length)}</span></button>${open.has('losers') ? losers.map(row).join('') : ''}` : '') +
        r.areas.map(({ area }, i) => `<button class="line zone${open.has(area.id) ? ' open' : ''}" data-money="open" data-area="${area.id}" aria-expanded="${open.has(area.id)}"><i>${ARROW}</i><span>${esc(nameOf(area))}</span>${sums(takes[i]!, costs[i]!)}</button>${open.has(area.id) ? ((of) => of.map(row).join('') + rest(takes[i]!, costs[i]!, of))(all.filter((b) => b.area === area.id)) : ''}`).join('') +
        `${plain('The lease', lease)}${isle.loanM ? plain('Loan interest', loan) : ''}<div class="line sum"><i></i><span>Total</span>${sums(inM, outM)}</div></div>`
    },
    press({ money, area, kind, id }) {
      const zone = area as HeartId
      if (money === 'goes') goes({ area: zone, kind: kind as HoldingKind, id: Number(id) })
      else if (!open.delete(zone)) open.add(zone)
    },
  }
}
