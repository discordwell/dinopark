/** The hatchery's panels: the young's tab, one young one's card, the chip over the yard. HTML only, for areasUi.ts to lay. */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { HATCHERY } from '../../core/data/areas.ts'
import { FB_PLAYERS } from '../../core/data/frontBack.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { esc, money } from '../builder/panels.ts'
import { YARD_SAYS, cap, coatSays, months, pairSays, whoIs, youngSays, type Line } from './broodWords.ts'

const tone = (l: Line): string => (l.good === null ? 'dim' : l.good ? 'good' : 'bad')
export const lineHtml = (l: Line): string => `<div class="${tone(l)}">${esc(l.text)}</div>`
export const tipHtml = (l: Line): string => `<span class="${tone(l)}">${esc(l.text)}</span>`

export const BROOD_CSS = `
.ar .brood{display:flex;align-items:center;gap:7px;width:100%;text-align:left;padding:3px 7px 3px 4px;min-height:36px}
.ar .brood .ic{width:28px;height:28px;flex:none}.ar .brood .two{display:flex;flex:none}.ar .brood .two .ic:last-child{margin-left:-11px}
.ar .brood span{flex:1;min-width:0;line-height:1.2}.ar .brood small{display:block;font-weight:600;font-size:12px}
.ar .grow{height:5px;border-radius:3px;background:#12384926;overflow:hidden;margin-top:2px}.ar .grow i{display:block;height:100%;background:var(--gold)}
`
const bar = (share: number): string => `<div class="grow"><i style="width:${Math.round(share * 25) * 4}%"></i></div>`

export function youngTab(a: AreaReading): string {
  const b = a.brood!, pens = new Map(a.area.site.pens.map((p) => [p.id, p]))
  const pairs = b.pairs.map((p) => {
    const [x, y] = [pens.get(p.pens[0])!, pens.get(p.pens[1])!], s = pairSays(a, p)
    return `<button class="brood" data-a="inspect" data-kind="pen" data-id="${x.id}"><span class="two"><div class="ic">${animalHead(x.species, x.coat)}</div><div class="ic">${animalHead(y.species, y.coat)}</div></span><span>${esc(x.name)}, ${esc(y.name)}<small class="${tone(s)}">${esc(s.text)}</small>${p.lays ? bar(1 - p.inDays / HATCHERY.seasonDays) : ''}</span></button>`
  })
  const eggs = b.eggs.map((e) => `<div class="brood"><div class="ic">${animalHead(e.egg.species, e.egg.coat)}</div><span>An egg<small class="dim">${e.warm >= 1 ? 'Waiting for room in the yard' : `Hatches in ${months((1 - e.warm) * HATCHERY.hatchDays)}`}</small>${bar(e.warm)}</span></div>`)
  const young = b.young.map((y) => { const s: Line = y.grown && !y.hides ? { good: true, text: 'Grown, and ready to go' } : youngSays(y, b.watched === null ? '' : whoIs(a, b.watched)); return `<button class="brood" data-a="inspect" data-kind="young" data-id="${y.young.key}"><div class="ic">${animalHead(y.young.species, y.young.coat)}</div><span>${esc(y.young.name)}<small class="${tone(s)}">${esc(s.text)}</small>${y.grown ? '' : bar(y.age)}</span></button>` })
  // Two of a kind that have nobody because they cannot see each other: said once for the two.
  const apart = b.parents.filter((p) => p.unseen !== null && p.pen < p.unseen).map((p) => {
    const [x, y] = [pens.get(p.pen)!, pens.get(p.unseen!)!]
    return `<button class="brood" data-a="inspect" data-kind="pen" data-id="${x.id}"><span class="two"><div class="ic">${animalHead(x.species, x.coat)}</div><div class="ic">${animalHead(y.species, y.coat)}</div></span><span>${esc(x.name)}, ${esc(y.name)}<small class="bad">Cannot see each other</small></span></button>`
  })
  const laying = b.pairs.filter((p) => p.lays).length
  return `<div class="sub">Pairs, ${laying} of ${HATCHERY.nests} houses</div>${[...pairs, ...apart].join('') || '<div class="dim">Two of a kind that see each other lay here.</div>'}` +
    (eggs.length ? `<div class="sub">Under the lamps</div>${eggs.join('')}` : '') +
    `<div class="sub">In the yard, ${b.young.length} of ${HATCHERY.room}</div>${young.join('') || '<div class="dim">Nobody yet.</div>'}`
}

export function youngCard(a: AreaReading, key: number, close: string): string {
  const y = a.brood!.young.find((q) => q.young.key === key)
  if (!y) return ''
  const v = y.young, s = youngSays(y, a.brood!.watched === null ? '' : whoIs(a, a.brood!.watched)), coat = coatSays(v.coat)
  return `<div class="h"><div class="ic">${animalHead(v.species, v.coat)}</div><input data-young="${key}" maxlength="8" value="${esc(v.name)}" aria-label="Name" spellcheck="false">${close}</div>` +
    `<div>${animalName(v.species).replace(/^./, (c) => c.toUpperCase())}, of ${esc(v.parents[0])} and ${esc(v.parents[1])}${coat ? `: ${esc(coat)}` : ''}.</div>` +
    `<div class="r"><span class="${tone(s)}">${esc(s.text)}</span></div><div class="n">${Math.round(y.guests) === 1 ? 'One guest a month comes' : `${Math.round(y.guests)} guests a month come`} for it</div>` +
    (y.calls === null ? '' : `<div class="good">${esc(whoIs(a, y.calls))} calls to it from the fence.</div>`) +
    `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${v.coat?.split('+')[0] === c ? ' on' : ''}" data-a="paintYoung" data-id="${key}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
    `<div class="r"><button data-a="crateYoung" data-id="${key}" ${y.grown ? '' : 'disabled'} title="To stand here, or in another area by road">Stand it in a pen</button><button data-a="sellYoung" data-id="${key}" ${y.grown ? '' : 'disabled'}>Sell +${money(y.sellsM)}</button></div>`
}

/** Over the yard: who is in it and how many come; in red while they hide. */
export const yardChip = (a: AreaReading): { readonly html: string; readonly warn: boolean } | null => {
  const b = a.brood!
  if (!b.young.length && b.watched === null) return null
  const hides = b.young.some((y) => y.hides)
  return { warn: hides, html: `<span class="n">${b.young.length === 0 ? `${esc(cap(whoIs(a, b.watched!)))} looks into the yard` : hides ? `The young hide from ${esc(whoIs(a, b.watched!))}` : YARD_SAYS(b)}</span>` }
}
