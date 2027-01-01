/**
 * A coaster's card (R324): over what every ride's has (rideCard.ts), the track laid out straight as it climbs and falls, in the
 * colours of its speed, with a print where an animal answers and an eye where something is seen; the three numbers, Thrill
 * first; the one sentence; the piece last picked; and what the player sets. It draws what src/core/view/coasterView.ts reads and
 * decides nothing.
 */
import { COASTER_LOOKS, COASTER_RUN } from '../../core/data/coaster.ts'
import type { CoasterReading } from '../../core/frontback/coasterRead.ts'
import type { FbCoaster } from '../../core/frontback/park.ts'
import type { RideNote } from '../../core/view/coasterView.ts'
import { cutRows } from '../../core/view/cutSays.ts'
import { COASTER_BRAKE, COASTER_CARD, COASTER_TILES } from '../../core/view/coasterWords.ts'
import type { LineDoes } from '../../core/view/lineView.ts'
import { coasterUpkeepM } from '../../core/frontback/rides.ts'
import { LINE_CARD, LINE_HAND, MARK_SAYS } from '../../core/view/lineWords.ts'
import type { GlassCard } from '../../core/view/tunnelView.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { BORROW, HAS, MOST } from '../../core/view/noWords.ts'
import { esc, money } from '../builder/panels.ts'
import { bringsHtml } from '../bar/brings.ts'
import { TOP_M, speedInk } from '../builder/coasterScene.ts'
import { CROSSED, EYE, PAW, createRideCard, endRow, facts, fareRow, glassRow, inkRow, num, seatRow, setRow, tuneRow, type RideCard, type RideCardBase, type RideCardHandlers } from './rideCard.ts'

/** A piece a step higher or lower: what it costs, and how many more come for the ride, or fewer: higher and longer it goes fewer times a month. */
export interface Step { readonly priceM: number; readonly guests: number }
export interface CoasterCardView extends RideCardBase {
  /** The standing one, or null for one that is only drawn. */
  readonly coaster: FbCoaster | null
  readonly reading: CoasterReading
  readonly notes: readonly RideNote[]
  readonly per: number
  readonly sentence: string
  /** Where the empty train's front is, squares along, while it goes round. */
  readonly at: number | null
  readonly before: { readonly view: number; readonly thrill: number; readonly riders: number } | null
  /** The numbers are told: the ride is over, or none was asked for. */
  readonly told: boolean
  readonly crowd: readonly string[]
  readonly build: { readonly priceM: number; readonly paid: boolean; readonly lendsM: number | null; /** Why it cannot be built where it is drawn. */ readonly stuck: string | null; readonly does: LineDoes; /** Of one that was sent along: the part that costs. */ readonly came?: string | null } | null
  readonly backM: number | null
  readonly sellM: number | null
  readonly trainsMost: number
  readonly trainM: number
  readonly cashM: number
  readonly pickedPiece: number | null
  /** The piece last picked: how high its end is, and what a step up and down costs; null where it cannot. */
  readonly piece: { readonly m: number; /** What a step costs, or why it cannot be. */ readonly up: Step | string; readonly down: Step | string; readonly rough: boolean; readonly braked: boolean } | null
  /** Curves it takes too fast and that have no brake. */
  readonly rough: number
  readonly hint: boolean
  /** How it looks is laid open. */
  readonly dressing: boolean
  /** The animals that can stand in front, by their pens. */
  readonly heads: readonly { readonly pen: number; readonly name: string }[]
  readonly stirred: string
  readonly glass: GlassCard | null
  /** It is on paper as it stands. */
  readonly drawn: boolean
  /** The photograph, a picture's address; null until there is one. */
  readonly photo: { readonly url: string; readonly says: string } | null
}

