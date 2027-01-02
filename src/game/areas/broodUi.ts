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

import { SAY_NURSE } from './nurseUi.ts'
import { esc, money } from '../builder/panels.ts'
import { HIDES, freedBy } from '../../core/areas/hideFrom.ts'
import { noRoom, type BroodReading, type PairReading } from '../../core/areas/hatchery.ts'
import { PAIR_SAYS } from './pairsUi.ts'
import { EGGS_WAIT, HATCHES, SAY_BROOD, SAY_REST, YARD_SAYS, cap, nestsFull, pairSays, when, whoIs, youngSays, type Line } from './broodWords.ts'

export const EGG = `<svg viewBox="0 0 32 32"><path d="M3 24Q7 18 16 18t13 6q-3 6-13 6T3 24Z" fill="#edb635" stroke="#123849" stroke-width="2"/><path d="M16 3q8 7 8 14t-8 8-8-8 8-14Z" fill="#fff5d5" stroke="#123849" stroke-width="2"/><circle cx="13" cy="13" r="2" fill="#ac44b7"/><circle cx="19" cy="17" r="2.4" fill="#ac44b7"/><circle cx="14" cy="20" r="1.5" fill="#ac44b7"/><path d="M4 25q12-4 24 0" fill="none" stroke="#123849" stroke-width="1.6"/></svg>`
const tone = (l: Line): string => (l.good === null ? 'dim' : l.good ? 'good' : 'bad')
export const lineHtml = (l: Line): string => `<div class="${tone(l)}">${esc(l.text)}</div>`
export const tipHtml = (l: Line): string => `<span class="${tone(l)}">${esc(l.text)}</span>`

export const BROOD_CSS = `
.ar .brood{display:flex;align-items:center;gap:7px;width:100%;text-align:left;padding:3px 7px 3px 4px;min-height:36px}
.ar .couple{display:flex;gap:4px}.ar .couple .brood{flex:1;min-width:0}.ar .couple .lets{flex:none;width:42px;padding:0;font-size:12px}
.ar .brood .ic{width:28px;height:28px;flex:none}.ar .brood .ic img{display:block;width:100%;height:100%;object-fit:cover}.ar .brood .two{display:flex;flex:none}.ar .brood .two .ic:last-child{margin-left:-11px}
.ar .brood.gone{border:1.5px dashed #12384926;border-radius:var(--b-round-key);box-sizing:border-box;min-height:44px}
.ar .brood.todo{border-color:var(--gold);box-shadow:inset 0 0 0 1.5px var(--gold)}
.ar .babies{flex-wrap:wrap;gap:4px}.ar .baby{width:40px;height:36px;padding:2px!important}.ar .baby svg{width:32px;height:30px;display:block;margin:auto}
.ar .brood span{flex:1;min-width:0;line-height:1.2}.ar .brood small{display:block;font-weight:600;font-size:12px}
.ar .small{height:112px;margin:0 -10px;overflow:hidden;border:solid var(--ink);border-width:2px 0;background:radial-gradient(circle at 50% 74%,#fff8d8 0,#d6edb0 58%,#b7dd92);display:flex;align-items:center;justify-content:center}.ar .small img{height:122px}
.ar .grow{height:5px;border-radius:var(--b-round-key);background:#12384926;overflow:hidden;margin-top:2px}.ar .grow i{display:block;height:100%;background:var(--gold)}
`
const bar = (share: number): string => `<div class="grow"><i style="width:${Math.round(share * 25) * 4}%"></i></div>`

/** What breeding makes of the young in a yard (breedGame.ts): how near one comes to the animal he wants, and which grown ones nobody has a use for. */
export interface YoungUse {
  readonly near: (species: SpeciesId, genes: Genes) => string
  readonly spare: (a: AreaReading) => readonly number[]
  /** Whether he is called to a clutch nobody has chosen from (R393). */
  readonly calls: (c: Clutch) => boolean
  /** The month a clutch hatches in, by its name. */
  readonly month: (c: Clutch) => string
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
  const what = r.now ? 'lay' as const : 'rest' as const
  return `<button class="${cls}" data-b="rest" data-v="${r.who}" data-on="${r.now !== null}" title="${SAY_REST[what]}">${cls === 'lets' ? SAY_REST.short[what] : SAY_REST[what]}</button>`
}

