/**
 * The head nurse's card (R393): what he looks for among the eggs, told her once, and how she then calls him. HTML and words only; the rule is core/areas/looksFor.ts, and what is
 * clicked comes back by data-b and its fields (breedGame.ts).
 */
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { COPIES, type Genes } from '../../core/data/genes.ts'
import type { LooksFor, Reason } from '../../core/areas/looksFor.ts'
import { isHunter } from '../../core/areas/hatchery.ts'
import { esc } from '../builder/panels.ts'
import { COPY_NAME, ORDER_FROM, copySays } from './breedWords.ts'

/** Two who lay together: by their numbers among the kin, the lower first. */
export interface Couple { readonly who: readonly [number, number]; readonly names: readonly [string, string]; readonly species: SpeciesId; readonly rests: boolean; readonly looks: readonly (readonly [string | undefined, Genes])[] }

const list = (w: readonly string[]): string => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] ?? '')
export const SAY_NURSE = {
  title: 'What are you looking for?',
  says: 'I call you for this, and for what nobody has seen yet.',
  /** She asks for it, once, when he has had a good many clutches. */
  offer: 'Tell me what you look for, and I call you only then.',
  every: 'Every clutch', only: 'Only what I look for',
  drawn: (name: string): string => `${name}, and any step to it`, letters: 'What somebody has written for',
  coat: 'A colour', size: 'A size', pair: 'All the eggs of a pair',
  none: 'None for now',
  grown: 'Grown, unnamed', homes: 'Find them good homes', stay: 'They stay here', rest: 'Let them rest',
  /** On the button that opens her card: what he has told her. */
  short: (l: LooksFor, drawn: string | null, couples: readonly Couple[]): string => {
    const all = [...(l.drawn && drawn ? [drawn] : []), ...l.coats.map((c) => COPY_NAME[c]), ...l.sizes, ...(l.letters ? ['the letters'] : []), ...l.pairs.flatMap((p) => couples.filter((c) => c.who[0] === p[0] && c.who[1] === p[1]).map((c) => `${c.names[0]} and ${c.names[1]}'s`))]
    return all.length ? list(all) : 'None for now'
  },
  button: 'What I look for',
  /** What it would mean for the clutches that lie there now. */
  now: (clutches: number, called: number): string => clutches === 0 ? 'No eggs on the lamps just now.' : `Of ${clutches === 1 ? 'one clutch' : `${clutches} clutches`} on the lamps I would call you for ${called === 0 ? 'none' : called === 1 ? 'one' : called}.`,
  /** A clutch he is called to, by what is in it. */
  calls: (a: string, b: string, why: Reason, species: SpeciesId, want: string | null): string => {
    const lead = `${a} and ${b} laid`
    switch (why.kind) {
      case 'drawn': return `${lead} an egg nearer to ${want} than any.`
      case 'letter': return `${lead} what ${ORDER_FROM[why.order.id]!.replace(/^./, (c) => c.toLowerCase())} wrote for.`
      case 'coat': return `${lead} a ${COPY_NAME[why.coat]} one.`
      case 'size': return `${lead} a ${why.size} one.`
      case 'pair': return `${a} and ${b} have laid.`
      case 'new': return `${lead} what nobody has seen yet: ${copySays(species, why.copy, 2)}.`
    }
  },
  /** On a clutch he is not called to: in the list, and under it at the lamp. */
  quiet: (n: number, when: string): string => `${n} eggs to look at, gone ${when}`,
  others: (paid: string): string => `Nothing you look for: unless kept, they sell for ${paid} each.`,
  /** Under an egg nobody has seen the like of. */
  unseen: 'Nobody has seen one',
} as const

/** Where they go that nobody here has a use for: those that eat plants, and those that hunt (HOMES has how many). */
const PLACES = ['a school', 'a spa', 'a farm', 'a lighthouse', 'a mountain village', 'an island village'] as const, DENS = ['an airfield', 'a film studio', 'a castle'] as const
export const HOME_FOUND = (name: string, species: SpeciesId, to: number): string => { const all = isHunter(species) ? DENS : PLACES; return `${name} has a new home at ${all[to % all.length]!}.` }

