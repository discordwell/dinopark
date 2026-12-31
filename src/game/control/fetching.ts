/**
 * How what sleeps gets home, as it is seen between the last of it and the closing card: the truck of those who took it draws a flat trailer up to it, it is winched on, and they drive off toward its pen, while the other trucks go
 * back where they came from. It had lain on the road beside the truck, and one second later it stood awake in its pen (2026-12-31). Drawing only: by the rules all of it is home already (escape.ts `settle`).
 */
import { far, wayTo, type Spot } from '../../core/control/ground.ts'
import { armed, type Beast, type Escape, type Guest, type Unit } from '../../core/control/state.ts'
import { onScreen, type Lens } from '../../core/view/controlFrame.ts'
import type { Point } from './apart.ts'
import { LOOK } from './look.ts'
import type { Ctx } from './plates.ts'

/** Seconds of it: the trailer is under it, it lies on it, they are off, and all of it. */
export const FETCH = { there: 0.75, up: 1.25, off: 1.4, all: 2.9 } as const
/** Metres a second a guest walks. */
const WALKS = 1.6
/** Metres they get in the rest of it. */
const DRIVES = 150

/** A truck on its way back, `from` where it was drawn last, over `way`; `beast`: what it takes home. `gap`: metres from the truck's middle to its trailer's. */
export interface Homeward { readonly unit: Unit; readonly from: Spot; readonly way: readonly Spot[]; readonly long: number; readonly beast: Beast | null; readonly gap: number }
/** Where it is at a moment. `bed`: its trailer's middle; `up`: how far the animal is on it, 0 to 1. */
export interface Hauled { readonly truck: Spot; readonly face: Spot; readonly bed: Spot | null; readonly up: number; readonly drives: boolean }

const ease = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
const lengthOf = (way: readonly Spot[]): number => way.reduce((n, s, i) => (i ? n + far(way[i - 1]!, s) : 0), 0)
/** A place so many metres along a way; before its beginning and past its end, straight on. */
function along(way: readonly Spot[], metres: number): { readonly at: Spot; readonly face: Spot } {
  let left = metres
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1]!, b = way[i]!, d = far(a, b)
    if (d < 0.01) continue
    if (left <= d || i === way.length - 1) { const face = { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; return { at: { x: a.x + face.x * left, y: a.y + face.y * left }, face } }
    left -= d
  }
  return { at: way[0]!, face: { x: 1, y: 0 } }
}

/** A guest meanwhile: he goes on where he was going, at a walk. */
export function strolls(g: Pick<Guest, 'at' | 'way' | 'face'>, t: number): { readonly at: Spot; readonly face: Spot; readonly goes: boolean } {
  const way = [g.at, ...g.way], metres = Math.min(WALKS * t, lengthOf(way))
  return metres > 0.01 ? { ...along(way, metres), goes: metres < lengthOf(way) } : { at: g.at, face: g.face, goes: false }
}

/** Who takes which animal, and where everybody else goes. `drawn`: where a truck was drawn last; `gapOf`: the metres between a truck and a trailer for that animal. Nobody where nothing sleeps. */
export function homewards(e: Escape, drawn: (u: Unit) => Spot, gapOf: (b: Beast) => number): readonly Homeward[] {
  const sleeps = e.beasts.filter((b) => b.fate === 'carried')
  if (!sleeps.length) return []
  const free = e.units.filter((u) => u.comesAt <= e.tick && armed(u)), out: Homeward[] = [], teams = (): Unit[] => free.filter((u) => u.kind === 'team')
  const roadTo = (from: Spot, to: Spot): readonly Spot[] => { const way = wayTo(e.ground, 'truck', from, to); return way.length ? [from, ...way] : [from, to] }
  for (const b of sleeps) {
    const all = teams().length ? teams() : free, unit = all.find((u) => u.id === b.tookBy) ?? [...all].sort((p, q) => far(p.at, b.at) - far(q.at, b.at))[0]
    if (!unit) continue
    free.splice(free.indexOf(unit), 1)
    const way = roadTo(b.at, b.out)
    out.push({ unit, from: drawn(unit), way, long: lengthOf(way), beast: b, gap: gapOf(b) })
  }
  for (const unit of e.units) if (!out.some((h) => h.unit === unit) && unit.comesAt <= e.tick && unit.mode !== 'post') { const from = drawn(unit), way = roadTo(from, unit.post); out.push({ unit, from, way, long: lengthOf(way), beast: null, gap: 0 }) }
  return out
}

