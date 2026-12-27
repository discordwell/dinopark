/**
 * The control screen (docs/design/round-12/control-screen.md): the chair turns from the builder to it, a small escape is
 * played on it, and the chair turns back.
 *
 * `openControl` is the one call: a host with the picture it is to turn away from, a park, a case (core/control/cases.ts),
 * and what to do with the result. The running zoo calls it (src/game/running/runGame.ts), and nothing else.
 */
import { words } from '../front/words.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { isStopped } from '../front/stopped.ts'
import { CONTROL_TICKS } from '../../core/data/control.ts'
import { aimsAt, waitsFor, wouldFollow, type Waits } from '../../core/control/crew.ts'
import { CREW_AIMS, CREW_CALLS, CREW_HIT, CREW_WAITS } from '../../core/view/controlWords.ts'
import { giveOrder, resumeEscape, startEscape, stepEscape, type Fight } from '../../core/control/escape.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { SITE_X, SITE_Y, type Spot } from '../../core/control/ground.ts'
import { evacuationOf, type Evacuated } from '../../core/control/evacuated.ts'
import { resultOf, type EscapeResult } from '../../core/control/result.ts'
import { about, armed, loose, nobodyLeft, type Case, type Escape, type Order } from '../../core/control/state.ts'
import { sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import type { Stage } from '../../gfx/stage.ts'
import { drawnWhole } from '../tech/drawnWhole.ts'
import { CSS, callOf, createBar, type Bar } from './bar.ts'
import { createFigures, type Figures } from './figures.ts'
import { createControlSound } from './hear.ts'
import { lensOf, meantOn, onGround, onScreen, widened, type Box, type Lens } from '../../core/view/controlFrame.ts'
import { drawMap, type Standing } from './map.ts'
import { createChoice } from './choice.ts'
import { createPicture, type Hand, type Picture, type Shown } from './picture.ts'
import { BEATS, TURN_CSS, TURN_SECONDS, createTurn, readyRoom, type Turn } from './turn.ts'

export interface ControlHost {
  readonly stage: Stage
  /** The page's own elements over the stage: they go into the picture the chair turns away from. */
  readonly overlay: HTMLElement
}

export type Beat = 'there' | 'fight' | 'bill' | 'back'

export interface ControlHooks {
  beat(): Beat
  escape(): Escape
  order(order: Order): boolean
  /** Where a place on the ground is on the page now. */
  pageOf(spot: Spot): { x: number; y: number }
}

export interface ControlView {
  /** Moves its clock on and draws. 'closed' once the chair is back. */
  frame(seconds: number): 'open' | 'closed'
  /** True while the host's own clock must stand: the turn back, whose picture is the host's as it was. */
  holds(): boolean
  /** Called after the host has drawn itself: the picture for the way back is taken then. */
  rendered(): void
  /** What a reload in the middle of it goes on from. */
  fight(): Fight
  readonly hooks: ControlHooks
  readonly hushes: true
  dispose(): void
}

/** How long the bill stands before the chair turns, in seconds. */
const BILL = { stands: 2.9 } as const
/** Once nothing is loose: seconds before the rest is hurried, and how much. */
const QUICK = { after: 1.5, rate: 3 } as const
/** Pixels a unit or an animal is taken from. */
const GRAB = 30
/** And an animal, which does not stand still for the hand. */
const GRAB_BEAST = 46
/** Seconds from what a player sees to the click it brings. */
const REACTS = 0.4
/** No nearer than this, in pixels a metre at 720 high. */
const NEAREST = 2.75

/** Seconds men wait before it says for what, seconds a runner keeps out of their reach before they say so, and how long that stands. */
const WAITS = { shown: 1.2, outrun: 5, says: 9, shot: 2.6 } as const
/** A shot of which it may be said that it is sure: in the rain none is. */
const SURE_SHOT = 0.88
/** Seconds the keepers' word that it would follow them stands, for one who knows the room. */
const FEEDS_SAYS = 14
/** When it is no small escape (R274): seconds into it that the first of ours is gone, the next ones after, when the picture goes, and when there is none. */
const GOES = { first: 3, every: 0.45, breaks: 4.9, black: 6.3 } as const

export interface ControlOptions {
  /** It is the big one. Nothing on this screen answers it; the screen goes, and with the glass black this is called in place of `done`. */
  readonly big?: (() => void) | undefined
  /** It was left in the middle: it goes on from there, the chair turning to it again. */
  readonly left?: Fight | undefined
  /** Nobody has sat here before: until somebody is sent the crew calls over its cards what a click does and what it is for. 'guards': he knows the others from the zoo, and only the command center's men are new. */
  readonly first?: boolean | 'guards' | undefined
  /** Called after each order taken, for the save. */
  readonly ordered?: (() => void) | undefined
}

/** Milliseconds of a frame that may go to what this screen will need: while its host still plays, and once it is up. */
const AHEAD = { host: 5, here: 4 } as const
const figuresFor = (stage: Stage, park: FbPark, e: Escape): Figures => createFigures(stage.renderer, park.pens, e.beasts.map((b) => b.pen), 3, e.units.some((u) => u.kind === 'helicopter'))
/** The window as this screen has it: its glass, the room the ground has on it, and what a pixel of 720 high is there. Its own glass is drawn to the window, and its words with it as large as the player asks for. */
function paneNow(): { readonly width: number; readonly height: number; readonly u: number; readonly box: Box } {
  const width = window.innerWidth, height = window.innerHeight, u = Math.max(0.6, Math.min(width / 1280, height / 760)) * words()
  return { width, height, u, box: { x: 26 * u, y: 40 * u, w: width - 52 * u, h: height - 92 * u - 60 * u } }
}
const ratioNow = (): number => Math.min(2, window.devicePixelRatio || 1)
type Map = ReturnType<typeof drawMap>
const mapKey = (lens: Lens, width: number, height: number, ratio: number): string => [lens.k, lens.x, lens.y, width, height, ratio].join()

/** What is out, and what of the screen for it is worked out before the chair turns, a piece a frame: the escape itself, the room, the ground as it will first be seen, the figures. */
interface Coming { readonly case: Case; readonly park: FbPark; frames: number; escape?: Escape; map?: { readonly key: string; readonly map: Map }; figures?: Figures }
let coming: Coming | null = null
/** Frames after something is out that are the host's alone: it has the animals that run to make. */
const HOSTS = 4
/**
 * A little of the screen for a case, each frame from the moment something is out until the chair turns to it: taken all at once as it turned, the
 * animals' pictures alone stood still for two to three seconds, in the middle of the alarm (2026-12-24).
 */
export function readyControl(stage: Stage, park: FbPark, c: Case): void {
  if (coming?.case !== c) coming = { case: c, park, frames: 0 }
  if (++coming.frames <= HOSTS) return
  if (!coming.escape) coming.escape = startEscape(park, c)
  else if (!coming.map) {
    const { width, height, u, box } = paneNow(), lens = lensOf(coming.escape, box, NEAREST * u), ratio = ratioNow()
    coming.map = { key: mapKey(lens, width, height, ratio), map: drawMap(park, lens, width, height, ratio, new Set(c.pens)) }
  } else if (!coming.figures) {
    coming.figures = figuresFor(stage, park, coming.escape)
    readyRoom(stage.renderer)
  } else coming.figures.more(AHEAD.host)
}

export function openControl(host: ControlHost, park: FbPark, c: Case, done: (r: EscapeResult, out: Evacuated | null) => void, { big, left, first = false, ordered }: ControlOptions = {}): ControlView {
  const { stage } = host
  const canvas = stage.renderer.domElement
  const style = document.createElement('style')
  style.textContent = CSS + TURN_CSS
  document.head.append(style)

  const ready = coming?.case === c ? coming : null
  coming = null
  const e = left ? resumeEscape(park, c, left) : (ready?.park === park ? ready.escape : undefined) ?? startEscape(park, c)
  let beat: Beat = 'there'
  /** Seconds into the beat, seconds since it opened, seconds since the last tick of the rules. */
  let t = 0, clock = 0, acc = 0
  let result: EscapeResult | null = null, sentOut: Evacuated | null = null
  /** Seconds with nothing loose. */
  let calm = 0
  let closed = false

  /** The host's picture as it stands: the canvas just drawn and a dead copy of the elements over it. */
  const still = (): HTMLElement => {
    drawnWhole(() => stage.render())
    const wrap = document.createElement('div')
    wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#0c1920'
    const copy = document.createElement('canvas')
    copy.width = canvas.width
    copy.height = canvas.height
    copy.getContext('2d')?.drawImage(canvas, 0, 0)
    copy.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    const over = host.overlay.cloneNode(true) as HTMLElement
    for (const el of [over, ...over.querySelectorAll('[id]')]) el.removeAttribute('id')
    over.style.visibility = ''
    over.inert = true
    wrap.append(copy, over)
    return wrap
  }
  const before = still()

  const figures: Figures = ready?.figures ?? figuresFor(stage, park, e)
  const sound = createControlSound()

  // ---- the page: a room to turn in, the screen itself, and one thing that takes every click.
  const holder = document.createElement('div')
  holder.className = 'ctl-holder'
  holder.style.cssText = 'position:fixed;inset:0;z-index:9;overflow:hidden;background:transparent'
  holder.addEventListener('contextmenu', (ev) => ev.preventDefault())
  document.body.append(holder)
  const root = document.createElement('div')
  root.className = 'ctl'
  const mapEl = document.createElement('canvas')
  mapEl.className = 'ctl-map'
  const glass = document.createElement('div')
  glass.className = 'ctl-glass'
  // Two stations' teams are told apart by a numeral, from the left of the screen.
  const numbers = new Map<number, string>()
  const teams = e.units.filter((x) => x.kind === 'team').sort((p, q) => p.post.x - p.post.y - (q.post.x - q.post.y))
  if (teams.length > 1) teams.forEach((x, i) => numbers.set(x.id, String(i + 1)))
  const bar: Bar = createBar(e, figures, numbers)
  root.append(mapEl, bar.root, glass)

  // ---- the frame of ground: what is out, the people, the units' posts and the ways in, as near as shows them all.
  let width = 0, height = 0, u = 1
  let lens: Lens = { k: 1, x: 0, y: 0 }
  let box: Box = { x: 0, y: 0, w: 1, h: 1 }
  let map: { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[] } = { canvas: document.createElement('canvas'), standing: [] }
  let middle: Spot = { x: SITE_X / 2, y: SITE_Y / 2 }
  const out = new Set(c.pens)
  const fit = (): void => {
    ;({ width, height, u, box } = paneNow())
    root.style.setProperty('--u', String(u))
    show(lensOf(e, box, NEAREST * u))
  }
  /** The ground as it was drawn before the chair turned, for the first time it is shown. */
  let laid = ready?.map
  /** The ground drawn through a lens, kept until the next. */
  const show = (through: Lens): void => {
    lens = through
    middle = onGround(lens, { x: width / 2, y: height / 2 })
    const ratio = ratioNow()
    mapEl.width = Math.round(width * ratio)
    mapEl.height = Math.round(height * ratio)
    map = laid?.key === mapKey(lens, width, height, ratio) ? laid.map : drawMap(park, lens, width, height, ratio, out)
    laid = undefined
    labels(map.canvas, ratio)
  }
  /** The animals still in their pens, dim, and every pen's name: the player's own park. */
  const labels = (on: HTMLCanvasElement, ratio: number): void => {
    const k = on.getContext('2d')!
    k.save()
    k.setTransform(ratio, 0, 0, ratio, 0, 0)
    for (const p of park.pens) {
      const s = sideOf(p) * CELL_WORLD_METRES
      const m = onScreen(lens, { x: xOf(p.corner) * CELL_WORLD_METRES + s / 2, y: yOf(p.corner) * CELL_WORLD_METRES + s / 2 })
      if (!out.has(p.id)) {
        k.imageSmoothingQuality = 'high'
        const f = figures.get(p.species, 'stand', 0, { x: 1, y: -1 }, 'home', figures.of(p.id))
        const w = f.metres * figures.pixels(p.species) * u * 0.85
        k.drawImage(f.sheet, f.x, f.y, f.side, f.side, m.x - w / 2, m.y - w * f.foot, w, w)
      }
      k.font = `700 ${10.5 * u}px ui-monospace, Menlo, Consolas, monospace`
      k.textAlign = 'center'
      k.fillStyle = out.has(p.id) ? '#ff4436' : '#83949a'
      k.fillText(p.name.toUpperCase(), m.x, m.y + 20 * u)
    }
    k.restore()
  }
  fit()
  const picture: Picture = createPicture(numbers, () => lens, () => map, figures, () => ({ w: width, h: height, u }))
  picture.before(e)

  // ---- the hand: take a unit by its card or by itself on the map, let go where it is to go; or a click and a click.
  let held: number | null = null
  const choice = createChoice()
  /** Where on the page the button went down, and where the pointer is on it now; `point`: that on this screen's own picture. */
  let pressed: { readonly x: number; readonly y: number } | null = null, page = { x: 0, y: 0 }
  let point: { x: number; y: number } | null = null
  let overBar = false
  let over: number | null = null
  const usable = (id: number): boolean => { const x = e.units[id]; return x !== undefined && !x.grounded && armed(x) }
  const beastNear = (p: { x: number; y: number }): number | null => {
    const b = e.beasts.filter((x) => x.fate === null).map((x) => ({ x, at: picture.beastAt(e, x, 1) })).map((q) => ({ id: q.x.id, d: Math.hypot(q.at.x - p.x, q.at.y - 10 * u - p.y) })).sort((m, n) => m.d - n.d)[0]
    return b && b.d < GRAB_BEAST * u ? b.id : null
  }
  const unitNear = (p: { x: number; y: number }): number | null => {
    const q = e.units.filter((x) => usable(x.id)).map((x) => ({ id: x.id, at: picture.unitAt(e, x, 1) })).map((x) => ({ id: x.id, d: Math.hypot(x.at.x - p.x, x.at.y - 8 * u - p.y) })).sort((m, n) => m.d - n.d)[0]
    return q && q.d < GRAB * u ? q.id : null
  }
  /** This screen has the glass, or is coming up in it: a click counts from here on, where it looks to be. */
  const inside = (): boolean => beat === 'fight' || (beat === 'there' && t >= BEATS.into[0])
  /** Where the glass has lain on the page as it came up, the last of them last; it is coming up, or has filled the window for less than a hand takes to answer. */
  const lain: Box[] = []
  const glassNow = (): Box => { const b = root.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } }
  const rising = (): boolean => beat === 'there' || (beat === 'fight' && t < REACTS)
  /** The points of this screen's own picture a point of the page may mean, the likeliest first (day-3, 2026-12-25: his first two clicks were lost as the glass came up). */
  const means = (ev: PointerEvent): readonly { x: number; y: number }[] =>
    meantOn(rising() ? glassNow() : null, lain, { w: width, h: height }, { x: ev.clientX, y: ev.clientY })
  const onRoot = (ev: PointerEvent): { x: number; y: number } => means(ev)[0]!
  const give = (order: Order): boolean => {
    if (!inside()) return false
    const ok = giveOrder(e, order)
    if (order.kind === 'send') sound.play(ok ? 'radio.chatter' : 'ui.refuse', 0.8)
    else if (order.kind === 'arms' && ok) sound.play('ui.click')
    else if (ok) sound.play('park.chime')
    if (ok) ordered?.()
    return ok
  }
  const sendTo = (id: number, p: { x: number; y: number }): void => {
    const b = beastNear(p)
    if (b !== null) give({ kind: 'send', unit: id, aim: { beast: b } })
    else {
      const s = onGround(lens, p)
      give({ kind: 'send', unit: id, aim: { spot: { x: Math.min(SITE_X - 4, Math.max(4, s.x)), y: Math.min(SITE_Y - 4, Math.max(4, s.y)) } } })
    }
  }
  const sends = (id: number, p: { x: number; y: number }): void => { sendTo(id, p); choice.sent() }
  const inBar = (target: EventTarget | null): boolean => target instanceof Element && target.closest('.ctl-bar') !== null
  /** Until when, on the clock, the crew says that one of them is to be clicked first. */
  let whom = -1
  /** Whether a point of this screen's own picture is on a thing of its bar. */
  const isOn = (el: HTMLElement, p: { x: number; y: number }): boolean => {
    let x = 0, y = 0
    for (let at: HTMLElement | null = el; at && at !== root; at = at.offsetParent as HTMLElement | null) { x += at.offsetLeft; y += at.offsetTop }
    return p.x >= x && p.x <= x + el.offsetWidth && p.y >= y && p.y <= y + el.offsetHeight
  }
  /** The card at such a point. */
  const cardAt = (p: { x: number; y: number }): HTMLElement | undefined => bar.cards.find((el) => isOn(el, p))
  /**
   * 530 (far-11, 2026-12-27: the first press on EVACUATE "was refused and did not say why"): as the glass comes up it hangs in a layer that no pointer reaches, and a button waited there for a click of the page's that
   * never came. So these two are pressed as the cards are, by where they look to be. `answered`: the one just pressed so; the page's own click on it, if there is one after all, is the same press.
   */
  let answered: HTMLElement | null = null
  const presses = (el: HTMLElement): void => { if (el === bar.evacuate) give({ kind: 'evacuate' }); else give({ kind: 'arms', arms: e.arms === 'stun' ? 'lethal' : 'stun' }) }
  const clicked = (el: HTMLElement): void => { if (answered !== el) presses(el); answered = null }
  const onDown = (ev: PointerEvent): void => {
    if (!holder.contains(ev.target as Node)) return
    // While the chair turns there is nothing under the hand: heard, and no more.
    if (!inside()) { if (beat === 'there' || beat === 'back') sound.play('ui.refuse', 0.35); return }
    ev.preventDefault()
    const may = means(ev), p = may.find((q) => cardAt(q) !== undefined || unitNear(q) !== null || beastNear(q) !== null) ?? may[0]!, here = { x: ev.clientX, y: ev.clientY }
    point = p
    page = here
    answered = null
    if (rising() && ev.button === 0) {
      const button = [bar.evacuate, bar.arms].find((el) => may.some((q) => isOn(el, q)))
      if (button) { answered = button; presses(button); return }
    }
    const card = rising() ? cardAt(p) : ev.target instanceof Element ? ev.target.closest<HTMLElement>('.ctl-card') : null
    if (card) {
      const id = Number(card.dataset.unit)
      if (!usable(id)) { sound.play('ui.refuse', 0.5); return }
      held = id
      pressed = here
      if (choice.now() !== id) choice.letGo()
      sound.play('ui.pick', 0.6)
      return
    }
    if (inBar(ev.target) && unitNear(p) === null && beastNear(p) === null) return
    const unit = unitNear(p), chosen = choice.now()
    if (ev.button === 2) { if (chosen !== null) sends(chosen, p); return }
    // Another of them, or itself again: no order for the one that was chosen.
    if (chosen !== null && (beastNear(p) !== null || unit === null)) return sends(chosen, p)
    if (unit !== null) { held = unit; pressed = here; sound.play('ui.pick', 0.6) }
    else if (beastNear(p) !== null) { whom = clock + 3.5; sound.play('ui.refuse', 0.5) }
    else if (beat === 'there') sound.play('ui.refuse', 0.35)
  }
  const onMove = (ev: PointerEvent): void => {
    point = onRoot(ev)
    page = { x: ev.clientX, y: ev.clientY }
    const at = document.elementFromPoint(ev.clientX, ev.clientY)
    overBar = inBar(at)
    const card = at?.closest<HTMLElement>('.ctl-card')
    over = card ? Number(card.dataset.unit) : beat === 'fight' && !overBar ? unitNear(point) : null
  }
  const onUp = (ev: PointerEvent): void => {
    if (held === null) return
    const id = held, from = pressed!
    held = null
    pressed = null
    // Let go where it was taken: it is chosen, and the next click sends it. Asked of the page: the glass that comes up slides away under a hand that stands still.
    if (Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 8 * u) return choice.press(id)
    if (inBar(document.elementFromPoint(ev.clientX, ev.clientY))) return
    const may = means(ev)
    sendTo(id, may.find((q) => beastNear(q) !== null) ?? may[0]!)
  }
  const onKey = (ev: KeyboardEvent): void => {
    if (beat !== 'fight' || ev.repeat || ev.metaKey || ev.ctrlKey) return
    // The cards' own keys, from the left.
    const id = Number(bar.root.querySelectorAll<HTMLElement>('.ctl-card')[Number(ev.key) - 1]?.dataset.unit ?? NaN)
    if (usable(id)) choice.press(id)
    else if (ev.key === 'Escape') { held = null; choice.letGo() }
  }
  for (const el of [bar.arms, bar.evacuate]) el.addEventListener('click', () => clicked(el))
  /** He goes back to his desk: what is left of it is worked out at once, to the end it would have had. */
  bar.leave.addEventListener('click', () => {
    if (beat !== 'fight' || big || e.beasts.some(loose)) return
    while (!e.over) stepEscape(e)
    sound.play('ui.pick', 0.6)
  })
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('keydown', onKey)

  // ---- the turn there; the stage's own picture is the room's while it lasts, and nothing at all while the screen is up.
  let turn: Turn | null = createTurn(holder, before, root)
  let backwards = false
  const roomPrint = { fit: (w: number, h: number): void => { stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); stage.renderer.setSize(w, h); turn?.fit(w, h) }, render: (): void => turn?.draw(stage.renderer, t, backwards) }
  const noPrint = { fit: (): void => {}, render: (): void => {} }
  stage.setPrint(roomPrint)
  host.overlay.style.visibility = 'hidden'
  // Drawn at once: the page is never seen between two pictures.
  roomPrint.render()
  sound.play('chair.roll', 1, 0.7)
  const onResize = (): void => { if (beat !== 'back') fit() }
  window.addEventListener('resize', onResize)

  const hand = (): Hand => {
    const id = held ?? choice.now()
    const moved = held === null || !pressed || Math.hypot(page.x - pressed.x, page.y - pressed.y) >= 8 * u
    if (id === null || !point || overBar || !moved) return { unit: id, at: null, beast: null, dragging: held !== null, over, waits: waitsNow() }
    return { unit: id, at: onGround(lens, point), beast: beastNear(point), dragging: held !== null, over, waits: waitsNow() }
  }
  /** On a park's first escape, until a unit has been sent: the keepers' card to the animal (his, 2026-12-19: tutorials only as they are needed; no words). */
  const teaches = park.breakouts.length === 0 || c.kind === 'first'
  const shown = (): Shown | null => {
    if (!teaches || beat !== 'fight' || t < 1.6 || held !== null || choice.now() !== null || e.orders.some((o) => o.order.kind === 'send')) return null
    const unit = e.units.find((x) => x.kind === 'keepers')!, card = bar.cards[unit.id]!.getBoundingClientRect()
    return { from: { x: card.left + card.width / 2, y: card.top }, unit: unit.id, beast: 0, t: ((t - 1.6) % 2.4) / 2.4 }
  }
  /** Till when, on the clock, the keepers say that the men frighten it: once. */
  let scaredTill = 0
  /** What the crew calls: the first time, until one of them is sent; and whenever the animal was clicked with nobody chosen. */
  const calls = (): ReadonlyMap<number, string> | null => {
    if (beat !== 'fight' || big) return null
    const it = (e.beasts.find(loose) ?? e.beasts[0]!).name, id = held ?? choice.now(), able = e.units.filter((x) => usable(x.id))
    if (outrun && clock < outrun.until && usable(outrun.unit)) return new Map([[outrun.unit, CREW_CALLS.outrun(it)]])
    if (id === null && clock < whom) return new Map(able.map((x) => [x.id, CREW_CALLS.whom]))
    const keepers = able.find((x) => x.kind === 'keepers'), follows = keepers ? wouldFollow(e) : null, sent = e.orders.some((o) => o.order.kind === 'send')
    if (follows && sent && scaredTill === 0 && (follows.mood === 'startle' || follows.mood === 'run')) scaredTill = clock + WAITS.says
    if (follows && clock < scaredTill) return new Map([[keepers!.id, CREW_CALLS.scared(follows.name)]])
    // Not only the first time: whoever has sat here before has met another animal, or was never told.
    if (!first && follows && !sent && id === null && t < FEEDS_SAYS) return new Map([[keepers!.id, CREW_CALLS.feeds(follows.name)]])
    if (!first || sent) return null
    return new Map(id !== null ? [[id, CREW_CALLS.chosen(it)]] : able.filter((x) => first === true || (x.kind === 'team' && park.buildings.find((b) => b.id === x.building)?.kind === 'control')).map((x) => [x.id, callOf(e, x, it)]))
  }
  /** Since when each of them waits, on the screen's clock, and for what: said once it has lasted a moment, for they are often in reach again at the next step. */
  const idles = new Map<number, { readonly why: Waits; readonly since: number }>()
  /** What was last said of a unit's shot, till when; and whether a sure one has been told of. */
  const shots = new Map<number, { readonly text: string; readonly until: number }>()
  let sureTold = false
  let outrun: { readonly unit: number; readonly until: number } | null = null, outran = false
  const waitsNow = (): ReadonlyMap<number, string> => {
    const out = new Map<number, string>()
    if (beat !== 'fight' || big) return out
    for (const u of e.units) {
      const why = waitsFor(e, u), was = idles.get(u.id)
      if (!why) { idles.delete(u.id); continue }
      if (was?.why !== why) idles.set(u.id, { why, since: clock })
      const since = was?.why === why ? was.since : clock
      if (clock - since < WAITS.shown) continue
      out.set(u.id, why === 'far' ? CREW_WAITS.far[e.arms] : CREW_WAITS[why])
      const b = u.aim && 'beast' in u.aim ? e.beasts[u.aim.beast]! : null
      if (!outran && u.kind === 'team' && why === 'far' && b?.wild.nature === 'runner' && clock - since > WAITS.outrun) { outran = true; outrun = { unit: u.id, until: clock + WAITS.says } }
    }
    for (const u of e.units) {
      if (!sureTold && u.kind === 'team') {
        const at = aimsAt(e, u)
        if (at?.unseen && at.chance >= SURE_SHOT && at.gait < 2) { sureTold = true; shots.set(u.id, { text: CREW_AIMS.sure, until: clock + WAITS.shot }) }
      }
      const said = shots.get(u.id)
      if (said && clock < said.until && !out.has(u.id)) out.set(u.id, said.text)
    }
    // Men have no more to do with one whose dart is in: whoever of them stands nearest says what comes of it.
    for (const b of e.beasts) {
      if (b.fate !== null || b.darts === 0 || b.rounds > 0 || !(b.downAt > e.tick || (b.downAt < 0 && b.darts < b.wild.darts))) continue
      const near = e.units.filter((u) => u.kind !== 'keepers' || !b.wild.large).map((u) => ({ u, d: Math.hypot(u.at.x - b.at.x, u.at.y - b.at.y) })).sort((p, q) => p.d - q.d)[0]
      if (near && !out.has(near.u.id)) out.set(near.u.id, b.downAt < 0 ? CREW_HIT.more(b.darts, b.wild.darts) : b.wild.large ? CREW_HIT.slows : CREW_HIT.soon)
    }
    return out
  }
  let rolled = 0
  const paint = (): void => {
    // A play-test's step shows its last frame alone (tools/proof/stepClock.ts).
    if (beat === 'fight' && (window as { __handClock?: { readonly unseen?: boolean } }).__handClock?.unseen) return
    const k = mapEl.getContext('2d')!
    const ratio = mapEl.width / width
    k.setTransform(ratio, 0, 0, ratio, 0, 0)
    picture.draw(k, e, Math.min(1, acc * CONTROL_TICKS), clock, hand(), shown())
    bar.sync(e, held ?? choice.now())
    bar.calls(calls())
    bar.roll(e, clock - rolled)
    rolled = clock
  }
  paint()

  const hooks: ControlHooks = { beat: () => beat, escape: () => e, order: give, pageOf: (s) => onScreen(lens, s) }
  ;(window as unknown as { __control?: ControlHooks }).__control = hooks

  /** The glass breaking up over everything, and then nothing. */
  let snow: HTMLCanvasElement | null = null, roared = false, dark = false
  const goes = (gone: () => void): boolean => {
    if (dark) return true
    if (!roared && t > 1.1) { roared = true; sound.play('animal.roar', 1); sound.play('park.siren', 0.8) }
    e.units.forEach((x, i) => { if (t > GOES.first + i * GOES.every && x.down < x.men) { x.down = x.men; if (held === x.id) held = null; if (choice.now() === x.id) choice.letGo(); sound.play('radio.chatter', 0.7) } })
    if (t > GOES.breaks) {
      if (!snow) {
        snow = document.createElement('canvas')
        snow.width = 192
        snow.height = 108
        snow.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none'
        root.append(snow)
      }
      const k = snow.getContext('2d')!, how = Math.min(1, (t - GOES.breaks) / (GOES.black - GOES.breaks - 0.15)), jolt = (px: number): string => ((Math.random() - 0.5) * px * how * COMFORT.shake).toFixed(1)
      k.clearRect(0, 0, 192, 108)
      // With the flashes made fewer it goes dark in bands, and does not snow.
      for (let y = 0; y < 108; y += 2) {
        if (COMFORT.flash < 1) { if (y / 108 < how) { k.fillStyle = `rgba(5,7,8,${0.35 + 0.6 * how})`; k.fillRect(0, y, 192, 2) } continue }
        if (Math.random() > how * 1.25) continue
        for (let x = 0; x < 192; x += 3) { k.fillStyle = `rgba(${Math.random() < 0.5 ? '5,7,8' : '180,196,198'},${0.35 + 0.6 * how})`; k.fillRect(x, y, 3, 2) }
      }
      root.style.transform = `translate(${jolt(26)}px, ${jolt(10)}px)`
    }
    if (t < GOES.black) return false
    dark = true
    root.replaceChildren()
    root.style.transform = ''
    root.style.background = '#000'
    sound.play('relay.breaker', 1)
    gone()
    return true
  }

  /** The way back waits for one frame of the host as the result leaves it. */
  let waiting = false
  return {
    frame(passed) {
      const seconds = isStopped() ? 0 : passed
      if (closed) return 'closed'
      clock += seconds
      t += seconds
      figures.more(AHEAD.here)
      if (beat === 'there') {
        paint()
        if (inside()) lain.push(glassNow())
        if (t >= TURN_SECONDS) {
          holder.replaceChildren(root)
          turn?.dispose()
          turn = null
          stage.setPrint(noPrint)
          beat = 'fight'
          t = 0
          document.body.style.cursor = ''
        }
      } else if (beat === 'fight') {
        // Nothing loose any more and no hand on anything: what is left (the fetching, the walk home) runs by quickly.
        // Nor with nobody left to send and nobody to get out (day-4, D149: "a minute and a half with nothing left to do").
        if (!e.beasts.some(loose)) choice.rests()
        calm = nobodyLeft(e) && (e.evacuated || !e.guests.some(about)) ? calm + seconds : e.beasts.some(loose) || held !== null || choice.now() !== null ? 0 : calm + seconds
        acc += seconds * (calm > QUICK.after ? QUICK.rate : 1)
        while (acc >= 1 / CONTROL_TICKS && !e.over) {
          picture.before(e)
          stepEscape(e)
          picture.take(e.events, clock)
          sound.happenings(e, e.events)
          for (const h of e.events) if (h.kind === 'shot') { if (h.hit) shots.delete(h.unit); else shots.set(h.unit, { text: CREW_AIMS.missed[h.gait], until: clock + WAITS.shot }) }
          acc -= 1 / CONTROL_TICKS
        }
        // Never under a hand that is holding something: the ground would slide away from where it points.
        if (big) {
          if (goes(big)) return 'open'
        } else if (e.over) {
          beat = 'bill'
          t = 0
          held = null
          choice.letGo()
          result = resultOf(e)
          sentOut = evacuationOf(e)
          sound.play('island.coin')
        }
        bar.leave.hidden = !!big || e.over || e.beasts.some(loose)
        const wide = held === null ? widened(e, lens, box, NEAREST * u) : null
        if (wide) show(wide)
        paint()
      } else if (beat === 'bill') {
        acc = 1
        paint()
        bar.bill(result!)
        if (t >= BILL.stands) {
          beat = 'back'
          t = 0
          waiting = true
          stage.setPrint(null)
          host.overlay.style.visibility = ''
          done(result!, sentOut)
        }
      } else if (!waiting && t >= TURN_SECONDS) {
        closed = true
        return 'closed'
      }
      return 'open'
    },
    holds: () => beat === 'back',
    fight: () => ({ orders: e.orders, tick: e.tick }),
    hushes: true,
    rendered() {
      sound.frame(e, 0.016, middle, width / lens.k, beat)
      if (!waiting) return
      waiting = false
      t = 0
      const after = still()
      host.overlay.style.visibility = 'hidden'
      root.remove()
      turn = createTurn(holder, after, root)
      backwards = true
      stage.setPrint(roomPrint)
      roomPrint.render()
      sound.play('chair.roll', 1, 0.55)
    },
    hooks,
    dispose() {
      ;(window as unknown as { __control?: ControlHooks }).__control = undefined
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      turn?.dispose()
      stage.setPrint(null)
      // The host draws when the graphics card is free: its own picture is put back now, not the room's last for a frame more.
      stage.render()
      host.overlay.style.visibility = ''
      sound.dispose()
      holder.remove()
      style.remove()
    },
  }
}
