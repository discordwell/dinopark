/**
 * The hotel manager's side of the screen (R422): his question with its three answers, the switch in the Build list where it can be given and taken back, the row that offers one more
 * resort with its ground, and the search for that ground while the page draws. The rule is core/areas/host.ts and hostOffer.ts.
 */
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { areaAct, tryAct, type Tried } from '../../core/areas/acts.ts'
import { hostSees, planesDueM } from '../../core/areas/host.ts'
import { quieter } from '../../core/areas/whyFew.ts'
import { findOffer, hasFor, maySpeakOfBeds, newResort, wantsResort, type ResortOffer } from '../../core/areas/hostOffer.ts'
import { OUT_OF_HEARING, readIsle, type AreaReading, type ResortReading } from '../../core/areas/reading.ts'
import { areaOf, inWords, nameOf, type Area, type Isle } from '../../core/areas/state.ts'
import { PLANES, type HeartId } from '../../core/data/areas.ts'
import type { OfferView } from '../../core/view/runView.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'
import { HEAD, VIEW_SAYS } from './areasWords.ts'

const there = (area: Pick<Area, 'id' | 'name'>): string => `at ${inWords(nameOf(area))}`

export const SAY_HOST = {
  asks: 'Should I buy larger planes when needed, with your money?',
  back: 'You can change this under Buildings.',
  yes: 'Yes', no: 'No', later: 'Later',

  /** The switch in the Build list. */
  title: 'Rooms and planes', me: 'You', him: 'Hotel manager',

  /** Among the bills until it is paid; and said as he orders them. */
  bill: 'Larger planes',
  ordered: (seats: number, m: number): string => `I have ordered planes with ${seats} seats, for ${money(m)}.`,
  landed: (seats: number): string => `Larger planes are here: ${seats} seats.`,
  notNow: 'No larger planes: not enough money.',
  /** His row while beds are wanting. */
  wanting: (n: number): string => `${n} more guests would come: too few rooms`,
  one: (area: Pick<Area, 'id' | 'name'>, planes: boolean): string => `New hotel ${there(area)}${planes ? ' and larger planes' : ''}`,
  brings: (m: number): string => `${moneyDelta(m)} a month`,
  leave: 'Later',
  sign: 'Best view',
  /** Under a resort in the hand that the seats would hold back (D354). */
  withPlanes: (m: number, bringsM: number): string => `With larger planes for ${money(m)}: ${moneyDelta(bringsM)} a month`,
  /** And where they come with it. */
  comeWith: (m: number): string => `Includes ${money(m)} for larger planes`,
} as const

/** His question, up till it is answered or the day is over. */
export const hostAsk = ({ host }: Pick<Isle, 'host'>): OfferView | null =>
  (host?.says === 'asks' ? { kind: 'host', species: null, from: HEAD.landing, says: SAY_HOST.asks, costs: SAY_HOST.back, yes: SAY_HOST.yes, no: SAY_HOST.no, later: SAY_HOST.later } : null)

export const HOST_CSS = `
.ar .beds{display:grid;grid-template-columns:1fr 1fr;gap:4px}.ar .beds button{padding:5px 3px;font-size:12.5px}.ar .beds small{grid-column:1/-1;line-height:1.25}
.ar .wish .beds1{display:block}.ar .wish .beds1 .w{cursor:pointer}.ar .wish .beds1>button{display:block;margin:5px 0 0 auto;font-size:12px;padding:2px 9px}
`
/** The switch, from the day he asked on; nothing before it. */
export function hostSwitch(isle: Isle): string {
  if (!isle.host) return ''
  const sees = hostSees(isle), b = (says: 'yes' | 'no', text: string, on: boolean): string => `<button data-a="host" data-v="${says}"${on ? ' class="on" aria-pressed="true"' : ''}>${esc(text)}</button>`
  return `<div class="sub">${esc(SAY_HOST.title)}</div><div class="beds">${b('no', SAY_HOST.me, !sees)}${b('yes', SAY_HOST.him, sees)}</div>`
}
/** The bill for the planes he has ordered, for the rows under the purse. */
export const hostBill = (isle: Isle): { readonly what: string; readonly m: number } | null => { const m = planesDueM(isle); return m === null ? null : { what: SAY_HOST.bill, m } }