export function hauledAt(h: Homeward, t: number): Hauled {
  const { off, all, there, up } = FETCH
  // Slowly away and then faster; at its pen's gate it stops.
  const gone = Math.max(0, (t - (h.beast ? off : 0.35)) / (all - off)), metres = Math.min(DRIVES * gone * gone * 0.5 + DRIVES * 0.5 * gone * ease(gone), Math.max(0, h.long - (h.beast ? 0 : 2)))
  if (!h.beast) { const { at, face } = along(h.way, metres); return { truck: at, face, bed: null, up: 0, drives: metres > 0.5 } }
  const head = along(h.way, metres + h.gap)
  if (t >= there) return { truck: head.at, face: head.face, bed: along(h.way, metres).at, up: ease((t - there) / (up - there)), drives: metres > 0.5 }
  // It draws up past the animal, its trailer behind it.
  const k = ease(t / there), truck = { x: h.from.x + (head.at.x - h.from.x) * k, y: h.from.y + (head.at.y - h.from.y) * k }, d = far(h.from, head.at), goes = d > 1 ? { x: (head.at.x - h.from.x) / d, y: (head.at.y - h.from.y) / d } : head.face
  const mix = ease((t / there - 0.5) * 2), x = goes.x + (head.face.x - goes.x) * mix, y = goes.y + (head.face.y - goes.y) * mix, n = Math.hypot(x, y)
  const face = n > 0.05 ? { x: x / n, y: y / n } : head.face
  return { truck, face, bed: { x: truck.x - face.x * h.gap, y: truck.y - face.y * h.gap }, up: 0, drives: true }
}

/** A flat trailer, seen as the ground is: its bed with a rim, three wheels on the side that is seen, and the bar to the truck. */
export function trailer(c: Ctx, v: Lens, bed: Spot, { face, truck }: Hauled, long: number, up: number, crew: boolean, alpha: number, ui: number): void {
  const [colour, bed_, dark] = crew ? [LOOK.crew, '#c98316', LOOK.crewDark] as const : [LOOK.name, '#66757b', '#2f393d'] as const
  const side = { x: -face.y, y: face.x }, broad = long * 0.46, at = (l: number, b: number, high: number): Point => onScreen(v, { x: bed.x + face.x * long * l + side.x * broad * b, y: bed.y + face.y * long * l + side.y * broad * b }, high)
  // The side nearer the eye.
  const near = side.x + side.y > 0 ? 1 : -1, shape = (points: readonly Point[]): void => { c.beginPath(); points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))) }
  c.save()
  c.globalAlpha *= alpha
  c.lineJoin = 'round'
  c.strokeStyle = colour
  c.lineWidth = 3 * ui
  shape([at(1, 0, up * 0.7), onScreen(v, truck, up * 0.7)]); c.stroke()
  for (const l of [-0.62, -0.2, 0.55]) { const p = at(l, near, up * 0.15); for (const [r, ink] of [[4.6, '#1a1206'], [1.9, colour]] as const) { c.beginPath(); c.ellipse(p.x, p.y, r * ui, r * ui, 0, 0, Math.PI * 2); c.fillStyle = ink; c.fill() } }
  // As solid as the truck before it: a lit bed of planks and two dark sides.
  c.strokeStyle = '#2b1a02'
  c.lineWidth = 1.4 * ui
  shape([at(-1, near, up), at(1, near, up), at(1, near, up * 0.4), at(-1, near, up * 0.4)]); c.closePath(); c.fillStyle = dark; c.fill(); c.stroke()
  const end = face.x + face.y > 0 ? 1 : -1
  shape([at(end, -1, up), at(end, 1, up), at(end, 1, up * 0.4), at(end, -1, up * 0.4)]); c.closePath(); c.fill(); c.stroke()
  shape([at(-1, -1, up), at(1, -1, up), at(1, 1, up), at(-1, 1, up)]); c.closePath(); c.fillStyle = bed_; c.fill(); c.stroke()
  c.beginPath()
  for (const b of [-0.5, 0, 0.5]) { const p = at(-1, b, up), q = at(1, b, up); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y) }
  c.stroke()
  c.restore()
}
/** Two straps over what lies on it, `high` pixels over the bed. */
export function straps(c: Ctx, v: Lens, bed: Spot, face: Spot, long: number, up: number, high: number, ui: number): void {
  const side = { x: -face.y, y: face.x }, broad = long * 0.46
  for (const l of [-0.3, 0.25]) {
    const [a, b] = [-1, 1].map((s) => onScreen(v, { x: bed.x + face.x * long * l + side.x * broad * s, y: bed.y + face.y * long * l + side.y * broad * s }, up)) as [Point, Point]
    c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - high * 1.6, b.x, b.y)
    c.strokeStyle = LOOK.crew; c.lineWidth = 2.6 * ui; c.stroke()
  }
}
