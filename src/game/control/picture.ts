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
import { armed, loose, onFoot, reachOf, type Arms, type Beast, type Escape, type Guest, type Happening, type Unit } from '../../core/control/state.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { onGround, onScreen, type Lens } from '../../core/view/controlFrame.ts'
import { BEAST_IS, GATE_IS, KEEPERS_GO, LATER, NEEDS_DARTS, STILL_IN, WILL } from '../../core/view/controlWords.ts'
import { CAUSE_IS } from '../../core/view/outWords.ts'
import { MANEATER_TAG } from '../../core/view/runWords.ts'
import type { Figure, FigureName, Figures } from './figures.ts'
import { clipSeconds, framesOf } from './figures.ts'
import { GONE_PATH, LARGER, LOOK, type Tint } from './look.ts'
import { beside, countdown, leads, plate, stacked, tag, words, type Ctx, type Piece } from './plates.ts'
import type { Standing } from './map.ts'
import { createApart, type Body, type Point } from './apart.ts'
import { hauledAt, homewards, straps, strolls, trailer, type Homeward } from './fetching.ts'
import { createSigns, type Full, type Rect, type Sign } from './signs.ts'
import { BAR } from './barSize.ts'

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
  /** The team is picked, and the pointer is not on the map yet: where the next click would send it. */
  readonly next?: true
  /** The pointer rests on this gun: how far it reaches, about the animal, and the guards' road to there. */
  readonly gun?: Arms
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
  /** `asks`: what the crew calls the first time, by the animal it is about. */
  draw(c: Ctx, e: Escape, k: number, now: number, hand: Hand, threats: readonly Threat[], shown: Shown | null, clears: Ring | null, won?: { readonly beast: number; readonly seconds: number } | null, asks?: { readonly beast: number; readonly text: string } | null): void
  /** The end of it, `t` seconds after nothing was loose any more: what sleeps is loaded and driven off (fetching.ts). It draws nothing where nothing sleeps. */
  fetch(c: Ctx, e: Escape, t: number, now: number): void
  /** Where a team's figure is drawn now, for the pointer. */
  unitAt(e: Escape, u: Unit, k: number): Point
  beastAt(e: Escape, b: Beast, k: number): Point
  gateAt(e: Escape, n: number): Point
  /** Whether a point is on the words under the ring, while a press would do something for them: they look like the button's, and are clicked like it. */
  onLabel(p: Point): boolean
  /** The animal whose name or numbers a point is on: they stand where there is room, and a click on them is one on it. */
  onSign(p: Point): number | null
}

/** Facing the screen's right, and its left: so one sees that it lies; from behind it looked as if it stood on the trailer. */
const ACROSS = [{ x: 1, y: -1 }, { x: -1, y: 1 }] as const
/** Who has the first choice of a place for what is written about it. */
const RANK = { beast: 0, hand: 1, ring: 2, gate: 3, truck: 4, keepers: 5 } as const
/** Its men are in it, or it stands at its door. */
const inTruck = (u: Unit): boolean => !onFoot(u) && u.mode !== 'board'
/** Seconds for which its name says why it is out, as the screen comes up. */
const WHY_FOR = 10
/** Seconds ahead from which what an animal is about to do is shown. */
const SHOWN = 60
/** Seconds a dart is seen to fly, a live round's line stands, and the rest of the picture is dim round somebody who has died. */
const SHOT = { dart: 0.34, round: 0.16, lands: 0.4 } as const
const DIES = 1.15

