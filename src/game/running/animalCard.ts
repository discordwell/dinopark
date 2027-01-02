/**
 * A clicked pen's card in the running zoo (R270): the animal first. A window onto it living in its pen, its name to type
 * over, what it is about just now, who came to see it and what one of them says, its coats; then what the pen lacks and
 * what can be done about it. It draws what runView.ts reads and decides nothing.
 *
 * The window is a hole in the card: the plan is drawn once more under it, close to the animal (FbScreen.closeUp).
 */
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { PEN_LOOKS } from '../../assets/looks/brochure/pen-look.ts'
import { GARDEN_INKS } from '../../assets/looks/brochure/garden/seam.ts'
import { dressOf, stonesOfCode } from '../../assets/looks/brochure/corner/seam.ts'
import { WALK_CHOICES, WALK_PIECES, type WalkPiece } from '../../core/data/corners.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { coatParts } from '../../core/data/coatMix.ts'
import { FB_PLAYERS } from '../../core/data/frontBack.ts'
import { BUTTON, MEND_NOW, animalName } from '../../core/view/fbWords.ts'
import { whyStars, whyHeld, whyHungry, type Pressed, type Reason, type Way } from '../../core/view/penReason.ts'
import type { Cure } from '../../core/view/fedSays.ts'
import type { AnimalView } from '../../core/view/runView.ts'
import type { Action } from '../../core/frontback/actions.ts'
import { atItsRail } from '../../core/frontback/furnish.ts'
import type { FbPark, PenLook, WalkLook } from '../../core/frontback/park.ts'
import { PEN_WORDS } from '../../core/view/gardenWords.ts'
import { CARD_WORDS, ROUND_SAYS } from '../../core/view/runWords.ts'
import { notYet } from '../builder/leastKept.ts'
import { MOVE } from '../../core/data/frontBack.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CARERS } from '../../core/view/carerWords.ts'
import { keeperFace } from '../../assets/looks/brochure/ui/detail.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { askMark } from '../bar/ask.ts'
import { bringsHtml, comesHtml } from '../bar/brings.ts'
import { starsHtml } from '../bar/stars.ts'
import { windowPlace } from '../bar/window.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { MOST } from '../../core/view/noWords.ts'
import { createPanel, esc, marksWhole, money } from '../builder/panels.ts'
import { createTwice } from './twice.ts'
import { wayHtml, wayOf } from './wayOut.ts'
import { isPressed } from '../builder/press.ts'
import { picture } from './overheads.ts'

