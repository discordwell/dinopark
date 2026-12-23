/**
 * What the closing year asks each month (R269): one offer, taken or let go before the month is out. Somebody would buy one
 * of the zoo's animals for more than it cost; a film crew wants one's platform for the month, and guests come for the star
 * after; buses bring the city, and a crowd makes the animals restless; and once the island is named the town can be told
 * goodbye, when the player says. Each touches the park the player built. Beside them stands DinoTopia's sale, an animal at
 * half its price, and once it is bought the next, as long as there is room (R285): the animals go with the player, so there
 * is one more to want until he leaves.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES, MOVE } from '../data/frontBack.ts'
import { RUN_OFFERS } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { act } from '../frontback/actions.ts'
import { fitsAnywhere } from '../frontback/players.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { DAY_TICKS, daysAt } from './clock.ts'
import { setPark, settled } from './rounds.ts'
import { sightsOf } from './sights.ts'
import { tell, type Offer, type Run } from './state.ts'

/** The order they come in, a month each; the goodbye comes with the island's name and waits. */
const ORDER = ['buyer', 'film', 'buses', 'buyer', 'film', 'buses', 'buyer', 'film', 'buses'] as const

/** DinoTopia's animal: one there is room for, none again while another is left, and first what the zoo has fewest of, the dear before the cheap. Null when nothing fits. */
export function saleOf(run: Run, month: number): Offer | null {
  const { park } = run
  const had = run.offered.filter((o) => o.kind === 'sale').map((o) => o.species)
  const have = (s: SpeciesId): number => park.pens.filter((p) => p.species === s).length
  const times = (s: SpeciesId): number => had.filter((x) => x === s).length
  const [species] = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= park.round && s !== had.at(-1) && fitsAnywhere(park, s, false))
    .sort((a, b) => times(a) - times(b) || have(a) - have(b) || FB_SPECIES[b].priceM - FB_SPECIES[a].priceM)
  return species ? { kind: 'sale', month, until: (daysAt(run.tick) + 1) * DAY_TICKS, pen: null, species, m: -FB_SPECIES[species].priceM * RUN_OFFERS.saleShare } : null
}

/** What this month asks, DinoTopia's sale aside, or null when none of what is left has an animal to be about. */
export function offerOf(run: Run, month: number): Offer | null {
  const rng = createRng(run.seed).fork(`offer:${month}`)
  const { park } = run
  const had = (kind: Offer['kind']): readonly Offer[] => run.offered.filter((o) => o.kind === kind)
  for (const kind of ORDER.slice(run.offered.length - had('sale').length)) {
    const asked = new Set(had(kind).map((o) => o.pen))
    const until = (daysAt(run.tick) + 1) * DAY_TICKS
    switch (kind) {
      case 'buyer': {
        // The one the player has done most with (attention.ts): the one it is hardest to let go.
        const pen = attentionOrder(park).map((a) => park.pens.find((p) => p.id === a.pen)!).find((p) => !asked.has(p.id))
        if (pen && park.pens.length > 1) return { kind, month, until, pen: pen.id, species: pen.species, m: Math.round(FB_SPECIES[pen.species].priceM * RUN_OFFERS.buyerPays) }
        break
      }
      case 'film': {
        const stars = sightsOf(park).filter((s) => !s.line && !asked.has(s.pen)).sort((a, b) => b.guests - a.guests)
        const star = stars[Math.min(stars.length - 1, rng.int(2))]
        if (star && stars.length > 1) return { kind, month, until, pen: star.pen, species: null, m: RUN_OFFERS.filmM }
        break
      }
      case 'buses': return { kind, month, until, pen: null, species: null, m: -RUN_OFFERS.busesM }
    }
  }
  return null
}

/**
 * DinoTopia's next animal goes on sale. Its price is the park's own from then on (park.ts animalPriceM), so the list, the
 * hand and the bill say one number; it stands until the animal is in a pen (rounds.ts actNow) or the month is out.
 */
export function saleComes(run: Run, month: number): Offer | null {
  const sale = saleOf(run, month)
  if (sale || run.park.sale) setPark(run, settled(run, { sale: sale ? { species: sale.species!, priceM: -sale.m } : undefined }))
  if (sale) run.offered.push(sale)
  return sale
}

/** There is room where there was none: DinoTopia's next comes at once. */
export function roomMade(run: Run): void {
  const next = run.move && run.move.month > 0 && !run.park.sale ? saleComes(run, run.move.month) : null
  if (next) tell(run, { kind: 'sale', species: next.species })
}

/**
 * The month's offer comes with its dawn; the goodbye, once the island is named, stands beside it until it is said. The
 * first sale is the month's offer itself.
 */
export function offerComes(run: Run, month: number): void {
  const first = !run.offered.some((o) => o.kind === 'sale'), sale = saleComes(run, month)
  if (!sale || !first) tell(run, { kind: 'sale', species: sale?.species ?? null })
  run.offer = sale && first ? sale : offerOf(run, month)
  if (!run.offer) return
  if (run.offer !== sale) run.offered.push(run.offer)
  tell(run, { kind: 'offer', offer: run.offer })
}

/** The player takes the month's offer, or lets it go. A sale is taken by placing the animal, whose price stands all month. */
export function answerOffer(run: Run, take: boolean): boolean {
  const { offer } = run
  if (!offer) return false
  if (!take) { run.offer = null; return true }
  const pen = offer.pen === null ? undefined : run.park.pens.find((p) => p.id === offer.pen)
  const now = settled(run)
  switch (offer.kind) {
    case 'sale': return false
    case 'buyer': {
      if (!pen) return false
      const sold = act(now, { type: 'sell', id: pen.id })
      if (!sold.ok) return false
      setPark(run, { ...sold.park, cashM: sold.park.cashM + offer.m - FB_SPECIES[pen.species].priceM * MOVE.sellShare })
      roomMade(run)
      break
    }
    case 'film': {
      if (!pen) return false
      setPark(run, { ...now, cashM: now.cashM + offer.m })
      run.shut.set(pen.id, offer.until)
      run.fame.set(pen.id, { share: RUN_OFFERS.fame, from: offer.until })
      break
    }
    case 'buses': {
      if (now.cashM + offer.m < -1e-9) return false
      setPark(run, { ...now, cashM: now.cashM + offer.m })
      run.buses = offer.until
    }
  }
  run.offer = null
  return true
}

/** The town is told: this month everybody comes once more, and each month after it far fewer. Once, when the island is named. */
export function sayGoodbye(run: Run): boolean {
  if (run.goodbye !== null || !run.move?.said.includes('lease')) return false
  run.goodbye = run.move.month
  return true
}
