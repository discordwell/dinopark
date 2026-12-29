/** The hatchery's panels: the young's tab, one young one's card, the chip over the yard. HTML only, for areasUi.ts to lay. */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { HATCHERY } from '../../core/data/areas.ts'
import { FB_PLAYERS } from '../../core/data/frontBack.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Clutch } from '../../core/areas/state.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Genes } from '../../core/data/genes.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { WISH_SAYS } from './breedWords.ts'
import { SAY_NURSE } from './nurseUi.ts'
import { esc, money } from '../builder/panels.ts'
import type { PairReading } from '../../core/areas/hatchery.ts'
import { SAY_REST, YARD_SAYS, cap, pairSays, when, whoIs, youngSays, type Line } from './broodWords.ts'

export const EGG = `<svg viewBox="0 0 32 32"><path d="M3 24Q7 18 16 18t13 6q-3 6-13 6T3 24Z" fill="#edb635" stroke="#123849" stroke-width="2"/><path d="M16 3q8 7 8 14t-8 8-8-8 8-14Z" fill="#fff5d5" stroke="#123849" stroke-width="2"/><circle cx="13" cy="13" r="2" fill="#ac44b7"/><circle cx="19" cy="17" r="2.4" fill="#ac44b7"/><circle cx="14" cy="20" r="1.5" fill="#ac44b7"/><path d="M4 25q12-4 24 0" fill="none" stroke="#123849" stroke-width="1.6"/></svg>`
const tone = (l: Line): string => (l.good === null ? 'dim' : l.good ? 'good' : 'bad')
export const lineHtml = (l: Line): string => `<div class="${tone(l)}">${esc(l.text)}</div>`
export const tipHtml = (l: Line): string => `<span class="${tone(l)}">${esc(l.text)}</span>`

export const BROOD_CSS = `
.ar .brood{display:flex;align-items:center;gap:7px;width:100%;text-align:left;padding:3px 7px 3px 4px;min-height:36px}
.ar .couple{display:flex;gap:4px}.ar .couple .brood{flex:1;min-width:0}.ar .couple .lets{flex:none;width:42px;padding:0;font-size:12px}
.ar .brood .ic{width:28px;height:28px;flex:none}.ar .brood .two{display:flex;flex:none}.ar .brood .two .ic:last-child{margin-left:-11px}
.ar .brood.gone{border:1.5px dashed #12384926;border-radius:7px;box-sizing:border-box;min-height:44px}
.ar .brood.todo{border-color:var(--gold);box-shadow:inset 0 0 0 1.5px var(--gold)}
.ar .brood span{flex:1;min-width:0;line-height:1.2}.ar .brood small{display:block;font-weight:600;font-size:12px}
.ar .small{height:112px;margin:0 -10px;overflow:hidden;border:solid var(--ink);border-width:2px 0;background:radial-gradient(circle at 50% 74%,#fff8d8 0,#d6edb0 58%,#b7dd92);display:flex;align-items:center;justify-content:center}.ar .small img{height:122px}
.ar .grow{height:5px;border-radius:3px;background:#12384926;overflow:hidden;margin-top:2px}.ar .grow i{display:block;height:100%;background:var(--gold)}
`
const bar = (share: number): string => `<div class="grow"><i style="width:${Math.round(share * 25) * 4}%"></i></div>`

/** What breeding makes of the young in a yard (breedGame.ts): how near one comes to the animal he wants, and which grown ones nobody has a use for. */
export interface YoungUse {
  readonly near: (species: SpeciesId, genes: Genes) => string
  readonly spare: (a: AreaReading) => readonly number[]
  /** Whether he is called to a clutch nobody has chosen from (R393). */
  readonly calls: (c: Clutch) => boolean
  /** On the button to the nurse's card: what he has told her he looks for; null while there have been too few eggs to ask. */
  readonly looks: () => string | null
  /** Whether two of them have a page together: what may come of them. */
  readonly pages: () => boolean
  /** How a pair rests; null for two that have no numbers among the kin. */
  readonly rests: (a: AreaReading, p: PairReading) => Resting | null
}
/** Two that lay together: by their numbers among the kin, and whether they rest now, as he said or because the yard is full (D377). */
export interface Resting { readonly who: string; readonly now: 'his' | 'full' | null }
/** One press lets them rest, and one has them lay again. `cls`: the card's button is as wide as the card, a row's as narrow as its word. */
export const restButton = (r: Resting, cls: 'wide' | 'lets' | ''): string => {
  const what = r.now ? 'lay' as const : 'rest' as const, does = SAY_REST.does[r.now === 'full' ? 'full' : what]
  return `<button class="${cls}" data-b="rest" data-v="${r.who}" data-on="${r.now !== null}" title="${esc(`${SAY_REST[what]}. ${does}`)}">${cls === 'lets' ? SAY_REST.short[what] : SAY_REST[what]}${cls === 'wide' ? `<small>${esc(does)}</small>` : ''}</button>`
}

