/**
 * 2026-12-23 (playtests one-1, one-3 and one-4: a door with a wheel, a bar with arrows, a radio with its dial lit, a door with a cross; E did nothing at
 * any of them, "with no sound and no word", and the hand that says what can be used was no longer believed): what looks as if it could be used
 * and cannot answers the hand once: it rattles, or hisses. Of the night with hands of your own only (usable.ts).
 *
 * - `door`: the tunnel's, that you shut on the way out. What came down it after you is behind it still.
 * - `bar`: across the shelter by the airfield, shut all night.
 * - `bay`: the treatment bay's in a keepers' room, and the round door of a pen that is bolted (boltedDoor).
 * - `radio`: on a station's bench: nobody.
 * - `aid`: a hut's first-aid box while you are whole and carry its like already: its lid, and nothing you need (else the hand takes the dressing: aid.ts).
 */
import { sillOf, type PenAt } from './roomPlace.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { LandTunnelMouth } from '../../contract/land.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LockedThing, ShutKind } from '../../contract/ownHands.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { DOOR_WHEEL } from '../data/look.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2, forward } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { openingPoint } from './opening.ts'
import { aidPoint } from './power.ts'
import { furnitureOf } from './roomFurniture.ts'
import { inHut } from '../../level/hutTurn.ts'

/** Where on each the hand goes, in its asset's own frame (src/assets/looks/brochure/assets: building.strongpoint, keeper.bay, station.security). */
const PLACES = { door: { half: 0.95 }, bar: { high: 1.5, half: 1.3 }, bay: { x: 2.93, y: 1.4, z: 0.12, half: 0.85 }, radio: { x: 0.4, y: 1.3, z: -1.07 } } as const

const known = new WeakMap<BreachLevel, readonly LockedThing[]>()

/** Every such thing of a night. A bar is as long as it is: `half` to each side of its middle, `along` it. */
export function lockedOf(level: BreachLevel): readonly LockedThing[] {
  let all = known.get(level)
  if (all !== undefined) return all
  const out: LockedThing[] = []
  const w = openingPoint(level, { u: DOOR_WHEEL.hinge.x + DOOR_WHEEL.onLeaf.x, v: -(DOOR_WHEEL.hinge.z + DOOR_WHEEL.onLeaf.z) })
  // Where he comes by road neither the tunnel's door nor the shelter stands (firstPersonView.ts comesByRoad): no hand goes out to them.
  const byRoad = level.road !== undefined || level.byRoad === true
  // By its wheel, or wherever on the leaf he stands before it: close up the wheel is beside his look, and E was dead there (2027-01-01).
  if (!byRoad) { const side = openingPoint(level, { u: 1, v: 0 }), mid = openingPoint(level, { u: 0, v: 0 }); out.push({ id: 'door', what: 'door', at: { x: w.x, y: groundAt(level, w) + DOOR_WHEEL.onLeaf.y, z: w.z }, along: { x: side.x - mid.x, z: side.z - mid.z }, half: PLACES.door.half }) }
  const centre = (cell: SiteCell): Vec2 => cellCentreWorld(cell, level.cellWorldMetres)
  if (level.way !== undefined && !byRoad) {
    const [sp, step] = [centre(level.strongpoint), centre(level.strongpointStep)]
    const d = distance(sp, step)
    if (d > 0 && level.noShelter !== true) {
      const dir = { x: (step.x - sp.x) / d, z: (step.z - sp.z) / d }
      const half = (assetSpec('building.strongpoint').size[0] as number) / 2
      const p = { x: sp.x + dir.x * half, z: sp.z + dir.z * half }
      out.push({ id: 'bar', what: 'bar', at: { x: p.x, y: groundAt(level, p) + PLACES.bar.high, z: p.z }, along: { x: -dir.z, z: dir.x }, half: PLACES.bar.half })
    }
  }
  for (const s of level.stations) {
    if (s.cell === level.strongpoint) continue
    const c = centre(s.cell)
    const p = inHut(level, s.cell, PLACES.radio.x, PLACES.radio.z)
    out.push({ id: `radio:${s.cell}`, what: 'radio', at: { x: p.x, y: groundAt(level, c) + PLACES.radio.y, z: p.z }, station: s.cell })
    const box = aidPoint(level, s.cell)
    if (s.aid === true) out.push({ id: `aid:${s.cell}`, what: 'aid', at: { x: box.x, y: groundAt(level, c) + box.y, z: box.z }, station: s.cell })
  }
  level.rooms?.forEach((room, zone) => {
    const bay = furnitureOf(room).find((f) => f.kind === 'bay')
    if (bay === undefined) return
    // The frame's front is local +Z, which the piece turns into the room.
    const { x, y, z, half } = PLACES.bay
    const [s, c] = [bay.front.x, bay.front.z]
    out.push({ id: `bay:${zone}`, what: 'bay', at: { x: bay.at.x + x * c + z * s, y, z: bay.at.z - x * s + z * c }, along: { x: c, z: -s }, half, zone })
  })
  known.set(level, (all = out))
  return all
}

