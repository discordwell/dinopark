/**
 * A gondola's card (R288): over what every ride's has (rideCard.ts), the ride as a line with a mark for each thing seen and
 * each thing that spoils it, the three numbers, the one sentence, and what the player sets: the fare, the cabins, the colours,
 * the tune. It draws what src/core/view/lineView.ts reads and decides nothing.
 */
import type { CabinKind } from '../../core/data/gondola.ts'
import { cabinsFirst, type LineReading } from '../../core/frontback/line.ts'
import { lineUpkeepM } from '../../core/frontback/rides.ts'
import type { FbLine } from '../../core/frontback/park.ts'
import type { Mark } from '../../core/frontback/rideSight.ts'
import { cutRows, type Cut } from '../../core/view/cutSays.ts'
import { CABIN_NAME, LINE_CARD, LINE_HAND, MARK_SAYS, SWAP } from '../../core/view/lineWords.ts'
import type { GlassCard } from '../../core/view/tunnelView.ts'
import { TUNNEL_CARD } from '../../core/view/tunnelWords.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { MOST, SHORT } from '../../core/view/noWords.ts'
import { esc, money } from '../builder/panels.ts'
import { CROSSED, EYE, createRideCard, endRow, fareRow, glassRow, inkRow, num, seatRow, setRow, tuneRow, type RideCard, type RideCardBase, type RideCardHandlers } from './rideCard.ts'

export interface LineCardView extends RideCardBase {
  /** The standing line, or null for one that is only drawn. */
  readonly line: FbLine | null
  readonly reading: LineReading
  /** How many of `reading`'s guests one here stands for (LineHost.per). */
  readonly per: number
  readonly sentence: string
  /** What its Thrill is made of. */
  readonly made: string
  /** What each mark of `reading.marks` says, in their order. */
  readonly says: readonly string[]
  /** The test cabin's place, squares along the cable, while it rides; null when none does. */
  readonly at: number | null
  /** The three numbers of the ride before this one, to tell the change; null before there was one. */
  readonly before: { readonly view: number; readonly thrill: number; readonly riders: number } | null
  /** The numbers are told: the ride is over, or none was asked for. */
  readonly told: boolean
  readonly crowd: string
  /** Guests a day it brings as the park stands, those it carries to what was too far among them: the hand's own number, before it was built. Null: said of its own riders. */
  readonly gain: number | null
  /** A line only drawn: what it costs whole, whether the purse has it, and the guests a day the hand said it would bring, here as they are counted here. */
  readonly build: { readonly priceM: number; readonly paid: boolean; readonly guests: number; /** What of his it would take the ground of (cutSays.ts). */ readonly cuts: Cut | null; /** Whose last room it takes. */ readonly takes: string | null; readonly says: readonly string[]; /** Why it cannot be built where it is drawn. */ readonly stuck: string | null } | null
  /** What a click can still take back whole, $M, or null. */
  readonly backM: number | null
  /** What it brings sold; null while taking it back brings all of it. */
  readonly sellM: number | null
  readonly cabinsMost: number
  readonly cabinM: number
  readonly kinds: readonly CabinKind[]
  readonly kindM: (kind: CabinKind) => number
  /** Other cabins chosen and not paid for yet: what they would do, in words. */
  readonly swap: { readonly kind: CabinKind; readonly says: string } | null
  readonly theme: { readonly tag: string; readonly label: string; readonly on: boolean } | null
  readonly cashM: number
  /** The post last picked: its number among the towers and its height. */
  /** `high` null: a mouth of its tunnel, which has no height and goes with the other. */
  readonly tower: { readonly n: number; readonly high: boolean | null; readonly raiseM: number; /** Why it cannot be low, or high, or gone (R380). */ readonly no: { readonly low: string | null; readonly high: string | null; readonly out: string | null } } | null
  readonly glass: GlassCard | null
  /** How a line is changed is still to be said. */
  readonly hint: boolean
  /** The post last picked is a station the line can be gone on from. */
  readonly onward: boolean
  readonly carries: string | null
}

