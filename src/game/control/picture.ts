/**
 * The control screen's picture while a break runs: over the still map the gates and the parts, whom each animal is after, where the teams
 * drive, the figures, and the three numbers (core/control/forecast.ts), each in seconds and in the colour of whose it is. The red one is
 * the largest thing on the screen and lies over everything else.
 */
import { CONTROL_TICKS, GUNS, TEAM } from '../../core/data/control.ts'
import { secondsTo } from '../../core/control/crew.ts'
import { inPart, isCleared } from '../../core/control/crowd.ts'
import { dangerOf, stopOf, type Danger } from '../../core/control/forecast.ts'
import { partsOf } from '../../core/control/gates.ts'
import { shutBy } from '../../core/control/gateWork.ts'
import { FH, FINE, FW, far, footing, groundOf, lengthOf, wayTo, type Spot } from '../../core/control/ground.ts'
import { armed, loose, onFoot, reachOf, type Beast, type Escape, type Happening, type Unit } from '../../core/control/state.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { onScreen, type Lens } from '../../core/view/controlFrame.ts'
import { BEAST_IS, GATE_IS } from '../../core/view/controlWords.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import type { Figure, FigureName, Figures } from './figures.ts'
import { clipSeconds, framesOf } from './figures.ts'
import { GONE_PATH, LARGER, LOOK, saidIn, type Tint } from './look.ts'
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
  readonly gate: number | null
  /** He is about to clear a part, and the one under the pointer. */
  readonly clears: boolean
  readonly part: number | null
  /** The team whose card, or whose figure, the pointer is over. */
  readonly over: number | null
}

interface Flash { readonly born: number; readonly h: Happening }

/** What an animal is about to do, and when those who are after it have stopped it: worked out once a tick for the picture, the sound and the bar. */
export interface Threat { readonly beast: Beast; readonly danger: Danger | null; readonly stop: ReturnType<typeof stopOf>; /** It has him before it is stopped. */ readonly late: boolean }
export const threatsOf = (e: Escape): readonly Threat[] => e.beasts.map((beast) => {
  const danger = dangerOf(e, beast), stop = stopOf(e, beast)
  return { beast, danger, stop, late: danger !== null && danger.kind !== 'out' && danger.guests.length > 0 && danger.seconds < (stop?.seconds ?? 8) }
})

export interface Picture {
  /** What the last tick did, to be drawn for as long as it shows. */
  take(events: readonly Happening[], now: number): void
  /** Where everything stood before the tick that is being drawn towards. */
  before(e: Escape): void
  draw(c: Ctx, e: Escape, k: number, now: number, hand: Hand, threats: readonly Threat[], shown: Shown | null): void
  /** Where a team's figure is drawn now, for the pointer. */
  unitAt(e: Escape, u: Unit, k: number): Point
  beastAt(e: Escape, b: Beast, k: number): Point
  gateAt(e: Escape, n: number): Point
}

/** Seconds a dart is seen to fly, a live round's line stands, and the rest of the picture is dim round somebody who has died. */
const SHOT = { dart: 0.34, round: 0.16, lands: 0.4 } as const
const DIES = 1.15

/** Each part's paths as one shape on the screen, for a lens. */
const shapes = new WeakMap<Lens, readonly Path2D[]>()
function partShapes(park: FbPark, v: Lens): readonly Path2D[] {
  let out = shapes.get(v)
  if (out) return out
  const { parts, of } = partsOf(park), g = groundOf(park)
  out = parts.map(() => new Path2D())
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const n = g.path[y * FW + x] ? of[y * FW + x]! : -1
    if (n < 0) continue
    let end = x
    while (end + 1 < FW && g.path[y * FW + end + 1] && of[y * FW + end + 1] === n) end++
    const s = [{ x: x * FINE, y: y * FINE }, { x: (end + 1) * FINE, y: y * FINE }, { x: (end + 1) * FINE, y: (y + 1) * FINE }, { x: x * FINE, y: (y + 1) * FINE }]
    s.forEach((q, i) => { const p = onScreen(v, q); if (i) out![n]!.lineTo(p.x, p.y); else out![n]!.moveTo(p.x, p.y) })
    out[n]!.closePath()
    x = end
  }
  shapes.set(v, out)
  return out
}