/** One more resort, as his row says it: a click on it goes there with the resort in hand. */
export function offerRow(o: ResortOffer): string {
  const after = o.place.way.tried.after.areas.find((a) => a.area.id === o.area)!, own = after.resorts.at(-1)!
  return `<div class="w wrote beds1"><div class="w" data-a="hostShow"><div class="ic">${buildIcon('resort')}</div><span><small>${esc(HEAD.landing)}</small>${esc(SAY_HOST.wanting(o.beds))}<u>${esc(SAY_HOST.one(after.area, o.planes))}: <b class="n" style="color:var(--ink)">${money(o.priceM)}</b></u><small class="good" style="font:600 12px var(--b-type)">${own.views.length ? `${VIEW_SAYS(after.area, own).replace(/\.$/, '')}. ` : ''}${SAY_HOST.brings(o.bringsM)}</small></span></div><button data-a="hostLeave">${esc(SAY_HOST.leave)}</button></div>`
}

/** What a resort in the hand would bring with larger planes, where the seats we have would leave it empty (D354: "Money figure on the label is nothing until the planes go with it"). */
export function seatsToo(isle: Isle, t: Extract<Tried, { ok: true }>): string | null {
  const more = t.isle.planes - isle.planes
  if (more > 0) return SAY_HOST.comeWith(PLANES.bigger[isle.planes]!.priceM)
  const next = PLANES.bigger[isle.planes]
  if (!next || t.after.heldBy !== 'seats') return null
  const with_ = readIsle({ ...t.isle, planes: t.isle.planes + 1 }), netM = with_.takesM - with_.costsM - (t.before.takesM - t.before.costsM)
  return netM - t.netM < 0.05 ? null : SAY_HOST.withPlanes(next.priceM, netM)
}

/**
 * Why rooms of a house stand empty, and what would help, or that nothing would (D352: "Why it cannot be helped, the old hotel's 26 rooms empty since day 1: never clear"): the noise, and the one
 * with the deep voice, by its name and how far off it is. Beside the runway the rooms can be let to people who love planes, at half the price: what that comes to stands on the button.
 */
