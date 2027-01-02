/**
 * The control screen (notes/design/round-12/control-screen.md): the chair turns from the builder to it, a small escape is
 * played on it, and the chair turns back.
 *
 * `openControl` is the one call: a host with the picture it is to turn away from, a park, a case (core/control/cases.ts),
 * and what to do with the result. The running zoo calls it (src/game/running/runGame.ts), and nothing else.
 */
import { words } from '../front/words.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { isStopped } from '../front/stopped.ts'
import { CONTROL_TICKS } from '../../core/data/control.ts'
import { aheadOf, hasIn, moreAhead, stopIn } from '../../core/control/ahead.ts'
import { inRing, type Ring } from '../../core/control/crowd.ts'
import { CLEAR } from '../../core/data/control.ts'
import { isWaiting, nextFor, type Waits } from '../../core/view/controlCard.ts'
import { createClearRing } from '../../core/view/clearRing.ts'
import { CALLS } from '../../core/view/controlWords.ts'
import { clearNow, type ClearNow, type Clears } from '../../core/control/clearing.ts'
import { giveOrder, resumeEscape, startEscape, stepEscape, takes, type Fight } from '../../core/control/escape.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { SITE_X, SITE_Y, type Spot } from '../../core/control/ground.ts'
import { resultOf, type EscapeResult } from '../../core/control/result.ts'
import type { Talk } from '../../core/running/state.ts'
import { toldAfter } from '../../core/running/weight.ts'
import { about, armed, loose, nobodyLeft, type Arms, type Beast, type Case, type Escape, type Order, type Unit } from '../../core/control/state.ts'
import { sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import type { Stage } from '../../gfx/stage.ts'
import { drawnWhole } from '../tech/drawnWhole.ts'
import { CSS, createBar, type Bar } from './bar.ts'
import { BAR } from './barSize.ts'
import { createFigures, type Figures } from './figures.ts'
import { createControlSound } from './hear.ts'
import { lensOf, meantOn, onGround, onScreen, widened, type Box, type Lens } from '../../core/view/controlFrame.ts'
import { drawMap, type Standing } from './map.ts'
import { createChoice } from './choice.ts'
import { createScout, type Gun } from './scout.ts'
import { createPicture, tallOf, threatsOf, type Hand, type Picture, type Shown, type Threat } from './picture.ts'
import { LOOK } from './look.ts'
import { face } from './plates.ts'
import type { Rect } from './signs.ts'
import { FETCH } from './fetching.ts'
import { REACTS, TURNS_SOUND, takenAs, type Beat } from './taken.ts'
import { TURN_CSS, TURN_SECONDS, createTurn, readyRoom, type Turn } from './turn.ts'

/** With this screen comes what the zoo's page knows of it before it is up: how soon guards are at whom, and the closing card. */
export { comesAs, soonAt, worksOutAt } from '../../core/control/soon.ts'
export { createEnding } from './ending.ts'

export interface ControlHost {
  readonly stage: Stage
  /** The page's own elements over the stage: they go into the picture the chair turns away from. */
  readonly overlay: HTMLElement
}

export type { Beat } from './taken.ts'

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

/** Once nothing is loose: seconds before the rest is hurried, and how much. */
const QUICK = { after: 1.5, rate: 3 } as const
/** Pixels a team is taken from, a gate, and an animal, which does not stand still for the hand. */
const GRAB = 30, GRAB_GATE = 26, GRAB_BEAST = 40, GRAB_GUEST = 26
/** Seconds for which what CLEAR has won stands beside the red number, and the least that is worth saying. */
const WON = { shows: 7, least: 1.5 } as const
/** No nearer than this, in pixels a metre at 720 high. */
const NEAREST = 2.75

/** When it is no small escape (R274): seconds into it that the first of ours is gone, the next ones after, when the picture goes, and when there is none. */
const GOES = { first: 3, every: 0.45, breaks: 4.9, black: 6.3 } as const

export interface ControlOptions {
  /** It is the big one. Nothing on this screen answers it; the screen goes, and with the glass black this is called in place of `done`. */
  readonly big?: (() => void) | undefined
  /** It was left in the middle: it goes on from there, the chair turning to it again. */
  readonly left?: Fight | undefined
  /** Nobody has sat here before: until somebody is sent the crew calls over its cards what a click does and what it is for. On the island once more: other guards come there, by the road (jobs-3, b 47: he was told nothing, for only the command center's were spoken of). */
  readonly first?: boolean | undefined
  /** What people say already as it begins, and the tick: what a good end brings is said on the closing card only where it brings it. */
  readonly talk?: { readonly now: Talk | null; readonly tick: number } | undefined
  /** Called after each order taken, for the save. */
  readonly ordered?: (() => void) | undefined
}

/** Milliseconds of a frame that may go to what this screen will need: while its host still plays, and once it is up. */
const AHEAD = { host: 5, here: 4, scout: 3 } as const
const figuresFor = (stage: Stage, park: FbPark, e: Escape): Figures => createFigures(stage.renderer, park.pens, e.beasts.map((b) => b.pen), 3)
/** The window as this screen has it: its glass, the room the ground has on it, and what a pixel of 720 high is there. Its own glass is drawn to the window, and its words with it as large as the player asks for. */
function paneNow(): { readonly width: number; readonly height: number; readonly u: number; readonly box: Box } {
  const width = window.innerWidth, height = window.innerHeight, u = Math.max(0.6, Math.min(width / 1280, height / 760)) * words()
  return { width, height, u, box: { x: 26 * u, y: 40 * u, w: width - 52 * u, h: height - BAR.high * u - 60 * u } }
}
const ratioNow = (): number => Math.min(2, window.devicePixelRatio || 1)
type Map = ReturnType<typeof drawMap>
const mapKey = (lens: Lens, width: number, height: number, ratio: number): string => [lens.k, lens.x, lens.y, width, height, ratio].join()

/** What is out, and what of the screen for it is worked out before the chair turns, a piece a frame: the escape itself, the room, the ground as it will first be seen, the figures. */
interface Coming { readonly case: Case; readonly park: FbPark; frames: number; escape?: Escape; /** What comes of it with nobody at the screen: its first numbers. */ played?: true; map?: { readonly key: string; readonly map: Map }; figures?: Figures }
let coming: Coming | null = null
/** Frames after something is out that are the host's alone: it has the animals that run to make. */
const HOSTS = 4
/**
 * A little of the screen for a case, each frame from the moment something is out until the chair turns to it: taken all at once as it turned, the
 * animals' pictures alone stood still for two to three seconds, in the middle of the alarm (2026-12-24).
 */
/** One case, whoever asked for it: worked out ahead of the alarm it is another object than the one it then begins with. */
const same = (a: Case, b: Case): boolean => a === b || JSON.stringify(a) === JSON.stringify(b)
export function readyControl(stage: Stage, park: FbPark, c: Case): void {
  if (!coming || !same(coming.case, c) || coming.park !== park) coming = { case: c, park, frames: 0 }
  if (++coming.frames <= HOSTS) return
  if (!coming.escape) coming.escape = startEscape(park, c)
  else if (!coming.played) { aheadOf(coming.escape); coming.played = true }
  else if (!coming.map) {
    const { width, height, u, box } = paneNow(), lens = lensOf(coming.escape, box, NEAREST * u), ratio = ratioNow()
    coming.map = { key: mapKey(lens, width, height, ratio), map: drawMap(park, lens, width, height, ratio, new Set(c.pens)) }
  } else if (!coming.figures) {
    coming.figures = figuresFor(stage, park, coming.escape)
    readyRoom(stage.renderer)
  } else coming.figures.more(AHEAD.host)
}

export function openControl(host: ControlHost, park: FbPark, c: Case, done: (r: EscapeResult) => void, { big, left, first = false, talk, ordered }: ControlOptions = {}): ControlView {
  const { stage } = host
  const canvas = stage.renderer.domElement
  const style = document.createElement('style')
  style.textContent = CSS + TURN_CSS
  document.head.append(style)

  const ready = coming && same(coming.case, c) ? coming : null
  coming = null
  const e = left ? resumeEscape(park, c, left) : (ready?.park === park ? ready.escape : undefined) ?? startEscape(park, c)
  let beat: Beat = 'there'
  /** Seconds into the beat, seconds since it opened, seconds since the last tick of the rules. */
  let t = 0, clock = 0, acc = 0
  let result: EscapeResult | null = null
  /** He has clicked the result away. */
  let read = false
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
  // Teams are told apart by a numeral: those that are here first, from the left of the screen, and then whoever comes by the road.
  const numbers = new Map<number, string>()
  const teams = e.units.filter((x) => x.kind === 'team').sort((p, q) => p.comesAt - q.comesAt || p.post.x - p.post.y - (q.post.x - q.post.y))
  if (teams.length > 1) teams.forEach((x, i) => numbers.set(x.id, String(i + 1)))
  const bar: Bar = createBar(e, figures, numbers, !!big)
  root.append(mapEl, bar.root, glass)

  // ---- the frame of ground: what is out, the people, the units' posts and the ways in, as near as shows them all.
  let width = 0, height = 0, u = 1
  let lens: Lens = { k: 1, x: 0, y: 0 }
  let box: Box = { x: 0, y: 0, w: 1, h: 1 }
  /** `named`: where the animals in their pens stand on it, with their names. */
  let map: { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[]; readonly named: readonly Rect[] } = { canvas: document.createElement('canvas'), standing: [], named: [] }
  let middle: Spot = { x: SITE_X / 2, y: SITE_Y / 2 }
  const out = new Set(c.pens)
  const fit = (): void => {
    ;({ width, height, u, box } = paneNow())
    root.style.setProperty('--u', String(u))
    bar.fit(width, u)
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
    const ground = laid?.key === mapKey(lens, width, height, ratio) ? laid.map : drawMap(park, lens, width, height, ratio, out)
    laid = undefined
    map = { ...ground, named: labels(ground.canvas, ratio) }
  }
  /** The animals still in their pens, dim, with their names: the player's own park. Whoever is out has its name with it. */
  const labels = (on: HTMLCanvasElement, ratio: number): readonly Rect[] => {
    const k = on.getContext('2d')!, named: Rect[] = []
    k.save()
    k.setTransform(ratio, 0, 0, ratio, 0, 0)
    for (const p of park.pens) {
      const s = sideOf(p) * CELL_WORLD_METRES
      const m = onScreen(lens, { x: xOf(p.corner) * CELL_WORLD_METRES + s / 2, y: yOf(p.corner) * CELL_WORLD_METRES + s / 2 })
      if (out.has(p.id)) continue
      k.imageSmoothingQuality = 'high'
      const f = figures.get(p.species, 'stand', 0, { x: 1, y: -1 }, 'home', figures.of(p.id)), w = f.metres * figures.pixels(p.species) * u * 0.85
      k.drawImage(f.sheet, f.x, f.y, f.side, f.side, m.x - w / 2, m.y - w * f.foot, w, w)
      k.font = face(700, 12 * u)
      k.textAlign = 'center'
      k.fillStyle = LOOK.name
      k.fillText(p.name.toUpperCase(), m.x, m.y + 20 * u)
      const half = Math.max(w * 0.4, k.measureText(p.name.toUpperCase()).width / 2)
      named.push({ x0: m.x - half, x1: m.x + half, y0: m.y - w * 0.42, y1: m.y + 23 * u })
    }
    k.restore()
    return named
  }
  fit()
  const picture: Picture = createPicture(numbers, () => lens, () => map, figures, () => ({ w: width, h: height, u }))
  picture.before(e)

  // ---- the hand: take a unit by its card or by itself on the map, let go where it is to go; or a click and a click.
  let held: number | null = null
  const choice = createChoice(), mine = e.units.filter((x) => x.kind === 'team')
  /** With one team it is always the one. */
  const only = mine.length === 1 ? mine[0]!.id : null
  const chosen = (): number | null => choice.now() ?? (only !== null && usable(only) ? only : null)
  /** What each animal is about to do, once a tick: for the picture, the sound and the bar. */
  let threats: readonly Threat[] = threatsOf(e)
  /** Where on the page the button went down, and where the pointer is on it now; `point`: that on this screen's own picture. */
  let pressed: { readonly x: number; readonly y: number } | null = null, page = { x: 0, y: 0 }
  let point: { x: number; y: number } | null = null
  let overBar = false, overGun: Arms | null = null
  /** Where his last order was given: what the next one would do is drawn once the pointer has left it. */
  let ordered_: { readonly x: number; readonly y: number } | null = null
  let over: number | null = null
  const usable = (id: number): boolean => { const x = e.units[id]; return x !== undefined && x.kind === 'team' && armed(x) }
  const beastNear = (p: { x: number; y: number }): number | null => {
    const named = picture.onSign(p)
    if (named !== null && loose(e.beasts[named]!)) return named
    const b = e.beasts.filter(loose).map((x) => ({ x, at: picture.beastAt(e, x, 1) })).map((q) => ({ id: q.x.id, d: Math.hypot(q.at.x - p.x, Math.max(0, p.y - q.at.y, q.at.y - tallOf(q.x) * u - p.y)) / (q.x.wild.large ? 1.5 : 1) })).sort((m, n) => m.d - n.d)[0]
    return b && b.d < GRAB_BEAST * u ? b.id : null
  }
  const unitNear = (p: { x: number; y: number }): number | null => {
    const q = mine.filter((x) => usable(x.id)).map((x) => ({ id: x.id, at: picture.unitAt(e, x, 1) })).map((x) => ({ id: x.id, d: Math.hypot(x.at.x - p.x, x.at.y - 8 * u - p.y) })).sort((m, n) => m.d - n.d)[0]
    return q && q.d < GRAB * u ? q.id : null
  }
  const gateNear = (p: { x: number; y: number }): number | null => {
    const q = e.gates.map((_, id) => ({ id, at: picture.gateAt(e, id) })).map((x) => ({ id: x.id, d: Math.hypot(x.at.x - p.x, x.at.y - p.y) })).sort((m, n) => m.d - n.d)[0]
    return q && q.d < GRAB_GATE * u ? q.id : null
  }
  /** What the cards of those who wait say, and what stands over the animal under the pointer. */
  const scout = createScout(e), unsent = (): readonly (readonly [Unit, Beast])[] => { const b = nextFor(e, meant); return b ? mine.filter((x) => isWaiting(e, x)).map((x) => [x, b] as const) : [] }
  /** Seconds until this one could fire at that animal. */
  const soonFor = (x: Unit, b: Beast): number => { const has = hasIn(e, x); return has?.beast === b.id ? has.seconds : x.had >= 0 && x.aim && 'beast' in x.aim && x.aim.beast === b.id ? 0 : scout.of(x, b).seconds }
  /** What a press on each of the two guns would come to, for the animal his next click is for. */
  const guns = (): readonly Gun[] => {
    const b = nextFor(e, meant), id = held ?? choice.now()
    if (!b || !mine.some(armed)) return []
    const sent = mine.some((x) => armed(x) && x.aim && 'beast' in x.aim && x.aim.beast === b.id), who = sent ? null : id ?? soonest(b)
    return (['stun', 'lethal'] as const).map((arms) => ({ arms, beast: b, sent, orders: [{ kind: 'arms', arms, ...(id === null ? {} : { unit: id }) }, ...(who === null ? [] : [{ kind: 'send', unit: who, aim: { beast: b.id } } as const])] }))
  }
  /** Seconds till it is stopped so. With the gun they have, of one they are after, it is the number that stands over the animal. */
  const stopsIn = (): Record<Arms, number | null> => {
    const out: Record<Arms, number | null> = { stun: null, lethal: null }
    for (const g of guns()) { const now = stopIn(e, g.beast); out[g.arms] = g.sent && now?.arms === g.arms ? now.seconds : scout.stops(g) }
    return out
  }
  /** Who goes to an animal that is clicked with no team chosen: whoever can fire at it soonest and is not after it already. */
  const soonest = (b: Beast): number | null => {
    const free = mine.filter((x) => usable(x.id)), fresh = free.filter((x) => !(x.aim && 'beast' in x.aim && x.aim.beast === b.id))
    return (fresh.length ? fresh : free).map((x) => ({ id: x.id, s: soonFor(x, b) })).sort((p, q) => p.s - q.s)[0]?.id ?? null
  }
  /** This screen has the glass, or is coming up in it: a click counts from here on, where it looks to be. */
  const inside = (): boolean => takenAs(beat, t) === 'glass'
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
    else if (!ok) sound.play('ui.refuse', 0.6)
    else sound.play(order.kind === 'clear' ? 'park.chime' : order.kind === 'arms' ? 'revolver.shut' : 'ui.click')
    if (ok) { threats = threatsOf(e); ordered?.() }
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
  /** What the switch shows: the chosen team's, or what most of them have. */
  const armsNow = (): Arms => { const id = held ?? chosen(); return id !== null ? e.units[id]!.arms : mine.filter((x) => armed(x) && x.arms === 'lethal').length * 2 > mine.filter(armed).length ? 'lethal' : 'stun' }
  /** The chosen team takes these, or all of them do; whoever has them already is confirmed in it. */
  const loads = (arms: Arms): void => { const id = held ?? choice.now(), order: Order = { kind: 'arms', arms, ...(id === null ? {} : { unit: id }) }; if (takes(e, order)) give(order); else sound.play('ui.click', 0.5) }
  /** One press sends away those by the animal he has just clicked, or by the one that attacks first (core/control/clearing.ts); others he clicks on. The ring on the map, the button's words and what is called over it all ask here. */
  let asked: { readonly key: string; readonly now: ClearNow } | null = null, meant: number | null = null
  const clearing = (): ClearNow => { const key = `${e.tick}|${meant}|${e.orders.length}`; return (asked?.key === key ? asked : (asked = { key, now: clearNow(e, meant) })).now }
  /** Whom a press on CLEAR would send away now; null while the button is grey. */
  const clearsNow = (): Clears | null => (inside() ? clearing().to : null)
  const clearRing = createClearRing()
  /** What his last press on CLEAR has won: of which animal, its seconds then, and at which tick. */
  let won: { readonly beast: number; readonly had: number; readonly tick: number } | null = null
  /** So much later it attacks for that than it would have, for some seconds after the press: he had seen a number jump and could not say whether he had helped (2026-12-30). */
  const wonNow = (): { readonly beast: number; readonly seconds: number } | null => {
    if (!won || e.tick - won.tick > WON.shows * CONTROL_TICKS) return null
    const now = threats.find((x) => x.beast.id === won!.beast)?.danger, seconds = now ? now.seconds - Math.max(0, won.had - (e.tick - won.tick) / CONTROL_TICKS) : 0
    return seconds >= WON.least ? { beast: won.beast, seconds } : null
  }
  /** He pressed it a moment before it was ready: it goes as soon as it is. A refusing sound had been all there was, and he pressed again (2026-12-31). */
  let queued = false
  /** Those he has sent the guests away from. */
  const cleared = new Set<number>()
  const clears = (): void => {
    const { to } = clearing(), had = to && threats.find((x) => x.beast.id === to.beast)?.danger
    if (inside() && e.tick < e.callsAt) { queued = true; return sound.play('ui.pick', 0.6) }
    queued = false
    if (!to) { bar.refused(); return sound.play('ui.refuse', 0.6) }
    if (!give({ kind: 'clear', at: to.at })) return bar.refused()
    cleared.add(to.beast)
    clearRing.cleared(to.beast)
    won = had ? { beast: to.beast, had: had.seconds, tick: e.tick } : null
    meant = null
  }
  /** A click on guests, with no team chosen, clears the place about them. */
  const guestsAt = (p: { x: number; y: number }): Spot | null => {
    const at = onGround(lens, p)
    return e.guests.some((g) => { const q = onScreen(lens, g.at); return about(g) && Math.hypot(q.x - p.x, q.y - 9 * u - p.y) < GRAB_GUEST * u }) && inRing(e, at) > 0 ? at : null
  }
  const inBar = (target: EventTarget | null): boolean => target instanceof Element && target.closest('.ctl-bar') !== null
  /** Whether a point of this screen's own picture is on a thing of its bar. */
  const isOn = (el: HTMLElement, p: { x: number; y: number }): boolean => {
    let x = 0, y = 0
    for (let at: HTMLElement | null = el; at && at !== root; at = at.offsetParent as HTMLElement | null) { x += at.offsetLeft; y += at.offsetTop }
    return p.x >= x && p.x <= x + el.offsetWidth && p.y >= y && p.y <= y + el.offsetHeight
  }
  /** The card at such a point. */
  const cardAt = (p: { x: number; y: number }): HTMLElement | undefined => [...bar.cards.values()].find((el) => isOn(el, p))
  /**
   * 530 (far-11, 2026-12-27: the first press on EVACUATE "was refused and did not say why"): as the glass comes up it hangs in a layer that no pointer reaches, and a button waited there for a click of the page's that
   * never came. So these are pressed as the cards are, by where they look to be. `answered`: the one just pressed so; the page's own click on it, if there is one after all, is the same press.
   */
  let answered: HTMLElement | null = null
  const presses = (el: HTMLElement): void => { if (el === bar.clear) clears(); else loads(el === bar.arms.stun ? 'stun' : 'lethal') }
  const buttons = [bar.clear, bar.arms.stun, bar.arms.lethal]
  const clicked = (el: HTMLElement): void => { if (answered !== el) presses(el); answered = null }
  const onDown = (ev: PointerEvent): void => {
    if (!holder.contains(ev.target as Node)) return
    const taken = takenAs(beat, t)
    // A click on the result has read it, and one more is back at the desk at once; not one that was meant for the map as the result came.
    if (taken === 'read') { if (!(ev.target instanceof Element && ev.target.closest('.b-ask'))) read = true; return }
    // And one on the loading has seen it.
    if (taken === 'seen') return bills()
    if (beat === 'back' && !waiting && read) { t = TURN_SECONDS; return }
    // While the chair turns there is nothing under the hand: heard, and no more.
    if (taken === 'turns') return sound.play(TURNS_SOUND, 0.35)
    if (taken !== 'glass') return
    ev.preventDefault()
    const may = means(ev), p = may.find((q) => cardAt(q) !== undefined || unitNear(q) !== null || beastNear(q) !== null || gateNear(q) !== null) ?? may[0]!, here = { x: ev.clientX, y: ev.clientY }
    point = p
    page = here
    answered = null
    if (rising() && ev.button === 0) {
      const button = buttons.find((el) => may.some((q) => isOn(el, q)))
      // The page cannot say yet that the pointer is on it (`onMove`), and its first step there is no coming back to it.
      if (button) { clearRing.over(button === bar.clear); answered = button; presses(button); return }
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
    if (inBar(ev.target)) return
    if (ev.button === 0 && picture.onLabel(p)) return clears()
    ordered_ = here
    const unit = unitNear(p), beast = beastNear(p), gate = gateNear(p), id = choice.now(), guests = id === null && ev.button === 0 ? guestsAt(p) : null
    if (ev.button === 2) { if (id !== null) { sendTo(id, p); choice.sent() } return }
    if (beast !== null) {
      const who = id ?? soonest(e.beasts[beast]!)
      meant = beast
      if (who === null) return sound.play('ui.refuse', 0.5)
      give({ kind: 'send', unit: who, aim: { beast } })
      if (id !== null) choice.sent()
      return
    }
    if (gate !== null) return void give({ kind: 'gate', gate, shut: !e.gatesNow[gate]!.shut })
    if (unit !== null && unit !== id) { held = unit; pressed = here; sound.play('ui.pick', 0.6); return }
    // Guests he clicks on while the button is not ready: as a press on it.
    if (guests) return void (e.tick < e.callsAt ? clears() : give({ kind: 'clear', at: guests }))
    if (id !== null) { sendTo(id, p); choice.sent() }
  }
  const onMove = (ev: PointerEvent): void => {
    point = onRoot(ev)
    page = { x: ev.clientX, y: ev.clientY }
    const at = document.elementFromPoint(ev.clientX, ev.clientY)
    overBar = inBar(at)
    clearRing.over(at !== null && bar.clear.contains(at))
    overGun = bar.arms.stun.contains(at) ? 'stun' : bar.arms.lethal.contains(at) ? 'lethal' : null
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
    if (ev.repeat) return
    const taken = takenAs(beat, t)
    if (taken === 'seen' && (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ')) return bills()
    if (taken === 'read' && (ev.key === 'Escape' || ev.key === 'Enter')) read = true
    if (taken !== 'glass' || ev.metaKey || ev.ctrlKey) return
    // The teams' own keys, from the left.
    const id = Number(bar.root.querySelectorAll<HTMLElement>('.ctl-card')[Number(ev.key) - 1]?.dataset.unit ?? NaN)
    if (ev.code === 'KeyS') loads('stun')
    else if (ev.code === 'KeyL') loads('lethal')
    else if (ev.code === 'KeyC') clears()
    else if (usable(id)) choice.press(id)
    else if (ev.key === 'Escape') { held = null; choice.letGo() }
  }
  for (const el of buttons) el.addEventListener('click', () => { clicked(el); el.blur() })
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
    const moved = held === null || !pressed || Math.hypot(page.x - pressed.x, page.y - pressed.y) >= 8 * u, again = ordered_ === null || Math.hypot(page.x - ordered_.x, page.y - ordered_.y) > 14 * u
    if (again) ordered_ = null
    const p = point && !overBar && moved && beat === 'fight' && again ? point : null
    const beast = p ? beastNear(p) : null, gate = p && held === null && beast === null ? gateNear(p) : null, id = held ?? choice.now()
    // The ring that a press on the button would clear, or a click on those under the pointer.
    const button = clearRing.of(e, clearing()), under = p && id === null && beast === null && gate === null && over === null ? guestsAt(p) : null, ring: Ring | null = beat !== 'fight' ? null : button.hand ? button.ring : under && { at: under, metres: CLEAR.metres, left: 0, told: false }
    if (ring) return { unit: null, at: ring.at, beast: null, seconds: null, gate: null, clears: ring, over }
    // How far the gun he rests on reaches: to the animal a press on it is for, from whoever would go or is after it.
    const gun = overGun && beat === 'fight' ? guns().find((g) => g.arms === overGun) : undefined
    if (gun) return { unit: id ?? (gun.sent ? mine.find((x) => armed(x) && x.aim && 'beast' in x.aim && x.aim.beast === gun.beast.id)?.id : soonest(gun.beast)) ?? null, at: gun.beast.at, beast: gun.beast.id, seconds: null, gate: null, clears: null, over, gun: gun.arms }
    const whom = id !== null && overBar && beat === 'fight' && armed(e.units[id]!) && e.units[id]!.aim === null ? nextFor(e, meant) : null
    if (whom) return { unit: id, at: whom.at, beast: whom.id, seconds: null, gate: null, clears: null, over, next: true }
    const unit = id ?? (beast !== null ? soonest(e.beasts[beast]!) : null)
    return { unit, at: p && gate === null && (id !== null || beast !== null) ? onGround(lens, p) : null, beast, seconds: unit !== null && beast !== null ? soonFor(e.units[unit]!, e.beasts[beast]!) : null, gate, clears: null, over }
  }
  /** On a park's first break, until he has done it: what a hand does here (his, 2026-12-19: tutorials only as they are needed; no words). For one that hunts the click on it; for a quiet one the button that clears. */
  const teaches = park.breakouts.length === 0 || c.kind === 'first'
  /** Guards have been sent, by him or by themselves (escape.ts `goThemselves`): what a click does need not be said any more. */
  const onTheirWay = (): boolean => e.orders.some((o) => o.order.kind === 'send') || e.units.some((x) => x.kind === 'team' && x.used)
  const quietOne = (): Beast | undefined => e.beasts.find((b) => loose(b) && b.wild.nature === 'grazer')
  const shown = (): Shown | null => {
    if (!teaches || beat !== 'fight' || t < 1.6 || held !== null) return null
    const calm = quietOne(), hunts = e.beasts.find((b) => loose(b) && b !== calm), from = { x: width / 2, y: height - 120 * u }, at = ((t - 1.6) % 2.4) / 2.4
    if (hunts) return onTheirWay() ? null : { from, to: picture.beastAt(e, hunts, 1), t: at }
    // Only to a button that does something: with the zoo closed there was nobody to send away, and it pointed at a grey one (2027-01-01).
    if (!calm || e.orders.some((o) => o.order.kind === 'clear') || !clearsNow()) return null
    const b = bar.clear.getBoundingClientRect()
    return { from: { x: b.left - 180 * u, y: b.top - 120 * u }, to: { x: b.left + b.width / 2, y: b.top + b.height / 2 }, t: at }
  }
  /** What is called over CLEAR, of a quiet one whenever the button would send away its people, and till it has. */
  const calls = (): string | null => {
    const calm = quietOne()
    return calm && !cleared.has(calm.id) && e.tick >= e.callsAt && clearsNow()?.beast === calm.id ? CALLS.quiet(calm.name) : null
  }
  /** And by the animal itself the first time of all, until somebody has been sent. */
  const asks = (): { readonly beast: number; readonly text: string } | null => {
    const it = inside() && !big && first && !onTheirWay() && calls() === null && mine.some((x) => usable(x.id)) ? e.beasts.find((b) => loose(b) && b.wild.nature !== 'grazer') : undefined
    return it ? { beast: it.id, text: CALLS.send(it.name) } : null
  }
  /** Seconds of the loading that have been seen: under the closing card it stands as it was left. */
  let fetched = 0
  /** The closing card comes up. */
  const bills = (): void => { beat = 'bill'; t = 0; sound.play('island.coin') }
  const paint = (): void => {
    // A play-test's step shows its last frame alone (tools/proof/stepClock.ts).
    if (beat === 'fight' && (window as { __handClock?: { readonly unseen?: boolean } }).__handClock?.unseen) return
    const k = mapEl.getContext('2d')!
    const ratio = mapEl.width / width
    k.setTransform(ratio, 0, 0, ratio, 0, 0)
    // From the moment it can be pressed (`inside`), and not only once it has stopped moving: "already leaving" had stood on CLEAR till then (2026-12-31).
    const can = inside(), { to, grey } = clearing()
    if ((beat === 'fetch' || beat === 'bill') && e.beasts.some((b) => b.fate === 'carried')) picture.fetch(k, e, (fetched = beat === 'fetch' ? Math.min(t, FETCH.all) : fetched), clock)
    else picture.draw(k, e, Math.min(1, acc * CONTROL_TICKS), clock, hand(), threats, shown(), can ? clearRing.of(e, clearing()).ring : null, wonNow(), asks())
    bar.sync(e, held ?? chosen(), armsNow(), !can ? null : to ? { by: e.beasts[to.beast]!.name } : grey, queued, new Map(unsent().map(([x, b]): readonly [number, Waits] => [x.id, { beast: b, ...scout.of(x, b) }])), stopsIn())
    bar.calls(calls())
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
      // While the chair turns there is nothing to click, and no arrow over the wall and the coat.
      holder.style.cursor = inside() || beat === 'fetch' || beat === 'bill' ? '' : 'none'
      clock += seconds
      t += seconds
      figures.more(AHEAD.here)
      if (beat !== 'bill' && beat !== 'back') {
        const until = performance.now() + AHEAD.scout
        moreAhead(e, () => performance.now() < until)
        scout.more(AHEAD.scout, unsent(), guns())
      }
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
        // Nor with nobody left to send and nobody to be had (day-4, D149: "a minute and a half with nothing left to do").
        if (!e.beasts.some(loose)) choice.rests()
        calm = nobodyLeft(e) && !e.guests.some(about) ? calm + seconds : 0
        acc += seconds * (calm > QUICK.after ? QUICK.rate : 1)
        while (acc >= 1 / CONTROL_TICKS && !e.over) {
          picture.before(e)
          stepEscape(e)
          if (queued && e.tick >= e.callsAt) { if (clearing().to) clears(); else queued = false }
          // What it won is of a hunt that is over.
          if (won && e.events.some((h) => h.kind === 'killed' && h.beast === won!.beast)) won = null
          picture.take(e.events, clock)
          sound.happenings(e, e.events)
          threats = threatsOf(e)
          sound.red(threats.reduce<number | null>((n, x) => (x.danger && x.danger.guests.length && x.danger.kind !== 'out' ? Math.min(n ?? Infinity, x.danger.seconds) : n), null))
          acc -= 1 / CONTROL_TICKS
        }
        // Never under a hand that is holding something: the ground would slide away from where it points.
        if (big) {
          if (goes(big)) return 'open'
        } else if (e.over) {
          held = null
          choice.letGo()
          result = resultOf(e)
          if (e.beasts.some((b) => b.fate === 'carried')) { beat = 'fetch'; t = 0; sound.play('truck.arrive', 0.6) } else bills()
        }
        const wide = held === null ? widened(e, lens, box, NEAREST * u) : null
        if (wide) show(wide)
        paint()
      } else if (beat === 'fetch') {
        acc = 1
        paint()
        if (t >= FETCH.all) bills()
      } else if (beat === 'bill') {
        acc = 1
        paint()
        bar.bill(result!, talk ? toldAfter(talk.now, talk.tick, result!) : null)
        if (read) bar.billRead()
        // It stands till he goes back: for three seconds of time run on it was never seen (two players, 2026-12-30).
        if (read) {
          beat = 'back'
          t = 0
          waiting = true
          stage.setPrint(null)
          host.overlay.style.visibility = ''
          done(result!)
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