/** `numbers`: a numeral for a team that has one like it, the same on its card and beside it on the map. */
export function createPicture(numbers: ReadonlyMap<number, string>, lens: () => Lens, base: () => { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[] }, figures: Figures, size: () => { w: number; h: number; u: number }): Picture {
  let flashes: Flash[] = []
  const was = new Map<string, Spot>()
  const lerp = (key: string, at: Spot, k: number): Spot => { const a = was.get(key); return a && far(a, at) < 12 ? { x: a.x + (at.x - a.x) * k, y: a.y + (at.y - a.y) * k } : at }
  const strideOf = new Map<string, number>(), parked = new Map<number, Spot>()
  let lastNow = 0
  const GONE = new Path2D(GONE_PATH)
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
  const tallOf = (b: Beast): number => (b.wild.large ? 58 : 40)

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
    draw(c, e, k, now, hand, threats, shown) {
      const v = lens(), { w, h, u: ui } = size(), map = base(), shapesNow = partShapes(e.park, v)
      const atOf = (b: Beast): Spot => lerp(`b${b.id}`, b.at, k), unitSpot = (u: Unit): Spot => lerp(`u${u.id}`, u.at, k)
      /** What is written last, over everything. */
      const last: (() => void)[] = []
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
      c.drawImage(map.canvas, 0, 0, w, h)
      flashes = flashes.filter((f) => now - f.born < 2)

      // ---- the parts: all of them while he is to choose one; those that are called, with how many are still in them.
      e.parts.forEach((part, n) => {
        const called = isCleared(e, n), on = hand.clears && hand.part === n
        if (!called && !hand.clears) return
        const left = inPart(e, n)
        c.fillStyle = rgba(LOOK.gate, on ? 0.42 : called ? (left ? 0.2 + 0.08 * Math.sin(now * 5) : 0.09) : 0.12)
        c.fill(shapesNow[n]!)
        if (hand.clears) { c.strokeStyle = rgba(LOOK.gate, on ? 0.9 : 0.35); c.lineWidth = 1 * ui; c.stroke(shapesNow[n]!) }
        const p = onScreen(v, part.at)
        last.push(() => numeral(c, String(left), { x: p.x, y: p.y + 16 * ui }, (called ? 24 : 17) * ui, LOOK.gate, { solid: on, alpha: called && !left ? 0.45 : 1 }))
      })

      // ---- the gates.
      e.gates.forEach((g, n) => {
        const is = e.gatesNow[n]!, shut = shutBy(is, e.tick + k), on = hand.gate === n, colour = is.broken ? LOOK.dim : LOOK.gate
        const [a, b] = g.posts, end = { x: a.x + (b.x - a.x) * shut, y: a.y + (b.y - a.y) * shut }
        c.strokeStyle = rgba(colour, on ? 1 : shut ? 0.95 : 0.7)
        c.lineCap = 'round'
        for (const s of [a, b]) { const p = onScreen(v, s), q = onScreen(v, s, is.broken ? 4 : 9); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x + (is.broken ? 4 * ui : 0), q.y); c.lineWidth = (on ? 5 : 3.6) * ui; c.stroke() }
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

      // ---- whom each of them is after, or where it will bolt: a line that flows to him, and a mark round him that shuts as his seconds go.
      for (const { beast: b, danger: d, late } of threats) {
        if (!d || d.seconds > 40) continue
        const way = [atOf(b), ...d.line.slice(1)], near = Math.max(0, 1 - d.seconds / 12)
        line(c, v, way)
        if (d.kind === 'bolts') { c.lineWidth = b.wild.reach * 1.6 * v.k; c.strokeStyle = rgba(LOOK.out, 0.1 + 0.22 * near); c.lineCap = 'round'; c.stroke(); line(c, v, way); c.lineCap = 'butt' }
        c.strokeStyle = rgba(LOOK.out, late ? 0.95 : 0.55 + 0.3 * near)
        c.lineWidth = (late ? 3.4 : 2.2) * ui
        c.setLineDash([9 * ui, 7 * ui])
        c.lineDashOffset = -now * (24 + 60 * near)
        c.stroke()
        c.setLineDash([])
        for (const id of d.guests.slice(0, 4)) {
          const g = e.guests[id]!, p = onScreen(v, lerp(`g${id}`, g.at, k)), r = (15 + 22 * Math.min(1, d.seconds / 12)) * ui
          c.beginPath()
          for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const x = p.x + sx * r, y = p.y - 9 * ui + sy * r * 0.8; c.moveTo(x - sx * 8 * ui, y); c.lineTo(x, y); c.lineTo(x, y - sy * 7 * ui) }
          c.strokeStyle = LOOK.out
          c.lineWidth = (late ? 3.2 : 2.2) * ui
          c.stroke()
        }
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
        const to = beast ? atOf(beast) : footing(e.ground, 'truck', hand.at), way = wayTo(e.ground, 'truck', from, to), seconds = beast ? secondsTo(e, u, beast) : lengthOf(from, way) / TEAM.truck + TEAM.down
        line(c, v, [from, ...way])
        c.strokeStyle = LOOK.crew
        c.lineWidth = 2.6 * ui
        c.stroke()
        if (beast) { ring(c, v, to, 13); c.lineWidth = 3 * ui; c.stroke() } else { ring(c, v, to, reachOf(e, u.arms)); c.fillStyle = rgba(LOOK.crew, 0.1); c.fill(); c.lineWidth = 1.5 * ui; c.stroke() }
        const p = onScreen(v, to)
        last.push(() => numeral(c, saidIn(seconds), { x: p.x, y: p.y + 30 * ui }, 18 * ui, LOOK.crew, { solid: true }))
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
        const flees = g.mood === 'run' || g.mood === 'clear' || g.mood === 'hide'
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
          put(at, 'keepers', foot && u.moved > 0.4 ? 'walk' : 'stand', `u${u.id}`, u.face, 'crew', { ghost: true })
          if (u.mode === 'lead' && u.beast >= 0) { line(c, v, [at, atOf(e.beasts[u.beast]!)]); c.strokeStyle = rgba(LOOK.crew, 0.7); c.lineWidth = 1.4 * ui; c.stroke() }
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

      // ---- the numbers. Amber by each team on its way.
      for (const u of e.units) {
        if (u.kind !== 'team' || !u.aim || !('beast' in u.aim) || u.mode === 'stand' || u.mode === 'post' || !armed(u)) continue
        const seconds = secondsTo(e, u, e.beasts[u.aim.beast]!), p = onScreen(v, unitSpot(u))
        numeral(c, saidIn(seconds), { x: p.x, y: p.y - 34 * ui }, 19 * ui, LOOK.crew, {})
      }
      // And by each animal: its name, the red one, and beside it when it is stopped, with what is in it and what it takes.
      for (const { beast: b, danger: d, stop, late } of threats) {
        if (b.fate === 'gone' || b.fate === 'home' || b.fate === 'carried') continue
        const p = onScreen(v, atOf(b)), y = p.y - tallOf(b) * ui, name = b.name.toUpperCase()
        if (b.fate === 'dead') { plate(c, name, { x: p.x, y }, ui, LOOK.dim, 0.9); continue }
        if (!loose(b)) { plate(c, name, { x: p.x, y }, ui, LOOK.asleep, 1); const is = b.mood === 'follow' ? BEAST_IS.follow : b.mood === 'asleep' ? BEAST_IS.asleep : b.homeFor ? BEAST_IS[b.homeFor] : ''; if (is) plate(c, is, { x: p.x, y: p.y + 30 * ui }, ui, LOOK.asleep, 0.95); continue }
        const red = d && d.seconds < 60 ? saidIn(d.seconds) : null, big = (late && d!.seconds < 12 ? 46 + 5 * Math.sin(now * 9) * COMFORT.shake : 38) * ui
        plate(c, name, { x: p.x, y }, ui, LOOK.out, 1)
        const wide = red ? numeral(c, red, { x: p.x, y: y - 17 * ui - big * 0.62 }, big, LOOK.out, { solid: late }) : 0
        const pips = stop ? { of: stop.arms === 'stun' ? b.wild.darts : b.wild.rounds, n: stop.arms === 'stun' ? b.darts : b.rounds } : b.darts ? { of: b.wild.darts, n: b.darts } : null
        const colour = stop?.arms === 'lethal' ? LOOK.round : LOOK.asleep
        if (stop) numeral(c, saidIn(stop.seconds), { x: p.x + wide / 2 + (red ? 24 : 0) * ui, y: y - 17 * ui - 15 * ui }, 25 * ui, colour, {})
        if (pips) for (let i = 0; i < pips.of; i++) {
          c.beginPath()
          c.arc(p.x + wide / 2 + ((red ? 24 : 0) + (i - (pips.of - 1) / 2) * 11) * ui, y - 17 * ui - 38 * ui, 3.8 * ui, 0, 7)
          c.fillStyle = i < pips.n ? colour : 'rgba(5,7,8,.8)'
          c.fill()
          c.strokeStyle = colour
          c.lineWidth = 1.4 * ui
          c.stroke()
        }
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

/** A number of seconds, or of people. Gives its width. */
function numeral(c: Ctx, text: string, p: Point, px: number, colour: string, { solid = false, alpha = 1 }: { readonly solid?: boolean; readonly alpha?: number }): number {
  c.save()
  c.globalAlpha *= alpha
  c.font = `800 ${px}px ${LOOK.font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = c.measureText(text).width + px * 0.36, h = px * 1.06
  c.fillStyle = solid ? colour : 'rgba(5,7,8,.8)'
  c.fillRect(p.x - w / 2, p.y - h / 2, w, h)
  c.fillStyle = solid ? '#080202' : colour
  c.fillText(text, p.x, p.y + px * 0.04)
  c.restore()
  return w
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

function plate(c: Ctx, text: string, p: Point, ui: number, colour: string, alpha: number): void {
  c.save()
  c.globalAlpha *= alpha
  c.font = `700 ${12.5 * ui}px ${LOOK.font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = c.measureText(text).width + 13 * ui, h = 18 * ui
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