export const NURSE_CSS = `
.nursecard{left:50%;bottom:112px;transform:translateX(-50%);width:560px}
.nursecard .q{margin:2px 14px 8px;font:italic 600 14.5px/1.4 var(--b-type);color:var(--b-dim)}
.nursecard .how{display:flex;gap:8px;padding:0 14px 8px}.nursecard .how button{flex:1;padding:7px 8px;font-size:15px}
.nursecard .in{padding:2px 14px 4px;display:flex;flex-direction:column;gap:0}.nursecard .in.off{opacity:.55}
.nursecard .ln{display:grid;grid-template-columns:132px 1fr;gap:10px;align-items:center;padding:6px 0;border-top:1.5px solid #1238491c}.nursecard .ln>b{font:700 15px Georgia,serif}
.nursecard .opts{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.nursecard .opts button{display:inline-flex;align-items:center;gap:6px;padding:3px 10px}.nursecard .opts img{height:34px;margin:-4px 0}.nursecard .opts svg{width:24px;height:24px}
.nursecard .tin{width:28px;height:28px;padding:0!important;border-radius:50%!important;border:2px solid #123849!important}.nursecard .tin.on{outline:3px solid #ffb928;outline-offset:1px}
.nursecard .ft{padding:7px 14px 12px;font-weight:600}
.lampcard .ft{display:flex;gap:12px;align-items:center}.lampcard .ft span{flex:1}.lampcard .ft button{flex:none;font-size:13px}
`

/** `drawn`: the animal he has pinned, with its picture; `lying`: the clutches nobody has chosen from, and for how many of them she would call. */
export function nurseHtml(looks: LooksFor | null, drawn: { readonly name: string; readonly picture: string | null } | null, letters: boolean, couples: readonly Couple[], lying: { readonly n: number; readonly called: number }): string {
  const on = (b: boolean): string => (b ? ' class="on" aria-pressed="true"' : ''), line = (name: string, opts: string): string => `<div class="ln"><b>${esc(name)}</b><div class="opts">${opts}</div></div>`
  return `<div class="hd"><h3>${esc(SAY_NURSE.title)}</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div><div class="q">&ldquo;${esc(SAY_NURSE.says)}&rdquo;</div>` +
    `<div class="how"><button data-b="looks" data-of="every"${on(!looks)}>${esc(SAY_NURSE.every)}</button><button data-b="looks" data-of="only"${on(!!looks)}>${esc(SAY_NURSE.only)}</button></div><div class="in${looks ? '' : ' off'}">` +
    (drawn ? line('What I drew', `<button data-b="looks" data-of="drawn"${on(looks?.drawn === true)}>${drawn.picture ? `<img src="${drawn.picture}" alt="">` : ''}${esc(SAY_NURSE.drawn(drawn.name))}</button>`) : '') +
    line(SAY_NURSE.coat, COPIES.coat.map((c) => `<button class="tin${looks?.coats.includes(c) ? ' on' : ''}" data-b="looks" data-of="coat" data-v="${c}" style="background:${coatInk[c as Coat]}" title="${esc(COPY_NAME[c])}" aria-label="${esc(COPY_NAME[c])}" aria-pressed="${looks?.coats.includes(c) === true}"></button>`).join('')) +
    line(SAY_NURSE.size, COPIES.size.map((s) => `<button data-b="looks" data-of="size" data-v="${s}"${on(looks?.sizes.includes(s) === true)}>${esc(COPY_NAME[s].replace(/^./, (x) => x.toUpperCase()))}</button>`).join('')) +
    (letters ? line('The board', `<button data-b="looks" data-of="letters"${on(looks?.letters === true)}>${esc(SAY_NURSE.letters)}</button>`) : '') +
    (couples.length ? line(SAY_NURSE.pair, couples.map((c) => `<button data-b="looks" data-of="pair" data-v="${c.who.join()}"${on(looks?.pairs.some((p) => p[0] === c.who[0] && p[1] === c.who[1]) === true)}>${c.looks.map(([coat, genes]) => animalHead(c.species, coat ?? null, genes)).join('')}${esc(c.names[0])} and ${esc(c.names[1])}</button>`).join('')) : '') +
    line(SAY_NURSE.grown, `<button data-b="looks" data-of="homes" data-v="stay"${on(!looks?.homes)}>${esc(SAY_NURSE.stay)}</button><button data-b="looks" data-of="homes" data-v="go"${on(looks?.homes === true)}>${esc(SAY_NURSE.homes)}</button>`) + '</div>' +
    // Whether she calls him or not: two that lay may be let rest.
    (couples.length ? `<div class="in">${line(SAY_NURSE.rest, couples.map((c) => `<button data-b="rest" data-v="${c.who.join()}" data-on="${c.rests}"${on(c.rests)}>${esc(c.names[0])} and ${esc(c.names[1])}</button>`).join(''))}</div>` : '') +
    `<div class="ft dim">${esc(SAY_NURSE.now(lying.n, lying.called))}</div>`
}
