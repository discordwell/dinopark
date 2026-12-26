/**
 * The control screen's picture while an escape runs: over the still map, what is heard as rings, where people are sent as
 * lines, and the figures. Everything the rules know that a player should judge by is here and nothing else is: an animal
 * the park cannot see is a ring about where it was last seen or heard, opening as time passes.
 */
import { ARMS, CONTROL_TICKS, DRUG, HELI, KEEPERS, NOISE, TEAM, ticks } from '../../core/data/control.ts'
import { aimsAt, coverFor, stopFor } from '../../core/control/crew.ts'
import { far, footing, squareAt, underTrees, wayTo, type Spot } from '../../core/control/ground.ts'
import { armed, inAir, loose, onFoot, weather, type Aim, type Beast, type Escape, type Happening, type Unit } from '../../core/control/state.ts'
import type { Figure, FigureName, Figures } from './figures.ts'
import { clipSeconds, framesOf } from './figures.ts'
import { LOOK, type Tint } from './look.ts'
import { onScreen, type Lens } from '../../core/view/controlFrame.ts'
import type { Standing } from './map.ts'
import { GOES_HOME } from '../../core/view/controlWords.ts'
import { GONE_PATH } from './bar.ts'

type Ctx = CanvasRenderingContext2D
const rgba = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`

/** What the hand is doing, for the picture: the unit held or chosen and where it would go. */
/** The first time of all, how a unit is sent: from its card to where it is wanted, drawn over and over until one is. */
export interface Shown {
  readonly from: { readonly x: number; readonly y: number }
  readonly unit: number
  readonly beast: number
  /** 0 to 1 along it, again and again. */
  readonly t: number
}

export interface Hand {
  readonly unit: number | null
  readonly at: Spot | null
  readonly beast: number | null
  readonly dragging: boolean
  /** The unit whose card, or whose figure, the pointer is over. */
  readonly over: number | null
  /** What a unit waits for, by its number, in words under it. */
  readonly waits: ReadonlyMap<number, string>
}

interface Flash {
  readonly born: number
  readonly h: Happening
}

const RING_SECONDS = 0.95

export interface Picture {
  /** What the last tick did, to be drawn for as long as it shows. */
  take(events: readonly Happening[], now: number): void
  /** Where everything stood before the tick that is being drawn towards. */
  before(e: Escape): void
  draw(c: Ctx, e: Escape, k: number, now: number, hand: Hand, shown: Shown | null): void
  /** Where a unit's figure is drawn now, for the pointer. */
  unitAt(e: Escape, u: Unit, k: number): { x: number; y: number }
  beastAt(e: Escape, b: Beast, k: number): { x: number; y: number }
}

export function createPicture(numbers: ReadonlyMap<number, string>, lens: () => Lens, base: () => { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[] }, figures: Figures, size: () => { w: number; h: number; u: number }): Picture {
  let flashes: Flash[] = []
  const was = new Map<string, Spot>()
  const lerp = (key: string, at: Spot, k: number): Spot => { const a = was.get(key); return a && far(a, at) < 12 ? { x: a.x + (at.x - a.x) * k, y: a.y + (at.y - a.y) * k } : at }
  const strideOf = new Map<string, number>()
  /** The way each that runs has to the gate, worked out again now and then. */
  const running = new Map<number, { tick: number; way: readonly Spot[] }>()
  const GONE = new Path2D(GONE_PATH)
  let screamed = -1

  /** Worked out once for a square the hand is over, not once a frame. */
  let stopped = { key: '', at: { x: 0, y: 0 } as Spot }
  const stopOf = (e: Escape, u: Unit, to: Spot): Spot => {
    const key = `${u.id}|${squareAt(u.at)}|${squareAt(to)}`
    if (stopped.key !== key) stopped = { key, at: stopFor(e.ground, u.at, to) }
    return stopped.at
  }
  const ring = (c: Ctx, v: Lens, s: Spot, metres: number): void => {
    const p = onScreen(v, s)
    c.beginPath()
    c.ellipse(p.x, p.y, metres * v.k, metres * v.k * 0.5, 0, 0, Math.PI * 2)
  }
  /** A part of a ring's ground: `half` either side of `face`. */
  const fan = (c: Ctx, v: Lens, s: Spot, face: Spot, metres: number, half: number): void => {
    const p = onScreen(v, s), a = Math.atan2(face.y, face.x)
    c.beginPath()
    c.moveTo(p.x, p.y)
    for (let i = 0; i <= 10; i++) { const t = a - half + (half * 2 * i) / 10, q = onScreen(v, { x: s.x + Math.cos(t) * metres, y: s.y + Math.sin(t) * metres }); c.lineTo(q.x, q.y) }
    c.closePath()
  }
  const line = (c: Ctx, v: Lens, spots: readonly Spot[]): void => {
    c.beginPath()
    spots.forEach((s, i) => { const p = onScreen(v, s); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
  }
  const stamp = (c: Ctx, f: Figure, p: { x: number; y: number }, px: number): { x: number; y: number; w: number } => {
    const w = f.metres * px
    c.drawImage(f.sheet, f.x, f.y, f.side, f.side, p.x - w / 2, p.y - w * f.foot, w, w)
    return { x: p.x - w / 2, y: p.y - w * f.foot, w }
  }

  const unitSpot = (_e: Escape, u: Unit, k: number): Spot => lerp(`u${u.id}`, u.at, k)
  const HIGH = 24

  return {
    before(e) {
      for (const b of e.beasts) was.set(`b${b.id}`, b.at)
      for (const u of e.units) { was.set(`u${u.id}`, u.at); was.set(`t${u.id}`, u.truck) }
      for (const g of e.guests) was.set(`g${g.id}`, g.at)
    },
    take(events, now) {
      for (const h of events) {
        // A crowd screams as one: a ring for each of them is a tangle.
        if (h.kind === 'noise' && h.noise === 'scream') {
          if (now - screamed < 0.28) continue
          screamed = now
        }
        flashes.push({ born: now, h })
      }
      if (flashes.length > 400) flashes = flashes.slice(-300)
    },
    unitAt(e, u, k) {
      const p = onScreen(lens(), unitSpot(e, u, k))
      return inAir(u) ? { x: p.x, y: p.y - HIGH * lens().k } : p
    },
    beastAt: (_e, b, k) => onScreen(lens(), b.seen ? lerp(`b${b.id}`, b.at, k) : b.shown),
    draw(c, e, k, now, hand, shown) {
      const v = lens(), { w, h, u: ui } = size()
      const map = base()
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
      c.drawImage(map.canvas, 0, 0, w, h)

      // ---- what is heard: rings that open to where they can be heard, in the colour of what made them.
      flashes = flashes.filter((f) => now - f.born < 3.2)
      for (const f of flashes) {
        if (f.h.kind !== 'noise') continue
        const t = (now - f.born) / RING_SECONDS
        if (t >= 1) continue
        const loud = f.h.noise === 'shot' ? 1 : f.h.noise === 'scream' ? 0.5 : f.h.noise === 'engine' ? 0.6 : f.h.noise === 'dart' ? 0.4 : 0.42
        ring(c, v, f.h.at, f.h.metres * (1 - (1 - t) * (1 - t)))
        c.lineWidth = (f.h.noise === 'shot' ? 3 : 1.6) * ui * (1 - t * 0.5)
        c.strokeStyle = rgba(f.h.noise === 'scream' ? LOOK.people : LOOK.crew, loud * (1 - t))
        c.stroke()
      }

      // ---- the first look: rings that close on what is out.
      if (e.tick < 26) for (const b of e.beasts) {
        const t = Math.min(1, ((e.tick + k) / CONTROL_TICKS) / 1.5)
        ring(c, v, lerp('b' + b.id, b.at, k), 10 + 150 * (1 - t) * (1 - t))
        c.strokeStyle = rgba(LOOK.out, 0.75)
        c.lineWidth = 2.4 * ui
        c.stroke()
      }

      // ---- the ways out, once they are to be used.
      if (e.evacuated && e.guests.some((g) => g.mood === 'leave' || g.mood === 'stroll')) for (const d of e.doors) {
        for (const at of [0, 0.5]) {
          const t = (now * 0.8 + at) % 1
          ring(c, v, d, 26 * (1 - t) + 3)
          c.strokeStyle = rgba(LOOK.people, 0.75 * t)
          c.lineWidth = 2 * ui
          c.stroke()
        }
      }

      // ---- where one that runs is making for: the gate the guests came in by, and out of it is gone for good. The sign is the one its camera's picture ends with.
      const off = e.beasts.filter((b) => loose(b) && b.wild.nature === 'runner'), exit = e.doors[0]!
      for (const b of off) {
        const from = b.seen ? lerp('b' + b.id, b.at, k) : b.shown
        let run = running.get(b.id)
        if (!run || e.tick - run.tick >= 8) running.set(b.id, (run = { tick: e.tick, way: wayTo(e.ground, 'small', from, exit) }))
        line(c, v, [from, ...run.way])
        c.strokeStyle = rgba(LOOK.out, 0.62)
        c.lineWidth = 2.2 * ui
        c.setLineDash([3 * ui, 9 * ui])
        c.lineDashOffset = -now * 30
        c.stroke()
        c.setLineDash([])
      }
      if (off.length) {
        const near = Math.max(0, 1 - Math.min(...off.map((b) => far(b.shown, exit))) / 220), p = onScreen(v, exit), s = (15 + 5 * near + near * 2.5 * Math.sin(now * 9)) * ui
        tags.push(() => {
          c.save()
          c.translate(p.x, p.y - 30 * ui)
          c.fillStyle = rgba(LOOK.glass, 0.85)
          c.fillRect(-s * 1.2, -s * 1.05, s * 2.4, s * 2.1)
          c.strokeStyle = rgba(LOOK.out, 0.75 + 0.25 * near)
          c.lineWidth = 1.5 * ui
          c.strokeRect(-s * 1.2, -s * 1.05, s * 2.4, s * 2.1)
          c.scale(s / 12, s / 12)
          c.translate(-12.5, -12)
          c.lineWidth = 2.4
          c.lineCap = c.lineJoin = 'round'
          c.stroke(GONE)
          c.restore()
        })
      }

      // ---- where people are sent.
      for (const u of e.units) {
        if (!u.aim || ['post', 'load', 'lead', 'back', 'fill'].includes(u.mode) || !armed(u)) continue
        const from = unitSpot(e, u, k)
        const to = 'spot' in u.aim ? u.aim.spot : e.beasts[u.aim.beast]!.shown
        if (far(from, to) < 6 || u.mode === 'stand') continue
        const way = u.kind === 'helicopter' ? [from, to] : [from, ...u.way, ...(u.way.length ? [] : [to])]
        line(c, v, way)
        c.strokeStyle = rgba(LOOK.crew, 0.5)
        c.lineWidth = 2 * ui
        c.setLineDash([7 * ui, 6 * ui])
        c.lineDashOffset = -now * 26
        c.stroke()
        c.setLineDash([])
        ring(c, v, to, 5)
        c.lineWidth = 1.6 * ui
        c.stroke()
      }

      // ---- what they have before them: the line to it is whole while it stands, in strokes while it walks, in dots while it runs, as the chance goes (D129).
      for (const u of e.units) {
        const at = aimsAt(e, u)
        if (!at || !at.beast.seen) continue
        const p = onScreen(v, unitSpot(e, u, k), u.kind === 'helicopter' ? HIGH : 3), q = onScreen(v, lerp(`b${at.beast.id}`, at.beast.at, k), 3)
        c.beginPath()
        c.moveTo(p.x, p.y)
        c.lineTo(q.x, q.y)
        c.strokeStyle = rgba(at.arms === 'lethal' ? '#fff2c4' : LOOK.asleep, at.gait === 2 ? 0.6 : 0.85)
        c.lineWidth = 2.2 * ui
        c.lineCap = at.gait === 2 ? 'round' : 'butt'
        c.setLineDash([[], [9 * ui, 6 * ui], [0.1, 7 * ui]][at.gait]!)
        c.stroke()
        c.setLineDash([])
        c.lineCap = 'butt'
      }

      // ---- the hand: where a unit would go, and what it could reach from there.
      if (hand.unit !== null && hand.at) {
        const u = e.units[hand.unit]!
        const beast = hand.beast === null ? null : e.beasts[hand.beast]!
        const to = beast ? beast.shown : hand.at
        const from = unitSpot(e, u, k)
        const air = u.kind === 'helicopter'
        const drives = u.mode === 'post' || u.mode === 'ride' || far(u.at, to) > 58
        const place = air || beast ? to : drives ? stopOf(e, u, to) : footing(e.ground, 'foot', to)
        const way = air ? [from, to] : [from, ...wayTo(e.ground, drives ? 'truck' : 'foot', from, place)]
        line(c, v, way)
        c.strokeStyle = LOOK.crew
        c.lineWidth = 2.6 * ui
        c.stroke()
        if (beast) { ring(c, v, to, 11); c.lineWidth = 3 * ui; c.stroke() }
        else {
          const stand = u.kind === 'team' ? coverFor(e, footing(e.ground, 'foot', to)) : footing(e.ground, 'foot', to)
          const arms = u.kind === 'keepers' ? 'stun' : e.arms
          const reach = air ? ARMS.door[arms].metres : ARMS[arms].metres
          ring(c, v, stand, reach)
          c.fillStyle = rgba(LOOK.crew, 0.1)
          c.fill()
          c.lineWidth = 1.5 * ui
          c.stroke()
          if (u.kind === 'team') {
            // How far their engine will be heard from there.
            ring(c, v, place, NOISE.idle.metres * weather(e))
            c.setLineDash([3 * ui, 7 * ui])
            c.strokeStyle = rgba(LOOK.crew, 0.45)
            c.stroke()
            c.setLineDash([])
          }
          const hides = !air && (underTrees(e.ground, stand) || far(stand, place) > 0.5)
          const f = figures.get(air ? 'helicopter' : u.kind === 'keepers' ? 'keepers' : 'team', air ? 'fly' : 'stand', 0, { x: 0, y: 1 }, 'crew')
          c.globalAlpha = hides ? 0.95 : 0.6
          const p = onScreen(v, stand)
          stamp(c, f, { x: p.x, y: p.y - (air ? HIGH * v.k : 0) }, figures.pixels(air ? 'helicopter' : u.kind === 'keepers' ? 'keepers' : 'team') * ui)
          c.globalAlpha = 1
        }
      }

      // ---- the animals the park has lost sight of: about there.
      for (const b of e.beasts) {
        if (b.fate !== null || b.seen) continue
        const since = Math.max(0, (e.tick - b.shownAt) / CONTROL_TICKS)
        const metres = Math.min(95, 12 + since * b.wild.walk * 0.9)
        ring(c, v, b.shown, metres)
        c.fillStyle = rgba(LOOK.out, 0.07)
        c.fill()
        c.strokeStyle = rgba(LOOK.out, 0.65)
        c.lineWidth = 1.6 * ui
        c.setLineDash([5 * ui, 5 * ui])
        c.stroke()
        c.setLineDash([])
        const p = onScreen(v, b.shown)
        c.globalAlpha = Math.max(0.16, 0.5 - since * 0.06)
        stamp(c, figures.get(b.species, 'stand', 0, b.face, 'out', figures.of(b.pen)), p, figures.pixels(b.species) * ui)
        c.globalAlpha = 1
      }

      // ---- the figures, back to front, with what stands before them drawn over them again.
      interface Item { readonly depth: number; readonly p: { x: number; y: number }; readonly f: Figure; readonly px: number; readonly ghost: boolean; readonly after?: () => void }
      const items: Item[] = []
      const put = (at: Spot, name: FigureName, pose: string, key: string, face: Spot, tint: Tint, more: { up?: number; variant?: number; pace?: number; ghost?: boolean; small?: number; after?: (p: { x: number; y: number }) => void } = {}): void => {
        const frames = framesOf(name, pose)
        let frame = 0
        if (frames > 1) {
          const t = (strideOf.get(key) ?? (key.charCodeAt(1) * 0.37) % 1) + (more.pace ?? 1) * (now - lastNow)
          strideOf.set(key, t)
          frame = Math.floor((t / clipSeconds(name, pose)) * frames)
        }
        const g = onScreen(v, at)
        const p = { x: g.x, y: g.y - (more.up ?? 0) * v.k }
        items.push({ depth: at.x + at.y + (more.up ? 60 : 0), p, f: figures.get(name, pose, frame, face, tint, more.variant ?? 0), px: figures.pixels(name) * ui * (more.small ?? 1), ghost: more.ghost ?? false, after: more.after ? () => more.after!(p) : undefined })
      }

      for (const g of e.guests) {
        if (g.mood === 'safe') continue
        const at = lerp(`g${g.id}`, g.at, k)
        if (g.mood === 'hurt') { put(at, 'guest', 'down', `g${g.id}`, g.face, 'people', { variant: g.id % 3, after: (p) => cross(c, p, 7 * ui, 0.55 + 0.35 * Math.sin(now * 5 + g.id)) }); continue }
        const a = was.get(`g${g.id}`)
        const moving = a && far(a, g.at) > 0.03
        // Running they are drawn running; behind something, or stock still, they are down on their heels.
        const flees = g.mood === 'run' || g.mood === 'clear' || g.mood === 'hide'
        put(at, 'guest', !moving ? 'stand' : flees ? 'run' : 'walk', `g${g.id}`, g.face, 'people', { variant: g.id % 3, pace: g.mood === 'run' ? 2.4 : flees ? 1.7 : 1.1, ...(!moving && (g.mood === 'hide' || g.mood === 'freeze') ? { small: 0.6 } : {}) })
      }
      for (const b of e.beasts) {
        if ((!b.seen && b.fate === null) || b.fate === 'gone' || b.fate === 'carried') continue
        const at = lerp(`b${b.id}`, b.at, k)
        const asleep = b.mood === 'asleep'
        const calm = b.mood === 'follow' || b.mood === 'slowed' || b.mood === 'in' || b.fate === 'home'
        const tint: Tint = b.fate === 'dead' ? 'home' : asleep || calm ? 'asleep' : 'out'
        if (b.fate === null && !asleep && b.mood !== 'follow') {
          // The way it looks.
          fan(c, v, at, b.face, b.mood === 'listen' || b.mood === 'startle' ? 54 : 38, b.mood === 'listen' || b.mood === 'startle' ? 0.34 : 0.55)
          c.fillStyle = rgba(calm ? '#8fc7d8' : LOOK.out, b.mood === 'chase' || b.mood === 'run' || b.mood === 'startle' ? 0.3 : 0.15)
          c.fill()
        }
        const pose = b.fate === 'dead' ? 'dead' : asleep ? 'sleep' : b.mood === 'maul' ? 'eat' : b.pace > 0.4 ? 'run' : 'stand'
        const stride = b.wild.large ? 0.75 : 1
        put(at, b.species, pose, `b${b.id}`, b.face, tint, { pace: Math.max(0.55, (b.pace / b.wild.run) * 1.25) * stride, ghost: true, variant: figures.of(b.pen) })
        if (b.fate === null && (asleep || b.mood === 'slowed')) {
          // How long it will stay so.
          const left = Math.max(0, (b.wakesAt - e.tick) / ticks(b.wild.large ? DRUG.slowed : DRUG.sleeps))
          const p = onScreen(v, at), r = (b.wild.large ? 17 : 12) * v.k
          c.beginPath()
          c.ellipse(p.x, p.y, r, r * 0.5, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left)
          c.strokeStyle = LOOK.asleep
          c.lineWidth = 3 * ui
          c.stroke()
        } else if (b.fate === null && b.downAt >= 0) {
          ring(c, v, at, 5 + ((now * 26) % 14))
          c.strokeStyle = rgba(LOOK.asleep, 0.8)
          c.lineWidth = 1.5 * ui
          c.stroke()
        }
      }
      for (const u of e.units) {
        if (u.comesAt > 0) continue
        const at = unitSpot(e, u, k)
        const chosen = hand.unit === u.id
        if (chosen || hand.over === u.id) { ring(c, v, at, chosen ? 10 : 10 + 2 * Math.sin(now * 9)); c.strokeStyle = LOOK.crew; c.lineWidth = 3 * ui; c.stroke() }
        const numeral = numbers.get(u.id)
        if (numeral) {
          const p = onScreen(v, onFoot(u) ? at : u.mode === 'post' ? u.post : at)
          tags.push(() => tag(c, numeral, { x: p.x + 21 * ui, y: p.y - 21 * ui }, ui))
        }
        if (u.kind === 'helicopter') {
          if (u.grounded || u.mode === 'post' || u.mode === 'fill' || u.mode === 'lift') { put(u.post, 'helicopter', 'post', `u${u.id}`, { x: 0, y: 1 }, u.grounded ? 'home' : 'crew'); continue }
          const p = onScreen(v, at)
          c.beginPath()
          c.ellipse(p.x, p.y, 11 * v.k, 5.5 * v.k, 0, 0, Math.PI * 2)
          c.fillStyle = 'rgba(0,0,0,.55)'
          c.fill()
          put(at, 'helicopter', 'fly', `u${u.id}`, u.face, 'crew', { up: HIGH })
          const left = Math.max(0, u.fuel / ticks(HELI.fuel))
          c.beginPath()
          c.arc(p.x, p.y - HIGH * v.k, 34 * ui, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left)
          c.strokeStyle = rgba(LOOK.crew, 0.6)
          c.lineWidth = 2 * ui
          c.stroke()
          continue
        }
        const foot = onFoot(u) || u.mode === 'board'
        const truck = foot ? lerp(`t${u.id}`, u.truck, k) : at
        if (u.kind === 'team' && u.used) put(truck, 'truck', foot ? 'park' : 'ride', `t${u.id}`, foot ? parked.get(u.id) ?? u.face : u.face, 'crew', { ghost: true })
        if (!foot) parked.set(u.id, u.face)
        if (u.kind === 'keepers' && !foot && u.used) { put(at, 'keepers', 'stand', `u${u.id}`, u.face, 'crew', { ghost: true }); continue }
        if (!foot) { if (!u.used) put(u.post, u.kind === 'keepers' ? 'keepers' : 'truck', 'park', `u${u.id}`, { x: 0, y: 1 }, 'crew'); continue }
        put(at, u.kind === 'keepers' ? 'keepers' : 'team', u.moved > 0.4 ? 'walk' : 'stand', `u${u.id}`, u.face, armed(u) ? 'crew' : 'home', { pace: 1.4, ghost: true })
        // Unseen from the ground: the ring round them is shut.
        const p = onScreen(v, at)
        c.beginPath()
        c.ellipse(p.x, p.y, 8.5 * v.k, 4.25 * v.k, 0, 0, Math.PI * 2)
        c.strokeStyle = rgba(LOOK.crew, u.covered ? 0.95 : 0.5)
        c.setLineDash(u.covered ? [] : [3 * ui, 4 * ui])
        c.lineWidth = (u.covered ? 2.2 : 1.4) * ui
        c.stroke()
        c.setLineDash([])
        const waits = hand.waits.get(u.id)
        if (waits) tags.push(() => plate(c, waits.toUpperCase(), { x: p.x, y: p.y + 30 * ui }, ui, LOOK.crew, 0.95))
        if (u.mode === 'stand' && u.kind === 'team') { ring(c, v, at, ARMS[e.arms].metres); c.strokeStyle = rgba(LOOK.crew, 0.28); c.lineWidth = 1.2 * ui; c.stroke() }
        if (u.mode === 'lead' && u.beast >= 0) { line(c, v, [at, lerp(`b${u.beast}`, e.beasts[u.beast]!.at, k)]); c.strokeStyle = rgba(LOOK.crew, 0.7); c.lineWidth = 1.4 * ui; c.stroke() }
        if (u.mode === 'load') { c.beginPath(); c.ellipse(p.x, p.y, 12 * v.k, 6 * v.k, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, 1 - (u.until - e.tick) / ticks(u.kind === 'team' ? TEAM.ropes : KEEPERS.loads))); c.strokeStyle = LOOK.asleep; c.lineWidth = 3 * ui; c.stroke() }
      }
      const last = tags.splice(0)
      items.sort((a, b) => a.depth - b.depth)
      const near = (x0: number, y0: number, x1: number, y1: number, depth: number): readonly Standing[] => standingIn(map.standing, v, x0, y0, x1, y1, depth)
      for (const it of items) {
        const b = stamp(c, it.f, it.p, it.px)
        const over = near(b.x + b.w * 0.2, b.y + b.w * 0.2, b.x + b.w * 0.8, b.y + b.w * 0.95, it.depth)
        if (over.length) {
          for (const s of over) s.draw(c)
          if (it.ghost) { c.globalAlpha = 0.42; stamp(c, it.f, it.p, it.px); c.globalAlpha = 1 }
        }
        it.after?.()
      }

      for (const t of last) t()

      // ---- shots, and who fell.
      for (const f of flashes) {
        const t = now - f.born
        if (f.h.kind === 'shot' && t < 0.22) {
          const air = e.units[f.h.unit]!.kind === 'helicopter'
          const a = onScreen(v, f.h.from, air ? HIGH : 4), wide = f.h.hit ? 0 : 6 * v.k
          const q = onScreen(v, f.h.to, 3), b = { x: q.x + wide, y: q.y - wide * 0.5 }
          c.beginPath()
          if (f.h.arms === 'lethal') { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = rgba('#fff2c4', 1 - t / 0.22); c.lineWidth = 2.6 * ui } else {
            const s = t / 0.22
            c.moveTo(a.x + (b.x - a.x) * Math.max(0, s - 0.25), a.y + (b.y - a.y) * Math.max(0, s - 0.25))
            c.lineTo(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s)
            c.strokeStyle = LOOK.asleep
            c.lineWidth = 2.4 * ui
          }
          c.stroke()
        }
        if ((f.h.kind === 'guestHurt' || f.h.kind === 'manHurt') && t < 0.9) {
          ring(c, v, f.h.at, 6 + t * 30)
          c.strokeStyle = rgba(LOOK.out, 0.9 * (1 - t / 0.9))
          c.lineWidth = 3 * ui
          c.stroke()
        }
        if (f.h.kind === 'call' && f.h.why === 'unseen' && t < 1.2) {
          for (const d of [0, 0.25]) { ring(c, v, f.h.at, Math.max(1, (t - d) * 34)); c.strokeStyle = rgba(LOOK.out, Math.max(0, 0.9 - t * 0.8)); c.lineWidth = 2 * ui; c.stroke() }
        }
        if (f.h.kind === 'safe' && t < 0.5) { ring(c, v, f.h.at, 4 + t * 16); c.strokeStyle = rgba(LOOK.people, 0.7 * (1 - t * 2)); c.lineWidth = 1.4 * ui; c.stroke() }
      }

      // ---- the names of what is out.
      for (const b of e.beasts) {
        if (b.fate !== null && b.fate !== 'dead') continue
        const p = onScreen(v, b.seen ? lerp(`b${b.id}`, b.at, k) : b.shown)
        const tall = (b.wild.large ? 40 : 26) * ui
        plate(c, b.name.toUpperCase(), { x: p.x, y: p.y - tall }, ui, b.fate === 'dead' ? LOOK.dim : loose(b) ? LOOK.out : LOOK.asleep, b.seen ? 1 : 0.7,
          // What it takes to stop it, and how much of it is in already.
          b.fate === null && (b.darts > 0 || b.rounds > 0) ? { of: b.rounds > 0 ? b.wild.rounds : b.wild.darts, n: b.rounds > 0 ? b.rounds : b.darts, colour: b.rounds > 0 ? '#fff2c4' : LOOK.asleep } : null)
      }
      // Beside one that goes home by itself: why.
      for (const b of e.beasts) {
        if (b.fate !== null || b.mood !== 'in' || !b.homeFor || !b.seen) continue
        const p = onScreen(v, lerp(`b${b.id}`, b.at, k))
        plate(c, GOES_HOME[b.homeFor].toUpperCase(), { x: p.x, y: p.y + 24 * ui }, ui, LOOK.asleep, 0.95)
      }
      if (shown) {
        const b = e.beasts[shown.beast]!
        const to = onScreen(v, lerp(`b${b.id}`, b.at, k)), s = shown.t < 0.75 ? shown.t / 0.75 : 1
        const along = { x: shown.from.x + (to.x - shown.from.x) * (s * s * (3 - 2 * s)), y: shown.from.y + (to.y - shown.from.y) * (s * s * (3 - 2 * s)) }
        c.globalAlpha = Math.min(1, shown.t * 6, (1 - shown.t) * 6)
        c.beginPath()
        c.moveTo(shown.from.x, shown.from.y)
        c.lineTo(along.x, along.y)
        c.strokeStyle = rgba(LOOK.crew, 0.55)
        c.lineWidth = 3 * ui
        c.setLineDash([2 * ui, 8 * ui])
        c.lineCap = 'round'
        c.stroke()
        c.setLineDash([])
        c.lineCap = 'butt'
        if (s === 1) { c.beginPath(); c.ellipse(to.x, to.y, 26 * ui, 13 * ui, 0, 0, Math.PI * 2); c.lineWidth = 3 * ui; c.strokeStyle = LOOK.crew; c.stroke() }
        const u = e.units[shown.unit]!, name: FigureName = u.kind === 'team' ? 'truck' : u.kind
        stamp(c, figures.get(name, u.kind === 'team' ? 'ride' : 'stand', 0, { x: 0, y: -1 }, 'crew'), along, figures.pixels(name) * ui * 1.15)
        c.globalAlpha = 1
      }
      if (e.case.rain) rain(c, w, h, now, ui)
      lastNow = now
    },
  }
}
const parked = new Map<number, Spot>()
const tags: (() => void)[] = []
let lastNow = 0

function cross(c: Ctx, p: { x: number; y: number }, r: number, a: number): void {
  c.fillStyle = rgba(LOOK.out, a)
  c.fillRect(p.x - r * 0.22, p.y - r * 2.6, r * 0.44, r * 1.3)
  c.fillRect(p.x - r * 0.65, p.y - r * 2.17, r * 1.3, r * 0.44)
}

/** A unit's numeral, as on its card. */
function tag(c: Ctx, text: string, p: { x: number; y: number }, ui: number): void {
  c.font = `700 ${11.5 * ui}px ${LOOK.font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = LOOK.crew
  c.fillRect(p.x - 7 * ui, p.y - 7.5 * ui, 14 * ui, 15 * ui)
  c.fillStyle = '#140c00'
  c.fillText(text, p.x, p.y + 0.5)
}

