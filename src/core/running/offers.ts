/**
 * What the closing year asks each month (R269, R329): one offer about one of the player's own animals, from a person of a kind
 * who has not asked before, with a reason; taken or let go before a month is over. Each asks for something of what would go
 * along: the animal, its sign, its statue, or its last months here. Beside them stands DinoTopia's sale, an animal at half its
 * price: put in a pen, the next comes at once (R285); bought straight into a crate, for which no ground is wanted, the next comes
 * with the next month. And once the island is named the town can be told goodbye, when the player says.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { RUN_OFFERS } from '../data/running.ts'
import { act, type Action } from '../frontback/actions.ts'
import { fitsAnywhere } from '../frontback/players.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { penById, type FbPark, type FbPen } from '../frontback/park.ts'
import { MONTH_TICKS } from './clock.ts'
import { goneNow } from './gone.ts'
import { setPark, settled } from './rounds.ts'
import { sightsOf } from './sights.ts'
import { tell, type Offer, type Run } from './state.ts'

/**
 * The order they come in, a month each. One that has nothing to be about yet (a sign never chosen, no statue) lets the next go
 * first and comes when it has. The rancher first: all three fresh players of 2026-12-23 said no to him aloud, and wanted more.
 */
const ORDER: readonly Offer['kind'][] = ['buyer', 'sign', 'film', 'museum', 'class', 'camp', 'company', 'buyer', 'film', 'class', 'camp', 'company']

/** DinoTopia's animal: one there is room for before one that would have to go straight into a crate, none again while another is left, and first what the zoo has fewest of, the dear before the cheap. */
export function saleOf(run: Run): SpeciesId | null {
  const { park } = run
  const have = (s: SpeciesId): number => park.pens.filter((p) => p.species === s).length + (park.ahead ?? []).filter((a) => a.species === s).length
  const times = (s: SpeciesId): number => run.sales.filter((x) => x === s).length
  const all = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= park.round && s !== run.sales.at(-1)), fits = new Set(all.filter((s) => fitsAnywhere(park, s, false)))
  const room = (s: SpeciesId): number => Number(fits.has(s))
  const [species] = all.sort((a, b) => room(b) - room(a) || times(a) - times(b) || have(a) - have(b) || FB_SPECIES[b].priceM - FB_SPECIES[a].priceM)
  return species ?? null
}

const statuesOf = (park: FbPark, pen: number): readonly number[] => (park.decor ?? []).filter((d) => d.kind === 'statue' && d.of?.pen === pen).map((d) => d.id)

/** The pens an offer of this kind could be about. */
function about(run: Run, kind: Offer['kind']): (p: FbPen) => boolean {
  const { park } = run, open = new Set(sightsOf(park).filter((s) => !s.line && !run.shut.has(s.pen)).map((s) => s.pen))
  switch (kind) {
    case 'buyer':
    case 'company': return () => park.pens.length > 1
    case 'film':
    case 'class': return (p) => open.size > 1 && open.has(p.id)
    case 'sign': return (p) => (p.look?.sign ?? 0) > 0
    case 'museum': return (p) => statuesOf(park, p.id).length > 0
    case 'camp': return (p) => FB_SPECIES[p.species].tags.includes('hunter')
  }
}
const worthOf = (kind: Offer['kind'], species: SpeciesId): number => {
  const { priceM } = FB_SPECIES[species]
  switch (kind) {
    case 'buyer': return Math.round(priceM * RUN_OFFERS.buyerPays)
    case 'company': return Math.round(priceM * RUN_OFFERS.companyPays)
    case 'class': return 0
    default: return RUN_OFFERS.paysM[kind]
  }
}

/** What this month asks, or null when none of what is left has an animal to be about. */
export function offerOf(run: Run, month: number): Offer | null {
  const used = new Map<Offer['kind'], number>(), asked = new Set(run.offered.map((o) => o.pen)), last = run.offered.at(-1)?.kind
  for (const o of run.offered) used.set(o.kind, (used.get(o.kind) ?? 0) + 1)
  const cared = attentionOrder(run.park).map((a) => run.park.pens.find((p) => p.id === a.pen)!)
  for (const kind of ORDER) {
    const n = used.get(kind) ?? 0
    if (n > 0) { used.set(kind, n - 1); continue }
    if (kind === last) continue
    // The one the player has done most with (attention.ts), of those nobody has asked about yet; then of those this one has not.
    const fits = cared.filter(about(run, kind)), mine = new Set(run.offered.filter((o) => o.kind === kind).map((o) => o.pen))
    const pen = fits.find((p) => !asked.has(p.id)) ?? fits.find((p) => !mine.has(p.id))
    if (pen) return { kind, month, until: run.tick + MONTH_TICKS, pen: pen.id, species: pen.species, m: worthOf(kind, pen.species), nth: run.offered.filter((o) => o.kind === kind).length }
  }
  return null
}

/**
 * DinoTopia's next animal goes on sale. Its price is the park's own from then on (park.ts animalPriceM), so the list, the
 * hand and the bill say one number; it stands until the animal is in a pen (rounds.ts actNow) or the month is out.
 */
export function saleComes(run: Run): SpeciesId | null {
  const species = saleOf(run)
  if (species || run.park.sale) setPark(run, settled(run, { sale: species ? { species, priceM: FB_SPECIES[species].priceM * RUN_OFFERS.saleShare } : undefined }))
  if (species) run.sales.push(species)
  return species
}