/** Why eggs that are ready do not hatch. */
const shutOut = (a: AreaReading) => (c: Clutch): ReturnType<typeof noRoom> => noRoom(a.brood!, c, c.eggs.length, a.area.brood!.young)
/** A row for each two that lay together and for each clutch: in the zone's list, and in the window of the house they lie in. */
function broodRows(a: AreaReading, use: YoungUse): { readonly pairs: readonly string[]; readonly eggs: readonly string[] } {
  const b = a.brood!, pens = new Map(a.area.site.pens.map((p) => [p.id, p])), shut = shutOut(a)
  const pairs = b.pairs.map((p) => {
    const [x, y] = [pens.get(p.pens[0])!, pens.get(p.pens[1])!], rests = use.rests(a, p), full = rests?.now === 'full', s = pairSays(a, p, full)
    // A row of two opens the page of the two (day-6, D310), once there has been a clutch to know anything of eggs by.
    return `<div class="couple"><button class="brood"${use.pages() ? `data-b="match" data-area="${a.area.id}" data-id="${x.id}" data-mate="${y.id}"` : `data-a="inspect" data-kind="pen" data-id="${x.id}"`}><span class="two"><div class="ic">${animalHead(x.species, x.coat, x.genes)}</div><div class="ic">${animalHead(y.species, y.coat, y.genes)}</div></span><span>${esc(x.name)}, ${esc(y.name)}<small class="${tone(s)}">${esc(s.text)}</small>${p.lays && !full ? bar(1 - p.inDays / HATCHERY.seasonDays) : ''}</span></button>${rests ? restButton(rests, 'lets') : ''}</div>`
  })
  // Two of a kind that have nobody because they cannot see each other: said once for the two. In both lists: a wall had parted them, and in the nursery's window they were gone without a word (2027-01-02).
  const apart = b.parents.filter((p) => p.unseen !== null && p.pen < p.unseen).map((p) => {
    const [x, y] = [pens.get(p.pen)!, pens.get(p.unseen!)!]
    return `<button class="brood" data-a="inspect" data-kind="pen" data-id="${x.id}"><span class="two"><div class="ic">${animalHead(x.species, x.coat, x.genes)}</div><div class="ic">${animalHead(y.species, y.coat, y.genes)}</div></span><span>${esc(x.name)}, ${esc(y.name)}<small class="bad">Not in view of each other</small></span></button>`
  })
  const eggs = b.clutches.map(({ clutch: c, warm }) => {
    const n = c.eggs.length, todo = !c.settled && use.calls(c), waits = c.settled && warm >= 1 ? shut(c) : null
    return `<button class="brood${todo ? ' todo' : ''}" data-b="lamp" data-area="${a.area.id}" data-id="${c.key}"><div class="ic">${EGG}</div><span>${esc(c.parents[0])} and ${esc(c.parents[1])}'s<small class="${todo ? 'good' : 'dim'}">${todo ? EGGS_WAIT(c) : !c.settled ? SAY_NURSE.quiet(n, when((1 - warm) * c.needs)) : waits === 'saved' ? `Waiting: room is kept for a ${animalName(b.first!).toLowerCase()}` : waits ? 'Waiting for room in the nursery' : HATCHES(use.month(c))}</small>${bar(warm)}</span></button>`
  })
  return { pairs: [...pairs, ...apart], eggs }
}

/** The place that is free for a pair is a button, with who could have it (pairsUi.ts): "Breeding pairs: 1 of 2" stood there, and nothing for the second (2026-12-29). */
const freeNest = (b: BroodReading): string => (nestsFull(b) ? '' : `<button class="brood free" data-b="pairs"><div class="ic">${EGG}</div><span>${PAIR_SAYS.free}</span></button>`)

/** `places`: the young by their keys as they lie in the list, null where one has just left. */
export function youngTab(a: AreaReading, use: YoungUse, places: readonly (number | null)[], goal = ''): string {
  const b = a.brood!, pens = new Map(a.area.site.pens.map((p) => [p.id, p])), { pairs, eggs } = broodRows(a, use)
  // What waits for the place that is kept may have it, if he says so (day-2, 2026-12-24: two eggs waited two days, and he could not say otherwise).
  const anyway = b.clutches.filter(({ clutch: c, warm }) => warm >= 1 && c.settled && shutOut(a)(c) === 'saved').map(({ clutch: c }) => `<button class="tile do" data-a="hatch"data-id="${c.key}"><span>Hatch ${esc(c.parents[0])} and ${esc(c.parents[1])}'s anyway</span></button>`)
  const young = places.map((key) => { const y = b.young.find((q) => q.young.key === key); if (!y) return '<div class="brood gone"></div>'; const s: Line = y.grown && y.hides === null ? { good: true, text: 'Grown up: sell or move' } : youngSays(a, y); return `<button class="brood" data-a="inspect" data-kind="young" data-id="${y.young.key}"><div class="ic">${animalHead(y.young.species, y.young.coat, y.young.genes)}</div><span>${esc(y.young.name)} ${use.near(y.young.species, y.young.genes)}<small class="${tone(s)}">${esc(s.text)}</small>${y.grown ? '' : bar(y.age)}</span></button>` })
  // A clutch every other day is a buyer every other day: those nobody has a use for go with one click.
  const spare = use.spare(a).flatMap((k) => b.young.find((y) => y.young.key === k) ?? []), names = spare.map((y) => y.young.name)
  const sell = spare.length < 2 ? '' : `<button class="tile do" data-a="sellSpare"><span>Sell ${esc(spare.length > 3 ? `${spare.length} spare animals` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)}</span><span class="pr n good">+${money(spare.reduce((n, y) => n + y.sellsM, 0))}</span></button>`
  const laying = b.pairs.filter((p) => p.lays && use.rests(a, p)?.now !== 'full').length, looks = use.looks()
  // Whom they are to be hidden from, and the click that shows where (breeds-1, breeds-2: rows of hedge and one gap nobody named).
  const seer = HIDES.flatMap((kind) => freedBy(a, kind).filter((f) => !f.sees))[0]?.who[0]?.hunter
  return `${goal}<div class="sub">Breeding pairs: ${laying} of ${b.holds.nests}</div>${[...pairs, freeNest(b)].join('') || `<div class="dim">${SAY_BROOD.about}</div>`}${seer === undefined ? '' : `<button class="tile do" data-a="hide"><span>${esc(SAY_BROOD.block(pens.get(seer)?.name))}</span></button>`}` +
    // Only with something under it: in the tray a heading with nothing after it lies under the next.
    (eggs.length || looks !== null ? `<div class="sub">Incubators: ${b.clutches.length} of ${b.holds.lamps}</div>${eggs.join('')}${anyway.join('')}${looks === null ? '' : `<button class="tile do" data-b="nurse"><span>${esc(SAY_NURSE.button)}<small class="dim" style="display:block">${esc(looks)}</small></span></button>`}` : '') +
    `<div class="sub">Babies: ${b.young.length} of ${b.holds.room}</div>${young.join('')}${sell}`
}