const W = 278, H = 62, FOOT = 50
/** The track as it climbs and falls. A mark is clicked to go there. */
export function profileSvg(r: CoasterReading, notes: readonly RideNote[], at: number | null, picked: number | null = null): string {
  const { points } = r.run, x = (s: number): number => 6 + (s / Math.max(1e-6, r.long)) * (W - 12), y = (m: number): number => FOOT - (m / TOP_M) * 38
  // One stroke for each stretch of one speed.
  let strokes = '', from = 0
  const shape = (a: number, b: number): string => { let d = ''; for (let i = a; i <= b; i += i + 3 > b && i < b ? b - i : 3) d += `${d ? 'L' : 'M'}${x(points[i]!.s).toFixed(1)} ${y(points[i]!.h).toFixed(1)}`; return d }
  for (let i = 1; i < points.length; i++) {
    const ink = speedInk(points[i]!.v)
    if (i < points.length - 1 && speedInk(points[i + 1]!.v) === ink) continue
    strokes += `<path d="${shape(from, i)}" fill="none" stroke="${ink}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/>`
    from = i
  }
  const body = `<path d="${shape(0, points.length - 1)}L${x(r.long).toFixed(1)} ${FOOT}L6 ${FOOT}Z" fill="#cfe6df"/>`
  const chains = r.run.pieces.filter((q) => q.chain).map((q) => `<path d="M${x(points[q.a]!.s).toFixed(1)} ${FOOT + 1.5}H${x(points[q.b]!.s).toFixed(1)}" stroke="#123849" stroke-width="2.500" stroke-dasharray="2 2"/>`).join('')
  const dull = notes.filter((n) => n.kind === 'dull').map((n) => `<path data-says="${esc(n.says)}" d="M${x(n.from).toFixed(1)} ${FOOT + 6}H${x(n.to).toFixed(1)}" stroke="#a9b3b0" stroke-width="3" stroke-linecap="round"/>`).join('')
  const band = notes.filter((n) => n.kind === 'answer').map((n) => `<path data-says="${esc(n.says)}" d="M${x(n.from).toFixed(1)} ${FOOT + 1.5}H${Math.max(x(n.to), x(n.from) + 4).toFixed(1)}" stroke="#ff9a3a" stroke-width="5" stroke-linecap="round"/>`).join('')
  let last = -99, row = 0
  const dots = notes.map((n, i) => {
    if (n.kind === 'dull') return ''
    const px = x(n.at), g = (py: number, scale: number, picture: string): string => `<g data-action="mark" data-i="${i}" data-says="${esc(n.says)}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${scale})" opacity="${at === null || at >= n.at ? 1 : 0.32}"><g transform="translate(-15 -15)">${picture}</g></g>`
    if (n.kind === 'works') return g(FOOT + 7, 0.36, CROSSED)
    if (n.kind === 'sight') return g(FOOT + 7, 0.36, EYE)
    if (n.kind === 'thrill' || n.kind === 'rough') return `<g data-action="mark" data-i="${i}" data-says="${esc(n.says)}"><circle cx="${px.toFixed(1)}" cy="${y(points.find((p) => p.s >= n.at)?.h ?? 0).toFixed(1)}" r="${n.kind === 'rough' ? 5 : 3.5}" fill="${n.kind === 'rough' ? '#ed4034' : '#fff5d5'}" stroke="#123849" stroke-width="1.500"/></g>`
    row = px - last < 17 ? 1 - row : 0
    last = px
    return g(row ? 17 : 6, 0.56, PAW)
  }).join('')
  const pick = picked === null ? '' : ((q) => (q ? `<path d="M${x(points[q.a]!.s).toFixed(1)} ${FOOT}V${y(points[q.a]!.h).toFixed(1)}L${x(points[q.b]!.s).toFixed(1)} ${y(points[q.b]!.h).toFixed(1)}V${FOOT}Z" fill="#ffb92888"/>` : ''))(r.run.pieces[picked])
  const car = at === null ? '' : `<path d="M${x(at).toFixed(1)} 2V${FOOT}" stroke="#123849" stroke-width="2"/><circle cx="${x(at).toFixed(1)}" cy="${y(points.find((p) => p.s >= at)?.h ?? 0).toFixed(1)}" r="5" fill="#ed4034" stroke="#123849" stroke-width="2"/>`
  return `<svg class="strip" style="height:${H}px" viewBox="0 0 ${W} ${H}" role="img" aria-label="The ride" data-says="${esc(MARK_SAYS.track)}">${body}${pick}<path d="M6 ${FOOT}H${W - 6}" stroke="#123849" stroke-width="1.500"/>${chains}${band}${dull}${strokes}${dots}${car}</svg>`
}