/** `places`: the young by their keys as they lie in the list, null where one has just left. */
export function youngTab(a: AreaReading, use: YoungUse, places: readonly (number | null)[], goal = ''): string {
  const b = a.brood!, pens = new Map(a.area.site.pens.map((p) => [p.id, p]))
  const pairs = b.pairs.map((p) => {
    const [x, y] = [pens.get(p.pens[0])!, pens.get(p.pens[1])!], rests = use.rests(a, p), full = rests?.now === 'full', s = pairSays(a, p, full)
    // A row of two opens the page of the two (day-6, D310), once there has been a clutch to know anything of eggs by.
    return `<div class="couple"><button class="brood"${use.pages() ? `data-b="match" data-area="${a.area.id}" data-id="${x.id}" data-mate="${y.id}"` : `data-a="inspect" data-kind="pen" data-id="${x.id}"`}><span class="two"><div class="ic">${animalHead(x.species, x.coat, x.genes)}</div><div class="ic">${animalHead(y.species, y.coat, y.genes)}</div></span><span>${esc(x.name)}, ${esc(y.name)}<small class="${tone(s)}">${esc(s.text)}</small>${p.lays && !full ? bar(1 - p.inDays / HATCHERY.seasonDays) : ''}</span></button>${rests ? restButton(rests, 'lets') : ''}</div>`
  })
  const eggs = b.clutches.map(({ clutch: c, warm }) => {
    const n = c.eggs.length, todo = !c.settled && use.calls(c)
    return `<button class="brood${todo ? ' todo' : ''}" data-b="lamp" data-area="${a.area.id}" data-id="${c.key}"><div class="ic">${EGG}</div><span>${esc(c.parents[0])} and ${esc(c.parents[1])}'s<small class="${todo ? 'good' : 'dim'}">${todo ? `${n} eggs: choose ${c.keep > 1 ? 'two' : 'one'}` : !c.settled ? SAY_NURSE.quiet(n, when((1 - warm) * c.needs)) : warm >= 1 ? (c.now && b.room > 0 ? 'Hatches now' : b.first && c.species !== b.first && b.room > 0 ? `Waiting: room is kept for a ${animalName(b.first).toLowerCase()}` : 'Waiting for room in the nursery') : `Hatches ${when((1 - warm) * c.needs)}`}</small>${bar(warm)}</span></button>`
  })
  // What waits for the place that is kept may have it, if he says so (day-2, 2026-12-24: two eggs waited two days, and he could not say otherwise).
  const anyway = b.clutches.filter(({ clutch: c, warm }) => warm >= 1 && c.settled && !c.now && b.first !== null && c.species !== b.first && b.room > 0).map(({ clutch: c }) => `<button class="tile" data-a="hatch" data-id="${c.key}"><span>Hatch ${esc(c.parents[0])} and ${esc(c.parents[1])}'s anyway</span></button>`)
  const young = places.map((key) => { const y = b.young.find((q) => q.young.key === key); if (!y) return '<div class="brood gone"></div>'; const s: Line = y.grown && y.hides === null ? { good: true, text: 'Grown up: sell or move' } : youngSays(a, y); return `<button class="brood" data-a="inspect" data-kind="young" data-id="${y.young.key}"><div class="ic">${animalHead(y.young.species, y.young.coat, y.young.genes)}</div><span>${esc(y.young.name)} ${use.near(y.young.species, y.young.genes)}<small class="${tone(s)}">${esc(s.text)}</small>${y.grown ? '' : bar(y.age)}</span></button>` })
  // A clutch every other day is a buyer every other day: those nobody has a use for go with one click.
  const spare = use.spare(a).flatMap((k) => b.young.find((y) => y.young.key === k) ?? []), names = spare.map((y) => y.young.name)
  const sell = spare.length < 2 ? '' : `<button class="tile" data-a="sellSpare"><span>Sell ${esc(spare.length > 3 ? `${spare.length} spare animals` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)}</span><span class="pr n good">+${money(spare.reduce((n, y) => n + y.sellsM, 0))}</span></button>`
  // Two of a kind that have nobody because they cannot see each other: said once for the two.
  const apart = b.parents.filter((p) => p.unseen !== null && p.pen < p.unseen).map((p) => {
    const [x, y] = [pens.get(p.pen)!, pens.get(p.unseen!)!]
    return `<button class="brood" data-a="inspect" data-kind="pen" data-id="${x.id}"><span class="two"><div class="ic">${animalHead(x.species, x.coat, x.genes)}</div><div class="ic">${animalHead(y.species, y.coat, y.genes)}</div></span><span>${esc(x.name)}, ${esc(y.name)}<small class="bad">Not in view of each other</small></span></button>`
  })
  const laying = b.pairs.filter((p) => p.lays && use.rests(a, p)?.now !== 'full').length, looks = use.looks()
  // Whom they are to be hidden from, and the click that shows where (breeds-1, breeds-2: rows of hedge and one gap nobody named).
  const seen = b.pairs.some((p) => p.why === 'hunter') || b.young.some((y) => y.hides !== null)
  return `${goal && `<div class="sub">${WISH_SAYS.toward}</div>${goal}`}<div class="sub">Pairs, ${laying} of ${b.holds.nests} laying</div>${[...pairs, ...apart].join('') || '<div class="dim">Eggs need 2 of a kind in view of each other</div>'}${seen ? '<button class="tile" data-a="hide"><span>Plant a hedge</span></button>' : ''}` +
    (eggs.length || looks !== null ? `<div class="sub">On the lamp</div>${eggs.join('')}${anyway.join('')}${looks === null ? '' : `<button class="tile" data-b="nurse"><span>${esc(SAY_NURSE.button)}<small class="dim" style="display:block">${esc(looks)}</small></span></button>`}` : '') +
    `<div class="sub">In the yard, ${b.young.length} of ${b.holds.room}</div>${young.join('') || '<div class="dim">Nobody yet.</div>'}${sell}`
}