/** The window of the house they are bred in, a nursery's or the halls of a breeding zone: the eggs first, then the babies, a head each, and who lays. `goal`: the ways to his design and to the lab. */
export function hallCard(a: AreaReading, use: YoungUse, close: string, goal: string, foot: string): string {
  const b = a.brood!, { pairs, eggs } = broodRows(a, use)
  const young = b.young.map(({ young: y }) => `<button class="baby" data-a="inspect" data-kind="young" data-id="${y.key}" data-tip="${esc(y.name)}" aria-label="${esc(y.name)}">${animalHead(y.species, y.coat, y.genes)}</button>`)
  return `<div class="h"><div class="ic">${EGG}</div><b>Nursery</b>${close}</div>${eggs.join('')}${young.length ? `<div class="sub">Babies</div><div class="r babies">${young.join('')}</div>` : ''}` +
    `${pairs.length ? `<div class="sub">Breeding pairs</div>${pairs.join('')}` : ''}${freeNest(b)}${goal}${foot}`
}

/** `picture`: it as it stands in the yard; `born`: its traits and figures (breedUi.ts bornHtml); `places`: whose pens it may take over; `his`: he drew it himself. */
export function youngCard(a: AreaReading, key: number, close: string, picture: string | null, born: string, places: string, his = false): string {
  const y = a.brood!.young.find((q) => q.young.key === key)
  if (!y) return ''
  const v = y.young, s = youngSays(a, y, his || v.named === true)
  return `<div class="h"><div class="ic">${animalHead(v.species, v.coat, v.genes)}</div><input data-young="${key}" maxlength="8" value="${esc(v.name)}" aria-label="Name" spellcheck="false">${close}</div><div class="small">${picture ? `<img src="${picture}" alt="">` : ''}</div>` +
    `<div>${animalName(v.species).replace(/^./, (c) => c.toUpperCase())}. Parents: ${esc(v.parents[0])} and ${esc(v.parents[1])}.</div>${born}` +
    `<div class="r"><span class="${tone(s)}">${esc(s.text)}</span></div><div class="n">+${Math.round(y.guests)} ${Math.round(y.guests) === 1 ? 'guest' : 'guests'} a month</div>` +
    `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${v.coat?.split('+')[0] === c ? ' on' : ''}" data-a="paintYoung" data-id="${key}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
    // Nothing is asked of a small one, and no price stands under it (day-5, D231: "beneath the baby: Sell +$5.0M"); under the one he drew it stands last, by itself.
    (!y.grown ? '' : `<div class="r"><button data-a="crateYoung" data-id="${key}">Move to a pen</button>${places ? `</div><div class="r">${places}</div><div class="r">` : ''}${his ? '</div><div class="r" style="margin-top:10px">' : ''}<button data-a="sellYoung" data-id="${key}"${his ? ' style="font-weight:600;font-size:12.5px;opacity:.75"' : ''}>Sell +${money(y.sellsM)}</button></div>`)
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

/** Over the lamp: eggs nobody has chosen from yet, those he is called to first; `quiet`: only to be looked at. `far`: seen from over the whole island. */
export const lampChip = (a: AreaReading, calls: YoungUse['calls'], far = false): { readonly html: string; readonly clutch: number; readonly quiet: boolean } | null => {
  const all = a.brood!.clutches.flatMap((x) => (x.clutch.settled ? [] : [x.clutch])), called = all.find(calls), c = called ?? all[0], n = far ? all.filter(calls).reduce((sum, x) => sum + x.eggs.length, 0) : c?.eggs.length
  return c ? { clutch: c.key, quiet: !called, html: `<div class="ic">${EGG}</div><span>${called && !far ? EGGS_WAIT(c) : `${n} eggs`}</span>` } : null
}
