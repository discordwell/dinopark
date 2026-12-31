/**
 * The control screen's picture while a break runs: over the still map the gates and what is cleared, whom each animal is after, where the teams
 * drive, the figures, and the three numbers of seconds (core/control/forecast.ts), each with a clock, in the colour of whose it is, and over an animal with
 * what happens when they are over. The red one is the largest thing on the screen and lies over everything else.
 */
import { CONTROL_TICKS, GUNS, TEAM } from '../../core/data/control.ts'
import { goneIn, hasIn, stopIn, stopsLaterBy } from '../../core/control/ahead.ts'
import type { Ring } from '../../core/control/crowd.ts'
import { dangerOf, type Danger } from '../../core/control/forecast.ts'
import { shutBy } from '../../core/control/gateWork.ts'
import { far, footing, lengthOf, wayTo, type Spot } from '../../core/control/ground.ts'
import { armed, loose, onFoot, reachOf, type Beast, type Escape, type Happening, type Unit } from '../../core/control/state.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { onScreen, type Lens } from '../../core/view/controlFrame.ts'
import { BEAST_IS, GATE_IS, KEEPERS_GO, LATER, NEEDS_DARTS, STILL_IN, WILL } from '../../core/view/controlWords.ts'
import { CAUSE_IS } from '../../core/view/outWords.ts'
import { MANEATER_TAG } from '../../core/view/runWords.ts'
import type { Figure, FigureName, Figures } from './figures.ts'
import { clipSeconds, framesOf } from './figures.ts'
import { GONE_PATH, LARGER, LOOK, clockOf, saidIn, type Tint } from './look.ts'
import type { Standing } from './map.ts'

