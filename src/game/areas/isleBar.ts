/**
 * The island's side of the page with a bar (src/game/bar/seam.ts): what stands in the inbox, read from the island each frame, and what lies under each of the six signs.
 * It decides nothing: an answer is what the card of today does, a letter that leads somewhere goes where its row at the window's side goes.
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { OWN_DAY, TOWN, kindOf } from '../../core/data/areas.ts'
import type { ResortOffer } from '../../core/areas/hostOffer.ts'
import { leastLandM } from '../../core/areas/landActs.ts'
import { fetchM } from '../../core/areas/lost.ts'
import { staying } from '../../core/areas/ownDay.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import { areaName, areaOf, letterNow, type Isle, type Lost } from '../../core/areas/state.ts'
import { monthNamed } from '../../core/running/clock.ts'
import { CALL_EVENING } from '../../core/view/eveningView.ts'
import type { OfferView } from '../../core/view/runView.ts'
import { PAYS } from '../../core/view/runWords.ts'
import type { Letter } from '../bar/inbox.ts'
import { look, type Sign } from '../bar/look.ts'
import { count } from '../bar/reads.ts'
import { eveningPage, type TrayPage } from '../bar/seam.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import { sealOf } from '../running/hud.ts'
import { SURE } from '../running/twice.ts'
import { GUESTS_AT_ONCE, HEAD, LETTER_FROM, SHELF_NAME, WISH_HAS, WISH_SHORT_NOW, askerOf } from './areasWords.ts'
import { HERO, tabsOf, type Ask, type Tab } from './areasUi.ts'
import { eggLetters } from './eggsWait.ts'
import { SAY_HOST } from './hostUi.ts'
import { LAND, landM } from './landWords.ts'
import { LOST_SAYS } from './lostUi.ts'
import { partyPicture } from './partyPictures.ts'
import type { PartyRow } from './partyView.ts'

/** The letter about one who got away: a new one once somebody has seen it. */
export const lostKey = (l: Lost): string => `lost:${l.key}${l.seen ? ':seen' : ''}`
const pictured = (url: string | null): string => (url ? `<img src="${esc(url)}" alt="">` : '')

/** Those who wait for a yes or a no, each under a key of its own (`offers`), and what the people who run a place would like. */
export function isleLetters(isle: Isle, offers: readonly (readonly [key: string, view: OfferView | null])[], wishes: readonly Ask[], party: PartyRow | null, resort: ResortOffer | null, portrait: (l: Lost) => string | null): Letter[] {
  const out: Letter[] = [], ask = letterNow(isle)
  if (ask) out.push({ key: `ask:${ask.id}`, from: LETTER_FROM[ask.id], says: `${count(ask.ask)} ${GUESTS_AT_ONCE} by the end of ${monthNamed(isle.since + isle.letter.by)}: ${count(staying(isle))} of ${count(ask.ask)}`, mark: ask.id, pays: PAYS(ask.paysM), goes: true })
  for (const [key, v] of offers) {
    if (!v) continue
    out.push({
      key, from: v.from ?? '', says: v.says, picture: v.species ? animalHead(v.species) : sealOf('council'), ...(v.costs ? { whole: `<p>${esc(v.costs)}</p>` } : {}),
      answers: [...(v.yes === null ? [] : [{ what: 'yes', says: v.yes, ...(v.sure ? { sure: v.sure } : {}) }]), ...(v.later ? [{ what: 'later', says: v.later }] : []), { what: 'no', says: v.no }],
    })
  }
  if (party) out.push({ key: 'party', from: party.from, says: party.text, ...(party.agreed ? { agreed: true as const } : {}), pays: `+${money(party.paysM)}`, ...((face) => (face ? { picture: face } : {}))(party.species ? animalHead(party.species) : partyPicture(party.from)), ...(party.costs || party.missing || party.gives ? { whole: `<p>${esc([party.costs, party.gives && `${party.gives}.`, party.missing && `${party.missing}.`].filter(Boolean).join(' '))}</p>` } : {}), goes: true })
  if (resort) out.push({ key: `resort:${resort.area}`, from: HEAD.landing, says: `${SAY_HOST.wanting(resort.beds)}. ${SAY_HOST.one(areaOf(isle, resort.area)!, resort.planes)}: ${money(resort.priceM)}.`, picture: buildIcon('resort'), answers: [{ what: 'show', says: 'Show me' }, { what: 'leave', says: SAY_HOST.leave }] })
  for (const l of isle.lost ?? []) {
    const m = fetchM(l.animal.species)
    out.push({
      key: lostKey(l), from: l.animal.name, says: LOST_SAYS.row(l.seen?.at ?? null, l.sent !== null), picture: animalHead(l.animal.species, l.animal.coat ?? null, l.animal.genes),
      ...(l.seen && l.sent === null ? { whole: `${pictured(portrait(l))}<p>${esc(LOST_SAYS.risk(l))}</p>`, answers: [{ what: 'fetch', says: LOST_SAYS.fetch(l.animal.name, m), ...(isle.cashM < m ? { no: unpaid(m) } : {}) }, { what: 'map', says: 'Show me' }] } : {}),
    })
  }
  for (const w of wishes) out.push({ key: `wish:${w.heart}:${w.id}`, from: askerOf(w.heart, w.id), says: `${WISH_SHORT_NOW(w.id, w.at, areaName(isle, w.heart))}${WISH_HAS(w.id, w.have ?? 0, w.need, readIsle(isle).areas.find((a) => a.area.id === w.heart)?.ride ?? null)}`, pays: `+$${w.paysM}M`, picture: HERO[kindOf(w.heart)], goes: true })
  // Of letters that come at once the last lies on top (inbox.ts), and these run out.
  return [...out, ...eggLetters(isle)]
}

