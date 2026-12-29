/**
 * The head nurse's card (R393): what he looks for among the eggs, told her once, and how she then calls him. HTML and words only; the rule is core/areas/looksFor.ts, and what is
 * clicked comes back by data-b and its fields (breedGame.ts).
 */
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { COPIES, type Genes } from '../../core/data/genes.ts'
import type { LooksFor, Reason } from '../../core/areas/looksFor.ts'

import { esc } from '../builder/panels.ts'
import { COPY_NAME, ORDER_FROM, copySays } from './breedWords.ts'

/** Two who lay together: by their numbers among the kin, the lower first. */
export interface Couple { readonly who: readonly [number, number]; readonly names: readonly [string, string]; readonly species: SpeciesId; readonly rests: boolean; readonly looks: readonly (readonly [string | undefined, Genes])[] }

const list = (w: readonly string[]): string => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] ?? '')
export const SAY_NURSE = {
  title: 'Which eggs do you want?',
  says: 'Other eggs are sold, unless they have a new trait.',
  /** She asks for it, once, when he has had a good many clutches. */
  offer: 'Tell me which eggs you want, and I sell the rest.',
  every: 'Ask me every time', only: 'Only these',
  /** Under the pointer on a picture: what the egg has to have. */
  drawn: 'Your design, or the closest so far', letters: 'Wanted by a buyer', pair: (a: string, b: string): string => `All eggs from ${a} and ${b}`,
  grown: 'When grown up', homes: 'Sell spare ones', homesNot: 'Never one you named, painted or designed.', stay: 'Keep', rest: 'Stop breeding',
  /** On the button that opens her card: what he has told her. */
  short: (l: LooksFor, drawn: string | null, couples: readonly Couple[]): string => {
    const all = [...(l.drawn && drawn ? [drawn] : []), ...l.coats.map((c) => COPY_NAME[c]), ...l.sizes, ...(l.letters ? ['for buyers'] : []), ...l.pairs.flatMap((p) => couples.filter((c) => c.who[0] === p[0] && c.who[1] === p[1]).map((c) => `${c.names[0]} and ${c.names[1]}'s`))]
    return all.length ? list(all) : 'Only new traits'
  },
  /** Opens her card: "Sort eggs automatically" was taken for a switch that sells the good ones too, "Choose which eggs to keep" for the choice that waits beside it (49, 51 of the strangers' pictures, 2026-12-29). */
  button: 'Set rules for eggs',

  /** A clutch he is called to, by what is in it. */
  calls: (a: string, b: string, why: Reason, species: SpeciesId): string => {
    const lead = `New egg from ${a} and ${b}:`
    switch (why.kind) {
      case 'drawn': return `${lead} the closest to your design so far.`
      case 'letter': return `${lead} wanted by ${ORDER_FROM[why.order.id]!.replace(/^./, (c) => c.toLowerCase())}.`
      case 'coat': return `${lead} a ${COPY_NAME[why.coat]} one.`
      case 'size': return `${lead} a ${why.size} one.`
      case 'pair': return `New eggs from ${a} and ${b}.`
      case 'new': return `${lead} new trait, ${copySays(species, why.copy, 2)}.`
    }
  },
  /** On a clutch he is not called to: in the list, and under it at the lamp. */
  quiet: (n: number, when: string): string => `${n} eggs: will be sold ${when}`,
  others: (paid: string): string => `Sold for ${paid} each unless you keep one.`,
  /** Under an egg nobody has seen the like of. */
  unseen: 'New trait',
} as const

/** Two heads of one animal, one small and one big; and an order's envelope: what stands for a word on her card. */
const SIZE_PX = { small: 18, big: 42 } as const
const ORDER_ICON = '<svg viewBox="0 0 32 24"><path d="M2 2h28v20H2z" fill="#fff5d5" stroke="#123849" stroke-width="2.4"/><path d="M2 3l14 11L30 3" fill="none" stroke="#123849" stroke-width="2.4"/></svg>'

