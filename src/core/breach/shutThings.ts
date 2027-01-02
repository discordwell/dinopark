/**
 * R369, 2026-12-24 (playtest far-5, 522 to 560: E on the bar, the posts and the box of a pen's great gate, "no rattle, no word. Dead end that says nothing = bad
 * moment"; far-4: a jeep by a hut, a crate with a badge, a kiosk): the rest of what looks as if E would do something and is shut. Each kind is listed once here and
 * found by where the night drew it, never by hand: it rattles, clacks or knocks. The hand goes out to the first of a kind and, once he has tried that one, to no
 * other like it; E at another answers all the same. `locked.ts` has what was asked for before, each by itself.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { LockedThing, ShutKind } from '../../contract/ownHands.ts'
import type { PropName } from '../../contract/houses.ts'
import { placed, planOf } from '../../level/built.ts'
import * as exact from '../geom/exactMath.ts'
import { shapeBounds } from '../geom/shapes.ts'
import { distance, forward, scale, add, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { furnitureOf } from './roomFurniture.ts'

/** A house's piece that a hand goes to: its kind, how far before its middle and how high it is taken, and how wide it is to either side. */
const PIECES: Partial<Record<PropName, { readonly what: ShutKind; readonly out: number; readonly high: number; readonly half: number }>> = {
  wardrobe: { what: 'cupboard', out: 0.36, high: 1.1, half: 0.3 },
  gunRack: { what: 'gunRack', out: 0.3, high: 1.1, half: 0.95 },
  vending: { what: 'machine', out: 0.4, high: 1.1, half: 0.4 },
  spyglass: { what: 'machine', out: 0, high: 1.16, half: 0 },
  pump: { what: 'machine', out: 0.36, high: 1.1, half: 0.15 },
  turnstile: { what: 'cage', out: 0, high: 0.9, half: 0.4 },
  cage: { what: 'cage', out: 0.62, high: 1, half: 0.5 },
  jeep: { what: 'car', out: 0, high: 1.05, half: 0 },
  jeepUp: { what: 'car', out: 0, high: 1.05, half: 0 },
}
/** What stands about by its body's own box, by its id. 557 (2026-12-27, far-11: "my hand rises to the lid, the lid does not move, nothing to have: 30 s"): the guests' litter bins are none of it. */
const BODIES: readonly { readonly id: RegExp; readonly what: ShutKind; readonly high: number }[] = [
  { id: /^(prop\.jeep:|land:jeep:)/, what: 'car', high: 1.05 }, { id: /^(prop\.crate:|seen:wreck:)/, what: 'crate', high: 0.9 }, { id: /^body:stall:/, what: 'kiosk', high: 1.2 }, { id: /^land:.*prop\.ices/, what: 'kiosk', high: 1.55 },
]
/** The two of the park's own buildings one walks up to: their doors are in the middle of their south fronts, and nobody opens. */
const FRONTS = { ids: ['visitorCenter:', 'lab:'], half: 1.4, high: 1.1 } as const
/** The leaves of the zone's great gate: how far before its line they are taken hold of, and so far to either side of its middle; nothing once it parts (usable.ts). */
export const TOWN_LEAVES = { id: 'way:gate', front: 0.45, half: 4.6 } as const
/** A jeep of a house's plan, half its width and half its length. */
const JEEP = { x: 1.1, z: 2.1 }

/** A half door of a house's plan (`leaf`) as it hangs: its middle, its foot, and the way its line runs (a step). */
export interface HalfDoor { readonly id: string; readonly at: Vec2; readonly y: number; readonly along: Vec2 }
/**
 * Those behind which there is no stall tonight. A stall's is a keepers' gate (rooms.ts), and its picture goes with that (view/builtView.ts); these are shut for good, and are seen to be: until 2027-01-02 they had a body and no picture, and the
 * low opening in the cage of every hotel's baggage hall held him by nothing he could see.
 */
export function halfDoorsShut(level: BreachLevel): readonly HalfDoor[] {
  let its = leaves.get(level)
  if (its !== undefined) return its
  const stalls = (level.rooms ?? []).flatMap((r) => r.pens).filter((w) => w.stall !== undefined)
  its = (level.houses?.houses ?? []).flatMap((h) => planOf(h).parts.flatMap((p, i): HalfDoor[] => {
    if (p.k !== 'wall') return []
    const on = scale(sub(p.b, p.a), 1 / distance(p.a, p.b))
    return (p.open ?? []).flatMap((o, k): HalfDoor[] => {
      if (o.fill !== 'leaf') return []
      const mid = add(p.a, scale(on, o.at)), at = placed(h, mid)
      return stalls.some((w) => distance(w.gate.at, at) < 1) ? [] : [{ id: `${h.key}:${i}:${k}`, at, y: p.from + o.from, along: sub(placed(h, add(mid, on)), at) }]
    })
  }))
  leaves.set(level, its)
  return its
}
const leaves = new WeakMap<BreachLevel, readonly HalfDoor[]>()

const known = new WeakMap<BreachLevel, readonly LockedThing[]>()