const W = 278, MID = 27
/** The ride as a line: dull grey, red where works show, a mark for each sight, the cabin on it while it goes. */
function stripSvg(r: LineReading, says: readonly string[], riding: number | null): string {
  const x = (s: number): number => 8 + (s / Math.max(1e-6, r.long)) * (W - 16)
  const seg = (a: number, b: number, ink: string, what = ''): string => `<path${what ? ` data-says="${esc(what)}"` : ''} d="M${x(a).toFixed(1)} ${MID}H${Math.max(x(b), x(a) + 5).toFixed(1)}" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`
  const bands = r.marks.map((m, i) => (m.mark === 'dull' ? seg(m.from, m.to, '#a9b3b0', says[i]) : m.mark === 'works' ? seg(Math.max(0, m.at - Math.max(0.4, (m.to - m.from) / 2)), Math.min(r.long, m.at + Math.max(0.4, (m.to - m.from) / 2)), '#ed4034', says[i]) : '')).join('')
  // Marks that would lie over each other step up and down.
  let last = -99, row = 0
  const dots = r.marks.map((m: Mark, i) => {
    if (m.mark === 'dull' || m.mark === 'finale') return ''
    const at = x(m.at)
    row = at - last < 19 ? 1 - row : 0
    last = at
    const y = m.mark === 'works' ? MID + 13 : row ? 3 + 9 : MID - 1, s = m.mark === 'works' ? 0.44 : m.thing.pen === null ? 0.46 : 0.66, passed = riding === null || riding >= m.at
    return `<g data-action="mark" data-i="${i}" data-says="${esc(says[i] ?? '')}" transform="translate(${at.toFixed(1)} ${y}) scale(${s})" opacity="${passed ? 1 : 0.32}"><g transform="translate(-15 -15)">${m.mark === 'works' ? CROSSED : EYE}</g></g>`
  }).join('')
  const car = riding === null ? '' : `<path d="M${x(riding).toFixed(1)} 3V${MID}" stroke="#123849" stroke-width="2"/><circle cx="${x(riding).toFixed(1)}" cy="${MID}" r="5" fill="#ffb928" stroke="#123849" stroke-width="2"/>`
  return `<svg class="strip" viewBox="0 0 ${W} 46" role="img" aria-label="The ride" data-says="${esc(MARK_SAYS.line)}">${seg(0, r.long, '#2f7f86')}${bands}<circle cx="8" cy="${MID}" r="4" fill="#fff5d5" stroke="#123849" stroke-width="2"/><circle cx="${W - 8}" cy="${MID}" r="4" fill="#fff5d5" stroke="#123849" stroke-width="2"/>${dots}${car}</svg>`
}

/** The ride so far and its three numbers, small: under the tiles while a line is drawn. */
export const soFar = (r: LineReading, says: readonly string[], crowd: string, made: string): string =>
  `<div class="run-ride-far">${stripSvg(r, says, null)}<div><span>${esc(LINE_CARD.view)}<b>${r.view.toFixed(1)}</b></span><span title="${esc(made)}">${esc(LINE_CARD.thrill)}<b>${r.thrill.toFixed(1)}</b></span></div><p>${esc(crowd)}</p></div>`