/** `picture`: it as it stands in the yard; `born`: its traits and figures (breedUi.ts bornHtml); `places`: whose pens it may take over; `his`: he drew it himself. */
export function youngCard(a: AreaReading, key: number, close: string, picture: string | null, born: string, places: string, his = false): string {
  const y = a.brood!.young.find((q) => q.young.key === key)
  if (!y) return ''
  const v = y.young, s = youngSays(a, y, his || v.named === true)
  return `<div class="h"><div class="ic">${animalHead(v.species, v.coat, v.genes)}</div><input data-young="${key}" maxlength="8" value="${esc(v.name)}" aria-label="Name" spellcheck="false">${close}</div><div class="small">${picture ? `<img src="${picture}" alt="">` : ''}</div>` +
    `<div>${animalName(v.species).replace(/^./, (c) => c.toUpperCase())}, of ${esc(v.parents[0])} and ${esc(v.parents[1])}.</div>${born}` +
    `<div class="r"><span class="${tone(s)}">${esc(s.text)}</span></div><div class="n">${Math.round(y.guests) === 1 ? 'One guest a month comes' : `${Math.round(y.guests)} guests a month come`} for it</div>` +
    (y.calls === null ? '' : `<div class="good">${esc(whoIs(a, y.calls))} calls to it from the fence.</div>`) +
    `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${v.coat?.split('+')[0] === c ? ' on' : ''}" data-a="paintYoung" data-id="${key}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
    // Nothing is asked of a small one, and no price stands under it (day-5, D231: "beneath the baby: Sell +$5.0M"); under the one he drew it stands last, by itself.
    (!y.grown ? '' : `<div class="r"><button data-a="crateYoung" data-id="${key}" title="To stand here, or in another area by road">In a new pen</button>${places ? `</div><div class="r">${places}</div><div class="r">` : ''}${his ? '</div><div class="r" style="margin-top:10px">' : ''}<button data-a="sellYoung" data-id="${key}"${his ? ' style="font-weight:600;font-size:12.5px;opacity:.75"' : ''}>Sell +${money(y.sellsM)}</button></div>`)
}

/** Over the yard: who is in it and how many come; in red while they hide. With nobody in it and nothing on the lamp, when the eggs come, or what keeps them. */
export const yardChip = (a: AreaReading): { readonly html: string; readonly warn: boolean } | null => {
  const b = a.brood!
  if (!b.young.length && !b.clutches.length && b.pairs.length) {
    const p = b.pairs.find((q) => q.lays) ?? b.pairs[0]!
    return { warn: !p.lays, html: `<span>${esc(pairSays(a, p).text)}</span>` }
  }
  // A hunter that looks in is news only to those of another kind.
  const own = b.watched === null ? undefined : a.area.site.pens.find((p) => p.id === b.watched)?.species
  if (!b.young.length && (b.watched === null || !(b.clutches.some((c) => c.clutch.species !== own) || b.pairs.some((p) => p.lays && p.species !== own)))) return null
  const from = b.young.find((y) => y.hides !== null)?.hides ?? null, hides = from !== null
  return { warn: hides, html: `<span class="n">${b.young.length === 0 ? `Babies will hide from ${esc(cap(whoIs(a, b.watched!)))}` : hides ? `Babies hiding from ${esc(whoIs(a, from))}` : YARD_SAYS(b)}</span>` }
}

/** Over the lamp: eggs nobody has chosen from yet, those he is called to first; `quiet`: only to be looked at. */
export const lampChip = (a: AreaReading, calls: YoungUse['calls']): { readonly html: string; readonly clutch: number; readonly quiet: boolean } | null => {
  const all = a.brood!.clutches.flatMap((x) => (x.clutch.settled ? [] : [x.clutch])), called = all.find(calls), c = called ?? all[0]
  return c ? { clutch: c.key, quiet: !called, html: `<div class="ic">${EGG}</div><span>${c.eggs.length} eggs${called ? `: choose ${c.keep > 1 ? 'two' : 'one'}` : ''}</span>` } : null
}