export const NURSE_CSS = `
.nursecard{left:50%;transform:translateX(-50%);width:560px}
.nursecard .q{margin:2px 14px 8px;font:italic 600 14.5px/1.4 var(--b-type);color:var(--b-dim)}
.nursecard .how{display:flex;gap:8px;padding:0 14px 8px}.nursecard .how button{flex:1;padding:7px 8px;font-size:15px}
.nursecard .in{padding:2px 14px 4px;display:flex;flex-direction:column;gap:0}.nursecard .in.off{opacity:.55}
.nursecard .ln{display:grid;grid-template-columns:132px 1fr;gap:10px;align-items:center;padding:6px 0;border-top:1.5px solid #1238491c}.nursecard .ln>b{font:700 15px Georgia,serif}
.nursecard .opts{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.nursecard .opts button{display:inline-flex;align-items:center;gap:6px;padding:3px 10px}.nursecard .opts img{height:34px;margin:-4px 0}.nursecard .opts svg{width:24px;height:24px}
/* What an egg may have, each as its picture, with a tick on those he looks for. */
.nursecard .picks{display:flex;gap:9px;flex-wrap:wrap;align-items:center;padding:7px 0 10px;border-top:1.5px solid #1238491c}
.nursecard .picks button{position:relative;display:flex;align-items:center;justify-content:center;min-width:48px;height:48px;padding:2px 5px;box-sizing:border-box}
.nursecard .picks svg{width:36px;height:36px}.nursecard .picks .sz svg{width:100%;height:auto;display:block}.nursecard .picks img{height:42px}.nursecard .picks .tin{min-width:0;width:34px;height:34px;padding:0!important;border-radius:50%!important;border:2px solid #123849!important}
.nursecard .picks button.on::after{content:'\\2713';position:absolute;right:-6px;bottom:-6px;width:19px;height:19px;border-radius:50%;background:#1fae5d;color:#fff;font:900 13px/19px system-ui;text-align:center;border:1.5px solid #fff5d5}
.nursecard .in:last-child{padding-bottom:12px}
.lampcard .ft{display:flex;gap:12px;align-items:center}.lampcard .ft span{flex:1}.lampcard .ft button{flex:none;font-size:13px}
`

/** `drawn`: a picture of the animal he has pinned. */
export function nurseHtml(looks: LooksFor | null, drawn: string | null, letters: boolean, couples: readonly Couple[]): string {
  const on = (b: boolean): string => (b ? ' class="on" aria-pressed="true"' : ''), line = (name: string, opts: string): string => `<div class="ln"><b>${esc(name)}</b><div class="opts">${opts}</div></div>`
  const pick = (of: string, v: string, is: boolean, says: string, picture: string, look = ''): string => `<button class="${look ? 'tin' : ''}${is ? ' on' : ''}" data-b="looks" data-of="${of}" data-v="${v}"${look} title="${esc(says)}" aria-label="${esc(says)}" aria-pressed="${is}">${picture}</button>`
  const cap = (t: string): string => t.replace(/^./, (x) => x.toUpperCase()), one = couples[0]?.species ?? 'triceratops'
  return `<div class="hd"><h3>${esc(SAY_NURSE.title)}</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div>${looks ? `<div class="q">&ldquo;${esc(SAY_NURSE.says)}&rdquo;</div>` : ''}` +
    `<div class="how"><button data-b="looks" data-of="every"${on(!looks)}>${esc(SAY_NURSE.every)}</button><button data-b="looks" data-of="only"${on(!!looks)}>${esc(SAY_NURSE.only)}</button></div><div class="in${looks ? '' : ' off'}"><div class="picks">` +
    (drawn ? pick('drawn', '', looks?.drawn === true, SAY_NURSE.drawn, `<img src="${drawn}" alt="">`) : '') +
    COPIES.size.map((s) => pick('size', s, looks?.sizes.includes(s) === true, cap(COPY_NAME[s]), `<span class="sz" style="width:${SIZE_PX[s as 'small' | 'big']}px">${animalHead(one)}</span>`)).join('') +
    (letters ? pick('letters', '', looks?.letters === true, SAY_NURSE.letters, ORDER_ICON) : '') +
    COPIES.coat.map((c) => pick('coat', c, looks?.coats.includes(c) === true, cap(COPY_NAME[c]), '', ` style="background:${coatInk[c as Coat]}"`)).join('') +
    couples.map((c) => pick('pair', c.who.join(), looks?.pairs.some((p) => p[0] === c.who[0] && p[1] === c.who[1]) === true, SAY_NURSE.pair(...c.names), c.looks.map(([coat, genes]) => animalHead(c.species, coat ?? null, genes)).join(''))).join('') + '</div>' +
    line(SAY_NURSE.grown, `<button data-b="looks" data-of="homes" data-v="stay"${on(!looks?.homes)}>${esc(SAY_NURSE.stay)}</button><button data-b="looks" data-of="homes" data-v="go"${on(looks?.homes === true)} title="${esc(SAY_NURSE.homesNot)}">${esc(SAY_NURSE.homes)}</button>`) + '</div>' +
    // Whether she calls him or not: two that lay may be let rest.
    (couples.length ? `<div class="in">${line(SAY_NURSE.rest, couples.map((c) => `<button data-b="rest" data-v="${c.who.join()}" data-on="${c.rests}"${on(c.rests)}>${esc(c.names[0])} and ${esc(c.names[1])}</button>`).join(''))}</div>` : '')
}