/** Whose tab of the area's list lies under which sign. */
const UNDER: Readonly<Record<Exclude<Sign, 'land' | 'evenings'>, readonly Tab[]>> = { animals: ['animals', 'range', 'young'], houses: ['build', 'net'], rides: ['rides'], garden: ['garden'] }
/** When a sign with nothing under it here will have something. */
export function isleWhen(sign: Sign): string | null {
  return sign === 'land' ? 'you own all of it' : sign === 'evenings' ? `needs ${OWN_DAY.areas} zones` : sign === 'rides' ? 'needs 3 animals in a zone' : sign === 'garden' ? 'needs an animal in a pen' : null
}
/** What is under a sign, over the area in view. */
export function islePages(sign: Sign, isle: Isle, area: AreaReading | undefined, ownDay: { readonly can: boolean; readonly says: string | null } | null): readonly TrayPage[] {
  if (sign === 'evenings') return eveningPage('ownDay', CALL_EVENING, look().signs.evenings, ownDay)
  if (sign === 'land') {
    const from = leastLandM(isle), dear = from !== null && from > isle.cashM, tiles = [
      // The grid over the island is where land is seen, priced and bought (landTool.ts): never refused, for looking costs nothing.
      ...(from === null ? [] : [{ id: 'squares', name: LAND.squaresTile, price: dear ? `${landM(from)}, ${LAND.has(landM(isle.cashM))}` : LAND.from(landM(from)), icon: look().signs.land, ...(dear ? { low: true as const } : {}) }]),
      ...(isle.town ? [] : [{ id: 'town', name: 'The town', price: money(TOWN.priceM), icon: look().signs.land, sure: SURE(money(TOWN.priceM)), ...(TOWN.priceM > isle.cashM ? { no: unpaid(TOWN.priceM) } : {}) }]),
    ]
    return tiles.length ? [{ id: 'land', name: 'Land', tiles }] : []
  }
  const has = area ? tabsOf(isle) : [], lists = UNDER[sign].filter((t) => has.includes(t)).map((t): TrayPage => ({ id: t, name: SHELF_NAME[t], ...(t === 'garden' ? { article: 'garden' } as const : {}) }))
  // Where two looked first for who buys an animal (2026-12-29); the inbox leads there as well.
  return sign === 'animals' && lists.length > 0 && isle.bred.lastOrder > 0 ? [...lists, { id: 'orders', name: 'Buyers', book: 'orders' }] : lists
}