type Ctx = CanvasRenderingContext2D
interface Point { x: number; y: number }
const rgba = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`

/** The first time of all, what a hand does here, drawn over and over until it has: from a place on the page to one on the ground. */
export interface Shown {
  readonly from: Point
  readonly to: Point
  /** 0 to 1 along it, again and again. */
  readonly t: number
}

/** What the hand is on, for the picture. */
export interface Hand {
  /** The team held, chosen, or the one that would go to the animal under the pointer. */
  readonly unit: number | null
  readonly at: Spot | null
  readonly beast: number | null
  /** Seconds till that team could fire at that animal. */
  readonly seconds: number | null
  readonly gate: number | null
  /** The ring he is about to clear. */
  readonly clears: Ring | null
  /** The team whose card, or whose figure, the pointer is over. */
  readonly over: number | null
}

interface Flash { readonly born: number; readonly h: Happening }

/** What an animal is about to do, and when those who are after it have stopped it: worked out once a tick for the picture, the sound and the bar. */
export interface Threat { readonly beast: Beast; readonly danger: Danger | null; readonly stop: ReturnType<typeof stopIn>; /** It has somebody before it is stopped, or nobody is after it at all: as it stands he dies. */ readonly late: boolean }
export const threatsOf = (e: Escape): readonly Threat[] => e.beasts.map((beast) => {
  // Of one that runs it is known: "Gone in 27 s" had stood beside "Asleep in 35 s", and it was asleep.
  const now = dangerOf(e, beast), gone = now?.kind === 'out' ? goneIn(e, beast) : null, danger = now?.kind !== 'out' ? now : gone === null ? null : { ...now, seconds: gone }, stop = stopIn(e, beast)
  return { beast, danger, stop, late: danger !== null && danger.kind !== 'out' && danger.guests.length > 0 && danger.seconds < (stop?.seconds ?? Infinity) }
})

/** How far over its feet an animal's body goes, in pixels at 720 high: its name stands there, and a click anywhere on it is a click on it. */
export const tallOf = (b: Beast): number => (b.wild.large ? 58 : 40)

export interface Picture {
  /** What the last tick did, to be drawn for as long as it shows. */
  take(events: readonly Happening[], now: number): void
  /** Where everything stood before the tick that is being drawn towards. */
  before(e: Escape): void
  draw(c: Ctx, e: Escape, k: number, now: number, hand: Hand, threats: readonly Threat[], shown: Shown | null, clears: Ring | null, won?: { readonly beast: number; readonly seconds: number } | null): void
  /** Where a team's figure is drawn now, for the pointer. */
  unitAt(e: Escape, u: Unit, k: number): Point
  beastAt(e: Escape, b: Beast, k: number): Point
  gateAt(e: Escape, n: number): Point
  /** Whether a point is on the words under the ring, while a press would do something for them: they look like the button's, and are clicked like it. */
  onLabel(p: Point): boolean
}

/** Seconds for which its name says why it is out, as the screen comes up. */
const WHY_FOR = 10
/** Seconds ahead from which what an animal is about to do is shown. */
const SHOWN = 60
/** Seconds a dart is seen to fly, a live round's line stands, and the rest of the picture is dim round somebody who has died. */
const SHOT = { dart: 0.34, round: 0.16, lands: 0.4 } as const
const DIES = 1.15

/** `numbers`: a numeral for a team that has one like it, the same on its card and beside it on the map. */
export function createPicture(numbers: ReadonlyMap<number, string>, lens: () => Lens, base: () => { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[] }, figures: Figures, size: () => { w: number; h: number; u: number }): Picture {
  let flashes: Flash[] = []
  const was = new Map<string, Spot>()
  const lerp = (key: string, at: Spot, k: number): Spot => { const a = was.get(key); return a && far(a, at) < 12 ? { x: a.x + (at.x - a.x) * k, y: a.y + (at.y - a.y) * k } : at }
  const strideOf = new Map<string, number>(), parked = new Map<number, Spot>()
  let lastNow = 0
  const GONE = new Path2D(GONE_PATH)
  let labelled: Point | null = null
  const ring = (c: Ctx, v: Lens, s: Spot, metres: number): void => {
    const p = onScreen(v, s)
    c.beginPath()
    c.ellipse(p.x, p.y, metres * v.k, metres * v.k * 0.5, 0, 0, Math.PI * 2)
  }
  const line = (c: Ctx, v: Lens, spots: readonly Spot[]): void => {
    c.beginPath()
    spots.forEach((s, i) => { const p = onScreen(v, s); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
  }
  const stamp = (c: Ctx, f: Figure, p: Point, px: number): { x: number; y: number; w: number } => {
    const w = f.metres * px
    c.drawImage(f.sheet, f.x, f.y, f.side, f.side, p.x - w / 2, p.y - w * f.foot, w, w)
    return { x: p.x - w / 2, y: p.y - w * f.foot, w }
  }

  return {
    before(e) {
      for (const b of e.beasts) was.set(`b${b.id}`, b.at)
      for (const u of e.units) { was.set(`u${u.id}`, u.at); was.set(`t${u.id}`, u.truck) }
      for (const g of e.guests) was.set(`g${g.id}`, g.at)
    },
    take(events, now) {
      for (const h of events) if (h.kind !== 'scream') flashes.push({ born: now, h })
      if (flashes.length > 300) flashes = flashes.slice(-200)
    },
    unitAt: (_e, u, k) => onScreen(lens(), lerp(`u${u.id}`, u.at, k)),
    beastAt: (_e, b, k) => onScreen(lens(), lerp(`b${b.id}`, b.at, k)),
    gateAt: (e, n) => onScreen(lens(), e.gates[n]!.at, 4),
    onLabel: (p) => { const { u: ui } = size(); return labelled !== null && Math.abs(p.x - labelled.x) < 78 * ui && p.y > labelled.y - 30 * ui && p.y < labelled.y + 4 * ui },
    draw(c, e, k, now, hand, threats, shown, clears, won = null) {
      const v = lens(), { w, h, u: ui } = size(), map = base()
      const lerpRing = (r: Ring, share: number): Spot => { const b = e.beasts.find((x) => x.at === r.at), g = b ? undefined : e.guests.find((x) => x.at === r.at); return b ? lerp(`b${b.id}`, b.at, share) : g ? lerp(`g${g.id}`, g.at, share) : r.at }
      const atOf = (b: Beast): Spot => lerp(`b${b.id}`, b.at, k), unitSpot = (u: Unit): Spot => lerp(`u${u.id}`, u.at, k)
      /** What is written last, over everything. */
      const last: (() => void)[] = []
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
      c.drawImage(map.canvas, 0, 0, w, h)
      flashes = flashes.filter((f) => now - f.born < 2)

      // ---- one ring, about whom it is after or about a quiet one, with how many are in danger in it: green and dashed while a press on CLEAR would send them away, white and whole once they are on their way. Each press had
      // left another, with its own number (2026-12-31). Under the pointer it is the place he would clear.
      const round = hand.clears ?? clears
      labelled = null
      if (round) {
        const at = lerpRing(round, k), p = onScreen(v, at), colour = round.told && !hand.clears ? LOOK.people : LOOK.gate
        ring(c, v, at, round.metres)
        c.fillStyle = rgba(colour, hand.clears ? 0.2 : round.told ? 0.06 : 0.08 + 0.04 * Math.sin(now * 5))
        c.fill()
        c.strokeStyle = rgba(colour, round.told && !hand.clears ? 0.6 : 0.95)
        c.lineWidth = (hand.clears ? 3 : 2.2) * ui
        if (!round.told && !hand.clears) c.setLineDash([3 * ui, 6 * ui])
        c.stroke()
        c.setLineDash([])
        if (round.left > 0) {
          // Clear of what stands under an animal, and of the bar.
          let y = p.y + round.metres * v.k * 0.5 + 20 * ui
          for (const { beast: b } of threats) { const q = onScreen(v, atOf(b)); if (Math.abs(q.x - p.x) < 130 * ui && y > q.y + 6 * ui && y < q.y + 52 * ui) y = q.y + 54 * ui }
          const to = { x: p.x, y: Math.min(h - 104 * ui, y) }
          if (!round.told) labelled = to
          last.push(() => plate(c, STILL_IN(round.left, round.told), to, 1.5 * ui, colour, 1))
        }
      }

      // ---- the gates.
      e.gates.forEach((g, n) => {
        const is = e.gatesNow[n]!, shut = shutBy(is, e.tick + k), on = hand.gate === n, colour = is.broken ? LOOK.dim : LOOK.gate
        const [a, b] = g.posts, end = { x: a.x + (b.x - a.x) * shut, y: a.y + (b.y - a.y) * shut }
        c.strokeStyle = rgba(colour, on || shut ? 1 : 0.85)
        c.lineCap = 'round'
        for (const s of [a, b]) { const p = onScreen(v, s), q = onScreen(v, s, is.broken ? 4 : 9); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x + (is.broken ? 4 * ui : 0), q.y); c.lineWidth = (on ? 6 : 4.4) * ui; c.stroke() }
        if (shut > 0) for (const up of [2, 4.6, 7.2]) { const p = onScreen(v, a, up), q = onScreen(v, end, up); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.lineWidth = 2.6 * ui; c.stroke() }
        else if (!is.broken) { c.setLineDash([2 * ui, 6 * ui]); line(c, v, [a, b]); c.lineWidth = 1.4 * ui; c.strokeStyle = rgba(colour, on ? 0.9 : 0.4); c.stroke(); c.setLineDash([]) }
        c.lineCap = 'butt'
        if (on) { const p = onScreen(v, g.at); last.push(() => plate(c, is.broken ? GATE_IS.broken : is.shut ? GATE_IS.shut : GATE_IS.open, { x: p.x, y: p.y + 30 * ui }, ui, LOOK.gate, 1)) }
      })

      // ---- the first look: rings that close on what is out.
      if (e.tick < 26) for (const b of e.beasts) {
        const t = Math.min(1, ((e.tick + k) / CONTROL_TICKS) / 1.5)
        ring(c, v, atOf(b), 10 + 150 * (1 - t) * (1 - t))
        c.strokeStyle = rgba(LOOK.out, 0.75)
        c.lineWidth = 2.4 * ui
        c.stroke()
      }

      // ---- whom each of them is after, or where it will bolt: a line that flows to him, and a ring round him that shuts as his seconds go.
      for (const { beast: b, danger: d, late } of threats) {
        if (!d || d.seconds > SHOWN) continue
        // Those it will have; and whoever it is that the line goes to, where he is now and not where he was when it last looked.
        const goes = d.kind === 'men' ? unitSpot(e.units[b.preyUnit]!) : null, had = goes ? [goes] : d.guests.slice(0, 4).map((id) => lerp(`g${id}`, e.guests[id]!.at, k)), after = d.kind === 'bolts' || d.kind === 'out' ? d.line.at(-1)! : had[0]!
        const way = [atOf(b), ...d.line.slice(1, -1), after], near = Math.max(0, 1 - d.seconds / 12), shuts = 5 + 15 * Math.min(1, d.seconds / 20)
        line(c, v, way)
        if (d.kind === 'bolts') { c.lineWidth = b.wild.reach * 1.6 * v.k; c.strokeStyle = rgba(LOOK.out, 0.1 + 0.22 * near); c.lineCap = 'round'; c.stroke(); line(c, v, way); c.lineCap = 'butt' }
        c.strokeStyle = rgba(LOOK.out, late ? 0.95 : 0.55 + 0.3 * near)
        c.lineWidth = (late ? 3.4 : 2.2) * ui
        c.setLineDash([9 * ui, 7 * ui])
        c.lineDashOffset = -now * (24 + 60 * near)
        c.stroke()
        c.setLineDash([])
        for (const s of had) {
          ring(c, v, s, shuts)
          c.fillStyle = rgba(LOOK.out, 0.16 + 0.2 * near + (late ? 0.08 * Math.sin(now * 9) : 0))
          c.fill()
          c.strokeStyle = LOOK.out
          c.lineWidth = (late ? 3.4 : 2.4) * ui
          c.stroke()
        }
        head(c, onScreen(v, way.at(-2)!), onScreen(v, after), had.includes(after) ? shuts * v.k : 0, LOOK.out, ui)
        if (d.kind === 'out') last.push(() => {
          const p = onScreen(v, e.exit), s = 15 * ui
          c.save()
          c.translate(p.x, p.y - 30 * ui)
          c.fillStyle = rgba(LOOK.glass, 0.85)
          c.strokeStyle = LOOK.out
          c.lineWidth = 1.5 * ui
          c.beginPath(); c.rect(-s * 1.2, -s * 1.05, s * 2.4, s * 2.1); c.fill(); c.stroke()
          c.scale(s / 12, s / 12)
          c.translate(-12.5, -12)
          c.lineWidth = 2.4
          c.lineCap = c.lineJoin = 'round'
          c.stroke(GONE)
          c.restore()
        })
      }

      // ---- where the teams drive, and how far those who stand can fire.
      for (const u of e.units) {
        if (u.kind === 'keepers' || u.comesAt > e.tick) continue
        const from = unitSpot(u)
        if (u.aim && armed(u) && (u.mode === 'ride' || u.mode === 'board' || u.mode === 'walk')) {
          const to = 'spot' in u.aim ? u.aim.spot : atOf(e.beasts[u.aim.beast]!)
          line(c, v, [from, ...u.way, ...(u.way.length ? [] : [to])])
          c.strokeStyle = rgba(LOOK.crew, 0.6)
          c.lineWidth = 2 * ui
          c.setLineDash([7 * ui, 6 * ui])
          c.lineDashOffset = -now * 26
          c.stroke()
          c.setLineDash([])
          if ('spot' in u.aim) { ring(c, v, to, 5); c.lineWidth = 1.6 * ui; c.stroke() }
        }
        if (u.mode === 'stand' && armed(u)) { ring(c, v, from, reachOf(e, u.arms)); c.strokeStyle = rgba(u.arms === 'lethal' ? LOOK.round : LOOK.asleep, 0.5); c.lineWidth = 1.4 * ui; c.stroke() }
      }

      // ---- the hand: which team would go, by which road, and when it could fire.
      if (hand.unit !== null && hand.at && !hand.clears) {
        const u = e.units[hand.unit]!, beast = hand.beast === null ? null : e.beasts[hand.beast]!, from = unitSpot(u)
        const to = beast ? atOf(beast) : footing(e.ground, 'truck', hand.at), way = wayTo(e.ground, 'truck', from, to), seconds = beast ? hand.seconds ?? Infinity : lengthOf(from, way) / TEAM.truck + TEAM.down
        line(c, v, [from, ...way])
        c.strokeStyle = LOOK.crew
        c.lineWidth = 2.6 * ui
        c.stroke()
        if (beast) { ring(c, v, to, 13); c.lineWidth = 3 * ui; c.stroke() } else { ring(c, v, to, reachOf(e, u.arms)); c.fillStyle = rgba(LOOK.crew, 0.1); c.fill(); c.lineWidth = 1.5 * ui; c.stroke() }
        const p = onScreen(v, to)
        last.push(() => countdown(c, seconds, { x: p.x, y: p.y + 58 * ui }, 21 * ui, ui, LOOK.crew, { word: WILL.guards, solid: true, mid: true }))
      }

      // ---- the figures, back to front, with what stands before them drawn over them again.
      interface Item { readonly depth: number; readonly p: Point; readonly f: Figure; readonly px: number; readonly ghost: boolean }
      const items: Item[] = []
      const put = (at: Spot, name: FigureName, pose: string, key: string, face: Spot, tint: Tint, more: { variant?: number; pace?: number; ghost?: boolean; small?: number } = {}): void => {
        const frames = framesOf(name, pose)
        let frame = 0
        if (frames > 1) {
          const t = (strideOf.get(key) ?? (key.charCodeAt(1) * 0.37) % 1) + (more.pace ?? 1) * (now - lastNow)
          strideOf.set(key, t)
          frame = Math.floor((t / clipSeconds(name, pose)) * frames)
        }
        items.push({ depth: at.x + at.y, p: onScreen(v, at), f: figures.get(name, pose, frame, face, tint, more.variant ?? 0), px: figures.pixels(name) * ui * LARGER * (more.small ?? 1), ghost: more.ghost ?? false })
      }
      for (const g of e.guests) {
        if (g.mood === 'safe') continue
        const at = lerp(`g${g.id}`, g.at, k)
        // He lies where he fell, and is no longer one of the white ones.
        if (g.mood === 'dead') { put(at, 'guest', 'down', `g${g.id}`, g.face, 'home', { variant: g.id % 3, ghost: true }); continue }
        const a = was.get(`g${g.id}`), moving = a !== undefined && far(a, g.at) > 0.03
        // Running they are drawn running; behind something, or stock still, they are down on their heels.
        const flees = g.mood === 'run' || g.mood === 'clear' || g.mood === 'hide' || g.mood === 'go'
        put(at, 'guest', !moving ? 'stand' : flees ? 'run' : 'walk', `g${g.id}`, g.face, 'people', { variant: g.id % 3, pace: g.mood === 'run' ? 1.7 : flees ? 1.3 : 1, ...(!moving && (g.mood === 'hide' || g.mood === 'freeze') ? { small: 0.7 } : {}) })
      }
      for (const b of e.beasts) {
        if (b.fate === 'gone') continue
        const at = atOf(b), asleep = b.mood === 'asleep', calm = asleep || b.mood === 'follow' || b.mood === 'in' || b.fate === 'home' || b.fate === 'carried'
        const pose = b.fate === 'dead' ? 'dead' : asleep ? 'sleep' : b.mood === 'over' ? 'eat' : b.pace > 0.3 ? 'run' : 'stand'
        put(at, b.species, pose, `b${b.id}`, b.face, b.fate === 'dead' ? 'home' : calm ? 'asleep' : 'out', { pace: Math.max(0.4, b.pace / b.wild.run) * (b.wild.large ? 0.75 : 1), ghost: true, variant: figures.of(b.pen) })
      }
      for (const u of e.units) {
        if (u.comesAt > e.tick) continue
        const at = unitSpot(u), chosen = hand.unit === u.id && !hand.clears
        if (chosen || hand.over === u.id) { ring(c, v, at, chosen ? 11 : 11 + 2 * Math.sin(now * 9)); c.strokeStyle = LOOK.crew; c.lineWidth = 3 * ui; c.stroke() }
        const foot = onFoot(u) || u.mode === 'board', p = onScreen(v, at), numeral_ = numbers.get(u.id)
        if (numeral_) last.push(() => tag(c, numeral_, { x: p.x + 24 * ui, y: p.y - 20 * ui }, ui))
        if (u.kind === 'keepers') {
          // They cannot be sent: gray as the animals in their pens are, figure and name. In the guards' amber they were clicked, while a guest died (2026-12-29).
          put(at, 'keepers', foot && u.moved > 0.4 ? 'walk' : 'stand', `u${u.id}`, u.face, 'home', { ghost: true })
          // Whom they go to, with their way there, as long as somebody is out for them: a sign and no name to press.
          const to = u.mode === 'lead' ? undefined : e.beasts.filter((b) => loose(b) && b.wild.nature === 'grazer').sort((a, b) => far(a.at, u.at) - far(b.at, u.at))[0]
          if (to) {
            line(c, v, [at, ...(u.way.length ? u.way : [atOf(to)])]); c.strokeStyle = rgba(LOOK.name, 0.5); c.lineWidth = 1.4 * ui; c.setLineDash([2 * ui, 6 * ui]); c.stroke(); c.setLineDash([])
            last.push(() => { c.font = `600 ${11 * ui}px ${LOOK.font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = LOOK.name; c.fillText(KEEPERS_GO(to.name), p.x, p.y + 20 * ui) })
          }
          if (u.mode === 'lead' && u.beast >= 0) { line(c, v, [at, atOf(e.beasts[u.beast]!)]); c.strokeStyle = rgba(LOOK.name, 0.9); c.lineWidth = 1.4 * ui; c.stroke() }
          continue
        }
        if (!foot) { put(at, 'truck', u.used ? 'ride' : 'park', `t${u.id}`, u.used ? u.face : { x: 0, y: 1 }, 'crew', { ghost: true }); parked.set(u.id, u.face); continue }
        put(lerp(`t${u.id}`, u.truck, k), 'truck', 'park', `t${u.id}`, parked.get(u.id) ?? u.face, 'crew', { ghost: true })
        put(at, 'team', u.moved > 0.4 ? 'walk' : u.mode === 'stand' ? 'shoot' : 'stand', `u${u.id}`, u.face, armed(u) ? 'crew' : 'home', { pace: 1.2, ghost: true })
      }
      items.sort((a, b) => a.depth - b.depth)
      for (const it of items) {
        const b = stamp(c, it.f, it.p, it.px), over = standingIn(map.standing, v, b.x + b.w * 0.2, b.y + b.w * 0.2, b.x + b.w * 0.8, b.y + b.w * 0.95, it.depth)
        if (!over.length) continue
        for (const s of over) s.draw(c)
        if (it.ghost) { c.globalAlpha = 0.5; stamp(c, it.f, it.p, it.px); c.globalAlpha = 1 }
      }

      // ---- what is fired. A dart is seen to fly and to stick; a live round is a line that is there and gone.
      for (const f of flashes) {
        const t = now - f.born
        if (f.h.kind !== 'shot') continue
        const beast = e.beasts[f.h.beast]!, a = onScreen(v, f.h.from, 5), q = onScreen(v, f.h.arms === 'stun' ? atOf(beast) : f.h.to, beast.wild.large ? 9 : 5)
        if (f.h.arms === 'lethal') {
          if (t < SHOT.round) {
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(q.x, q.y)
            c.strokeStyle = rgba(LOOK.round, 1 - t / SHOT.round); c.lineWidth = 3.4 * ui; c.stroke()
            c.beginPath(); c.arc(a.x, a.y, (4 + 30 * t) * ui, 0, 7); c.fillStyle = rgba(LOOK.round, 0.8 * (1 - t / SHOT.round)); c.fill()
          }
          if (t < 0.7) { ring(c, v, f.h.from, GUNS.frightensM * (1 - (1 - t / 0.7) ** 2)); c.strokeStyle = rgba(LOOK.round, 0.45 * (1 - t / 0.7)); c.lineWidth = 2 * ui; c.stroke() }
        } else if (t < SHOT.dart) {
          const s = t / SHOT.dart, d = Math.max(1, Math.hypot(q.x - a.x, q.y - a.y)), x = a.x + (q.x - a.x) * s, y = a.y + (q.y - a.y) * s - Math.sin(s * Math.PI) * 14 * ui, ux = (q.x - a.x) / d, uy = (q.y - a.y) / d
          c.beginPath(); c.moveTo(x - ux * 15 * ui, y - uy * 15 * ui); c.lineTo(x, y)
          c.strokeStyle = LOOK.asleep; c.lineWidth = 3.4 * ui; c.stroke()
          c.beginPath(); c.arc(x - ux * 15 * ui, y - uy * 15 * ui, 3 * ui, 0, 7); c.fillStyle = LOOK.people; c.fill()
        } else if (t < SHOT.dart + SHOT.lands) {
          const s = (t - SHOT.dart) / SHOT.lands
          c.beginPath(); c.arc(q.x, q.y, (5 + 20 * s) * ui, 0, 7); c.strokeStyle = rgba(LOOK.asleep, 1 - s); c.lineWidth = 2.6 * ui; c.stroke()
        }
      }

      // ---- somebody has died: for a moment there is nothing else.
      const died = flashes.filter((f) => f.h.kind === 'killed' && now - f.born < DIES).at(-1)
      if (died && died.h.kind === 'killed') {
        const t = (now - died.born) / DIES, p = onScreen(v, died.h.at, 2), r = 74 * ui, dark = c.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r)
        const a = 0.8 * Math.min(1, t * 9) * Math.min(1, (1 - t) * 3)
        dark.addColorStop(0, 'rgba(4,6,7,0)')
        dark.addColorStop(1, `rgba(4,6,7,${a})`)
        c.fillStyle = dark
        c.fillRect(0, 0, w, h)
      }
      if (e.case.rain) rain(c, w, h, now, ui)

      // ---- the red frame: somebody will be had before anything on this ground stops it.
      if (threats.some((t) => t.late && t.danger!.seconds < 12)) {
        const a = COMFORT.flash < 1 ? 0.55 : 0.4 + 0.3 * Math.sin(now * 7)
        const edge = 9 * ui
        c.strokeStyle = rgba(LOOK.out, a)
        c.lineWidth = edge
        c.strokeRect(edge / 2, edge / 2, w - edge, h - edge)
      }

      for (const f of last) f()

      // ---- the seconds. Amber by each team that is seen on its way.
      for (const u of e.units) {
        if (u.kind !== 'team' || u.comesAt > e.tick || !u.aim || !('beast' in u.aim) || u.mode === 'stand' || u.mode === 'post' || !armed(u)) continue
        const b = e.beasts[u.aim.beast]!, p = onScreen(v, unitSpot(u)), q = onScreen(v, atOf(b))
        // Beside the animal already: the number is on its card, and here it would lie under the animal's own.
        if (Math.hypot(p.x - q.x, p.y - q.y) < 100 * ui) continue
        const has = hasIn(e, u)
        if (has && Number.isFinite(has.seconds)) countdown(c, has.seconds, { x: p.x, y: p.y - 24 * ui }, 19 * ui, ui, LOOK.crew, { mid: true })
      }
      // And over each animal its name, when it has them, and beside that when it is stopped. Those of two that stand together lie one over the other, each with a line down to its own (2026-12-31: nobody could read either).
      const lie: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }[] = []
      for (const { beast: b, danger: d, stop, late } of [...threats].sort((m, n) => onScreen(v, atOf(n.beast)).y - onScreen(v, atOf(m.beast)).y)) {
        if (b.fate === 'gone' || b.fate === 'home' || b.fate === 'carried') continue
        const p = onScreen(v, atOf(b)), ate = b.before.people + b.had, why = e.tick < WHY_FOR * CONTROL_TICKS ? e.case.whys?.[b.id] : undefined, name = `${b.name}${ate ? `, ${MANEATER_TAG(ate)}` : why ? `: ${CAUSE_IS[why]}` : ''}`.toUpperCase()
        const soon = d !== null && d.seconds < 15, big = (late && soon ? 44 + 4 * Math.sin(now * 9) * COMFORT.shake : late || soon ? 38 : 30) * ui, own = p.y - tallOf(b) * ui
        const x0 = p.x - 60 * ui, x1 = p.x + 175 * ui, high = 24 * ui + (loose(b) ? 46 * 1.5 * ui : 0)
        let y = own
        for (const o of lie) if (x0 < o.x1 && o.x0 < x1 && y - high < o.y1 && o.y0 < y) y = o.y0 - 5 * ui
        lie.push({ x0, x1, y0: y - high, y1: y })
        const apart = y < own - 1
        if (apart) { c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x, own + 14 * ui); c.strokeStyle = rgba(loose(b) ? LOOK.out : LOOK.asleep, 0.8); c.lineWidth = 1.6 * ui; c.stroke() }
        if (b.fate === 'dead') { plate(c, name, { x: p.x, y }, ui, LOOK.dim, 0.9); continue }
        if (!loose(b)) { plate(c, name, { x: p.x, y }, ui, LOOK.asleep, 1); if (b.mood in BEAST_IS) plate(c, BEAST_IS[b.mood as keyof typeof BEAST_IS], { x: p.x, y: p.y + 30 * ui }, ui, LOOK.asleep, 0.95); continue }
        plate(c, name, { x: p.x, y }, ui, LOOK.out, 1)
        const top = y - 21 * ui, left = p.x - 46 * ui
        const wide = d && d.seconds < SHOWN ? countdown(c, d.seconds, { x: left, y: top }, big, ui, LOOK.out, { word: WILL[d.kind], solid: late }) + 4 * ui : 0
        if (won?.beast === b.id && wide) plate(c, `+${Math.round(won.seconds)} s`, apart ? { x: left - 34 * ui, y: top } : { x: left + wide / 2, y: top - big * 1.55 }, 1.5 * ui, LOOK.gate, 1)
        if (stop) countdown(c, stop.seconds, { x: left + wide, y: top }, 30 * ui, ui, stop.arms === 'lethal' ? LOOK.round : LOOK.asleep, { word: WILL[stop.arms] })
        const slower = stop && stopsLaterBy(e, b)
        if (slower) plate(c, LATER.turned(b.name, Math.round(slower.seconds)), { x: p.x, y: p.y + 30 * ui }, ui, LOOK.asleep, 0.95)
        else if (b.wild.darts > 1 && b.downAt < 0 && (b.darts > 0 || stop?.arms === 'stun')) plate(c, NEEDS_DARTS(b.wild.darts), apart ? { x: p.x + (wideOf(c, name, ui) + wideOf(c, NEEDS_DARTS(b.wild.darts), ui)) / 2 + 4 * ui, y } : { x: p.x, y: p.y + 30 * ui }, ui, LOOK.asleep, 0.95)
      }

      if (shown) {
        const s = shown.t < 0.7 ? shown.t / 0.7 : 1, q = s * s * (3 - 2 * s), at = { x: shown.from.x + (shown.to.x - shown.from.x) * q, y: shown.from.y + (shown.to.y - shown.from.y) * q }
        c.globalAlpha = Math.min(1, shown.t * 6, (1 - shown.t) * 6)
        c.beginPath(); c.moveTo(shown.from.x, shown.from.y); c.lineTo(at.x, at.y)
        c.strokeStyle = rgba(LOOK.people, 0.5); c.lineWidth = 3 * ui; c.lineCap = 'round'; c.setLineDash([2 * ui, 8 * ui]); c.stroke(); c.setLineDash([]); c.lineCap = 'butt'
        if (s === 1) { c.beginPath(); c.ellipse(shown.to.x, shown.to.y, 26 * ui, 13 * ui, 0, 0, 7); c.strokeStyle = LOOK.people; c.stroke() }
        pointer(c, at, ui)
        c.globalAlpha = 1
      }
      lastNow = now
    },
  }
}