export const CARD_CSS = `
/* Over a tray that stays open behind it with what he holds, as the Threat window it is opened from (threatCard.ts): "Move" and "Sell" lay under it (2026-12-31). */
.run-animal.run-animal{z-index:6}
.run-animal{isolation:isolate;background:none!important}
.run-animal .run-count.good{color:var(--good)}.run-animal .run-count.bad{color:var(--bad)}
.run-animal .live{flex:none;position:relative;height:118px;cursor:zoom-in;box-shadow:0 0 0 900px var(--stock);z-index:-1}
.run-animal .glass{position:absolute;left:0;right:0;height:118px;cursor:zoom-in;background:none;border:0;border-radius:0;padding:0}
.run-animal .glass:hover{box-shadow:inset 0 0 0 3px var(--b-act-on)}
.run-animal .glass i{position:absolute;left:8px;bottom:7px;font:600 var(--b-small)/1.3 var(--b-type);color:var(--b-tip-ink);background:var(--b-tip);border-radius:var(--b-round-key);padding:2px 8px}
.run-animal .glass .b-stars{position:absolute;right:6px;bottom:6px}
.run-animal.near{background:var(--stock)!important}
.run-animal.near .live,.run-animal.near .glass{display:none}
.run-animal .leaves{flex:none;position:relative;display:grid;grid-template-columns:1fr 1fr;background:var(--b-sunk);box-shadow:inset 0 -1px 0 var(--b-rule)}
.run-animal .leaves button{height:29px;padding:0;border:0;border-radius:0;background:none;color:var(--b-dim);font:600 var(--b-size)/1 var(--b-type);cursor:pointer}
.run-animal .leaves button:hover{color:var(--b-ink)}
.run-animal .leaves button.on{background:var(--stock);color:var(--b-ink);box-shadow:inset 0 3px 0 var(--b-act-on)}
.run-animal .paper{position:relative;flex:0 1 auto;min-height:0;box-sizing:border-box;overflow-y:auto;scrollbar-width:thin;padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px}
.run-animal .paper>*{flex-shrink:0}
/* A row of its own under the paper, and over none of its buttons. */
.run-animal .onward{flex:none;height:20px;padding:0;display:grid;place-items:center;border:0;border-top:1px solid var(--b-rule);border-radius:0 0 var(--b-round) var(--b-round);background:var(--stock);box-shadow:none;color:var(--b-ink);cursor:pointer}.run-animal .onward[hidden]{display:none}.run-animal .onward.end svg{visibility:hidden}.run-animal .onward svg{width:16px;height:9px}
.run-animal .does{font-weight:700}
.run-animal .row{display:flex;align-items:center;gap:8px}
.run-animal .paper>.b-stars{align-self:flex-start}
.run-animal .run-out{padding:4px 0;color:var(--b-dim)}.run-animal .run-out.mayGo{color:var(--b-low);font-weight:600;display:grid;gap:5px;justify-items:start}.run-animal .run-out.mayGo small{display:inline;margin-left:5px;opacity:.85}
.run-animal .eater{display:flex;justify-content:space-between;align-items:center;margin:-8px -10px 2px;padding:5px 10px;background:var(--b-alarm);color:var(--b-alarm-ink);font-weight:600}
.run-animal .eater b{font-weight:700;font-size:var(--b-large)}
/* The buttons under it stand still while its lines change, and where they stood on the last animal's card: room for two lines, whether it is fed and who comes, and what holds it back. */
.run-animal .run-word{color:var(--b-dim);margin-bottom:-3px}.run-animal .run-fed{display:grid;grid-template-columns:24px 1fr auto;align-items:center;gap:2px 7px;min-height:42px;align-content:start}.run-animal .run-fed svg{display:block;width:20px;height:20px}
.run-animal .run-fed b{font-weight:700}.run-animal .run-fed em{font:inherit;font-weight:600;color:var(--b-low);margin-left:6px;white-space:nowrap;text-decoration:underline dotted;text-underline-offset:3px}.run-animal .run-fed .no{font-weight:600;color:var(--b-low)}.run-animal .run-fed .no.waits{color:inherit}.run-animal .run-fed>i:first-child{align-self:start}.run-animal .run-fed .no+.brings,.run-animal .run-fed b+.brings{align-self:start;font-weight:600}.run-animal .run-fed .brings svg{width:100%;height:100%}.run-animal .run-fed p,.run-animal .run-fed .run-hides{grid-column:2/4;margin:0}.run-animal .run-fed .run-hides,.run-animal .run-fed button.no{text-align:left}.run-animal .run-fed p.mere{color:var(--b-dim)}
/* As high as the button it may be in a moment. */
.run-animal .run-fed p.soon{box-sizing:border-box;min-height:30px;padding:4px 10px;font:600 var(--b-size)/1.2 var(--b-type)}.run-animal .run-fed i.off{filter:grayscale(1);opacity:.55}
.run-animal .run-by{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.run-animal .run-by i{font-style:normal;color:var(--b-dim);flex:1 1 100%}
.run-animal .run-by button{display:flex;align-items:center;gap:7px}
.run-animal .run-by svg{display:block;width:26px;height:26px;flex:none}
.run-animal .run-by.six{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.run-animal .run-by.six i{grid-column:1/-1}
.run-animal .run-by.six button{flex-direction:column;gap:1px;padding:4px 2px 3px;min-width:0}
.run-animal .run-by p{margin:1px 0 0;flex:1 1 100%}
.run-animal .quote{min-height:20px;color:var(--b-dim)}
.run-animal .coats{gap:5px}
.run-animal button.coat{width:24px;height:24px;min-width:0;padding:0;border-radius:50%;border:2px solid var(--ink);box-shadow:none;cursor:pointer}
.run-animal button.coat.own{font:700 16px/18px var(--b-type);background:var(--stock)}
.run-animal button.coat.on{outline:3px solid var(--gold);outline-offset:1px;opacity:1}
.run-animal .look{gap:5px;margin:1px 0}
.run-animal .look i{width:64px;font-style:normal;color:var(--b-dim)}
.run-animal .look button.ink{width:23px;height:23px;min-height:0;padding:0;border-radius:var(--b-round-key);border:2px solid var(--ink);opacity:1}
.run-animal .look button.ink.on{outline:3px solid var(--gold);outline-offset:1px}
.run-animal .pieces{gap:4px}
.run-animal .pieces .piece{flex:1;min-width:0;min-height:0;padding:3px 2px 2px;font-size:var(--b-small);display:grid;justify-items:center;gap:2px}
.run-animal .pieces .piece.on{box-shadow:inset 0 0 0 2px var(--gold)}
.run-animal .pieces .piece i{width:22px;height:13px;border:1.5px solid var(--ink);border-radius:var(--b-round-key)}
.run-animal .by{gap:4px}.run-animal .by button.pens{border-radius:50%;margin-right:4px}
.run-animal .do .gone{min-height:30px}
.run-animal .do small{display:block;font-weight:500;font-size:var(--b-small)}.run-animal .do small.warn{color:var(--bad);opacity:1;font-weight:600}.run-animal .do small.good{color:var(--good);opacity:1}
.run-animal button.wanted{box-shadow:inset 0 0 0 3px var(--gold)}
`

export interface AnimalCardHandlers {
  rename(pen: number, name: string): void
  paint(pen: number, coat: string): void
  move(pen: number): void
  /** On the island: one set down since the clock last moved, turned where it stands or taken back whole (R359). */
  turnSet?(pen: number): void
  takeBack?(pen: number): void
  sell(pen: number): void
  mend(pen: number): void
  tower(pen: number): void
  fence(pen: number): void
  /** The walk all the way round it, with the tunnel that needs. */
  round(pen: number): void
  /** Shade, post, rack and pool set at its rail in one act (R376). */
  furnish(pen: number): void
  /** What of it a party that is to come would miss there. */
  visit?(pen: number): void
  /** On the island: the electric fence taken down again, for what it cost; and the animal into a crate, to stand in another area. */
  unfence?(pen: number): void
  crate?(pen: number): void
  /** And one that runs on a range fetched home, into the hand (R425). */
  home?(pen: number): void
  /** What would hide the works from its guests, laid between, all of it. */
  hides(pen: number): void
  /** What its line says would feed it goes into the hand, for this animal (three of five pressed the sentence that told them to build a yard, 2026-12-29). */
  feeds(pen: number, by: Cure): void
  /** The tunnels that take the staff areas out of its guests' sight, to these pens and houses. */
  digs(to: readonly number[]): void
  /** Larger planes are what helps it, or more hotel rooms: to where they are sold (areas/losesSays.ts). */
  planes?(): void
  rooms?(): void
  /** A security station into the hand, for this one: guards are there sooner. */
  station?(pen: number): void
  /** The zoo closed for the storm that is told. */
  closes?(): void
  /** A gondola's station into the hand, over the ground where it fits by this pen: too many turn back from the walk. */
  gondola?(pen: number): void
  /** Shows the staff areas its guests see: nothing put between, dug or moved takes them out of sight, but what they are of can be moved (2026-12-31: "Staff areas in view." stood there with nothing to press). */
  sees?(pen: number): void
  /** Another of the six looks after it from now on (R410), by his place in ROSTER. */
  carer?(pen: number, who: number): void
  /** R301: the pen's own look: one of its four choices changed. */
  dress(pen: number, look: PenLook): void
  /** Its pen's look was laid open, the card lying there on the page: the pen is brought out from under it. */
  dressing(pen: number, card: Rect): void
  /** The window clicked: the view goes in to the animal and stays with it, or back out. */
  closer(): void
  close(): void
}