/** `numbers`: a numeral for a team that has one like it, the same on its card and beside it on the map. */
export function createPicture(numbers: ReadonlyMap<number, string>, lens: () => Lens, base: () => { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[]; readonly named: readonly Rect[] }, figures: Figures, size: () => { w: number; h: number; u: number }): Picture {
  let flashes: Flash[] = []
  const was = new Map<string, Spot>()
  const lerp = (key: string, at: Spot, k: number): Spot => { const a = was.get(key); return a && far(a, at) < 12 ? { x: a.x + (at.x - a.x) * k, y: a.y + (at.y - a.y) * k } : at }
  const strideOf = new Map<string, number>(), parked = new Map<number, Spot>()
  let lastNow = 0
  const GONE = new Path2D(GONE_PATH)
  const apart = createApart(), signs = createSigns()
  /** Where the words under the ring lie, and each animal's name and numbers. */
  let labelled: Rect | null = null, named: readonly (Rect & { readonly beast: number })[] = []
  const inside = (r: Rect, p: Point, more = 0): boolean => p.x >= r.x0 - more && p.x <= r.x1 + more && p.y >= r.y0 - more && p.y <= r.y1 + more
  const aside = (p: Point, key: string): Point => { const o = apart.of(key); return { x: p.x + o.x, y: p.y + o.y } }
  const ring = (c: Ctx, v: Lens, s: Spot, metres: number): void => {
    const p = onScreen(v, s)
    c.beginPath()
    c.ellipse(p.x, p.y, metres * v.k, metres * v.k * 0.5, 0, 0, Math.PI * 2)
  }
  const line = (c: Ctx, v: Lens, spots: readonly Spot[]): void => {
    c.beginPath()
    spots.forEach((s, i) => { const p = onScreen(v, s); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
  }
  /** Strokes what is laid, a dark edge under it: it is read on a road as on the ground. */
  const cased = (c: Ctx, wide: number, ui: number): void => {
    const { strokeStyle, lineWidth } = c, dash = c.getLineDash()
    c.setLineDash([]); c.strokeStyle = 'rgba(5,8,10,.6)'; c.lineWidth = lineWidth + wide * ui; c.stroke()
    c.setLineDash(dash); c.strokeStyle = strokeStyle; c.lineWidth = lineWidth; c.stroke()
  }
  const stamp = (c: Ctx, f: Figure, p: Point, px: number): { x: number; y: number; w: number } => {
    const w = f.metres * px
    c.drawImage(f.sheet, f.x, f.y, f.side, f.side, p.x - w / 2, p.y - w * f.foot, w, w)
    return { x: p.x - w / 2, y: p.y - w * f.foot, w }
  }

  interface More { readonly variant?: number; readonly pace?: number; readonly small?: number; /** Metres over the ground. */ readonly up?: number }
  /** The figures of one picture, back to front, with what stands before them drawn over them again. */
  const cast = (c: Ctx, now: number): { put(at: Spot, name: FigureName, pose: string, key: string, face: Spot, tint: Tint, more?: More): void; /** Something else among them, as deep as a place on the ground. */ mark(at: Spot, draw: () => void): void; paint(): void } => {
    const v = lens(), { u: ui } = size(), { standing } = base()
    interface Item { readonly depth: number; readonly p: Point; readonly f: Figure; readonly px: number }
    const items: (Item | { readonly depth: number; draw(): void })[] = []
    return {
      put(at, name, pose, key, face, tint, more = {}) {
        const frames = framesOf(name, pose)
        let frame = 0
        if (frames > 1) {
          const t = (strideOf.get(key) ?? (key.charCodeAt(1) * 0.37) % 1) + (more.pace ?? 1) * (now - lastNow)
          strideOf.set(key, t)
          frame = Math.floor((t / clipSeconds(name, pose)) * frames)
        }
        items.push({ depth: at.x + at.y, p: onScreen(v, at, more.up ?? 0), f: figures.get(name, pose, frame, face, tint, more.variant ?? 0), px: figures.pixels(name) * ui * LARGER * (more.small ?? 1) })
      },
      mark: (at, draw) => void items.push({ depth: at.x + at.y, draw }),
      paint() {
        items.sort((a, b) => a.depth - b.depth)
        for (const it of items) {
          if ('draw' in it) { it.draw(); continue }
          const b = stamp(c, it.f, it.p, it.px), over = standingIn(standing, v, b.x + b.w * 0.2, b.y + b.w * 0.2, b.x + b.w * 0.8, b.y + b.w * 0.95, it.depth)
          if (!over.length) continue
          // Whoever moves is seen whole, and what stands before him only so far that one knows he is behind it: a crown of leaves had lain on a truck and on a guest like a hole in the picture (2026-12-31).
          for (const s of over) { c.globalAlpha = s.house ? 0.4 : 0.22; s.draw(c) }
          c.globalAlpha = 1
        }
      },
    }
  }
  /** Half a figure's width and its height, in pixels, by what its picture spans. */
  const large = (name: FigureName, half: number, high: number, variant = 0): { readonly half: number; readonly high: number } => { const span = figures.span(name, variant) * figures.pixels(name) * size().u * LARGER; return { half: span * half, high: span * high } }
  const sizeOf = (b: Beast): { readonly half: number; readonly high: number } => ({ ...large(b.species, 0.36, 0, figures.of(b.pen)), high: tallOf(b) * size().u })
  /** Who takes whom home, from the first picture of it on. */
  let homeward: readonly Homeward[] | null = null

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
    unitAt: (_e, u, k) => aside(onScreen(lens(), lerp(`u${u.id}`, u.at, k)), inTruck(u) ? `t${u.id}` : `u${u.id}`),
    beastAt: (_e, b, k) => onScreen(lens(), lerp(`b${b.id}`, b.at, k)),
    gateAt: (e, n) => onScreen(lens(), e.gates[n]!.at, 4),
    onLabel: (p) => labelled !== null && inside(labelled, p, 3 * size().u),
    onSign: (p) => named.find((r) => inside(r, p))?.beast ?? null,
    draw(c, e, k, now, hand, threats, shown, clears, won = null, asks = null) {
      const v = lens(), { w, h, u: ui } = size(), map = base()
      const lerpRing = (r: Ring, share: number): Spot => { const b = e.beasts.find((x) => x.at === r.at), g = b ? undefined : e.guests.find((x) => x.at === r.at); return b ? lerp(`b${b.id}`, b.at, share) : g ? lerp(`g${g.id}`, g.at, share) : r.at }
      const atOf = (b: Beast): Spot => lerp(`b${b.id}`, b.at, k)
      const truck = large('truck', 0.37, 0.5), men = large('team', 0.3, 0.42), cart = large('keepers', 0.36, 0.45)
      const here = e.units.filter((u) => u.comesAt <= e.tick)
      apart.settle([
        ...e.beasts.filter((b) => b.fate !== 'gone').map((b): Body => ({ key: `b${b.id}`, at: onScreen(v, atOf(b)), ...sizeOf(b), most: 0 })),
        ...here.flatMap((u): Body[] => {
          const at = onScreen(v, lerp(`u${u.id}`, u.at, k))
          if (u.kind === 'keepers') return [{ key: `u${u.id}`, at, ...cart, most: 80 * ui }]
          return inTruck(u) ? [{ key: `t${u.id}`, at, ...truck, most: 110 * ui }] : [{ key: `t${u.id}`, at: onScreen(v, lerp(`t${u.id}`, u.truck, k)), ...truck, most: 110 * ui }, { key: `u${u.id}`, at, ...men, most: 110 * ui, from: `t${u.id}` }]
        }),
        ...e.guests.filter((g) => g.mood !== 'safe' && g.mood !== 'dead').map((g): Body => ({ key: `g${g.id}`, at: onScreen(v, lerp(`g${g.id}`, g.at, k)), half: 6.5 * ui, high: 15 * ui, most: 30 * ui })),
      ], now - lastNow)
      /** The ground under where somebody is drawn. */
      const drawnAt = (key: string, at: Spot): Spot => onGround(v, aside(onScreen(v, at), key))
      const truckSpot = (u: Unit): Spot => drawnAt(`t${u.id}`, inTruck(u) ? lerp(`u${u.id}`, u.at, k) : lerp(`t${u.id}`, u.truck, k))
      const unitSpot = (u: Unit): Spot => (u.kind === 'team' && inTruck(u) ? truckSpot(u) : drawnAt(`u${u.id}`, lerp(`u${u.id}`, u.at, k))), guestSpot = (g: Guest): Spot => drawnAt(`g${g.id}`, lerp(`g${g.id}`, g.at, k))
      const boxAt = (p: Point, { half, high }: { readonly half: number; readonly high: number }): Rect => ({ x0: p.x - half, x1: p.x + half, y0: p.y - high, y1: p.y + 4 * ui })
      /** What is written, over everything: each gets its place once all of them are known (signs.ts), by its `rank` the more urgent before the others. */
      const written: (Sign & { readonly rank: number; readonly piece: Piece; readonly line?: string })[] = [], says = (rank: number, key: string, piece: Piece, of: Rect, more: { readonly likes?: 'under'; readonly line?: string } = {}): void => void written.push({ rank, key, piece, w: piece.w, h: piece.h, of, ...more })
      /** Marks that stay where they are, drawn before those. */
      const last: (() => void)[] = []
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
      c.drawImage(map.canvas, 0, 0, w, h)
      flashes = flashes.filter((f) => now - f.born < 2)

      // ---- one ring, about whom it is after or about a quiet one, with how many are in danger in it: green and dashed while a press on CLEAR would send them away, white and whole once they are on their way. Each press had
      // left another, with its own number (2026-12-31). Under the pointer it is the place he would clear.
      const round = hand.clears ?? clears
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
        const r = round.metres * v.k
        if (round.left > 0) says(RANK.ring, 'ring', plate(c, STILL_IN(round.left, round.told), ui, colour, 1.45, round.told ? LOOK.people : LOOK.outSoft), { x0: p.x - r, x1: p.x + r, y0: p.y - r * 0.5, y1: p.y + r * 0.5 }, { likes: 'under' })
      }

      // ---- the gates.
      e.gates.forEach((g, n) => {
        const is = e.gatesNow[n]!, shut = shutBy(is, e.tick + k), on = hand.gate === n, colour = is.broken ? LOOK.dim : LOOK.gate
        const [a, b] = g.posts, long = far(a, b), to = { x: (b.x - a.x) / long, y: (b.y - a.y) / long }, turn = (shut * Math.PI) / 2
        c.strokeStyle = rgba(colour, on || shut ? 1 : 0.85)
        c.lineCap = 'round'
        for (const s of [a, b]) { const p = onScreen(v, s), q = onScreen(v, s, is.broken ? 4 : 9); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x + (is.broken ? 4 * ui : 0), q.y); c.lineWidth = (on ? 5 : 3.6) * ui; c.stroke() }
        // Two leaves, each on its post: they stand open along the path, and swing to. Two green strokes alone nobody took for a gate (2026-12-31).
        if (!is.broken) {
          c.strokeStyle = rgba(colour, on || shut ? 1 : 0.6)
          for (const [post, way] of [[a, 1], [b, -1]] as const) {
            const end = { x: post.x + (long / 2) * (to.x * way * Math.sin(turn) - to.y * Math.cos(turn)), y: post.y + (long / 2) * (to.y * way * Math.sin(turn) + to.x * Math.cos(turn)) }
            c.beginPath()
            for (const up of [1.6, 4.4, 7.2]) { const p = onScreen(v, post, up), q = onScreen(v, end, up); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y) }
            const p = onScreen(v, end, 1.6), q = onScreen(v, end, 7.2); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y)
            c.lineWidth = (shut ? 2.4 : 1.6) * ui
            c.stroke()
          }
        }
        c.lineCap = 'butt'
        if (on) { const p = onScreen(v, g.at); says(RANK.gate, 'gate', plate(c, is.broken ? GATE_IS.broken : is.shut ? GATE_IS.shut : GATE_IS.open, ui, LOOK.gate), boxAt(p, { half: 12 * ui, high: 24 * ui }), { likes: 'under' }) }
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
      /** What no plate is to lie on. */
      const full: Full[] = []
      for (const { beast: b, danger: d, late } of threats) {
        if (!d || d.seconds > SHOWN) continue
        // Those it will have; and whoever it is that the line goes to, where he is now and not where he was when it last looked.
        const goes = d.kind === 'men' ? unitSpot(e.units[b.preyUnit]!) : null, had = goes ? [goes] : d.guests.slice(0, 4).map((id) => guestSpot(e.guests[id]!)), after = d.kind === 'bolts' || d.kind === 'out' ? d.line.at(-1)! : had[0]!
        const way = [atOf(b), ...d.line.slice(1, -1), after], near = Math.max(0, 1 - d.seconds / 12), shuts = 5 + 15 * Math.min(1, d.seconds / 20)
        line(c, v, way)
        if (d.kind === 'bolts') { c.lineWidth = b.wild.reach * 1.6 * v.k; c.strokeStyle = rgba(LOOK.out, 0.1 + 0.22 * near); c.lineCap = 'round'; c.stroke(); line(c, v, way); c.lineCap = 'butt' }
        c.strokeStyle = rgba(LOOK.out, late ? 0.95 : 0.55 + 0.3 * near)
        c.lineWidth = (late ? 3.4 : 2.2) * ui
        c.setLineDash([9 * ui, 7 * ui])
        c.lineDashOffset = -now * (24 + 60 * near)
        cased(c, 4, ui)
        c.setLineDash([])
        for (const s of had) {
          const p = onScreen(v, s), r = shuts * v.k
          full.push({ x0: p.x - r, x1: p.x + r, y0: p.y - r * 0.5 - 12 * ui, y1: p.y + r * 0.5, weighs: 1 })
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
          c.strokeStyle = rgba(LOOK.crew, 0.75)
          c.lineWidth = 2 * ui
          c.setLineDash([7 * ui, 6 * ui])
          c.lineDashOffset = -now * 26
          cased(c, 3, ui)
          c.setLineDash([])
          if ('spot' in u.aim) { ring(c, v, to, 5); c.lineWidth = 1.6 * ui; c.stroke() }
        }
        if (u.mode === 'stand' && armed(u)) { ring(c, v, from, reachOf(e, u.arms)); c.strokeStyle = rgba(u.arms === 'lethal' ? LOOK.round : LOOK.asleep, 0.5); c.lineWidth = 1.4 * ui; c.stroke() }
      }

      // ---- a gun he rests on: from where on it reaches the animal, the other's reach thin beside it. "Dead in 50 s" had stood by "reach Frank in 52 s", and nobody could see that live rounds reach farther (2027-01-02).
      if (hand.gun && hand.beast !== null) {
        const b = e.beasts[hand.beast]!, to = atOf(b), u = hand.unit === null ? null : e.units[hand.unit]!, metres = reachOf(e, hand.gun), colour = (arms: Arms): string => (arms === 'lethal' ? LOOK.round : LOOK.asleep), other: Arms = hand.gun === 'stun' ? 'lethal' : 'stun'
        ring(c, v, to, reachOf(e, other)); c.strokeStyle = rgba(colour(other), 0.75); c.lineWidth = 1.6 * ui; c.setLineDash([3 * ui, 6 * ui]); c.stroke(); c.setLineDash([])
        ring(c, v, to, metres); c.fillStyle = rgba(colour(hand.gun), 0.1); c.fill(); c.strokeStyle = colour(hand.gun); c.lineWidth = 2.6 * ui; c.stroke()
        if (u && far(unitSpot(u), to) > metres) {
          const from = unitSpot(u), road: Spot[] = [from]
          for (const s of wayTo(e.ground, 'truck', from, to)) { const a = road.at(-1)!; if (far(s, to) > metres) { road.push(s); continue } const long = far(a, s); let k = 0; while (k < 1 && far({ x: a.x + (s.x - a.x) * k, y: a.y + (s.y - a.y) * k }, to) > metres) k += 1 / Math.max(1, long); road.push({ x: a.x + (s.x - a.x) * k, y: a.y + (s.y - a.y) * k }); break }
          line(c, v, road); c.strokeStyle = LOOK.crew; c.lineWidth = 2.6 * ui; c.setLineDash([9 * ui, 8 * ui]); c.lineDashOffset = -now * 34 * ui; cased(c, 3, ui); c.setLineDash([]); c.lineDashOffset = 0
        }
      }

      // ---- the hand: which team would go, by which road, and when it could fire.
      if (hand.unit !== null && hand.at && !hand.clears && !hand.gun) {
        const u = e.units[hand.unit]!, beast = hand.beast === null ? null : e.beasts[hand.beast]!, from = unitSpot(u)
        const to = beast ? atOf(beast) : footing(e.ground, 'truck', hand.at), way = wayTo(e.ground, 'truck', from, to), seconds = beast ? hand.seconds ?? Infinity : lengthOf(from, way) / TEAM.truck + TEAM.down
        line(c, v, [from, ...way])
        c.strokeStyle = LOOK.crew
        c.lineWidth = 2.6 * ui
        // Dashes that run to the animal: nobody is on his way yet. Of seven newcomers five had guessed that the first click on a card only picks the team (2026-12-31).
        if (hand.next) { c.setLineDash([9 * ui, 8 * ui]); c.lineDashOffset = -now * 34 * ui }
        c.stroke()
        c.setLineDash([])
        c.lineDashOffset = 0
        if (beast && hand.next) { ring(c, v, to, 14 + 3 * Math.sin(now * 7)); c.lineWidth = 3 * ui; c.stroke() } else if (beast) { ring(c, v, to, 13); c.lineWidth = 3 * ui; c.stroke() } else { ring(c, v, to, reachOf(e, u.arms)); c.fillStyle = rgba(LOOK.crew, 0.1); c.fill(); c.lineWidth = 1.5 * ui; c.stroke() }
        if (!hand.next) says(RANK.hand, 'hand', countdown(c, seconds, 21 * ui, ui, LOOK.crew, { word: WILL.guards, solid: true }), beast ? boxAt(onScreen(v, to), sizeOf(beast)) : boxAt(onScreen(v, to), { half: 14 * ui, high: 10 * ui }), { likes: 'under' })
      }

      // ---- the figures.
      const { put, paint } = cast(c, now)
      for (const g of e.guests) {
        if (g.mood === 'safe') continue
        const at = g.mood === 'dead' ? g.at : guestSpot(g)
        // He lies where he fell, and is no longer one of the white ones.
        if (g.mood === 'dead') { put(at, 'guest', 'down', `g${g.id}`, g.face, 'home', { variant: g.id % 3 }); continue }
        const a = was.get(`g${g.id}`), moving = a !== undefined && far(a, g.at) > 0.03
        // Running they are drawn running; behind something, or stock still, they are down on their heels.
        const flees = g.mood === 'run' || g.mood === 'clear' || g.mood === 'hide' || g.mood === 'go'
        put(at, 'guest', !moving ? 'stand' : flees ? 'run' : 'walk', `g${g.id}`, g.face, 'people', { variant: g.id % 3, pace: g.mood === 'run' ? 1.7 : flees ? 1.3 : 1, ...(!moving && (g.mood === 'hide' || g.mood === 'freeze') ? { small: 0.7 } : {}) })
      }
      for (const b of e.beasts) {
        if (b.fate === 'gone') continue
        const at = atOf(b), asleep = b.mood === 'asleep', calm = asleep || b.mood === 'follow' || b.mood === 'in' || b.fate === 'home' || b.fate === 'carried'
        const pose = b.fate === 'dead' ? 'dead' : asleep ? 'sleep' : b.mood === 'over' ? 'eat' : b.pace > 0.3 ? 'run' : 'stand'
        put(at, b.species, pose, `b${b.id}`, b.face, b.fate === 'dead' ? 'home' : calm ? 'asleep' : 'out', { pace: Math.max(0.4, b.pace / b.wild.run) * (b.wild.large ? 0.75 : 1), variant: figures.of(b.pen) })
      }
      for (const u of e.units) {
        if (u.comesAt > e.tick) continue
        const at = unitSpot(u), chosen = hand.unit === u.id && !hand.clears
        if (chosen || hand.over === u.id) { ring(c, v, at, chosen ? 11 : 11 + 2 * Math.sin(now * 9)); c.strokeStyle = LOOK.crew; c.lineWidth = 3 * ui; c.stroke() }
        const foot = onFoot(u) || u.mode === 'board', p = onScreen(v, at)
        if (u.kind === 'keepers') {
          // They cannot be sent: gray as the animals in their pens are, figure and name. In the guards' amber they were clicked, while a guest died (2026-12-29).
          put(at, 'keepers', foot && u.moved > 0.4 ? 'walk' : 'stand', `u${u.id}`, u.face, 'home')
          // Whom they go to, with their way there, as long as somebody is out for them: a sign and no name to press.
          const to = u.mode === 'lead' ? undefined : e.beasts.filter((b) => loose(b) && b.wild.nature === 'grazer').sort((a, b) => far(a.at, u.at) - far(b.at, u.at))[0]
          if (to) {
            line(c, v, [at, ...(u.way.length ? u.way : [atOf(to)])]); c.strokeStyle = rgba(LOOK.name, 0.5); c.lineWidth = 1.4 * ui; c.setLineDash([2 * ui, 6 * ui]); c.stroke(); c.setLineDash([])
            says(RANK.keepers, `k${u.id}`, words(c, KEEPERS_GO(to.name), ui, LOOK.name), boxAt(p, cart), { likes: 'under' })
          }
          if (u.mode === 'lead' && u.beast >= 0) { line(c, v, [at, atOf(e.beasts[u.beast]!)]); c.strokeStyle = rgba(LOOK.name, 0.9); c.lineWidth = 1.4 * ui; c.stroke() }
          continue
        }
        if (!foot) { put(at, 'truck', u.used ? 'ride' : 'park', `t${u.id}`, u.used ? u.face : { x: 0, y: 1 }, 'crew'); parked.set(u.id, u.face); continue }
        put(truckSpot(u), 'truck', 'park', `t${u.id}`, parked.get(u.id) ?? u.face, 'crew')
        put(at, 'team', u.moved > 0.4 ? 'walk' : u.mode === 'stand' ? 'shoot' : 'stand', `u${u.id}`, u.face, armed(u) ? 'crew' : 'home', { pace: 1.2 })
      }
      paint()

      // ---- what is fired. A dart is seen to fly and to stick; a live round is a line that is there and gone.
      for (const f of flashes) {
        const t = now - f.born
        if (f.h.kind !== 'shot') continue
        const beast = e.beasts[f.h.beast]!, a = aside(onScreen(v, f.h.from, 5), `u${f.h.unit}`), q = onScreen(v, f.h.arms === 'stun' ? atOf(beast) : f.h.to, beast.wild.large ? 9 : 5)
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

      // ---- the names and the numbers. First each animal's, the one that attacks first before the others: when it has somebody, when it is stopped, its name, and how many darts it still needs, all on one block.
      const boxes = new Map(e.beasts.filter((b) => b.fate !== 'gone').map((b) => [b.id, boxAt(onScreen(v, atOf(b)), sizeOf(b))]))
      for (const r of boxes.values()) full.push({ ...r, weighs: 3 })
      for (const r of map.named) full.push({ ...r, weighs: 0.8 })
      for (const u of here) {
        full.push({ ...boxAt(onScreen(v, u.kind === 'team' ? truckSpot(u) : unitSpot(u)), u.kind === 'team' ? truck : cart), weighs: 2 })
        if (u.kind === 'team' && !inTruck(u)) full.push({ ...boxAt(onScreen(v, unitSpot(u)), men), weighs: 1.5 })
      }
      for (const g of e.guests) if (g.mood !== 'safe') full.push({ ...boxAt(onScreen(v, guestSpot(g)), { half: 6 * ui, high: 24 * ui }), weighs: 0.3 })
      // The dead and the hurt are counted in the upper right corner (bar.ts).
      if (e.killed || e.menHurt) full.push({ x0: w - 330 * ui, x1: w, y0: 0, y1: 66 * ui, weighs: 3 })
      const line_ = 4 * ui
      for (const { beast: b, danger: d, stop, late } of [...threats].sort((m, n) => (m.danger?.seconds ?? 999) - (n.danger?.seconds ?? 999) || m.beast.id - n.beast.id)) {
        if (b.fate === 'gone' || b.fate === 'home' || b.fate === 'carried') continue
        const ate = b.before.people + b.had, why = e.tick < WHY_FOR * CONTROL_TICKS ? e.case.whys?.[b.id] : undefined, name = `${b.name}${ate ? `, ${MANEATER_TAG(ate)}` : why ? `: ${CAUSE_IS[why]}` : ''}`.toUpperCase(), of = boxes.get(b.id)!
        if (b.fate === 'dead') { says(RANK.beast, `b${b.id}`, plate(c, name, ui, LOOK.dim), of, { line: LOOK.dim }); continue }
        if (!loose(b)) { says(RANK.beast, `b${b.id}`, beside([plate(c, name, ui, LOOK.asleep), ...(b.mood in BEAST_IS ? [plate(c, BEAST_IS[b.mood as keyof typeof BEAST_IS], ui, LOOK.asleep)] : [])], line_), of, { line: LOOK.asleep }); continue }
        const soon = d !== null && d.seconds < 15, numbers_: Piece[] = [], names: Piece[] = [plate(c, name, ui, LOOK.out)], slower = stop && stopsLaterBy(e, b), needs = b.wild.darts - b.darts
        if (d && d.seconds < SHOWN) numbers_.push(countdown(c, d.seconds, (late && soon ? 44 : late || soon ? 38 : 30) * ui, ui, LOOK.out, { word: WILL[d.kind], solid: late, beats: late && soon ? 1 + 0.07 * Math.sin(now * 9) * COMFORT.shake : 1 }))
        if (stop) numbers_.push(countdown(c, stop.seconds, 30 * ui, ui, stop.arms === 'lethal' ? LOOK.round : LOOK.asleep, { word: WILL[stop.arms] }))
        if (slower) names.push(plate(c, LATER.turned(b.name, Math.round(slower.seconds)), ui, LOOK.asleep))
        else if (b.wild.darts > 1 && needs > 0 && b.downAt < 0 && (b.darts > 0 || stop?.arms === 'stun')) names.push(plate(c, NEEDS_DARTS(needs), ui, LOOK.asleep))
        if (won?.beast === b.id) names.push(plate(c, `+${Math.round(won.seconds)} s`, ui, LOOK.gate))
        says(RANK.beast, `b${b.id}`, stacked([...(asks?.beast === b.id ? [plate(c, asks.text, ui, LOOK.crew, 1.1)] : []), ...(numbers_.length ? [beside(numbers_, line_)] : []), beside(names, line_)], line_), of, { line: LOOK.out })
      }
      // Over each truck its numeral, and on its way when it is there; beside the animal already that is on its card, and there are numbers enough.
      for (const u of here) {
        if (u.kind !== 'team') continue
        const n = numbers.get(u.id), p = onScreen(v, truckSpot(u)), b = u.aim && 'beast' in u.aim ? e.beasts[u.aim.beast]! : null, q = b && onScreen(v, atOf(b))
        const has = b && u.mode !== 'stand' && u.mode !== 'post' && armed(u) && Math.hypot(p.x - q!.x, p.y - q!.y) >= 100 * ui ? hasIn(e, u) : null, time = has && Number.isFinite(has.seconds) ? countdown(c, has.seconds, 19 * ui, ui, LOOK.crew) : null
        if (n || time) says(RANK.truck, `u${u.id}`, beside([...(n ? [tag(n, ui, time?.h)] : []), ...(time ? [time] : [])], 0), boxAt(p, truck), { line: LOOK.crew })
      }
      written.sort((a, b) => a.rank - b.rank)
      const laid = signs.lay(written, full, { x0: 6 * ui, y0: 6 * ui, x1: w - 6 * ui, y1: h - (BAR.high + 24) * ui }, ui, now - lastNow)
      const lies = (s: Sign): Rect => { const at = laid.get(s.key)!; return { x0: at.x, y0: at.y, x1: at.x + s.w, y1: at.y + s.h } }
      for (const s of written) if (s.line && (s.rank === RANK.beast || laid.get(s.key)!.led)) leads(c, { ...laid.get(s.key)!, w: s.w, h: s.h }, { x: (s.of.x0 + s.of.x1) / 2, y: s.of.y0 * 0.75 + s.of.y1 * 0.25 }, ui, s.line)
      // The first of them last, over the others.
      for (const s of written.toReversed()) { const at = laid.get(s.key)!; s.piece.draw(c, at.x, at.y) }
      const under = written.find((s) => s.key === 'ring')
      labelled = under && !round!.told ? lies(under) : null
      named = written.flatMap((s) => (/^b\d/.test(s.key) ? [{ ...lies(s), beast: Number(s.key.slice(1)) }] : []))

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
    fetch(c, e, t, now) {
      const v = lens(), { w, h, u: ui } = size(), k1 = (p: Point, key: string): Spot => onGround(v, aside(p, key)), half = (b: Beast): number => sizeOf(b).half * 1.25
      homeward ??= homewards(e, (u) => k1(onScreen(v, inTruck(u) ? u.at : u.truck), u.kind === 'team' ? `t${u.id}` : `u${u.id}`), (b) => (half(b) + large('truck', 0.37, 0).half) / v.k)
      if (!homeward.length) return
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
      c.drawImage(base().canvas, 0, 0, w, h)
      const { put, mark, paint } = cast(c, now), names: { readonly p: Point; readonly piece: Piece }[] = []
      for (const g of e.guests) if (g.mood !== 'safe') { if (g.mood === 'dead') put(g.at, 'guest', 'down', `g${g.id}`, g.face, 'home', { variant: g.id % 3 }); else { const on = strolls(g, t); put(k1(onScreen(v, on.at), `g${g.id}`), 'guest', on.goes ? 'walk' : 'stand', `g${g.id}`, on.face, 'people', { variant: g.id % 3 }) } }
      for (const b of e.beasts) if (b.fate !== 'gone' && !homeward.some((x) => x.beast === b)) put(b.at, b.species, b.fate === 'dead' ? 'dead' : b.fate === 'carried' ? 'sleep' : 'stand', `b${b.id}`, b.face, b.fate === 'dead' ? 'home' : 'asleep', { variant: figures.of(b.pen) })
      for (const u of e.units) if (u.comesAt <= e.tick && !homeward.some((x) => x.unit === u)) put(u.kind === 'team' && !inTruck(u) ? u.truck : u.at, u.kind === 'team' ? 'truck' : 'keepers', u.kind === 'team' ? 'park' : 'stand', `t${u.id}`, { x: 0, y: 1 }, u.kind === 'team' ? 'crew' : 'home')
      for (const way of homeward) {
        const { unit: u, beast: b } = way, at = hauledAt(way, t), team = u.kind === 'team', tint: Tint = team ? 'crew' : 'home', p = onScreen(v, at.truck)
        put(at.truck, team ? 'truck' : 'keepers', team ? 'ride' : at.drives ? 'walk' : 'stand', `t${u.id}`, at.face, tint)
        const n = numbers.get(u.id)
        if (n) names.push({ p: { x: p.x, y: p.y - large('truck', 0, 0.5).high - 6 * ui }, piece: tag(n, ui) })
        if (!b || !at.bed) continue
        const bed = at.bed, long = half(b) / v.k, up = 2.4
        mark({ x: bed.x - 1, y: bed.y - 1 }, () => trailer(c, v, bed, at, long, up, team, Math.min(1, t * 6), ui))
        // Its picture has its feet at its middle: a little toward the eye it lies in the middle of the bed.
        const lies = { x: b.at.x + (bed.x + long * 0.16 - b.at.x) * at.up, y: b.at.y + (bed.y + long * 0.16 - b.at.y) * at.up }
        put(lies, b.species, 'sleep', `b${b.id}`, at.up > 0 ? ACROSS[at.face.x - at.face.y < 0 ? 1 : 0] : b.face, 'asleep', { variant: figures.of(b.pen), up: up * at.up })
        // Two straps over it once it lies there.
        if (at.up === 1) mark({ x: bed.x + 1, y: bed.y + 1 }, () => straps(c, v, bed, at.face, long, up, sizeOf(b).high * 0.42, ui))
        const q = onScreen(v, lies, up)
        names.push({ p: { x: q.x, y: q.y - sizeOf(b).high - 4 * ui }, piece: plate(c, b.name.toUpperCase(), ui, LOOK.asleep) })
      }
      paint()
      if (e.case.rain) rain(c, w, h, now, ui)
      for (const { p, piece } of names) piece.draw(c, p.x - piece.w / 2, p.y - piece.h)
      lastNow = now
    },
  }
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