export function shutThings(level: BreachLevel): readonly LockedThing[] {
  let all = known.get(level)
  if (all !== undefined) return all
  const out: LockedThing[] = []
  const put = (t: { readonly id: string; readonly what: ShutKind; readonly at: Vec2; readonly y: number; readonly along?: Vec2; readonly half?: number; readonly box?: LockedThing['box']; readonly zone?: number }): void => {
    const { at, y, ...rest } = t
    out.push({ ...rest, at: { x: at.x, y, z: at.z } })
  }
  // A kiosk with its light on has something on its counter, and that is what the hand goes to.
  const lit = new Set((level.loose ?? []).flatMap((r) => r.kiosk ?? []))
  for (const c of level.geometry.colliders) {
    const { shape } = c
    // The great gate of a pen, which is its animals' own where the keepers have one beside their hatch.
    if (level.rooms !== undefined && /^gate:\d+:shut$/.test(c.id) && shape.kind === 'wall') {
      const long = distance(shape.a, shape.b), at = scale(add(shape.a, shape.b), 0.5)
      put({ id: c.id, what: 'gate', at, y: groundAt(level, at) + 1.4, along: scale(sub(shape.b, shape.a), 1 / long), half: Math.min(long / 2, 2.6) })
    }
    const body = BODIES.find((b) => b.id.test(c.id))
    if (body === undefined || (body.what === 'kiosk' && lit.has(c.id.replace(/^land:|#\d+$/g, '')))) continue
    const { min, max } = shapeBounds(shape), at = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }
    put({ id: c.id, what: body.what, at, y: groundAt(level, at) + body.high, box: { min, max } })
  }
  for (const id of FRONTS.ids) {
    const walls = level.geometry.colliders.filter((c) => c.id.startsWith(id)).map((c) => shapeBounds(c.shape))
    if (walls.length === 0) continue
    const south = Math.max(...walls.map((b) => b.max.z)), at = { x: (Math.min(...walls.map((b) => b.min.x)) + Math.max(...walls.map((b) => b.max.x))) / 2, z: south }
    put({ id: `front:${id}`, what: 'front', at, y: groundAt(level, at) + FRONTS.high, along: { x: 1, z: 0 }, half: FRONTS.half })
  }
  // The great gate of the zone, while it is shut: till 2027-01-01 E at it was silent, where a pen's rattles.
  if (level.rooms !== undefined && level.way !== undefined) {
    const { at: g, yaw } = level.way.town.gate, f = forward(yaw), at = add(g, scale(f, TOWN_LEAVES.front))
    put({ id: TOWN_LEAVES.id, what: 'gate', at, y: groundAt(level, at) + 1.4, along: { x: -f.z, z: f.x }, half: TOWN_LEAVES.half })
  }
  const shut = halfDoorsShut(level)
  for (const h of level.houses?.houses ?? []) planOf(h).parts.forEach((p, i) => {
    const id = `${h.key}:${i}`
    const lay = (o: Vec2, along: Vec2, n = ''): { readonly id: string; readonly at: Vec2; readonly along: Vec2 } => { const at = placed(h, o); return { id: `${id}${n}`, at, along: sub(placed(h, add(o, along)), at) } }
    if (p.k === 'wall') {
      const long = distance(p.a, p.b), on = scale(sub(p.b, p.a), 1 / long)
      p.open?.forEach((o, k) => {
        if (o.fill !== 'shut' && o.fill !== 'leaf') return
        const door = lay(add(p.a, scale(on, o.at)), on, `:${k}`)
        if (o.fill === 'leaf' && !shut.some((d) => d.id === door.id)) return
        put({ ...door, what: 'roomDoor', y: p.from + o.from + 1, half: o.width * 0.35 })
      })
    } else if (p.k === 'prop') {
      const piece = PIECES[p.what]
      if (piece === undefined) return
      const f = { x: exact.sin(p.turn), z: exact.cos(p.turn) }, y = (p.base ?? 0) + piece.high
      if (piece.what === 'car') {
        // Its body lies along or across, near enough: its nearest side.
        const at = placed(h, p.at), l = placed({ at: { x: 0, z: 0 }, turn: h.turn }, f), wide = Math.abs(l.x) > Math.abs(l.z), x = wide ? JEEP.z : JEEP.x, z = wide ? JEEP.x : JEEP.z
        put({ id, what: 'car', at, y, box: { min: { x: at.x - x, z: at.z - z }, max: { x: at.x + x, z: at.z + z } } })
      } else put({ ...lay(add(p.at, scale(f, piece.out)), { x: f.z, z: -f.x }), what: piece.what, y, half: piece.half })
    }
  })
  level.rooms?.forEach((room, zone) => {
    for (const f of furnitureOf(room)) if (f.kind === 'lockers' || f.kind === 'rack') {
      const deep = f.kind === 'lockers' ? 0.65 : 0.8, at = add(f.at, scale(f.front, deep))
      put({ id: `${f.kind}:${zone}`, what: f.kind === 'lockers' ? 'cupboard' : 'gunRack', at, y: 1.2, along: { x: -f.front.z, z: f.front.x }, half: 1.3, zone })
    }
  })
  known.set(level, (all = out))
  return all
}