/** The look to draw a pen in (R350), its rail furnished (R376), or the walk all round it with the tunnel that needs. */
export type Tries = { readonly pen: number } & ({ readonly does: 'dress'; readonly look: PenLook } | { readonly does: 'furnish' | 'round' })
/** The squares of walk that would lie round it are lit as well: among the walks that are there they were not seen to come. */
export const LAID = { colour: '#fff3a8', opacity: 0.8 } as const
export const triedAct = (park: FbPark, t: Tries): Action | null => (t.does === 'dress' ? { type: 'dress', id: t.pen, look: t.look } : t.does === 'round' ? { type: 'round', id: t.pen } : atItsRail(park, t.pen))
export interface AnimalCard {
  readonly el: HTMLElement
  /** The pen's own look laid open as the next card comes. */
  dressing(): void
  /** He comes from a row that speaks of this button: it is ringed on the card that opens. */
  means(what: 'round'): void
  /** Somebody else takes the page: as this one's card comes next it is on the leaf and at the line it is at now. */
  keeps(): void
  /** Its pen's look lies open. */
  isDressing(): boolean
  /** What a button that is pointed at would do, seen before the click; null: as it is. */
  tries(): Tries | null
  /** `of`: its pen's box on the page; `near`: the view itself is close to the animal; `born`: on the island, what it was born with and the way to its mates (areas/breedUi.ts). */
  frame(view: AnimalView | null, of: Rect | null, near: boolean, naming: boolean, seconds: number, born?: { readonly shows: string; readonly mates: string; /** Its mate, as a button that leads there: near the top, where a heart is looked for (2026-12-29). */ readonly mate: string; /** Whoever pays more for it than its sale here, as a button that sells it to him: over "Sell", where one looked who sells. */ readonly buyer: string }): void
  /** The window's place on the page while it shows, or null. */
  window(): DOMRect | null
  dispose(): void
}

const PLAIN: PenLook = { fence: 0, ground: 0, plants: 0, sign: 0 }
/** Each choice's swatches, two inks each: the pen as it comes first. */
const two = (a: string, b: string): string => `linear-gradient(135deg,${a} 50%,${b} 50%)`
export const PEN_SWATCHES: readonly (readonly [Exclude<keyof PenLook, 'walk'>, readonly string[]])[] = [
  ['fence', PEN_LOOKS.fence.map((l) => (l ? two(l.post, l.band) : two('#fff5d5', '#136372')))],
  ['ground', PEN_LOOKS.ground.map((l) => (l ? two(l.floor, l.bed) : two('#fff5d5', '#b2d839')))],
  ['plants', PEN_LOOKS.plants.map((l) => (l ? two(l.leaves[1], l.flower) : two('#fff5d5', '#458859')))],
  ['sign', PEN_LOOKS.sign.map((l) => (l ? two(l.field, l.line) : two('#136372', '#ffb928')))],
]

/** R350, a piece of the walk by hand: first as the pen has it, then as walks come, then the colours or the grounds there are. */
function walkSwatches(piece: WalkPiece, species: SpeciesId, look: PenLook): readonly { readonly n: number | null; readonly ink: string }[] {
  const { fence, ground, plants, sign } = look, own = dressOf({ species, fence, ground, plants, sign, ink: 0 })
  const stone = (n: number): string => { const s = stonesOfCode(n); return two(s.inks[0], s.edge[0]) }
  const pens = piece === 'paving' ? two((PEN_LOOKS.ground[ground] ?? own.soil).floor, own.soil.bed) : piece === 'lamps' ? two(own.light ?? '#fff0b8', own.frame) : two(...own.cloth)
  const comes = piece === 'paving' ? stone(0) : piece === 'lamps' ? two('#fff0b8', '#136372') : two('#ed4034', '#fff5d5')
  return [{ n: null, ink: pens }, { n: 0, ink: comes }, ...Array.from({ length: WALK_CHOICES[piece] }, (_, i) => ({ n: i + 1, ink: piece === 'paving' ? stone(i + 1) : GARDEN_INKS[i]! }))]
}

/** What stands on a line, with room for the longest it may say in a moment (AnimalView `room`). */
const roomHtml = (html: string, room: string | undefined): string => (room ? `<span class="b-room" data-room="${esc(room)}"><span>${html}</span></span>` : html)
/** Behind a line that can be pressed, as in the bar: in red it was taken for an error (a reader of 2026-12-31). */
const GOES = ' &#9656;'
/** A line that does something, as attributes of what it stands on. */
const pressHtml = (p: Pressed | null): string => (p === null ? '' : `data-action="${p.action}" ${Object.entries(p.data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${p.needsM === undefined ? '' : unpaid(p.needsM)}`)