/** The month's offer comes (RUN_WHEN.offer), and DinoTopia's animal beside it. */
export function offerComes(run: Run, month: number): void {
  const first = run.sales.length === 0
  tell(run, { kind: 'sale', species: saleComes(run), why: first ? 'first' : 'month' })
  run.offer = offerOf(run, month)
  if (!run.offer) return
  run.offered.push(run.offer)
  tell(run, { kind: 'offer', offer: run.offer })
}

/**
 * A sign and a statue are given: they are promised with the one press, fetched as the month goes out, and until then he can think better of it. They had asked
 * for a second press, seen only by luck, and the museum went without its statue (day-5, 2026-12-26, D199).
 */
export const isGift = (kind: Offer['kind']): boolean => kind === 'sign' || kind === 'museum'
/** What was promised is fetched, and paid for: as the month goes out, and as he leaves. */
export function giftGoes(run: Run): void {
  const { offer } = run
  if (offer?.taken === undefined) return
  const { taken: _, ...bare } = offer, pen = penById(run.park, offer.pen)
  run.offer = bare
  if (pen && about(run, offer.kind)(pen) && taken(run, true)) tell(run, { kind: 'fetched', offer })
  run.offer = null
}
/**
 * A question about one of his own does not run out unanswered (day-7, 2026-12-27, D339: the museum's, for Basil's statue, "went while I was looking elsewhere and did not come back. I wanted to
 * give it"): whoever asks for the animal, its sign or its statue waits for a yes or a no for as long as he is here. The others ask for its rail or its fence for this month and no other: with the
 * month that is over, and it is said.
 */
export const isPatient = (kind: Offer['kind']): boolean => kind === 'buyer' || kind === 'company' || isGift(kind)
/** The month is out: what nobody has answered waits, or is over. */
export function leftOpen(run: Run): void {
  const { offer } = run
  if (offer && offer.taken === undefined) {
    if (isPatient(offer.kind)) run.waiting = [...(run.waiting ?? []), offer]
    else tell(run, { kind: 'offerOver', offer })
    run.offer = null
  }
  // Nor does anybody wait for one that is gone, or for a statue that stands no more.
  const still = run.waiting?.filter((o) => { const pen = penById(run.park, o.pen); return pen !== undefined && about(run, o.kind)(pen) })
  if (still?.length !== run.waiting?.length) run.waiting = still?.length ? still : undefined
}
/** One of those that wait answered, by its month: a yes is done at once. */
export function answerWaiting(run: Run, month: number, take: boolean): boolean {
  const waits = run.waiting?.find((o) => o.month === month), pen = waits && penById(run.park, waits.pen), now = run.offer
  if (!waits) return false
  if (take) {
    if (!pen || !about(run, waits.kind)(pen)) return false
    run.offer = waits
    const done = taken(run, true)
    run.offer = now
    if (!done) return false
    if (isGift(waits.kind)) tell(run, { kind: 'fetched', offer: { ...waits, taken: pen.name } })
  }
  const rest = run.waiting!.filter((o) => o !== waits)
  run.waiting = rest.length ? rest : undefined
  return true
}
/** The player takes the month's offer, or lets it go; a gift he has promised he keeps after all. */
export function answerOffer(run: Run, take: boolean): boolean {
  const { offer } = run
  if (!offer) return false
  if (offer.taken !== undefined) {
    if (take) return false
    const { taken: _, ...bare } = offer
    run.offer = bare
    return true
  }
  const pen = penById(run.park, offer.pen)
  if (take && pen && isGift(offer.kind)) { run.offer = { ...offer, taken: pen.name }; return true }
  return taken(run, take)
}
function taken(run: Run, take: boolean): boolean {
  const { offer } = run
  if (!offer) return false
  if (!take) { run.offer = null; return true }
  const pen = run.park.pens.find((p) => p.id === offer.pen)
  if (!pen || run.escape?.case.pens.includes(pen.id)) return false
  const now = settled(run)
  /** Something of the zoo's given away for the sum named, whatever it would have brought by itself. */
  const gives = (action: Action): boolean => {
    const out = act(now, action)
    if (out.ok) setPark(run, { ...out.park, cashM: now.cashM + offer.m })
    return out.ok
  }
  switch (offer.kind) {
    case 'buyer':
    case 'company': {
      const was = run.park
      if (!gives({ type: 'sell', id: pen.id, to: { kind: offer.kind, nth: offer.nth } })) return false
      goneNow(run, was, { type: 'sell', id: pen.id, to: { kind: offer.kind, nth: offer.nth } })
      break
    }
    case 'sign': if (!gives({ type: 'dress', id: pen.id, look: { ...pen.look!, sign: 0 } })) return false; break
    case 'museum': if (!gives({ type: 'decor', put: [], take: statuesOf(run.park, pen.id).slice(0, 1) })) return false; break
    case 'film':
    case 'class': {
      setPark(run, { ...now, cashM: now.cashM + offer.m })
      run.shut.set(pen.id, offer.until)
      // On top of what an earlier visit left: a class after the film crew had made it fewer than before.
      run.fame.set(pen.id, { share: (run.fame.get(pen.id)?.share ?? 0) + RUN_OFFERS.fame[offer.kind], from: offer.until })
      break
    }
    case 'camp': {
      setPark(run, { ...now, cashM: now.cashM + offer.m })
      run.campers = offer.until
    }
  }
  // Whoever was told yes is met again on the island (areas/given.ts).
  run.offered[run.offered.findLastIndex((o) => o.month === offer.month)] = { ...offer, taken: pen.name }
  run.offer = null
  return true
}

/** The town is told: this month everybody comes once more, and each month after it far fewer. Once, when the island is named. */
export function sayGoodbye(run: Run): boolean {
  if (run.goodbye !== null || !run.move?.said.includes('lease')) return false
  run.goodbye = run.move.month
  return true
}
