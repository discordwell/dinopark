/**
 * How the animal he drew is to be had, on the page he draws it on: under each thing he chose who of his has it to give, or what it wants, a button where a press does it
 * (core/areas/goal.ts hadBy); and the names in a sentence of the next step, each a button that leads to whom it names. HTML only; what is pressed comes back by data-b
 * (breedGame.ts). In 2026-12-29's test the recipe spoke of two things of four, and a click on "First breed Millie with Max" did nothing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { HadBy, Missing, Planned } from '../../core/areas/goal.ts'
import { writeM } from '../../core/areas/laboratory.ts'
import { MARKET } from '../../core/data/areas.ts'
import type { Trait } from '../../core/data/genes.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import { ANIMAL_PLURAL } from './areasWords.ts'
import { COPY_NAME } from './breedWords.ts'

/** Its odds are not broken over two lines: "1 egg in" stood at the end of one, and "8." on the next. */
export const oneLine = (text: string): string => esc(text).replace(/\b1 (?:egg )?in (?=\d)/g, (odds) => odds.replaceAll(' ', '&nbsp;'))

const nameButton = (o: Pick<Planned, 'name' | 'at'>): string => `<button class="to" data-b="fly" data-at='${JSON.stringify(o.at)}' title="Go to ${esc(o.name)}">${esc(o.name)}</button>`

/** `named` is given to whatever writes a sentence (breedWords.ts stepSays), and `html` makes the sentence html with the names in it as buttons. */
export function leading(): { readonly named: (o: Pick<Planned, 'name' | 'at'>) => string; readonly html: (text: string) => string } {
  const all: string[] = []
  return {
    named: (o) => `\u0001${all.push(nameButton(o)) - 1}\u0002`,
    html: (text) => oneLine(text).replace(/\u0001(\d+)\u0002/g, (_, i: string) => all[Number(i)]!),
  }
}

/** Names of those who have it, before the rest are counted. */
const NAMED = 3
export const HOW_SAYS = {
  sale: 'for sale now', sent: 'for sale next month', far: 'needs a breeding zone’s lab',
  lab: (m: string): string => `Add in the lab ${m}`,
  dealer: (m: string): string => `Dealer finds one ${m}`,
  /** Another kind's by nature: whose young leave the laboratory its sample. */
  sample: (from: string | null, m: string): string => `needs a DNA sample from ${from ?? 'a buyer'}, then the lab, ${m}`,
} as const

export interface HowNow {
  /** The breeding zone is his, and the lab in it; and his money. */
  readonly hall: boolean
  readonly cashM: number
}
const dealer = (species: SpeciesId, m: Pick<Missing, 'trait' | 'copy'>, cashM: number): string =>
  `<button data-b="ask" data-s="${species}" data-t="${m.trait}" data-v="${m.copy}" ${cashM >= MARKET.askM ? '' : unpaid(MARKET.askM)} title="It is for sale next month">${esc(HOW_SAYS.dealer(money(MARKET.askM)))}</button>`

function wanting(species: SpeciesId, m: Missing, { hall, cashM }: HowNow): string {
  const labM = writeM(species, [m.trait, m.copy])
  switch (m.from) {
    case 'sale': case 'sent': return HOW_SAYS[m.from]
    case 'jar': return hall ? `<button data-b="toLab" data-t="${m.trait}" data-v="${m.copy}">${esc(HOW_SAYS.lab(money(labM)))}</button>` : HOW_SAYS.far
    case 'kind': return dealer(species, m, cashM)
    case 'other': return `${esc(HOW_SAYS.sample(m.donor && (ANIMAL_PLURAL[m.donor.species] ?? m.donor.species), money(labM)))}${m.donor && m.donor.have.length < 2 && m.donor.from === 'kind' ? ` ${dealer(m.donor.species, m, cashM)}` : ''}`
  }
}
/** Under a trait he has chosen: for each copy of it how it is had; nothing under one he has not. */
export const howHtml = (species: SpeciesId, trait: Trait, all: readonly HadBy[], now: HowNow): string =>
  all.filter((h) => h.trait === trait).map((h) => `<small class="how"><b>${esc(COPY_NAME[h.copy])}</b> ${h.missing ? wanting(species, h.missing, now) : `${h.who.slice(0, NAMED).map(nameButton).join(' ')}${h.who.length > NAMED ? ` +${h.who.length - NAMED}` : ''}`}</small>`).join('')