const rooms = (n: number): string => `${n} ${n === 1 ? 'room' : 'rooms'}`
export const SAY_ROOMS = {
  strip: (n: number): string => `${rooms(n)} empty: too close to the airstrip`,
  guns: (n: number): string => `${rooms(n)} empty: too close to hunting`,
  voice: (name: string, n: number): string => `${rooms(n)} empty: too close to ${name}’s deep voice, keep ${OUT_OF_HEARING} squares away`,
  path: 'No path', move: 'Move the hotel',
  goTo: (name: string): string => `Show ${name}`,
  spotters: 'Plane spotters pay half price.',
  let: 'Rent to plane spotters', back: 'Full price again',
  /** Under the button: what it would do. */
  would: (rooms: number, m: number): string => `${rooms > 0 ? `Half price, ${rooms} more rooms full` : `${-rooms} rooms empty again`}: ${moneyDelta(m)} a month`,
} as const
const worths = new WeakMap<Isle['areas'], Map<string, { readonly rooms: number; readonly m: number } | null>>()
/** What letting a house the other way would do, worked out once for an island as it stands. */
function worthOf(isle: Isle, area: HeartId, r: ResortReading): { readonly rooms: number; readonly m: number } | null {
  const of = worths.get(isle.areas) ?? new Map<string, { readonly rooms: number; readonly m: number } | null>(), key = `${area}:${r.resort.id}:${isle.planes}`
  worths.set(isle.areas, of)
  if (!of.has(key)) { const t = tryAct(isle, { do: 'spotters', area, resort: r.resort.id, on: !r.spotters }); of.set(key, t.ok ? { rooms: t.rooms, m: t.netM } : null) }
  return of.get(key)!
}
/** Those lines, for the house's card. */
export function roomsHtml(isle: Isle, a: AreaReading, r: ResortReading): string {
  const out: string[] = [], name = a.area.site.pens.find((p) => p.id === r.bellows)?.name
  if (!r.joined) out.push(`<div class="bad">${SAY_ROOMS.path}</div>`)
  // What empties rooms for its place is ended by another: the line takes the house up, where there is a quieter one, and rooms are what guests want for. "20 rooms empty. Move the hotel" stood first on the card of a house among 520 rooms for 348
  // guests, and moved it had no guest more (2027-01-02).
  const moves = !r.resort.given && readIsle(isle).heldBy === 'beds' && quieter(isle, a.area.id, r.resort.id, r.resort.corner) !== null
  const placed = (says: string): string => (!moves ? `<div class="bad">${esc(says)}</div>` : `<div class="r"><button class="bad helps" data-a="moveResort" data-id="${r.resort.id}">${esc(`${says}. ${SAY_ROOMS.move}`)} &#9656;</button></div>`)
  if (r.loud) out.push(placed(r.loud === 'strip' ? SAY_ROOMS.strip(r.emptied.noise) : SAY_ROOMS.guns(r.emptied.noise)))
  if (r.spotters) out.push(`<div class="good">${esc(SAY_ROOMS.spotters)}</div>`)
  if (r.loud === 'strip' || r.spotters) {
    const w = worthOf(isle, a.area.id, r)
    // Offered where it brings more than it costs; whoever has let them so can always take it back.
    if (w && (r.spotters || w.m >= 0.05)) out.push(`<div class="r"><button data-a="spotters" data-id="${r.resort.id}" data-v="${r.spotters ? '' : '1'}">${esc(r.spotters ? SAY_ROOMS.back : SAY_ROOMS.let)}<small class="dim n" style="display:block;font-weight:600">${esc(SAY_ROOMS.would(w.rooms, w.m))}</small></button></div>`)
  }
  if (name && r.emptied.voice > 0) out.push(`${placed(SAY_ROOMS.voice(name, r.emptied.voice))}<div class="r"><button data-a="find" data-area="${a.area.id}" data-id="${r.bellows}">${esc(SAY_ROOMS.goTo(name))}</button></div>`)
  return out.join('')
}

/** Milliseconds of a frame the search may take: he can wait for his row. */
const MS = 4
export interface OfferSeek { look(isle: Isle): ResortOffer | null }
/** Looks for the place while the page draws, begun again when anything on the island's ground has changed; till then the last one stays up for as long as it still holds, so that his row does not come and go. */
export function createOfferSeek(now: () => number = () => performance.now()): OfferSeek {
  let of: Isle['areas'] | null = null, planes = -1, steps: ReturnType<typeof findOffer> | null = null, found: ResortOffer | null = null
  const holds = (isle: Isle, o: ResortOffer): boolean => areaOf(isle, o.area) !== undefined && areaAct(isle, newResort().act(o.area, o.place.corner, o.place.turn)).ok
  return {
    look(isle) {
      if (!wantsResort(isle)) { of = steps = found = null; return null }
      // While the money is short nothing is looked for, and what was found is kept for when it is there again.
      if (!maySpeakOfBeds(isle)) return null
      if (of !== isle.areas || planes !== isle.planes) {
        of = isle.areas
        planes = isle.planes
        steps = findOffer(isle)
        if (found && !holds(isle, found)) found = null
      }
      for (const end = now() + MS; steps; ) {
        const s = steps.next()
        if (s.done) { steps = null; found = s.value } else if (now() >= end) break
      }
      return found && hasFor(isle, found.priceM) ? found : null
    },
  }
}