/** What a line or a button that names the way out of a trouble does (penReason.ts), on the card, in the Threat window and wherever else one stands. */
export function takesWay(on: AnimalCardHandlers, pen: number, { action, data }: { readonly action: Pressed['action']; readonly data: { readonly [k: string]: string | undefined } }): void {
  switch (action) {
    case 'hides': return on.hides(pen)
    case 'feeds': return on.feeds(pen, data.cure as Cure)
    case 'digs': return on.digs(data.of!.split(',').map(Number))
    case 'fence': return on.fence(pen)
    case 'move': return on.move(pen)
    case 'crate': return on.crate?.(pen)
    case 'planes': return on.planes?.()
    case 'rooms': return on.rooms?.()
    case 'station': return on.station?.(pen)
    case 'sell': return on.sell(pen)
    case 'tower': return on.tower(pen)
    case 'sees': return on.sees?.(pen)
    case 'visit': return on.visit?.(pen)
    case 'closes': return on.closes?.()
    case 'gondola': return on.gondola?.(pen)
  }
}

const isCoat = (name: string): name is Coat => Object.hasOwn(coatInk, name)

const plainWalk = (look: PenLook): PenLook => { const { walk: _, ...pen } = look; return pen }
/** What costs money, or takes the animal out of its pen: not done by a click where the last one was, which was on something else before the card came (breeds-3: $3M for a fence nobody wanted). */
const COSTS: ReadonlySet<string> = new Set(['mend', 'tower', 'fence', 'round', 'furnish', 'unfence', 'crate', 'move', 'sell', 'walk', 'digs', 'hides', 'helps'])
/** Pixels the pointer has to have gone since the card opened. */
const ARMED = 5
export const isArmed = (action: string, opened: { readonly x: number; readonly y: number } | null, now: { readonly x: number; readonly y: number }): boolean =>
  !COSTS.has(action) || opened === null || Math.hypot(now.x - opened.x, now.y - opened.y) > ARMED