/**
 * A number of seconds with a clock that runs down beside it and, over it, what happens when they are over; its bottom at `p.y`, its left side at `p.x`, or its middle
 * with `mid`. Gives its width.
 */
function countdown(c: Ctx, seconds: number, p: Point, px: number, ui: number, colour: string, { word = '', solid = false, mid = false }: { readonly word?: string; readonly solid?: boolean; readonly mid?: boolean } = {}): number {
  const [n, unit = ''] = saidIn(seconds).split(' ') as [string, string?], number = `800 ${px}px ${LOOK.font}`, small = `700 ${px * 0.62}px ${LOOK.font}`, over = `700 ${Math.max(13 * ui, px * 0.4)}px ${LOOK.font}`
  const wide = (font: string, text: string): number => { c.font = font; return c.measureText(text).width }
  c.save()
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  const r = px * 0.34, gap = px * 0.2, pad = 7 * ui, wn = wide(number, n), row = r * 2 + gap + wn + (unit ? px * 0.14 + wide(small, unit) : 0)
  const w = Math.max(row, word ? wide(over, word) : 0) + pad * 2, up = word ? Math.max(13 * ui, px * 0.4) * 1.25 : 0, h = px * 0.98 + up + 4 * ui, x = p.x - (mid ? w / 2 : 0), base = p.y - px * 0.16 - 1 * ui
  c.fillStyle = solid ? colour : 'rgba(5,7,8,.84)'
  c.fillRect(x, p.y - h, w, h)
  c.fillStyle = c.strokeStyle = solid ? '#080202' : colour
  if (word) { c.font = over; c.fillText(word, x + pad, p.y - h + up * 0.9) }
  const at = { x: x + pad + r, y: base - px * 0.35 }
  c.lineWidth = Math.max(1.4 * ui, px * 0.07)
  c.beginPath(); c.arc(at.x, at.y, r, 0, Math.PI * 2); c.stroke()
  c.beginPath(); c.moveTo(at.x, at.y); c.arc(at.x, at.y, r * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clockOf(seconds)); c.closePath(); c.fill()
  c.font = number
  c.fillText(n, at.x + r + gap, base)
  c.font = small
  c.fillText(unit, at.x + r + gap + wn + px * 0.14, base)
  c.restore()
  return w
}

