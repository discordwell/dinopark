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
import { areaOf, type Isle, type Lost } from '../../core/areas/state.ts'
import { MOVE_IN, SPOTS, type HeartId, type SpotId } from '../../core/data/areas.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { SURE } from '../running/twice.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'

/** Where one is seen, who lives there, and what they write. */
const SEEN: Readonly<Record<SpotId, { readonly where: string; readonly from: string; readonly says: (name: string, kind: string) => string }>> = {
  lake: { where: 'by the lake', from: 'Perrin, who fishes the lake', says: (name, kind) => `There is a ${kind} standing in my lake up to its knees. Is that your ${name}? It looks well. The fish do not.` },
  road: { where: 'on the road south', from: 'Mrs. Alder, who drives the post', says: (name, kind) => `I met a ${kind} on the road this morning, and I gave way. It answers to ${name}, or it would not have turned round.` },
  beach: { where: 'on the west beach', from: 'Nell, who rakes the beach', says: (name, kind) => `Your ${name} has been asleep on the warm sand since breakfast. Nobody minds a ${kind}, but somebody ought to know.` },
  rocks: { where: 'among the rocks up north', from: 'Father Quill, who keeps bees', says: (name, kind) => `A ${kind} has moved in among the rocks beside my hives. I call it ${name}, after the board you put up. The bees have not decided.` },
  woods: { where: 'at the edge of the old woods', from: 'The Harker brothers, who cut wood', says: (name, kind) => `We were going to take down the big oak. Your ${name} is asleep against it, so we took a small one. How long does a ${kind} sleep?` },
  town: { where: 'in a garden outside the town', from: 'Mr. Lund, at number nine', says: (name, kind) => `There is a ${kind} in my garden, looking at the roses. My wife says it is ${name}, off your poster. It may stay for tea.` },
}
const nameOf = (species: SpeciesId): string => animalName(species).toLowerCase()
export const WHERE_SEEN = (at: SpotId): string => SEEN[at].where
export const spotAt = (at: SpotId): { readonly x: number; readonly z: number } => SPOTS.find((s) => s.id === at)!

/** So many times in ten, as somebody says it. */
const OFTEN = (share: number): string => (share >= 0.9 ? 'nine times in ten' : share >= 0.78 ? 'four times in five' : share >= 0.7 ? 'three times in four' : share >= 0.6 ? 'two times in three' : 'every other time')
export const LOST_SAYS = {
  fetch: (name: string, m: number): string => `Send for ${name} ${money(m)}`,
  risk: (l: Lost): string => `They bring ${l.tries ? 'one like it home by now' : 'one like it home'} ${OFTEN(comesHome(l))}, and are back in the morning. If it runs, the money is gone and so is it, until somebody sees it again.`,
  leave: 'Let it be',
  /** Beside one that would move into a pen no keeper reaches with its food. */
  unfed: 'No keeper gets there with its food',
  out: (name: string): string => `The men are out for ${name}. They are back in the morning.`,
  home: (name: string, own: boolean): string => (own ? `${name} is home, and has walked round its pen twice to see that it is all there.` : `${name} is home. It is in its crate: somebody else has its pen.`),
  ran: (name: string): string => `They had ${name} by the rope, and then they had the rope. Somebody will see it again.`,
  row: (at: SpotId | null, sent: boolean): string => (sent ? 'They are out for it' : at ? `Seen ${SEEN[at].where}` : 'Nobody has seen it yet'),
} as const

export const LOST_CSS = `
.lost-note{width:352px;box-sizing:border-box;padding:12px 14px 13px;background:#fffdf4;border:2px solid #123849;border-radius:5px;box-shadow:3px 5px 0 #0326334d;color:#123849;font:600 14px/1.35 system-ui,sans-serif;display:flex;flex-direction:column;gap:8px}
.run-post .lost-note{pointer-events:auto;margin-left:auto;animation:run-post .45s cubic-bezier(.2,1.2,.4,1) both}.run-post.going .lost-note{opacity:0;transform:translateX(60px);transition:.3s ease-in}
.lost-note .pic{height:132px;margin:-4px 0 0;border-radius:4px;border:2px solid #123849;background:radial-gradient(circle at 50% 72%,#fff,#dff3c8 58%,#bfe3a0);display:flex;align-items:center;justify-content:center;overflow:hidden}
.lost-note .pic img{height:158px}.lost-note .pic svg{height:92px;width:92px}
.lost-note b.from{font:700 15px Georgia,serif;color:#136372}
.lost-note q{font:italic 600 15px/1.38 Georgia,serif;quotes:none}
.lost-note .risk{font-size:12.5px;color:#45616a}
.lost-note .two{display:flex;gap:7px;justify-content:flex-end;flex-wrap:wrap}
.lost-note button{font:700 14px system-ui;color:#123849;background:#fffaea;border:1.5px solid #12384955;border-radius:7px;padding:5px 12px;cursor:pointer}
.lost-note button.yes{background:#ffb928;border-color:#123849}.lost-note button:disabled{opacity:.45;cursor:default}
.lost-note .left{height:4px;border-radius:3px;background:#12384922;overflow:hidden}.lost-note .left i{display:block;height:100%;background:#123849;transform-origin:left}
`