export function createAnimalCard(overlay: HTMLElement, on: AnimalCardHandlers): AnimalCard {
  const style = document.createElement('style')
  style.textContent = CARD_CSS
  overlay.append(style)
  /** Where the pointer is on the page, and where it was as this pen's card opened, until it has gone somewhere. */
  const pointer = { x: -1, y: -1 }
  let from: { x: number; y: number } | null = null
  const onPointer = (e: PointerEvent): void => { pointer.x = e.clientX; pointer.y = e.clientY; if (from && isArmed('sell', from, pointer)) from = null }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onPointer, { capture: true })
  /** What was pressed once and wants a second press: selling a named animal is not one slip away (stranger L, N). */
  const twice = createTwice()
  let pen: number | null = null
  let named = false
  /** The pen's own look is laid open on the card, and what it wears. */
  let opened = false
  /** The next card opens at its pen's look; and this one is another's than the last. */
  let dresses = false, tops = false
  /** The button that is ringed on this card, and on the next. */
  let meant: 'round' | null = null, ringed: 'round' | null = null
  let left: { readonly pen: number; readonly opened: boolean; readonly top: number } | null = null
  let look: PenLook = PLAIN
  /** The piece of the walk whose colours are laid open, and whether the walk can be had now. */
  let piece: WalkPiece = 'roof', walks = false
  /** Its pen was brought out from under it since its look was laid open. */
  let brought = false
  /** The mend, the tower and the rail's things offered since this pen's card opened, and which of them was pressed: a button once shown keeps its place, or the next click falls on another. */
  const offered = new Map<'mend' | 'tower' | 'furnish', string>(), pressed = new Set<string>()
  /** It could be turned or taken back since this card opened: their row stays, empty, or "Sell" would stand where "Take it back" was as the clock goes on (D68). */
  let hadSet = false
  /** The six stand there to choose from (R410). */
  let shares = false
  /** What it has said of its escapes since this card opened: a line that goes keeps its place, or the button under the pointer would be another (he buys the fence, and "May escape" is no more). */
  let said: Pick<AnimalView, 'mayGo' | 'wasOut' | 'visit'> = {}
  /** The room its lines were given as this card opened, while what they say was still worked out: it stays till the card closes, whatever came of it. */
  let rooms: { held?: string; goes?: NonNullable<NonNullable<AnimalView['mayGo']>[number]['room']> } = {}
  const outs = (v: Pick<AnimalView, 'mayGo' | 'wasOut' | 'visit'>): string => {
    said = { ...said, ...(v.visit ? { visit: v.visit } : {}), ...(v.mayGo ? { mayGo: v.mayGo } : {}), ...(v.wasOut ? { wasOut: v.wasOut } : {}) }
    const hid = (is: unknown): string => (is ? '' : ' style="visibility:hidden"'), { mayGo, wasOut, visit } = said
    // What it may do and why, with the button that ends it right under it: "May escape any time now: hungry." had stood there with nothing to press (2026-12-31).
    rooms.goes ??= mayGo?.[0]?.room
    // That no road leads there comes into the room that was kept for the seconds.
    const { goes: room } = rooms, [first, road] = mayGo ?? [], rows: NonNullable<AnimalView['mayGo']> = room && first && road ? [{ ...first, text: `${first.text} ${road.text}`, way: first.way ?? road.way }, ...(first.way && road.way ? [{ text: '', way: road.way }] : [])] : mayGo ?? []
    const button = (way: Way | null, kept: Way | null): string => ((w) => (w ? `<button data-action="helps" ${way ? '' : 'style="visibility:hidden" disabled '}${wayHtml(w)}</button>` : ''))(way ?? kept)
    const goes = !mayGo ? '' : rows.map(({ text, way, then }, i) => `<div class="run-out mayGo"${hid(v.mayGo)}><span>${roomHtml(esc(text), i ? undefined : room?.text)}</span>${button(way, i ? null : room?.way ?? null)}${then ? button(then, null) : ''}</div>`).join('')
    const wants = visit ? `<div class="run-out mayGo"${hid(v.visit)}><span>${esc(visit.text)}</span>${button(visit.way, null)}</div>` : ''
    return `${goes}${wants}${wasOut ? `<div class="run-out wasOut"${hid(v.wasOut)}>${esc(wasOut)}</div>` : ''}`
  }
  const panel = createPanel(overlay, 'run-animal', (action, data) => {
    if (pen === null || !isArmed(action, from, pointer)) return
    if (!twice.pressed(action, action === 'sell' || action === 'unfence', action === 'sell' ? paper.querySelector('[data-action="sell"]')?.getBoundingClientRect() : undefined)) return
    pressed.add(action)
    if (action === 'x') on.close()
    else if (action === 'closer') on.closer()
    else if (action === 'paint' && data.coat !== undefined) on.paint(pen, data.coat)
    else if (action === 'move') on.move(pen)
    else if (action === 'turnSet') on.turnSet?.(pen)
    else if (action === 'takeBack') on.takeBack?.(pen)
    else if (action === 'mend') on.mend(pen)
    else if (action === 'tower') on.tower(pen)
    else if (action === 'fence') on.fence(pen)
    else if (action === 'round') on.round(pen)
    else if (action === 'furnish') on.furnish(pen)
    else if (action === 'unfence') on.unfence?.(pen)
    else if (action === 'crate') on.crate?.(pen)
    else if (action === 'home') on.home?.(pen)
    else if (action === 'hides' || action === 'feeds' || action === 'digs' || action === 'planes' || action === 'rooms' || action === 'station' || action === 'sees' || action === 'gondola') takesWay(on, pen, { action, data })
    else if (action === 'helps') takesWay(on, pen, wayOf(data))
    else if (action === 'carers') shares = true
    else if (action === 'carer') { shares = false; on.carer?.(pen, Number(data.who)) }
    else if (action === 'leaf') opened = data.of === 'pen'
    else if (action === 'dress') on.dress(pen, { ...look, [data.of as keyof PenLook]: Number(data.i) })
    else if (action === 'walk') on.dress(pen, look.walk ? plainWalk(look) : { ...look, walk: { day: 0 } })
    else if (action === 'piece') piece = data.of as WalkPiece
    else if (action === 'byHand' && look.walk) {
      const { [piece]: _, ...others } = look.walk
      on.dress(pen, { ...look, walk: { ...others, ...(data.n === '' ? {} : { [piece]: Number(data.n) }) } as WalkLook })
    } else if (action === 'sell') on.sell(pen)
  })
  const { el } = panel, place = windowPlace(el, '.top', false, 'keepers-and-hunger')
  el.hidden = true
  // The head stands still while the rest changes under it, so a name being typed is never drawn over.
  const top = Object.assign(document.createElement('div'), { className: 'top' })
  const live = Object.assign(document.createElement('div'), { className: 'live' })
  const glass = Object.assign(document.createElement('button'), { className: 'glass', ariaLabel: CARD_WORDS.closer })
  glass.dataset.action = 'closer'
  const leaves = Object.assign(document.createElement('div'), { className: 'leaves' }), paper = Object.assign(document.createElement('div'), { className: 'paper' })
  /** While there is more of it under its edge: that it goes on, and a press goes on. "Move to another zone" lay there, and nothing showed it (player e, 2026-12-30). */
  const onward = Object.assign(document.createElement('button'), { className: 'onward', ariaLabel: 'Further', innerHTML: '<svg viewBox="0 0 14 8" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M2 1.5 7 6.5 12 1.5"/></svg>' })
  onward.type = 'button'
  onward.addEventListener('click', () => paper.scrollBy({ top: paper.clientHeight * 0.8, behavior: 'smooth' }))
  el.append(top, live, glass, leaves, paper, onward)
  marksWhole(el)
  el.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement && pen !== null) on.rename(pen, e.target.value)
  })
  el.addEventListener('keydown', (e) => {
    if (!(e.target instanceof HTMLInputElement) || (e.key !== 'Enter' && e.key !== 'Escape')) return
    if (e.key === 'Escape') e.target.value = e.target.defaultValue
    e.target.blur()
    if (e.key === 'Escape') on.close()
  })

  const set = (of: HTMLElement, html: string): void => {
    if (of.dataset.html === html || isPressed(of)) return
    of.dataset.html = html
    of.innerHTML = html
  }

  /** The walk to the pen in its look, and under it, once it has it, its pieces to choose by hand, one at a time. */
  const walkRows = (v: AnimalView): string => {
    walks = v.walk?.affordable === true
    if (!v.walk) return ''
    const has = look.walk, price = v.walk.priceM
    const button = `<button class="wide walk${has ? ' on' : ''}" data-action="walk" ${v.walk.affordable ? '' : unpaid(price)}>${esc(PEN_WORDS.walk)} ${has ? '&#10003;' : money(price)}${has ? `<small>${esc(PEN_WORDS.walkBack)} +${money(-price)}</small>` : ''}</button>`
    if (!has) return button
    const tiles = WALK_PIECES.map((p) => { const all = walkSwatches(p, v.species, look), now = all.find((s) => s.n === (has[p] ?? null)) ?? all[0]!; return `<button class="piece${piece === p ? ' on' : ''}" data-action="piece" data-of="${p}"><i style="background:${now.ink}"></i>${esc(PEN_WORDS[p])}</button>` }).join('')
    const open = piece, row = `<div class="row wide look by">${walkSwatches(open, v.species, look).map((s, i) => { const on_ = s.n === (has[open] ?? null); return `<button class="ink${on_ ? ' on' : ''}${i === 0 ? ' pens' : ''}" data-action="byHand" data-n="${s.n ?? ''}" style="background:${s.ink}" title="${esc(i === 0 ? PEN_WORDS.asPen : i === 1 ? PEN_WORDS.asCome : '')}" aria-label="${esc(PEN_WORDS[open])} ${esc(i === 0 ? PEN_WORDS.asPen : i === 1 ? PEN_WORDS.asCome : String(i - 1))}" ${on_ ? 'disabled' : ''}></button>` }).join('')}</div>`
    return `${button}<div class="row wide pieces">${tiles}</div>${row}`
  }

  return {
    el,
    dressing() { dresses = true },
    means(what) { meant = what; if (!el.hidden) pen = null },
    keeps() { left = pen === null || el.hidden ? null : { pen, opened, top: paper.scrollTop } },
    isDressing: () => pen !== null && opened && !el.hidden,
    tries: () => (pen === null || el.hidden ? null : opened && walks && !look.walk && paper.querySelector('[data-action="walk"]:hover') ? { pen, does: 'dress', look: { ...look, walk: { day: 0 } } } : (['furnish', 'round'] as const).flatMap((does) => (paper.querySelector(`[data-action="${does}"]:not([data-needs]):hover`) ? [{ pen: pen!, does }] : []))[0] ?? null),
    window: () => (el.hidden || el.classList.contains('near') ? null : live.getBoundingClientRect()),
    frame(v, of, near, naming, seconds, born) {
      el.hidden = v === null
      if (!v) { pen = null; twice.letGo(); named = false; place.shut(); return }
      const input = top.querySelector('input')
      if (pen !== v.pen) {
        pen = v.pen
        from = { ...pointer }
        twice.letGo()
        shares = false
        said = {}
        rooms = {}
        hadSet = false
        named = false
        // Each opens at the animal itself: at its pen's colours, as the last one was left, the fence was not to be found (day-3: "how to buy it took a minute").
        opened = left?.pen === pen && left.opened
        piece = 'roof'
        brought = false
        ringed = meant
        meant = null
        offered.clear()
        pressed.clear()
        top.dataset.html = ''
        // At its top: it stood where the last one's had been scrolled to, and what was wrong lay above (e 59 of the fourth jobs, 2026-12-30).
        tops = true
      }
      if (dresses) { opened = true; dresses = false }
      if (!input || document.activeElement !== input) set(top, `${glyph({ tool: 'pen', species: v.species }) ?? ''}<input maxlength="8" value="${esc(v.name)}" aria-label="Name" spellcheck="false"><button class="ghost" data-action="x" aria-label="Close">&#10005;</button>`)
      if (naming && !named) {
        // One click on the sign's name and the keys type over it (R111).
        named = true
        const field = top.querySelector('input')
        field?.focus()
        field?.select()
      }
      el.classList.toggle('near', near)
      const hungry = whyHungry(v), lacks = whyHeld({ ...v, held: v.lacks ?? v.held }), why = whyStars(v)
      // At the stars as well, where one looks why there are not three; pressed there it does what the line does.
      const stars = v.broken || v.loose ? '' : starsHtml(v.stars, why && v.stars < 3 ? `data-tip="${esc(why.text)}" ${pressHtml(why.press)}` : '')
      // That it is restless, with why and what helps on the pointer, stands behind its food and before its mate (the coordinator, 2026-12-29), in the same line: it comes and goes, and nothing under it moves for that.
      const about = v.doesWhy ? '' : v.does, restless = v.doesWhy ? ` <em data-tip="${esc(v.doesWhy)}">${esc(v.does)}</em>` : ''
      set(glass, `${about ? `<i>${esc(about)}</i>` : ''}${stars}`)
      // Whether it is fed stands first on every card, always; who comes for it beside that; and under it the one thing that keeps more away, with its sign.
      const wait = v.fed?.waits ? ' waits' : ''
      if ((v.held.room?.length ?? 0) > (rooms.held?.length ?? 0)) rooms.held = v.held.room
      // Only the line of its first leaf: the other has what the pen itself lacks.
      const row = (holds: Reason | null, room = holds === lacks && v.lacks ? undefined : rooms.held): string => `<div class="run-fed">${v.fed ? `<i class="${v.fed.is ? '' : 'off'}">${picture('bowl')}</i>${v.fed.is ? `<b>${esc(v.fed.text)}${restless}</b>` : hungry?.press ? `<button class="no${wait}" ${pressHtml(hungry.press)}>${esc(v.fed.text)}${GOES}${restless}</button>` : `<span class="no${wait}">${esc(v.fed.text)}${restless}</span>`}` : `<i></i><span>${esc(v.where ?? '')}</span>`}${v.guests === null ? '' : comesHtml(v.guests)}${holds ? `<i>${picture((holds === lacks ? v.lacks ?? v.held : v.held).icon)}</i>${holds.press ? `<button class="run-hides" ${pressHtml(holds.press)}>${roomHtml(`${esc(holds.text)}${GOES}`, room && `${room} ▸`)}</button>` : `<p${(holds === lacks ? v.lacks ?? v.held : v.held).note ? ` class="mere${room ? ' soon' : ''}"` : room ? ' class="soon"' : ''}>${roomHtml(esc(holds.text), room && `${room} ▸`)}</p>`}` : room ? `<i></i><p class="soon">${roomHtml('', `${room} ▸`)}</p>` : ''}</div>`
      const worn = coatParts(v.coat).body
      const coats = `<div class="run-word">${esc(CARD_WORDS.colour)}</div><div class="row coats">${FB_PLAYERS.coats.filter(isCoat).map((c) => `<button class="coat${worn === c ? ' on' : ''}" data-action="paint" data-coat="${c}" style="background:${coatInk[c]}" aria-label="${c}" ${worn === c ? 'disabled' : ''}></button>`).join('')}${v.painted ? `<button class="coat own" data-action="paint" data-coat="" title="${esc(CARD_WORDS.unpaint)}" aria-label="${esc(CARD_WORDS.unpaint)}">&#8634;</button>` : ''}</div>`
      look = v.look ?? PLAIN
      const leaf = (of: string, text: string, on: boolean): string => `<button data-action="leaf" data-of="${of}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(text)}</button>`
      if (v.loose) opened = false
      leaves.style.display = v.loose ? 'none' : ''
      set(leaves, leaf('animal', CARD_WORDS.itself, !opened) + leaf('pen', PEN_WORDS.open, opened))
      const pens = !opened ? '' : PEN_SWATCHES.map(([of, inks]) => `<div class="row wide look"><i>${esc(PEN_WORDS[of])}</i>${inks.map((c, i) => `<button class="ink${look[of] === i ? ' on' : ''}" data-action="dress" data-of="${of}" data-i="${i}" style="background:${c}" aria-label="${esc(PEN_WORDS[of])} ${i + 1}" ${look[of] === i ? 'disabled' : ''}></button>`).join('')}</div>`).join('') + walkRows(v)
      // The same for every animal, so that each button is where it was on the last one's card.
      const wide = 'wide', tip = (t: string): string => `data-tip="${esc(t)}"`, price = (t: string): string => `<span class="pr">${t}</span>`
      const leastSays = (m: number | null): string => (m === null ? notYet(CARD_WORDS.from(money(MOVE.priceM))) : CARD_WORDS.from(money(m)))
      if (v.mend) offered.set('mend', MEND_NOW)
      hadSet ||= v.justSet !== undefined
      if (v.tower.offer) offered.set('tower', v.tower.offer.label)
      if (v.furnish) offered.set('furnish', CARD_WORDS.furnish)
      const spent = (what: 'mend' | 'tower' | 'furnish'): string => (offered.has(what) ? `<button class="wide" disabled>${esc(offered.get(what)!)}${pressed.has(what) ? price('&#10003;') : ''}</button>` : '')
      // What comes and goes stands last: guests speak and stop speaking, and the buttons must not move for it.
      const sells = (about = ''): string => `<button data-action="sell" class="${twice.asks('sell') ? 'sure' : ''}" ${about}>${esc(twice.asks('sell') ? BUTTON.sellSure : BUTTON.sell)}${price(`+${money(v.sellM)}`)}</button>`
      // One that runs in a field is sold from there as from a pen (2026-12-29: its card had "Move" alone, and no word why).
      const mend = v.mend ? `<button class="wide wanted" data-action="mend" ${v.mend.affordable ? '' : unpaid(v.mend.priceM)}>${esc(MEND_NOW)}${price(money(v.mend.priceM))}</button>` : spent('mend')
      const fence = v.fenceLater ? `<button class="${wide}" disabled><span>${esc(CARD_WORDS.fence)}<small>${esc(v.fenceLater)}</small></span></button>` : v.fence ? `<button class="${wide}" data-action="fence" ${v.fence.enough ? '' : tip(CARD_WORDS.fenceDoes)} ${v.fence.affordable ? '' : unpaid(v.fence.priceM)}><span>${esc(CARD_WORDS.fence)}${v.fence.enough ? `<small>${esc(CARD_WORDS.wireDoes(animalName(v.species).toLowerCase()))}</small>` : v.fence.safety ? `<small class="${v.fence.safety.good ? 'good' : 'warn'}">${esc(v.fence.safety.text)}</small>` : ''}</span>${price(money(v.fence.priceM))}</button>`
          // Bought, it keeps its place: the row went, the card jumped, and the next click fell through to the ground (play-run-2).
          : v.fenced && v.unfenceM !== undefined ? `<button class="${wide}${twice.asks('unfence') ? ' sure' : ''}" data-action="unfence" ${tip(CARD_WORDS.fenceDoes)}>${twice.asks('unfence') ? `${esc(CARD_WORDS.unfence)}${v.unfenceM > 0 ? price(`+${money(v.unfenceM)}`) : ''}` : `${esc(CARD_WORDS.fence)}${price('&#10003;')}`}</button>`
: v.fenced ? `<button class="${wide}" disabled ${tip(CARD_WORDS.fenceDoes)}>${esc(CARD_WORDS.fence)}${price('&#10003;')}</button>` : ''
      const round = v.round ? `<button class="${wide}${ringed === 'round' ? ' wanted' : ''}" data-action="round" ${v.round.affordable ? '' : unpaid(v.round.priceM)}><span>${esc(ROUND_SAYS(v.round.sides))}${v.round.guests > 0 ? bringsHtml(v.round.guests) : ''}${v.round.takes.map((t) => `<small class="warn">${esc(t)}</small>`).join('')}</span>${price(money(v.round.priceM))}</button>`
          : v.allRound ? `<button class="${wide}" disabled>${esc(ROUND_SAYS(v.allRound))}${price('&#10003;')}</button>` : ''
      const furnish = v.furnish ? `<button class="${wide}" data-action="furnish" ${tip(CARD_WORDS.furnishDoes(v.furnish.what))} ${v.furnish.affordable ? '' : unpaid(v.furnish.priceM)}><span>${esc(CARD_WORDS.furnish)}${v.furnish.guests > 0 ? bringsHtml(v.furnish.guests) : ''}</span>${v.furnish.priceM > 0 ? price(money(v.furnish.priceM)) : ''}</button>` : spent('furnish')
      const tower = !offered.has('tower') ? '' : `<div class="b-with">${v.tower.offer ? `<button class="wide${v.towerWanted ? ' wanted' : ''}" data-action="tower" ${v.tower.offer.affordable ? '' : unpaid(v.tower.offer.priceM)}><span>${esc(v.tower.offer.label)}${bringsHtml(v.towerBrings)}</span>${price(money(v.tower.offer.priceM))}</button>` : spent('tower')}${askMark('viewing-towers')}</div>`
      // Whoever wanted to move one found it below the card's edge, after two others had looked for it on the tab "Pen", which had colours alone (player e, 2026-12-30): what one does with it stands before what one paints, on both leaves.
      const goes = [round, v.crateM === undefined ? '' : `<button class="${wide}" data-action="crate" ${v.unfenceM ? tip(CARD_WORDS.withFence) : ''}>${esc(CARD_WORDS.crate)}${price(leastSays(v.crateM))}</button>`, v.justSet ? '' : born?.buyer ?? '', ...(v.justSet ? [`<button data-action="turnSet" ${v.justSet.turns ? '' : cannot(MOST.turn)}>${esc(v.justSet.turn)}</button>`, `<button data-action="takeBack" ${v.justSet.why ? tip(v.justSet.why) : ''}>${esc(v.justSet.back)}</button>`] : [...(hadSet ? ['<span class="gone"></span>', '<span class="gone"></span>'] : []), `<button data-action="move">${esc(v.crateM === undefined ? BUTTON.moveSure : CARD_WORDS.here)}${price(leastSays(v.moveM))}</button>`]), v.justSet ? '' : sells(v.unfenceM ? tip(CARD_WORDS.withFence) : '')].join('')
      const does = v.loose ? `<button data-action="home" ${tip(CARD_WORDS.homeDoes)}>${esc(CARD_WORDS.home)}</button>${born?.buyer ?? ''}${sells()}` : [mend, goes, fence, furnish, tower].join('')
      // Which of the six looks after it, his name pressed, the six to choose from.
      const by = !v.carer ? '' : shares ? `<div class="run-by six"><i>${esc(CARERS.by)}</i>${v.carer.of.map((i) => `<button class="${i === v.carer!.who ? 'on' : ''}" data-action="carer" data-who="${i}">${keeperFace[ROSTER[i]!]!}${esc(ROSTER[i]!)}</button>`).join('')}</div>`
        : `<div class="run-by">${v.carer.who === null ? `<button class="none" data-action="carers">${esc(CARERS.nobody)}</button>` : `<button data-action="carers">${keeperFace[v.carer.name]!}<span>${esc(CARERS.by)} <b>${esc(v.carer.name)}</b></span></button>`}</div>`
      // While its pen is being dressed the card is about nothing else than that and what it lacks, which four of ten looked for here.
      if (opened) set(paper, `${row(lacks)}<div class="do">${goes}</div><div class="do">${pens}</div>`)
      else set(paper, `${near && about ? `<div class="does">${esc(about)}</div>` : ''}${v.tag ? `<div class="eater"><b>${esc(v.tag.says)}</b>${esc(v.tag.danger)}</div>` : ''}${near ? stars : ''}${row(v.lacks ? whyHeld(v) : lacks)}${outs(v)}${born?.mate ? `<div class="do">${born.mate}</div>` : ''}<div class="do">${does}${born?.mates ?? ''}</div>${coats}${born?.shows ?? ''}${v.tower.sees ? `<div class="run-count">${esc(v.tower.sees)}</div>` : ''}${by}${(v.notes ?? []).map((n) => `<div class="run-count${n.good === null ? '' : n.good ? ' good' : ' bad'}">${esc(n.text)}</div>`).join('')}<div class="quote">${v.quote ? `&ldquo;${esc(v.quote)}&rdquo;` : ''}</div>`)
      if (tops) { paper.scrollTop = left?.pen === pen ? left.top : 0; tops = false; left = null }
      // By the room there is without it, or it would come and go; at the end its row stays, and nothing over it moves.
      onward.hidden = paper.scrollHeight - paper.clientHeight - (onward.hidden ? 0 : onward.offsetHeight) < 8
      onward.classList.toggle('end', paper.scrollHeight - paper.clientHeight - paper.scrollTop < 8)
      // Close to it the animal has the middle of the page: beside that, then.
      place.at(`${v.pen}:${near}`, near ? { left: innerWidth * 0.3, right: innerWidth * 0.7, top: innerHeight * 0.25, bottom: innerHeight * 0.75 } : of, seconds)
      if (!opened || near) brought = false
      else if (!brought) { brought = true; const { left, top: t, right, bottom } = el.getBoundingClientRect(); on.dressing(v.pen, { left, top: t, right, bottom }) }
      glass.style.top = `${live.offsetTop}px`
    },
    dispose() {
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onPointer, { capture: true })
      place.dispose()
      panel.dispose()
      style.remove()
    },
  }
}