/** Where a line ends, on a ring round what it goes for or on that itself: a head on it, for which way it goes. */
function head(c: Ctx, from: Point, to: Point, round: number, colour: string, ui: number): void {
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  if (long < 1) return
  const x = (to.x - from.x) / long, y = (to.y - from.y) / long, stop = round / Math.hypot(x, y * 2)
  if (long < stop + 6 * ui) return
  const tip = { x: to.x - x * stop, y: to.y - y * stop }, s = 15 * ui
  c.beginPath()
  c.moveTo(tip.x, tip.y)
  c.lineTo(tip.x - x * s - y * s * 0.55, tip.y - y * s + x * s * 0.55)
  c.lineTo(tip.x - x * s + y * s * 0.55, tip.y - y * s - x * s * 0.55)
  c.closePath()
  c.fillStyle = colour
  c.fill()
}

/** A team's numeral, as on its card. */
function tag(c: Ctx, text: string, p: Point, ui: number): void {
  c.font = `700 ${11.5 * ui}px ${LOOK.font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = LOOK.crew
  c.fillRect(p.x - 7 * ui, p.y - 7.5 * ui, 14 * ui, 15 * ui)
  c.fillStyle = '#140c00'
  c.fillText(text, p.x, p.y + 0.5)
}

/** Pixels a plate of this text is wide. */
function wideOf(c: Ctx, text: string, ui: number): number { c.font = `700 ${12.5 * ui}px ${LOOK.font}`; return c.measureText(text).width + 13 * ui }
function plate(c: Ctx, text: string, p: Point, ui: number, colour: string, alpha: number): void {
  c.save()
  c.globalAlpha *= alpha
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = wideOf(c, text, ui), h = 18 * ui
  c.fillStyle = 'rgba(5,7,8,.82)'
  c.fillRect(p.x - w / 2, p.y - h, w, h)
  c.fillStyle = colour
  c.fillRect(p.x - w / 2, p.y - h, 3 * ui, h)
  c.fillText(text, p.x + 1.5 * ui, p.y - h / 2 + 0.5)
  c.restore()
}

/** A pointer's arrow. */
function pointer(c: Ctx, p: Point, ui: number): void {
  c.beginPath()
  for (const [i, [x, y]] of ([[0, 0], [0, 21], [5, 16.5], [8.5, 24], [12, 22.5], [8.6, 15], [15, 15]] as const).entries()) if (i) c.lineTo(p.x + x * ui, p.y + y * ui); else c.moveTo(p.x, p.y)
  c.closePath()
  c.fillStyle = LOOK.people
  c.fill()
  c.strokeStyle = LOOK.glass
  c.lineWidth = 1.5 * ui
  c.stroke()
}

function rain(c: Ctx, w: number, h: number, now: number, ui: number): void {
  c.beginPath()
  for (let i = 0; i < 150; i++) {
    const x = ((i * 97.13 + now * (120 + (i % 5) * 26)) % (w + 80)) - 40, y = ((i * 57.7 + now * (820 + (i % 7) * 70)) % (h + 60)) - 30
    c.moveTo(x, y)
    c.lineTo(x + 3.2 * ui, y + 21 * ui)
  }
  c.strokeStyle = 'rgba(160,200,215,.3)'
  c.lineWidth = 1 * ui
  c.stroke()
}

/** Standing things that may cover a box of the screen and stand nearer than `depth`. */
const indexes = new WeakMap<readonly Standing[], { lens: Lens; cells: Map<number, Standing[]> }>()
const BIN = 90
function standingIn(all: readonly Standing[], v: Lens, x0: number, y0: number, x1: number, y1: number, depth: number): readonly Standing[] {
  let index = indexes.get(all)
  if (!index || index.lens !== v) {
    const cells = new Map<number, Standing[]>()
    for (const s of all) {
      const b = s.box(v)
      for (let y = Math.floor(b.y0 / BIN); y <= Math.floor(b.y1 / BIN); y++) for (let x = Math.floor(b.x0 / BIN); x <= Math.floor(b.x1 / BIN); x++) {
        const key = y * 1000 + x
        const list = cells.get(key)
        if (list) list.push(s)
        else cells.set(key, [s])
      }
    }
    index = { lens: v, cells }
    indexes.set(all, index)
  }
  const out = new Set<Standing>()
  for (let y = Math.floor(y0 / BIN); y <= Math.floor(y1 / BIN); y++) for (let x = Math.floor(x0 / BIN); x <= Math.floor(x1 / BIN); x++) for (const s of index.cells.get(y * 1000 + x) ?? []) {
    if (s.depth <= depth) continue
    const b = s.box(v)
    if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1) out.add(s)
  }
  return [...out].sort((a, b) => a.depth - b.depth)
}
