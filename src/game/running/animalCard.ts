/**
 * A clicked pen's card in the running zoo (R270): the animal first. A window onto it living in its pen, its name to type
 * over, what it is about just now, who came to see it and what one of them says, its coats; then what the pen lacks and
 * what can be done about it. It draws what runView.ts reads and decides nothing.
 *
 * The window is a hole in the card: the plan is drawn once more under it, close to the animal (FbScreen.closeUp).
 */
import { px, tall, wide as wideOf, words } from '../front/words.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { PEN_LOOKS } from '../../assets/looks/brochure/pen-look.ts'
import { GARDEN_INKS } from '../../assets/looks/brochure/garden/seam.ts'
import { dressOf, stonesOfCode } from '../../assets/looks/brochure/corner/seam.ts'
import { WALK_CHOICES, WALK_PIECES, type WalkPiece } from '../../core/data/corners.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { coatParts } from '../../core/data/coatMix.ts'
import { FB_PLAYERS } from '../../core/data/frontBack.ts'
import { BUTTON, MENDS_IN, MEND_NOW } from '../../core/view/fbWords.ts'
import type { AnimalView } from '../../core/view/runView.ts'
import type { PenLook, WalkLook } from '../../core/frontback/park.ts'
import { PEN_WORDS } from '../../core/view/gardenWords.ts'
import { CARD_WORDS } from '../../core/view/runWords.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CARERS } from '../../core/view/carerWords.ts'
import { keeperFace } from '../../assets/looks/brochure/ui/detail.ts'
import { clearOf, type Rect } from '../builder/boxPlace.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { MOST } from '../../core/view/noWords.ts'
import { createPanel, esc, marksWhole, money } from '../builder/panels.ts'
import { createTwice } from './twice.ts'
import { isPressed } from '../builder/press.ts'
import { picture } from './overheads.ts'