/** The letter: one of the lost as it looks, who has seen it and where, and what can be done. `picture`: its portrait, or null. */
export function lostNote(isle: Isle, l: Lost, picture: string | null): string {
  const s = SEEN[l.seen!.at], { species, name, coat, genes } = l.animal, m = fetchM(species), away = l.sent !== null
  return `<div class="lost-note"><div class="pic">${picture ? `<img src="${picture}" alt="">` : animalHead(species, coat ?? null, genes)}</div><b class="from">${esc(s.from)}</b><q>${esc(s.says(name, nameOf(species)))}</q>` +
    (away ? `<div class="risk">${esc(LOST_SAYS.out(name))}</div><div class="two"><button data-lost="map" data-id="${l.key}">On the map</button><button>OK</button></div>`
      : `<div class="risk">${esc(LOST_SAYS.risk(l))}</div><div class="two"><button data-lost="map" data-id="${l.key}">On the map</button><button>${LOST_SAYS.leave}</button><button class="yes" data-lost="fetch" data-id="${l.key}" ${isle.cashM >= m ? '' : unpaid(m)}>${esc(LOST_SAYS.fetch(name, m))}</button></div>`) +
    `<div class="left"><i></i></div></div>`
}

/** One of the lost by the asks at the window's side: where it was seen; a click opens the letter again. */
export const lostRow = (l: Lost): string =>
  `<div class="w" ${l.seen ? `data-lost="letter" data-id="${l.key}" style="cursor:pointer"` : ''}><div class="ic">${animalHead(l.animal.species, l.animal.coat ?? null, l.animal.genes)}</div><span><small>${esc(l.animal.name)}</small>${esc(LOST_SAYS.row(l.seen?.at ?? null, l.sent !== null))}</span></div>`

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
    `<div>${esc(out ? `${pen.name} got away on day ${out.day + 1}. ${LOST_SAYS.row(out.seen?.at ?? null, out.sent !== null)}.` : to ? `${pen.name} lives ${livesNow(to)} since day ${since + 1}. Nothing here changes until you do something with it.` : `Nobody lives here since day ${since + 1}.`)} ${esc(out ? 'If it is brought home while this stands empty, it goes back in.' : '')}</div>` +
    (out?.seen ? `<div class="r"><button data-lost="letter" data-id="${out.key}">${out.sent === null ? esc(LOST_SAYS.fetch(pen.name, fetchM(pen.species))) : 'The letter'}</button></div>` : '') +
    (from.length ? `<div class="sub">Somebody of ours, ${money(MOVE_IN.crateM)}</div><div class="r">${from.slice(0, 6).map((f) => `<button data-a="moveIn" data-pen="${g.id}" data-at='${JSON.stringify(f.at)}'>${esc(f.name)}${hungry(f.who.species)}</button>`).join('')}</div>` : '') +
    `<div class="sub">Somebody new</div>${kinds.map((s) => { const m = animalPriceM(isle, s), genes = forSale(isle, s); return `<button class="tile${asks(`refill:${g.id}:${s}`) ? ' on' : ''}" data-a="refill" data-asks="refill:${g.id}:${s}" data-much="${m}" data-pen="${g.id}" data-kind="${s}" ${m > isle.cashM ? unpaid(m) : ''}><div class="ic">${animalHead(s, bornCoat(genes) ?? null, genes)}</div><span>${asks(`refill:${g.id}:${s}`) ? SURE(money(m)) : esc(animalName(s))}${hungry(s)}</span><span class="pr n">$${m}M</span></button>` }).join('')}` +
    `<div class="r">${to ? `<button data-a="placeSign" data-id="${g.id}" data-up="${signHangs(g) ? '' : '1'}">${esc(signHangs(g) ? PLACE.signDown : PLACE.signUp)}</button>` : ''}<button data-a="pullDown" data-id="${g.id}">Take the pen down${back ? ` +${money(back)}` : ''}</button></div>`
}
