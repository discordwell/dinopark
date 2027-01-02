/**
 * How the animal he drew is to be had, on the page he draws it on: under each thing he chose who of his has it to give, or what it wants, a button where a press does it
 * (core/areas/goal.ts hadBy); and the names in a sentence of the next step, each a button that leads to whom it names. HTML only; what is pressed comes back by data-b
 * (breedGame.ts). In 2026-12-29's test the recipe spoke of two things of four, and a click on "First breed Millie with Max" did nothing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { HadBy, Missing, Planned, Step } from '../../core/areas/goal.ts'
import { writeM } from '../../core/areas/laboratory.ts'
import { MARKET } from '../../core/data/areas.ts'
import { copiesOf, type Trait } from '../../core/data/genes.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import { COPY_NAME, SAY_LAB, lends, stepSays, type Named } from './breedWords.ts'

/** Its odds are not broken over two lines: "1 egg in" stood at the end of one, and "8." on the next. */
export const oneLine = (text: string): string => esc(text).replace(/\b1 (?:egg )?in (?=\d)/g, (odds) => odds.replaceAll(' ', '&nbsp;'))

const nameButton = (o: Pick<Planned, 'name' | 'at'>): string => `<button class="to" data-b="fly" data-at='${JSON.stringify(o.at)}'>${esc(o.name)}</button>`

/** `named` is given to whatever writes a sentence (breedWords.ts stepSays), and `html` makes the sentence html with the names in it as buttons. */
export function leading(): { readonly named: Named; readonly html: (text: string) => string } {
  const all: string[] = []
  return {
    named: (o) => `\u0001${all.push(nameButton(o)) - 1}\u0002`,
    html: (text) => oneLine(text).replace(/\u0001(\d+)\u0002/g, (_, i: string) => all[Number(i)]!),
  }
}

/** Names of those who have it, before the rest are counted. */
const NAMED = 3
export const HOW_SAYS = {
  sent: 'for sale next month',
  then: (whom: string): string => `Then ${whom}.`, theLab: 'the lab', another: (kind: string): string => `a new ${kind}`,
  buy: (m: string): string => `Buy one ${m}`, egg: 'in an egg', lab: (m: string): string => `Lab ${m}`, dealer: (m: string): string => `Ask the dealer ${m}`,
} as const

export interface HowNow {
  /** The breeding zone is his, and the lab in it; and his money. */
  readonly hall: boolean
  readonly cashM: number
  /** What one of its kind for sale costs. */
  readonly buyM: number
  /** One of its eggs lies there that the lab could add to. */
  readonly egg: boolean
}
export const dealer = (species: SpeciesId, m: Pick<Missing, 'trait' | 'copy'>, cashM: number): string =>
  `<button data-b="ask" data-s="${species}" data-t="${m.trait}" data-v="${m.copy}" ${cashM >= MARKET.askM ? '' : unpaid(MARKET.askM)}>${esc(HOW_SAYS.dealer(money(MARKET.askM)))}</button>`

function wanting(species: SpeciesId, m: Missing, { hall, cashM, buyM, egg }: HowNow): string {
  const labM = writeM(species, [m.trait, m.copy])
  switch (m.from) {
    case 'sale': return `<button data-b="buys" data-s="${species}" ${cashM >= buyM ? '' : unpaid(buyM)}>${esc(HOW_SAYS.buy(money(buyM)))}</button>`
    case 'sent': return HOW_SAYS.sent
    // With no egg of its kind there the lab has nothing to add to: its button led to a page where nothing could be pressed.
    case 'jar': return hall && !egg ? esc(`${HOW_SAYS.lab(money(labM))} ${HOW_SAYS.egg}`) : hall ? `<button data-b="toLab" data-t="${m.trait}" data-v="${m.copy}">${esc(HOW_SAYS.lab(money(labM)))}</button>` : esc(SAY_LAB.far)
    case 'kind': return dealer(species, m, cashM)
    case 'other': return `${((lead) => lead.html(`${lends(m, lead.named)} ${HOW_SAYS.lab(money(labM))}`))(leading())}${m.donor && m.donor.have.length < 2 && m.donor.from === 'kind' ? ` ${dealer(m.donor.species, m, cashM)}` : ''}`
  }
}
/** Under a trait he has chosen: for each copy of it how it is had; nothing under one he has not. It has a room of its own on the page that is as high before he chooses (breedUi.ts `under`), so two of a trait have a name each. */
export const howHtml = (species: SpeciesId, trait: Trait, all: readonly HadBy[], now: HowNow): string => {
  const his = all.filter((h) => h.trait === trait), most = his.length > 1 && trait !== 'coat' ? 1 : NAMED
  return his.map((h) => `<small class="how"><b>${esc(COPY_NAME[h.copy])}</b> ${h.missing ? wanting(species, h.missing, now) : `${h.who.slice(0, most).map(nameButton).join(' ')}${h.who.length > most ? ` +${h.who.length - most}` : ''}`}</small>`).join('')
}

const gives = (o: Planned, h: Pick<HadBy, 'trait' | 'copy'>): boolean => copiesOf(o.gives, h.trait).includes(h.copy)
/**
 * The whole way to the animal he draws, in the order in which he goes it: whom he breeds now, whom an egg of theirs with, and then by whom or by what each thing comes that is not in it yet; behind each name
 * what of the design it brings. One who had drawn violet, yellow, big and spots read of odds alone, and put together from the rows above where Hugo came in (2026-12-29).
 */
export function recipe(step: Step, species: SpeciesId, lab: boolean, had: readonly HadBy[], named: Named): { readonly now: string; readonly then: readonly string[] } {
  const pair = step.kind === 'pair' ? [step.a, step.b] : [], next = step.kind === 'pair' && step.then?.with ? [step.then.with] : [], of = (all: readonly HadBy[]): string => (all.length ? ` (${all.map((h) => COPY_NAME[h.copy]).join(', ')})` : '')
  const brings = (...from: readonly Planned[]): string => of(had.filter((h) => from.some((o) => gives(o, h)) && (from[0] === pair[0] || !pair.some((o) => gives(o, h)))))
  const { wants, now, then } = stepSays(step, species, lab, named, brings)
  // Of what is wanting the first is the step itself, where nothing can be bred for yet.
  const left = step.kind === 'here' || step.kind === 'two' ? [] : had.filter((h) => ![...pair, ...next].some((o) => gives(o, h)) && !(step.kind === 'missing' && step.what.copy === h.copy)), by = new Map<Planned | string, HadBy[]>()
  for (const h of [...left.filter((x) => !x.missing), ...left.filter((x) => x.missing)]) {
    const from = !h.missing ? h.who[0]! : h.missing.from === 'jar' || h.missing.from === 'other' ? HOW_SAYS.theLab : HOW_SAYS.another(animalName(species).toLowerCase())
    by.set(from, [...(by.get(from) ?? []), h])
  }
  return { now: now || wants, then: [...then, ...[...by].map(([from, all]) => HOW_SAYS.then(`${typeof from === 'string' ? from : named(from)}${of(all)}`))] }
}