/** What stands on its paper. */
export function write(v: LineCardView, sure: boolean): string {
  const { line, reading: r, riding } = v
  const seen = riding ? r.marks.filter((m) => m.at <= v.at!).reduce((n, m) => n + m.worth, 0) : r.view
  const nums = `<div class="nums">${num(LINE_CARD.view, Math.max(0, Math.min(10, seen)), v.told ? v.before?.view ?? null : null, 1)}${num(LINE_CARD.thrill, r.thrill, v.told ? v.before?.thrill ?? null : null, 1, v.made)}${num(LINE_CARD.riders, r.riders, v.told ? v.before?.riders ?? null : null, 0)}</div>`
  const tower = v.tower?.high === null ? `<div class="do"><button data-action="down" ${v.tower.no.out ? cannot(v.tower.no.out) : ''}>${esc(TUNNEL_CARD.out)}</button></div>` : v.tower ? `<div class="do"><button data-action="height" data-high="0" class="${v.tower.high ? '' : 'on'}" ${v.tower.no.low ? cannot(v.tower.no.low) : ''}>${esc(LINE_CARD.low)}</button><button data-action="height" data-high="1" class="${v.tower.high ? 'on' : ''}" ${v.tower.high ? '' : v.tower.no.high ? cannot(v.tower.no.high) : v.tower.raiseM > v.cashM ? unpaid(v.tower.raiseM) : ''}>${esc(LINE_CARD.high)}${v.tower.high ? '' : ` ${money(v.tower.raiseM)}`}</button><button data-action="down" ${v.tower.no.out ? cannot(v.tower.no.out) : ''}>${esc(LINE_CARD.down)}</button></div>` : ''
  const onward = v.onward ? `<div class="do"><button data-action="onward">${esc(LINE_CARD.onward)}</button></div>` : ''
  const said = v.told ? `<p class="said">${esc(v.sentence)}</p><div class="dim">${esc(v.crowd)} ${line?.open ? `${v.gain === null ? '' : `${esc(LINE_CARD.would(v.gain))}. `}${esc(LINE_CARD.brings(v.here?.guests ?? Math.round(r.guests / v.per)))}.${v.here?.says ? ` ${esc(v.here.says)}` : ''}${v.rode ? ` ${esc(v.rode)}.` : ''}` : v.build && v.build.guests > 0 ? `${esc(LINE_CARD.would(v.build.guests))}.${v.build.says.map((s) => ` ${esc(s)}`).join('')}` : ''} ${line || v.build ? esc(LINE_HAND.runs(lineUpkeepM(line ? line.cabins : cabinsFirst(r.long)))) + '.' : ''}</div>` : ''
  const does = v.build
    ? `${v.build.stuck ? `<p class="said">${esc(v.build.stuck)}</p>` : `${v.build.takes ? `<p class="said cuts">${esc(v.build.takes)}</p>` : ''}${cutRows(v.build.cuts).map((c) => `<p class="said cuts">${esc(c.text)}</p>`).join('')}`}<div class="do"><button data-action="build" class="open" ${v.build.stuck ? cannot(v.build.stuck) : v.build.paid ? '' : unpaid(v.build.priceM)}>${esc('Build it')} ${money(v.build.priceM)}</button></div>`
    : riding ? '' : `<div class="do"><button data-action="ride">${esc(v.before ? LINE_CARD.again : LINE_CARD.ride)}</button>${line && !line.open ? `<button data-action="open" class="open">${esc(LINE_CARD.open)}</button>` : ''}</div>${line?.open ? seatRow(v.seat) : ''}`
  const drag = v.told && v.hint && !tower && !onward ? `<div class="dim">${esc(LINE_CARD.drag)}${line && !line.ring ? ` ${esc(LINE_CARD.extend)}` : ''}</div>` : ''
  let settings = ''
  if (line && v.told) {
    const kinds = v.kinds.length > 1 ? setRow('', `<select data-set="cabin">${v.kinds.map((k) => `<option value="${k}" ${k === (v.swap?.kind ?? line.cabin) ? 'selected' : ''} ${v.kindM(k) > v.cashM ? 'disabled' : ''}>${esc(CABIN_NAME[k])}${k === line.cabin ? '' : ` ${money(v.kindM(k))}${v.kindM(k) > v.cashM ? `, ${SHORT(v.kindM(k), v.cashM)}` : ''}`}</option>`).join('')}</select>`) + (v.swap ? `<div class="swap"><p class="said">${esc(v.swap.says)}</p><div class="do"><button data-action="swap" class="open" ${v.kindM(v.swap.kind) > v.cashM ? unpaid(v.kindM(v.swap.kind)) : ''}>${esc(SWAP.yes(money(v.kindM(v.swap.kind))))}</button><button data-action="keep">${esc(SWAP.no)}</button></div></div>` : '') : ''
    settings = `<div class="set">${fareRow(r, v.per)}` +
      setRow(LINE_CARD.cabins, `<button data-action="cabins" data-by="-1" ${line.cabins <= 1 ? cannot(MOST.oneCabin) : ''}>&minus;</button><b>${line.cabins}</b><button data-action="cabins" data-by="1" ${line.cabins >= v.cabinsMost ? cannot(MOST.cabins(v.cabinsMost)) : v.cabinM > v.cashM ? unpaid(v.cabinM) : ''}>+</button><em>${line.cabins < v.cabinsMost && v.cabinM > 0 ? money(v.cabinM) + ' more' : ''}</em>`) + kinds +
      inkRow(LINE_CARD.partCabins, 'cabins', line.ink.cabins) + inkRow(LINE_CARD.partTowers, 'towers', line.ink.towers) + inkRow(LINE_CARD.partLamps, 'lamps', line.ink.lamps) + tuneRow(line.tune) + '</div>' +
      (v.theme ? `<div class="do"><button data-action="theme" class="${v.theme.on ? 'on' : 'wanted'}">${esc(v.theme.label)}</button></div>` : '') + endRow(v.backM, v.sellM, sure) +
      `<div class="dim">${line.open ? esc(LINE_CARD.best(Math.max(line.best, r.view))) + '.' : ''} ${v.carries ? esc(v.carries) + '.' : ''}</div>`
  }
  return stripSvg(r, v.says, v.at) + nums + said + does + tower + onward + drag + (v.told ? glassRow(v.glass) : '') + settings
}
export const createLineCard = (overlay: HTMLElement, on: RideCardHandlers): RideCard<LineCardView> => createRideCard(overlay, on, write, 'gondolas')
