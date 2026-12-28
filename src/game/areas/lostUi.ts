/**
 * Those who got away (R331), on the page: the letter of whoever has seen one, what fetching it costs and risks, its row by the
 * asks, and the card of a pen that stands empty. HTML and words only; the rules are src/core/areas (lost.ts, empty.ts). A click
 * comes back by `data-lost` and its fields (areasGame.ts).
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { animalPriceM } from '../../core/areas/acts.ts'
import { forSale } from '../../core/areas/bred.ts'
import { fenceM, fitsIn, type EmptyPen } from '../../core/areas/empty.ts'
import { signHangs } from '../../core/frontback/left.ts'
import { livesNow } from '../../core/view/givenWords.ts'
import { PLACE } from '../../core/view/runWords.ts'
import { isGrown } from '../../core/areas/hatchery.ts'
import { comesHome, fetchM } from '../../core/areas/lost.ts'
import { fedIn } from '../../core/areas/places.ts'
import { areaOf, isleDate, type Isle, type Lost } from '../../core/areas/state.ts'
import { MOVE_IN, SPOTS, type HeartId, type SpotId } from '../../core/data/areas.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { SURE } from '../running/twice.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'

/** Where one is seen. */
const SEEN: Readonly<Record<SpotId, string>> = {
  lake: 'by the lake', road: 'on the road south', beach: 'on the west beach', rocks: 'among the rocks up north', woods: 'at the edge of the old woods', town: 'in a garden outside the town',
}
export const WHERE_SEEN = (at: SpotId): string => SEEN[at]
export const spotAt = (at: SpotId): { readonly x: number; readonly z: number } => SPOTS.find((s) => s.id === at)!

/** So many times in ten, as somebody says it. */
const OFTEN = (share: number): string => (share >= 0.9 ? 'nine times in ten' : share >= 0.78 ? 'four times in five' : share >= 0.7 ? 'three times in four' : share >= 0.6 ? 'two times in three' : 'every other time')
export const LOST_SAYS = {
  fetch: (name: string, m: number): string => `Send for ${name} ${money(m)}`,
  risk: (l: Lost): string => `They bring it home ${OFTEN(comesHome(l))}; if it runs, the money is gone.`,
  leave: 'Let it be',
  /** Beside one that would move into a pen no keeper reaches with its food. */
  unfed: 'No keeper gets there with its food',
  out: (name: string): string => `The men are out for ${name}.`,
  home: (name: string, own: boolean): string => (own ? `${name} is home.` : `${name} is home, in a crate: somebody else has its pen.`),
  ran: (name: string): string => `${name} ran from them, and the money is gone.`,
  row: (at: SpotId | null, sent: boolean): string => (sent ? 'They are out for it' : at ? `Seen ${SEEN[at]}` : 'Nobody has seen it yet'),
  /** Over the letter of whoever has seen one. */
  seen: (name: string, at: SpotId): string => `${name} was seen ${SEEN[at]}.`,
} as const

/** The card of a pen nobody lives in: whose it was, who could move in, and to take it down. */
export function emptyCard(isle: Isle, area: HeartId, g: EmptyPen, close: string, asks: (key: string) => boolean): string {
  const { pen, since, to } = g.empty, out = isle.lost?.find((l) => l.from.area === area && l.from.pen === g.id && l.animal.name === pen.name)
  const from = [
    ...isle.crates.filter((c) => fitsIn(pen, c)).map((c) => ({ name: c.name, at: { kind: 'crate' as const, key: c.key }, who: c })),
    ...isle.areas.flatMap((a) => (a.brood?.young ?? []).filter((y) => isGrown(y) && fitsIn(pen, y)).map((y) => ({ name: y.name, at: { kind: 'young' as const, area: a.id, key: y.key, grown: true }, who: y }))),
  ]
  const kinds = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => fitsIn(pen, { species: s, genes: forSale(isle, s) }))
  // Its food is carried less far than the last one's was: said before it moves in (played on 2026-12-23: a raptor went hungry in a runner's pen).
  const here = areaOf(isle, area)!, hungry = (s: SpeciesId): string => (fedIn(here, pen, s) ? '' : `<small class="bad" style="display:block;line-height:1.2">${LOST_SAYS.unfed}</small>`)
  const back = fenceM(pen.fence)
  return `<div class="h"><div class="ic">${animalHead(pen.species, pen.coat ?? null, pen.genes)}</div><b>${esc(pen.name)}’s pen</b>${close}</div>` +
    `<div>${esc(out ? `${pen.name} got away in ${isleDate(isle, out.day)}. ${LOST_SAYS.row(out.seen?.at ?? null, out.sent !== null)}.` : to ? `${pen.name} lives ${livesNow(to)} since ${isleDate(isle, since)}.` : `Nobody lives here since ${isleDate(isle, since)}.`)} ${esc(out ? 'Brought home while this stands empty, it goes back in.' : '')}</div>` +
    (out?.seen ? `<div class="r"><button data-lost="letter" data-id="${out.key}">${out.sent === null ? esc(LOST_SAYS.fetch(pen.name, fetchM(pen.species))) : 'The letter'}</button></div>` : '') +
    (from.length ? `<div class="sub">Somebody of ours, ${money(MOVE_IN.crateM)}</div><div class="r">${from.slice(0, 6).map((f) => `<button data-a="moveIn" data-pen="${g.id}" data-at='${JSON.stringify(f.at)}'>${esc(f.name)}${hungry(f.who.species)}</button>`).join('')}</div>` : '') +
    `<div class="sub">Somebody new</div>${kinds.map((s) => { const m = animalPriceM(isle, s), genes = forSale(isle, s); return `<button class="tile${asks(`refill:${g.id}:${s}`) ? ' on' : ''}" data-a="refill" data-asks="refill:${g.id}:${s}" data-much="${m}" data-pen="${g.id}" data-kind="${s}" ${m > isle.cashM ? unpaid(m) : ''}><div class="ic">${animalHead(s, bornCoat(genes) ?? null, genes)}</div><span>${asks(`refill:${g.id}:${s}`) ? SURE(money(m)) : esc(animalName(s))}${hungry(s)}</span><span class="pr n">$${m}M</span></button>` }).join('')}` +
    `<div class="r">${to ? `<button data-a="placeSign" data-id="${g.id}" data-up="${signHangs(g) ? '' : '1'}">${esc(signHangs(g) ? PLACE.signDown : PLACE.signUp)}</button>` : ''}<button data-a="pullDown" data-id="${g.id}">Take the pen down${back ? ` +${money(back)}` : ''}</button></div>`
}
