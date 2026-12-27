/**
 * The town past the gate in the night's picture (R355): what stands there from the first (`townScene`, drawn by src/game/scene/town.ts), and what of it is
 * lit, open or standing by the lamp in this frame. Absent `RoadLevel.town` nothing here adds anything.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, OpeningMoment, TownScene, TownView } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { heavy } from '../breach/gateLeave.ts'
import { gateParted } from '../breach/gateWay.ts'
import { airOver, amongFor, darkFor, doorOpenFor, manAt, owedOf, paneAt, townLampOn, townOf, wokeFor } from '../breach/townRoad.ts'
import { WALK_LAMP, WARNING } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { TOWN_SOUND } from '../data/townSound.ts'
import { TOWN_END as T, TOWN_HOUSES } from '../data/townEnd.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { offLine, pointAlong } from '../journey/roadLine.ts'
import { fromGate, onHouse, pastGate } from '../journey/townEnd.ts'
import { entity, v3 } from './parkPlan.ts'

/** What stands there, on its ground. */
export function townScene(level: BreachLevel): TownScene | undefined {
  const town = townOf(level)
  if (town === undefined) return undefined
  const on = (p: Vec2, y = 0) => v3(p.x, groundAt(level, p) + y, p.z)
  // A house stands on the lowest ground under it, its foot of stone going down to it.
  const foot = town.houses.map((h) => { const { half } = TOWN_HOUSES[h.make]!; return Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([x, z]) => groundAt(level, onHouse(h, x! * half.x, z! * half.z)))) })
  return {
    houses: town.houses.map((h, i) => ({ make: h.make, at: v3(h.at.x, foot[i]!, h.at.z), facing: h.facing })),
    walls: town.walls.map((w) => ({ a: on(w.a), b: on(w.b) })),
    panes: T.windows.map(([house, window]) => { const p = paneAt(town, house, window), w = TOWN_HOUSES[town.houses[house]!.make]!.windows[window]!; return { at: v3(p.x, foot[house]! + p.y, p.z), facing: town.houses[house]!.facing, w: w.w, h: w.h } }),
    door: { house: T.door.house },
    gate: { at: on(town.gate.at), out: scale(forward(town.gate.yaw), -1) },
  }
}

/** The lamps beside the way down, which burn as the gate parts before him and are out from the slam on. */
function wayLamps(level: BreachLevel, b: BreachState): { readonly entities: EntityView[]; readonly lamps: LampView[] } {
  const town = townOf(level)!, line = town.way.at.map(([x, z]) => ({ x, z })), opens = b.mapNight?.gateOpens
  if (opens === undefined && b.leaving === undefined) return { entities: [], lamps: [] }
  const slammed = b.leaving !== undefined && (b.tick - b.leaving.since) / TICK_HZ >= T.lamps.out
  const lit = slammed || opens === undefined ? 0 : gateParted(b) <= 0 ? 0 : Math.floor(((b.tick - opens) / TICK_HZ - 1) / 0.8)
  const entities: EntityView[] = [], lamps: LampView[] = []
  T.lamps.at.forEach((s, i) => {
    const q = pointAlong(line, offLine(line, pastGate(town.gate, s, 0)).along), p = add(q.at, scale({ x: -q.along.z, z: q.along.x }, T.lamps.off)), key = `way:town:lamp:${i}`
    entities.push(entity(key, 'prop.lamp', v3(p.x, 0, p.z), { clip: i < lit ? 'on' : 'dead', variant: WALK_LAMP.bare }))
    if (i < lit) lamps.push({ key, at: v3(p.x, assetSpec('prop.lamp').size[1], p.z), colour: LAMP_INK, on: true, lightY: groundAt(level, p) + LAMP_HIGH })
  })
  return { entities, lamps }
}
const LAMP_HIGH = 6.07
const LAMP_INK = 0xffd7a0

/** Seconds since each window was opened, below nothing for one that is shut; and since the door was. */
export function townViewOf(level: BreachLevel, b: BreachState): TownView | undefined {
  if (townOf(level) === undefined) return undefined
  const woke = wokeFor(b)
  return { panes: T.windows.map(([, , at]) => Math.max(-1, woke - at)), door: Math.max(-1, doorOpenFor(b)) }
}

/** The light a window throws down before it, and an open door. */
const THROWN = { window: { power: 2.6, out: 1.3 }, door: { power: 6, out: 1.7 } } as const
/** A battery lamp one of them has set down at their feet, so far along the way and to its right; it burns a moment after the street's has held. */
const SET_DOWN = { s: 3.4, side: -3.4, after: 1.3, power: 5, /** Taken up in so many seconds, to so high. */ up: 0.9, high: 1.05 } as const