/** The track so far and its numbers, small: under the tiles while it is laid. */
export const coasterSoFar = (r: CoasterReading, notes: readonly RideNote[]): string =>
  `<div class="run-ride-far">${profileSvg(r, notes, null).replace(`height:${H}px`, 'height:50px')}<div><span>${esc(LINE_CARD.thrill)}<b>${r.thrill.toFixed(1)}/10</b></span><span>${esc(LINE_CARD.view)}<b>${r.view.toFixed(1)}/10</b></span></div></div>`

function write(v: CoasterCardView, sure: boolean): string {
  const { coaster: c, reading: r, riding } = v, was = v.told ? v.before : null
  const sum = (thrill: boolean): number => v.notes.reduce((n, m) => n + (m.thrill === thrill && m.at <= v.at! ? m.worth : 0), 0), show = (n: number): number => Math.max(0, Math.min(10, n))
  const nums = `<div class="nums">${num(LINE_CARD.thrill, riding ? show(sum(true)) : r.thrill, was?.thrill ?? null, 1, '', 10)}${num(LINE_CARD.view, riding ? show(sum(false)) : r.view, was?.view ?? null, 1, '', 10)}${num(LINE_CARD.riders, r.riders, was?.riders ?? null, 0)}</div>`
  const p = v.piece, step = (by: number, to: Step | string, name: string): string => `<button data-action="lift" data-by="${by}" ${typeof to === 'string' ? cannot(to) : to.priceM > v.cashM ? unpaid(to.priceM) : ''}>${esc(name)}${typeof to === 'string' ? '' : `${to.priceM <= 0.005 ? '' : ` ${money(to.priceM)}`}${to.guests ? bringsHtml(to.guests) : ''}`}</button>`
  const piece = p ? `<div class="do">${step(-1, p.down, COASTER_CARD.lower)}<b style="align-self:center">${Math.round(p.m)} m</b>${step(1, p.up, COASTER_CARD.higher)}</div><div class="do"><button data-action="out">${esc(COASTER_CARD.take)}</button><button data-action="camera">${esc(COASTER_CARD.camera)}</button></div>${p.braked || p.rough ? `<div class="do"><button data-action="brake" data-on="${p.braked ? 0 : 1}" class="${p.braked ? 'on' : ''}">${esc(p.braked ? COASTER_BRAKE.off : COASTER_BRAKE.here)}</button></div>` : ''}` : ''
  // Every curve it takes too fast held with one press (D380); one alone that is picked has its own.
  const brakes = v.rough && !riding && !(p?.rough && v.rough === 1) ? `<div class="do"><button data-action="brakes" title="${esc(COASTER_BRAKE.does)}">${esc(COASTER_BRAKE.all(v.rough))}</button></div>` : ''
  const said = v.told ? `<p class="said">${esc(v.sentence)}</p>${facts([...v.crowd, ...(v.build && !v.build.stuck ? [LINE_CARD.would(v.build.does.guests), ...(v.build.does.says ?? []).map((s) => s.text)] : []), c?.open !== undefined && `${LINE_CARD.brings(v.here?.guests ?? Math.round(r.guests / v.per))}.`, v.here?.says, v.stirred, (c !== null || v.build !== null) && LINE_HAND.runs(coasterUpkeepM(c?.trains ?? 1))])}` : ''
  const photo = v.told && v.photo ? `<figure class="run-photo"><img src="${v.photo.url}" alt="">${v.photo.says ? `<figcaption>${esc(v.photo.says)}</figcaption>` : ''}</figure>` : ''
  const does = v.build
    ? `${v.build.stuck ? `<p class="said">${esc(v.build.stuck)}</p>` : `${v.build.does.takes ? `<p class="said cuts">${esc(v.build.does.takes)}</p>` : ''}${cutRows(v.build.does.cuts).map((c) => `<p class="said cuts">${esc(c.text)}</p>`).join('')}${v.build.came ? `<p class="said cuts">${esc(v.build.came)}</p>` : ''}`}<div class="do"><button data-action="build" class="open" ${v.build.stuck ? cannot(v.build.stuck) : v.build.paid ? '' : unpaid(v.build.priceM)}>${esc(COASTER_TILES.build)} ${money(v.build.priceM)}</button></div>${v.build.lendsM === null || v.build.stuck ? '' : `<div class="do"><button data-action="borrow" data-m="${v.build.lendsM}">${BORROW(v.build.lendsM)}</button></div>`}`
    : riding ? '' : `<div class="do"><button data-action="ride">${esc(v.before ? LINE_CARD.again : LINE_CARD.ride)}</button>${!c ? '' : c.open === undefined ? `<button data-action="open" class="open">${esc(COASTER_CARD.open)}</button>` : `<b class="is-open">${esc(COASTER_CARD.open)} &#10003;</b>`}</div>${c?.open !== undefined ? seatRow(v.seat) : ''}`
  const hint = v.told && v.hint && c && !p ? `<div class="dim">${esc(COASTER_CARD.hint)}</div>` : ''
  let settings = ''
  if (c && v.told) {
    const looks = `<div class="inks">${COASTER_LOOKS.map((k) => `<button class="${c.look === k ? 'on' : ''}" data-action="set" data-set="look" data-value="${k}">${esc(COASTER_CARD[k])}</button>`).join('')}</div>`
    const heads = `<select data-set="head"><option value="-1" ${c.head ? '' : 'selected'}>${esc(COASTER_CARD.nobody)}</option>${v.heads.map((h) => `<option value="${h.pen}" ${c.head?.pen === h.pen ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select>`
    settings = `<div class="set">${fareRow(r, v.per)}` +
      setRow(COASTER_CARD.trains, `<button data-action="trains" data-by="-1" ${c.trains <= 1 ? cannot(MOST.oneTrain) : ''}>&minus;</button><b>${c.trains}</b><button data-action="trains" data-by="1" ${c.trains >= v.trainsMost ? cannot(MOST.trains(v.trainsMost)) : v.trainM > v.cashM ? unpaid(v.trainM, true) : ''}>+</button><em>${c.trains < v.trainsMost ? `Each: ${money(v.trainM)}, ${v.trainM > v.cashM ? HAS(money(v.cashM)) : `${COASTER_RUN.people} seats`}` : ''}</em>`) +
      `<span>${esc(COASTER_CARD.head)}</span>${heads}</div>` +
      (v.dressing ? `<div class="set"><span>${esc(COASTER_CARD.look)}</span>${looks}` + inkRow(COASTER_CARD.partTrain, 'train', c.ink.train) + inkRow(COASTER_CARD.partRails, 'rails', c.ink.rails) + inkRow(COASTER_CARD.partPosts, 'posts', c.ink.posts) + tuneRow(c.tune) + '</div>' : '') + glassRow(v.glass) +
      `<div class="do"><button data-action="dressing" class="${v.dressing ? 'on' : ''}">${esc(COASTER_CARD.dressing)}</button><button data-action="draw" ${v.drawn ? 'disabled' : ''}>${esc(v.drawn ? COASTER_CARD.drawn : COASTER_CARD.draw)}</button></div>` + endRow(v.backM, v.sellM, sure)
  }
  // What there is to press stands before what there is to read: under the picture "Test ride" was cut off at the card's foot (d 90 of the fourth jobs, 2026-12-30).
  return profileSvg(r, v.notes, v.at, v.pickedPiece) + nums + does + piece + brakes + photo + said + hint + settings
}
const CSS = `
.run-ride .run-photo{margin:2px auto 0;padding:5px 5px 1px;background:#fffdf4;border:1px solid #c9c2a6;box-shadow:2px 3px 0 #03263333;transform:rotate(-1.4deg);width:198px}
.run-ride .run-photo img{display:block;width:100%;height:auto}
.run-ride .run-photo figcaption{font:600 12px/1.5 var(--b-type);text-align:center;color:#123849}
.run-ride .inks button:not(.ink){padding:2px 10px;font-size:13px}
.run-ride button[data-action="lift"] + b{min-width:44px;text-align:center}
/* That it is open is said, and is no button: two looked for the word and did not find it (d 35, d 90 of the fourth jobs, 2026-12-30). */
.run-ride .do .is-open{flex:1;align-self:center;text-align:center;color:var(--b-good,#007b4f)}
`
export function createCoasterCard(overlay: HTMLElement, on: RideCardHandlers): RideCard<CoasterCardView> {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  return createRideCard(overlay, on, write, 'coasters')
}