export const CARD_CSS = `
.run-animal{z-index:3;width:272px;padding:0;overflow:hidden;isolation:isolate;background:none!important}
.run-animal[hidden]{display:none!important}
.run-animal .run-count.good{color:#007b4f}.run-animal .run-count.bad{color:#b3261e}
.run-animal .top{position:relative;display:flex;align-items:center;gap:6px;padding:7px 8px 6px}
.run-animal .top svg.ic,.run-animal .top>svg{width:36px;height:30px;flex:none}
.run-animal input{font:700 16px system-ui,sans-serif;flex:1;min-width:0;padding:3px 6px;border:1.5px solid var(--ink);border-radius:6px;background:#fffaea;color:var(--ink);text-transform:uppercase}
.run-animal .top button{padding:0 8px;height:28px}
.run-animal .live{position:relative;height:150px;cursor:zoom-in;box-shadow:0 0 0 900px #fff5d5;z-index:-1;border-block:2px solid var(--ink)}
.run-animal .glass{position:absolute;left:0;right:0;height:150px;top:44px;cursor:zoom-in;background:none;border:0;border-radius:0;padding:0;box-shadow:inset 0 0 22px #12384944}
.run-animal .glass:hover{box-shadow:inset 0 0 0 3px var(--gold)}
.run-animal .glass i{position:absolute;left:8px;bottom:7px;font:700 13px system-ui,sans-serif;color:#fff8e0;background:#123849d9;border-radius:9px;padding:2px 9px}
.run-animal.near{background:#fff5d5!important}
.run-animal.near .live,.run-animal.near .glass{display:none}
.run-animal .leaves{position:relative;display:grid;grid-template-columns:1fr 1fr;background:#fff5d5;border-bottom:2px solid var(--ink)}
.run-animal .leaves button{min-height:29px;padding:2px 6px;border:0;border-radius:0;box-shadow:none;background:#efe2b8;color:#45616a}
.run-animal .leaves button+button{border-left:2px solid var(--ink)}
.run-animal .leaves button.on{background:none;color:var(--ink);box-shadow:inset 0 3px 0 var(--gold)}
.run-animal .paper{position:relative;box-sizing:border-box;overflow-y:auto;padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px}
.run-animal .paper>*{flex-shrink:0}
.run-animal .does{font-weight:700;font-size:14px}
.run-animal .row{display:flex;align-items:center;gap:8px}
.run-animal .stars{font-size:19px;letter-spacing:2px;color:#507883;line-height:1}
.run-animal .stars b{color:#ffca28;-webkit-text-stroke:1px #123849}
.run-animal .eater{display:flex;justify-content:space-between;align-items:center;margin:0 0 6px;padding:5px 9px;background:#b3261e;color:#fff5d5;font:600 13px/1.2 system-ui,sans-serif}
.run-animal .eater b{font:800 15px/1.2 system-ui,sans-serif}
.run-animal .row .run-count{display:flex;align-items:center}
/* The buttons under it stand still while its lines change, and where they stood on the last animal's card: room for three lines of guests, and three of what holds it back, which is a sentence of twelve words at the most (R442; when they were longer, three cut the first one of a new zoo at top and bottom: day-5, 2026-12-26). */
.run-animal .row .run-count{height:48px;overflow:hidden}.run-animal .run-held{height:50px;overflow:hidden}
.run-animal .run-by{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.run-animal .run-by i{font:600 12px system-ui,sans-serif;color:#45616a;flex:1 1 100%}
.run-animal .run-by button{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;padding:2px 10px 2px 4px}.run-animal .run-by button.on{background:var(--gold)}
.run-animal .run-by svg{display:block;width:34px;height:34px;flex:none}.run-animal .run-by button.none{padding:5px 10px}
.run-animal .run-by.six{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.run-animal .run-by.six i{grid-column:1/-1}
.run-animal .run-by.six button{flex-direction:column;gap:1px;padding:4px 2px 3px;min-width:0}
.run-animal .run-by p{margin:1px 0 0;flex:1 1 100%;font:italic 600 13px/1.3 Georgia,serif;color:#123849}
.run-animal .quote{min-height:34px;font:italic 600 13px/1.3 Georgia,serif;color:#45616a}
.run-animal .coats{gap:5px}
.run-animal button.coat{width:24px;height:24px;min-width:0;padding:0;border-radius:50%;border:2px solid var(--ink);box-shadow:none}
.run-animal button.coat.own{font:700 16px/18px system-ui,sans-serif;background:#fffaea}
.run-animal button.coat.on{outline:3px solid var(--gold);outline-offset:1px;opacity:1}
.run-animal .look{gap:5px;margin:1px 0}
.run-animal .look i{width:52px;font:600 12px system-ui,sans-serif;color:#45616a}
.run-animal .look button.ink{width:23px;height:23px;min-height:0;padding:0;border-radius:6px;border:2px solid var(--ink);opacity:1}
.run-animal .look button.ink.on{outline:3px solid var(--gold);outline-offset:1px}
.run-animal .pieces{gap:4px}
.run-animal .pieces .piece{flex:1;min-width:0;min-height:0;padding:3px 2px 2px;font:600 11px system-ui,sans-serif;display:grid;justify-items:center;gap:2px}
.run-animal .pieces .piece.on{box-shadow:inset 0 0 0 2px var(--gold)}
.run-animal .pieces .piece i{width:22px;height:13px;border:1.5px solid var(--ink);border-radius:4px}
.run-animal .by{gap:4px}.run-animal .by button.pens{border-radius:50%;margin-right:4px}
.run-animal .do{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.run-animal .do button{min-height:30px;line-height:1.15;padding:4px 6px}
.run-animal .do .wide{grid-column:1/3}
.run-animal .do .gone{min-height:30px}
.run-animal .do small{display:block;font-weight:500;font-size:11px;color:#45616a}.run-animal .do small.warn{color:#b3261e;font-weight:700}.run-animal .do small.good{color:#0b6b3a}
.run-animal button.sure{background:var(--gold);border-color:var(--ink)}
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
  /** Shade, post, rack and pool set at its rail in one act (R376). */
  furnish(pen: number): void
  /** On the island: the electric fence taken down again, for what it cost; and the animal into a crate, to stand in another area. */
  unfence?(pen: number): void
  crate?(pen: number): void
  /** And one that runs on a range fetched home, into the hand (R425). */
  home?(pen: number): void
  /** The button in the words of the view's `hatch`. */
  hatch?(pen: number): void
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

export interface AnimalCard {
  readonly el: HTMLElement
  /** The pen's own look laid open as the next card comes. */
  dressing(): void
  /** Its pen's look lies open. */
  isDressing(): boolean
  /** What a button that is pointed at would do, seen before the click: the look to draw a pen in (R350), or with none its rail furnished (R376); null: as it is. */
  tries(): { readonly pen: number; readonly look?: PenLook } | null
  /** `born`: on the island, what it was born with and the way to its mates (areas/breedUi.ts), and the one place it opens in, by the pixel its right side ends at. `at` where the pen's right corner is on the page; `near`: the view itself is close to the animal. `top`: pixels kept clear at the window's top; `clear`: panels it keeps off. */
  frame(view: AnimalView | null, at: { x: number; y: number } | null, near: boolean, top: number, naming: boolean, clear: readonly HTMLElement[], born?: { readonly shows: string; readonly mates: string; readonly right: number }): void
  /** The window's place on the page while it shows, or null. */
  window(): DOMRect | null
  dispose(): void
}

/** Pixels the rows of the walk's pieces take, once a pen has it. */
const WALK_ROWS = 62
/** Pixels at the window's foot where the advisor speaks. */
const ADVISOR = 84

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

const isCoat = (name: string): name is Coat => Object.hasOwn(coatInk, name)

const plainWalk = (look: PenLook): PenLook => { const { walk: _, ...pen } = look; return pen }
/** What costs money, or takes the animal out of its pen: not done by a click where the last one was, which was on something else before the card came (breeds-3: $3M for a fence nobody wanted). */
const COSTS: ReadonlySet<string> = new Set(['mend', 'tower', 'fence', 'furnish', 'unfence', 'crate', 'move', 'sell', 'walk'])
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
  /** The next card opens at its pen's look. */
  let dresses = false
  let look: PenLook = PLAIN
  /** The piece of the walk whose colours are laid open, and whether the walk can be had now. */
  let piece: WalkPiece = 'roof', walks = false
  /** Where the card lies, how large, and for what place of its pen on the page (null: by the window's foot): it grows and shrinks downward from there, never from under the hand. */
  let lies: { readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly at: number | null; readonly near: boolean } | null = null
  /** Another leaf was turned to: the card may rise once to have room for it. The height its paper has there where it holds more: the rest scrolls. */
  let leafed = false, cap: number | null = null
  /** While the pen is being dressed the card lies where it lay, whatever the view does (coaster-2: it moved under his clicks); null until it is drawn open. */
  let pinned: { readonly x: number; readonly y: number } | null = null
  /** The mend, the tower and the rail's things offered since this pen's card opened, and which of them was pressed: a button once shown keeps its place, or the next click falls on another. */
  const offered = new Map<'mend' | 'tower' | 'furnish', string>(), pressed = new Set<string>()
  /** It could be turned or taken back since this card opened: their row stays, empty, or "Sell" would stand where "Take it back" was as the clock goes on (D68). */
  let hadSet = false
  /** The six stand there to choose from (R410). */
  let shares = false
  const panel = createPanel(overlay, 'run-animal', (action, data) => {
    if (pen === null || !isArmed(action, from, pointer)) return
    if (!twice.pressed(action, action === 'sell' || action === 'unfence')) return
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
    else if (action === 'furnish') on.furnish(pen)
    else if (action === 'unfence') on.unfence?.(pen)
    else if (action === 'crate') on.crate?.(pen)
    else if (action === 'home') on.home?.(pen)
    else if (action === 'hatch') on.hatch?.(pen)
    else if (action === 'carers') shares = true
    else if (action === 'carer') { shares = false; on.carer?.(pen, Number(data.who)) }
    else if (action === 'leaf') { leafed = opened !== (data.of === 'pen'); opened = data.of === 'pen' }
    else if (action === 'dress') on.dress(pen, { ...look, [data.of as keyof PenLook]: Number(data.i) })
    else if (action === 'walk') on.dress(pen, look.walk ? plainWalk(look) : { ...look, walk: { day: 0 } })
    else if (action === 'piece') piece = data.of as WalkPiece
    else if (action === 'byHand' && look.walk) {
      const { [piece]: _, ...others } = look.walk
      on.dress(pen, { ...look, walk: { ...others, ...(data.n === '' ? {} : { [piece]: Number(data.n) }) } as WalkLook })
    } else if (action === 'sell') on.sell(pen)
  })
  const { el } = panel
  el.hidden = true
  // The head stands still while the rest changes under it, so a name being typed is never drawn over.
  const top = Object.assign(document.createElement('div'), { className: 'top' })
  const live = Object.assign(document.createElement('div'), { className: 'live' })
  const glass = Object.assign(document.createElement('button'), { className: 'glass', title: CARD_WORDS.closer })
  glass.dataset.action = 'closer'
  const leaves = Object.assign(document.createElement('div'), { className: 'leaves' }), paper = Object.assign(document.createElement('div'), { className: 'paper' })
  el.append(top, live, glass, leaves, paper)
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
    const button = `<button class="wide walk${has ? ' on' : ''}" data-action="walk" ${v.walk.affordable ? '' : unpaid(price)}>${esc(PEN_WORDS.walk)} ${has ? '&#10003;' : money(price)}<small>${has ? `${esc(PEN_WORDS.walkBack)} +${money(-price)}` : esc(PEN_WORDS.walkDoes)}</small></button>`
    if (!has) return button
    const tiles = WALK_PIECES.map((p) => { const all = walkSwatches(p, v.species, look), now = all.find((s) => s.n === (has[p] ?? null)) ?? all[0]!; return `<button class="piece${piece === p ? ' on' : ''}" data-action="piece" data-of="${p}"><i style="background:${now.ink}"></i>${esc(PEN_WORDS[p])}</button>` }).join('')
    const open = piece, row = `<div class="row wide look by">${walkSwatches(open, v.species, look).map((s, i) => { const on_ = s.n === (has[open] ?? null); return `<button class="ink${on_ ? ' on' : ''}${i === 0 ? ' pens' : ''}" data-action="byHand" data-n="${s.n ?? ''}" style="background:${s.ink}" title="${esc(i === 0 ? PEN_WORDS.asPen : i === 1 ? PEN_WORDS.asCome : '')}" aria-label="${esc(PEN_WORDS[open])} ${esc(i === 0 ? PEN_WORDS.asPen : i === 1 ? PEN_WORDS.asCome : String(i - 1))}" ${on_ ? 'disabled' : ''}></button>` }).join('')}</div>`
    return `${button}<div class="row wide pieces">${tiles}</div>${row}`
  }

  return {
    el,
    dressing() { dresses = true },
    isDressing: () => pen !== null && opened && !el.hidden,
    tries: () => (pen === null || el.hidden ? null : opened && walks && !look.walk && paper.querySelector('[data-action="walk"]:hover') ? { pen, look: { ...look, walk: { day: 0 } } } : paper.querySelector('[data-action="furnish"]:not([data-needs]):hover') ? { pen } : null),
    window: () => (el.hidden || el.classList.contains('near') ? null : live.getBoundingClientRect()),
    frame(v, at, near, topRoom, naming, clear, born) {
      el.hidden = v === null
      if (!v) { pen = null; twice.letGo(); named = false; lies = null; return }
      const input = top.querySelector('input')
      if (pen !== v.pen) {
        pen = v.pen
        from = { ...pointer }
        twice.letGo()
        shares = false
        hadSet = false
        named = false
        lies = null
        // Each opens at the animal itself: at its pen's colours, as the last one was left, the fence was not to be found (day-3: "how to buy it took a minute").
        opened = false
        piece = 'roof'
        pinned = null
        offered.clear()
        pressed.clear()
        top.dataset.html = ''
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
      el.classList.toggle('docked', born !== undefined && !near)
      set(glass, `<i>${esc(v.does)}</i>`)
      const stars = v.broken || v.loose ? '' : `<span class="stars" aria-label="${v.stars} stars">${[0, 1, 2].map((i) => (i < v.stars ? '<b>&#9733;</b>' : '&#9734;')).join('')}</span>`
      const held = `<div class="run-held">${picture(v.held.icon)}<span>${esc(v.broken && v.mendsIn !== null ? MENDS_IN(v.mendsIn) : v.held.text)}</span></div>`
      const worn = coatParts(v.coat).body
      const coats = `<div class="row coats">${FB_PLAYERS.coats.filter(isCoat).map((c) => `<button class="coat${worn === c ? ' on' : ''}" data-action="paint" data-coat="${c}" style="background:${coatInk[c]}" aria-label="${c}" ${worn === c ? 'disabled' : ''}></button>`).join('')}${v.painted ? `<button class="coat own" data-action="paint" data-coat="" title="${esc(CARD_WORDS.unpaint)}" aria-label="${esc(CARD_WORDS.unpaint)}">&#8634;</button>` : ''}</div>`
      look = v.look ?? PLAIN
      const leaf = (of: string, text: string, on: boolean): string => `<button data-action="leaf" data-of="${of}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(text)}</button>`
      if (v.loose) opened = false
      leaves.style.display = v.loose ? 'none' : ''
      set(leaves, leaf('animal', CARD_WORDS.itself, !opened) + leaf('pen', PEN_WORDS.open, opened))
      const pens = !opened ? '' : PEN_SWATCHES.map(([of, inks]) => `<div class="row wide look"><i>${esc(PEN_WORDS[of])}</i>${inks.map((c, i) => `<button class="ink${look[of] === i ? ' on' : ''}" data-action="dress" data-of="${of}" data-i="${i}" style="background:${c}" aria-label="${esc(PEN_WORDS[of])} ${i + 1}" ${look[of] === i ? 'disabled' : ''}></button>`).join('')}</div>`).join('') + walkRows(v)
      // The same for every animal, so that each button is where it was on the last one's card.
      const wide = 'wide', small = (t: string): string => `<small>${esc(t)}</small>`
      if (v.mend) offered.set('mend', MEND_NOW)
      hadSet ||= v.justSet !== undefined
      if (v.tower.offer) offered.set('tower', v.tower.offer.label)
      if (v.furnish) offered.set('furnish', CARD_WORDS.furnish)
      const spent = (what: 'mend' | 'tower' | 'furnish'): string => (offered.has(what) ? `<button class="wide" disabled>${esc(offered.get(what)!)}${pressed.has(what) ? ' &#10003;' : ''}${what === 'furnish' ? small(CARD_WORDS.furnished) : ''}</button>` : '')
      // What comes and goes stands last: guests speak and stop speaking, and the buttons must not move for it.
      const does = v.loose ? `<button class="wide" data-action="home">${esc(CARD_WORDS.home)}${small(CARD_WORDS.homeDoes)}</button>` : [
        v.mend ? `<button class="wide wanted" data-action="mend" ${v.mend.affordable ? '' : unpaid(v.mend.priceM)}>${esc(MEND_NOW)} ${money(v.mend.priceM)}</button>` : spent('mend'),
        v.fence ? `<button class="${wide}" data-action="fence" title="${esc(CARD_WORDS.fenceDoes)}" ${v.fence.affordable ? '' : unpaid(v.fence.priceM)}>${esc(CARD_WORDS.fence)} ${money(v.fence.priceM)}${small(CARD_WORDS.fenceDoes)}${v.fence.safety ? `<small class="${v.fence.safety.good ? 'good' : 'warn'}">${esc(v.fence.safety.text)}</small>` : ''}</button>`
          // Bought, it keeps its place: the row went, the card jumped, and the next click fell through to the ground (play-run-2).
          : v.fenced && v.unfenceM !== undefined ? `<button class="${wide}${twice.asks('unfence') ? ' sure' : ''}" data-action="unfence" title="${esc(CARD_WORDS.fenceDoes)}">${twice.asks('unfence') ? `${esc(CARD_WORDS.unfence)}${v.unfenceM > 0 ? ` +${money(v.unfenceM)}` : ''}` :`${esc(CARD_WORDS.fence)} &#10003;`}${small(CARD_WORDS.fenceDoes)}</button>`
            : v.fenced ? `<button class="${wide}" disabled>${esc(CARD_WORDS.fence)} &#10003;${small(CARD_WORDS.fenceDoes)}</button>` : '',
        v.furnish ? `<button class="${wide}" data-action="furnish" ${v.furnish.affordable ? '' : unpaid(v.furnish.priceM)}>${esc(CARD_WORDS.furnish)}${v.furnish.priceM > 0 ? ` ${money(v.furnish.priceM)}` : ''}${small(CARD_WORDS.furnishDoes(v.furnish.what, v.furnish.guests))}</button>` : spent('furnish'),
        v.crateM === undefined ? '' : `<button class="${wide}" data-action="crate" title="${esc(CARD_WORDS.crateDoes)}">${esc(CARD_WORDS.crate)} ${money(v.crateM)}${small(v.unfenceM ? CARD_WORDS.crateFenced : CARD_WORDS.crateDoes)}</button>`,
        ...(v.justSet ? [`<button data-action="turnSet" ${v.justSet.turns ? '' : cannot(MOST.turn)}>${esc(v.justSet.turn)}</button>`, `<button data-action="takeBack">${esc(v.justSet.back)}${v.justSet.why ? `<small>${esc(v.justSet.why)}</small>` : ''}</button>`] : [...(hadSet ? ['<span class="gone"></span>', '<span class="gone"></span>'] : []), `<button data-action="move">${esc(BUTTON.moveSure)} ${money(v.moveM)}</button>`]),
        v.justSet ? '' : `<button data-action="sell" class="${twice.asks('sell') ? 'sure' : ''}">${esc(twice.asks('sell') ? BUTTON.sellSure : BUTTON.sell)} +${money(v.sellM)}${v.unfenceM ? `<small>${esc(CARD_WORDS.withFence)}</small>` : ''}</button>`,
        v.tower.offer ? `<button class="wide${v.towerWanted ? ' wanted' : ''}" data-action="tower" ${v.tower.offer.affordable ? '' : unpaid(v.tower.offer.priceM)}>${esc(v.tower.offer.label)} ${money(v.tower.offer.priceM)}<small>${esc(CARD_WORDS.towerDoes(v.towerBrings))}</small>${v.towerShares ? `<small>${esc(CARD_WORDS.towerShares(v.towerShares))}</small>` : ''}</button>` : spent('tower'),
        v.hatch ? `<button class="wide" data-action="hatch">${esc(v.hatch)}</button>` : '',
      ].join('')
      // Which of the six looks after it, and what he says of it (R410); his name pressed, the six to choose from.
      const by = !v.carer ? '' : shares ? `<div class="run-by six"><i>${esc(CARERS.by)}</i>${v.carer.of.map((i) => `<button class="${i === v.carer!.who ? 'on' : ''}" data-action="carer" data-who="${i}">${keeperFace[ROSTER[i]!]!}${esc(ROSTER[i]!)}</button>`).join('')}</div>`
        : `<div class="run-by">${v.carer.who === null ? `<button class="none" data-action="carers">${esc(CARERS.nobody)}</button>` : `<button data-action="carers">${keeperFace[v.carer.name]!}<span>${esc(CARERS.by)} <b>${esc(v.carer.name)}</b></span></button>`}${v.carer.text ? `<p>“${esc(v.carer.text)}”</p>` : ''}</div>`
      // While its pen is being dressed the card is about nothing else.
      if (opened) set(paper, `<div class="do">${pens}</div>`)
      else set(paper, `${near ? `<div class="does">${esc(v.does)}</div>` : ''}${v.tag ? `<div class="eater"><b>${esc(v.tag.says)}</b>${esc(v.tag.danger)}</div>` : ''}<div class="row">${stars}<span class="run-count">${esc(v.count)}</span></div>${held}${coats}<div class="do">${does}${born?.mates ?? ''}</div>${born?.shows ?? ''}${v.tower.sees ? `<div class="run-count">${esc(v.tower.sees)}</div>` : ''}${by}${(v.notes ?? []).map((n) => `<div class="run-count${n.good === null ? '' : n.good ? ' good' : ' bad'}">${esc(n.text)}</div>`).join('')}<div class="quote">${v.quote ? `&ldquo;${esc(v.quote)}&rdquo;` : ''}</div>`)
      // Under the hand, and while its pen keeps its place on the page, the card lies where it lay: its lines change, and nothing that is clicked moves
      // (day-3, 2026-12-25: he chose colours beside what he meant). What it has no more room for scrolls under the name and the window on it.
      const docked = born !== undefined && !near, anchor = near || !at ? null : at.y, margin = anchor === null ? 8 : ADVISOR * words(), head = paper.offsetTop * words()
      const under = lies !== null && lies.near === near && pointer.x >= lies.x && pointer.x <= lies.x + lies.w && pointer.y >= lies.y && pointer.y <= lies.y + lies.h
      const still = under || (lies !== null && lies.near === near && (anchor === null ? lies.at === null : lies.at !== null && Math.abs(lies.at - anchor) < 2))
      if (!still || leafed) cap = null
      paper.style.maxHeight = px(docked ? Math.max(180 * words(), innerHeight - 8 - topRoom - head) : cap ?? Math.max(160 * words(), innerHeight - 16 - ADVISOR * words() - head))
      const w = wideOf(el), h = tall(el), foot = innerHeight - h - margin
      let x = near || !at ? 8 : Math.min(innerWidth - w - 8, Math.max(8, at.x + 10))
      let y = still ? (leafed ? Math.min(foot, lies!.y) : lies!.y) : anchor === null ? foot : Math.min(foot, Math.max(topRoom, anchor - 60))
      leafed = false
      // On the island it opens in one place, by the money, so that each button is where it was on the last one (breeds-3); its buttons stand over what differs from animal to animal.
      if (docked) { x = Math.max(8, born.right - w - 8); y = topRoom }
      else if (under) x = lies!.x
      // The window onto the animal is a hole in the card: over a list, the list showed where he should be (isle-2).
      else {
        x = clearOf(x, y, w, h, clear.map((panel) => panel.getBoundingClientRect()), innerWidth)
        // Beside the Garden's tall list it stands over where the advisor speaks: above him then, or he lies on the pen's inks and on Sell (the whole zoo by hand).
        const said = document.querySelector('.dp-advisor')?.getBoundingClientRect()
        if (said && said.width > 0 && x < said.right && x + w > said.left && y + h > said.top) y = said.top - h - 8
      }
      if (!opened || near) pinned = null
      else {
        // Room is kept under it for what the walk adds, so that nothing slides from under the hand when it does.
        if (!pinned) { pinned = { x, y: docked ? y : Math.min(y, foot - (look.walk ? 0 : WALK_ROWS * words())) }; on.dressing(v.pen, { left: x, top: pinned.y, right: x + w, bottom: pinned.y + h }) }
        x = pinned.x
        y = docked ? pinned.y : Math.min(foot, pinned.y)
      }
      y = Math.max(8, y)
      lies = { x, y, w, h, at: anchor, near }
      if (!docked && y + h > innerHeight - margin + 1) cap = Math.max(160 * words(), innerHeight - margin - y - head)
      el.style.left = px(x)
      el.style.top = px(y)
      glass.style.top = `${live.offsetTop + 2}px`
    },
    dispose() {
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onPointer, { capture: true })
      panel.dispose()
      style.remove()
    },
  }
}