/** What moves or burns there in this frame. */
export function townFrame(level: BreachLevel, b: BreachState): { readonly entities: EntityView[]; readonly lamps: LampView[] } {
  const town = townOf(level)
  if (town === undefined) return { entities: [], lamps: [] }
  const { entities, lamps } = wayLamps(level, b), woke = wokeFor(b)
  // The first lamp of the town stands dark till then: its post is seen from near.
  if (b.leaving !== undefined) {
    const on = townLampOn(b), { lamp } = town
    entities.push(entity('way:town:first', 'prop.lamp', v3(lamp.x, 0, lamp.z), { clip: on ? 'on' : 'dead', variant: WALK_LAMP.bare }))
    if (on) lamps.push({ key: 'way:town:first', at: v3(lamp.x, assetSpec('prop.lamp').size[1], lamp.z), colour: LAMP_INK, on: true, lightY: groundAt(level, lamp) + LAMP_HIGH })
    if (b.withYou.length > 0) {
      // R403: one of them takes it up when he has come among them, and holds it to where he stands: they see one another.
      const down = pastGate(town.gate, T.lamp.s + SET_DOWN.s, T.lamp.side + SET_DOWN.side), who = owedOf(b).find((o) => o.how === 'lamp')!, up = Math.max(0, Math.min(1, (amongFor(b) - who.at) / SET_DOWN.up)), man = manAt(town, b, who.member).at
      const to = Math.max(0.5, distance(man, b.player.at)), hand = { x: man.x + ((b.player.at.x - man.x) / to) * 0.42, z: man.z + ((b.player.at.z - man.z) / to) * 0.42 }, at = { x: down.x + (hand.x - down.x) * up, z: down.z + (hand.z - down.z) * up }, y = groundAt(level, at) + SET_DOWN.high * up
      entities.push(entity('town:handlamp', 'prop.handlamp', v3(at.x, SET_DOWN.high * up, at.z), { facing: up > 0 ? exact.atan2(b.player.at.x - at.x, b.player.at.z - at.z) : exact.atan2(town.gate.at.x - at.x, town.gate.at.z - at.z) + 2.2 }))
      if (woke >= T.lampAt + SET_DOWN.after) lamps.push({ key: 'town:handlamp', at: v3(at.x, y, at.z), lightY: y + 0.75 - 0.4 * up, colour: 0xffe2b0, on: true, light: { power: SET_DOWN.power } })
    }
    // They are there before the lamp is; he sees them by it.
    for (const m of b.withYou) {
      if (town.stand[m] === undefined) continue
      const { at: p, goes } = manAt(town, b, m)
      const up = { x: town.gate.at.x - p.x, z: town.gate.at.z - p.z }, near = distance(p, b.player.at) < 34 ? { x: b.player.at.x - p.x, z: b.player.at.z - p.z } : up
      entities.push(entity(`town:man:${m}`, 'person.detail', v3(p.x, 0, p.z), { facing: goes !== null && distance(p, b.player.at) > T.among.steps.ahead ? exact.atan2(goes.x, goes.z) : exact.atan2(near.x, near.z), clip: goes !== null ? 'walk' : 'idle', clipTime: b.tick / TICK_HZ + m * 1.7, variant: m }))
    }
  }
  T.windows.forEach(([house, window, at], i) => {
    const t = woke - at
    if (t < 0) return
    const h = town.houses[house]!, { half, windows } = TOWN_HOUSES[h.make]!, w = windows[window]!, p = onHouse(h, w.x, half.z + THROWN.window.out)
    lamps.push({ key: `town:pane:${i}`, at: v3(p.x, 0, p.z), lightY: groundAt(level, onHouse(h, 0, 0)) + w.y, colour: 0xffc98a, on: true, light: { power: THROWN.window.power * Math.min(1, t / T.shutter.seconds) * w.w * 1.8 } })
  })
  const door = townViewOf(level, b)!.door
  if (door >= 0) {
    const h = town.houses[T.door.house]!, { half, door: d } = TOWN_HOUSES[h.make]!, p = onHouse(h, d.x, half.z + THROWN.door.out)
    lamps.push({ key: 'town:door', at: v3(p.x, 0, p.z), lightY: groundAt(level, onHouse(h, 0, 0)) + 1.5, colour: 0xffd29a, on: true, light: { power: THROWN.door.power * Math.min(1, door / T.door.seconds), pool: 'hall' } })
  }
  return { entities, lamps }
}

/** How much of the mist's dark is gone from between him and the town (FirstPersonView.over). */
export const townAir = (level: BreachLevel, b: BreachState): number => (townOf(level) === undefined || b.leaving === undefined ? 0 : airOver(b))

/** What was behind him, still at the steel: heard from the way down while he is near enough, once the first dark is over, now and then and less each time. */
export function townMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const town = townOf(level), l = b.leaving, S = TOWN_SOUND.behind
  if (town === undefined || l?.after === undefined || l.goes !== undefined || fromGate(town.gate, b.player.at).s > S.metres) return []
  const t = (b.tick - l.since) / TICK_HZ - darkFor(l), at = v3(town.gate.at.x, groundAt(level, town.gate.at) + 1.2, town.gate.at.z), big = heavy(b, l.after)
  return S.at.flatMap((when, k): OpeningMoment[] => (t >= when && t < when + WARNING.momentWindow ? [{ key: `town:behind:${k}`, cue: { sound: big ? 'gate.leans' : 'gate.scrapes', at, volume: S.volume * (1 - k * 0.12) } }] : []))
}
