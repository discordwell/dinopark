/**
 * What the closing year asks each month (R269): one offer, taken or let go before the month is out. DinoTopia sells an
 * animal at half its price; somebody would buy one of the zoo's for more than it cost; a film crew wants one's platform
 * for the month, and guests come for the star after; buses bring the city, and a crowd makes the animals restless; and once the
 * island is named the town can be told goodbye, when the player says. Each touches the park the player built.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES, MOVE } from '../data/frontBack.ts'
import { RUN_OFFERS } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { act } from '../frontback/actions.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { DAY_TICKS, daysAt } from './clock.ts'
import { setPark, settled } from './rounds.ts'
import { sightsOf } from './sights.ts'
import { tell, type Offer, type Run } from './state.ts'

/** The order they come in, a month each; the goodbye comes with the island's name and waits. */
const ORDER = ['sale', 'buyer', 'film', 'buses', 'sale', 'buyer', 'film', 'buses'] as const

/** This month's offer, or null when none of what is left has an animal to be about. */
export function offerOf(run: Run, month: number): Offer | null {
  const rng = createRng(run.seed).fork(`offer:${month}`)
  const { park } = run
  const had = (kind: Offer['kind']): readonly Offer[] => run.offered.filter((o) => o.kind === kind)
  for (const kind of ORDER.slice(run.offered.length)) {
    const asked = new Set(had(kind).map((o) => o.pen))
    const until = (daysAt(run.tick) + 1) * DAY_TICKS
    switch (kind) {
      case 'sale': {
        // What the zoo has not got, dear first; the same one never twice.
        const have = new Set(park.pens.map((p) => p.species)), before = new Set(had('sale').map((o) => o.species))
        const [species] = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= park.round && !before.has(s)).sort((a, b) => Number(have.has(a)) - Number(have.has(b)) || FB_SPECIES[b].priceM - FB_SPECIES[a].priceM)
        if (species) return { kind, month, until, pen: null, species, m: -FB_SPECIES[species].priceM * RUN_OFFERS.saleShare }
        break
      }
      case 'buyer': {
        // The one the player has done most with (attention.ts): the one it is hardest to let go.
        const pen = attentionOrder(park).map((a) => park.pens.find((p) => p.id === a.pen)!).find((p) => !asked.has(p.id))
        if (pen && park.pens.length > 1) return { kind, month, until, pen: pen.id, species: pen.species, m: Math.round(FB_SPECIES[pen.species].priceM * RUN_OFFERS.buyerPays) }
        break
      }
      case 'film': {
        const stars = sightsOf(park).filter((s) => !asked.has(s.pen)).sort((a, b) => b.guests - a.guests)
        const star = stars[Math.min(stars.length - 1, rng.int(2))]
        if (star && stars.length > 1) return { kind, month, until, pen: star.pen, species: null, m: RUN_OFFERS.filmM }
        break
      }
      case 'buses': return { kind, month, until, pen: null, species: null, m: -RUN_OFFERS.busesM }
    }
  }
  return null
}

/** The month's offer comes with its dawn; the goodbye, once the island is named, stands beside it until it is said. */
export function offerComes(run: Run, month: number): void {
  run.offer = offerOf(run, month)
  if (!run.offer) return
  run.offered.push(run.offer)
  tell(run, { kind: 'offer', offer: run.offer })
}

/** $M off an animal's price this month: DinoTopia's goes for its own (`actNow` adds it to the cash before the click is paid). */
export const offM = (run: Run, species: SpeciesId): number => (run.offer?.kind === 'sale' && run.offer.species === species ? FB_SPECIES[species].priceM + run.offer.m : 0)

/** The player takes the month's offer, or lets it go. A sale is taken by placing the animal. */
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