function plate(c: Ctx, text: string, p: { x: number; y: number }, ui: number, colour: string, alpha: number, pips: { readonly of: number; readonly n: number; readonly colour: string } | null = null): void {
  c.save()
  c.globalAlpha = alpha
  c.font = `700 ${12 * ui}px ${LOOK.font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = c.measureText(text).width + 12 * ui, h = 17 * ui
  c.fillStyle = 'rgba(5,7,8,.82)'
  c.fillRect(p.x - w / 2, p.y - h, w, h)
  c.fillStyle = colour
  c.fillRect(p.x - w / 2, p.y - h, 3 * ui, h)
  c.fillText(text, p.x + 1.5 * ui, p.y - h / 2 + 0.5)
  if (pips) for (let i = 0; i < pips.of; i++) {
    c.beginPath()
    c.arc(p.x - ((pips.of - 1) / 2 - i) * 11 * ui, p.y - h - 7 * ui, 3.6 * ui, 0, Math.PI * 2)
    c.fillStyle = i < pips.n ? pips.colour : 'rgba(5,7,8,.8)'
    c.fill()
    c.strokeStyle = pips.colour
    c.lineWidth = 1.3 * ui
    c.stroke()
  }
  c.restore()
}

function rain(c: Ctx, w: number, h: number, now: number, ui: number): void {
  c.beginPath()
  for (let i = 0; i < 150; i++) {
    const x = ((i * 97.13 + now * (120 + (i % 5) * 26)) % (w + 80)) - 40, y = ((i * 57.7 + now * (820 + (i % 7) * 70)) % (h + 60)) - 30
    c.moveTo(x, y)
    c.lineTo(x + 3.2 * ui, y + 21 * ui)
  }
  c.strokeStyle = 'rgba(160,200,215,.36)'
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

/** Whether an aim is the same as the one a unit already has. */
export const sameAim = (a: Aim | null, b: Aim): boolean => a !== null && ('spot' in a ? 'spot' in b && far(a.spot, b.spot) < 1 : 'beast' in b && a.beast === b.beast)