/** Whether the bolt of the round door he stands at is home (ZoneNight.shut): the small door in the pen's big gate has none. */
export const boltHolds = (b: Pick<BreachState, 'rooms'>, x: PenAt): boolean => x.front !== true && b.rooms?.zones[x.zone]?.shut === x.n

/** R371: the round door of a pen whose bolt went home behind him, from either side of it; it rattles as the treatment bay's does. */
export function boltedDoor(level: BreachLevel, { h, zone }: Pick<PenAt, 'h' | 'zone'>): LockedThing {
  const out = forward(h.gate.facing)
  return { id: `bolt:${zone}`, what: 'bay', at: { x: h.gate.at.x, y: sillOf(level, h) + 1.24, z: h.gate.at.z }, along: { x: -out.z, z: out.x }, half: 0.4, zone }
}

/**
 * The bars of a ramp, from where they do not open to him: from outside, or from inside where they lead past the zone's shut gate. The remark at usable.ts `arch` said since 2026-12-29 that he has words for them here, and there were none: no hand went to them, and E was silent.
 */
export const shutBars = (m: LandTunnelMouth): LockedThing => ({ id: `bars:${m.cell}`, what: 'bars', at: { x: m.at.x, y: m.y + 1.15, z: m.at.z }, along: { x: m.out.z, z: 0 - m.out.x }, half: m.half - 0.2 })

/** Where your hand lies on it from where you stand. */
export function handOn(t: LockedThing, you: Vec2): Vec2 {
  if (t.box !== undefined) { const { min, max } = t.box; return { x: Math.max(min.x, Math.min(max.x, you.x)), z: Math.max(min.z, Math.min(max.z, you.z)) } }
  if (t.along === undefined) return t.at
  const by = Math.max(-t.half!, Math.min(t.half!, (you.x - t.at.x) * t.along.x + (you.z - t.at.z) * t.along.z))
  return { x: t.at.x + t.along.x * by, z: t.at.z + t.along.z * by }
}

/** 430: a dressing that lies open there while he has one in his coat already, by the id it goes by: his hand goes to it, and shows him his own (ownHands.ts tryLocked). */
export const secondRoll = (id: string | number, at: LockedThing['at'], zone?: number): LockedThing => ({ id: `second:${id}`, what: 'aid', at, lies: true, ...(zone === undefined ? {} : { zone }) })

/** What `tried` keeps of it: itself, or its kind (shutThings.ts). */
export const triedAs = (t: LockedThing): string => (NAMED.has(t.what) ? t.id : t.what)
const NAMED: ReadonlySet<LockedThing['what']> = new Set(['door', 'bar', 'bay', 'radio', 'aid'])
const SHUT_KINDS: ReadonlySet<string> = new Set<ShutKind>(['gate', 'back', 'front', 'roomDoor', 'cupboard', 'gunRack', 'car', 'crate', 'kiosk', 'cage', 'machine', 'bars'])

/** Of what his hand has tried, what it knows of everywhere: the kinds, and no one door of the place he leaves. */
export const kindsTried = (hands: { readonly tried?: readonly string[] }): readonly string[] => (hands.tried ?? []).filter((x) => SHUT_KINDS.has(x))

export const nearIt = (t: LockedThing, you: Vec2): number => {
  const p = handOn(t, you)
  return exact.hypot2(p.x - you.x, p.z - you.z)
}
