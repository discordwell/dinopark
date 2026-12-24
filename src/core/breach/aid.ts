/**
 * R333 (2026-12-23; three of four fresh players walked to hut after hut for a lit roof sign and found nothing they could use): what is lit on a
 * hut is what is inside it. Rounds lie in its case (power.ts rackAt); a dressing hangs in a white box on its back wall, straight in from the
 * door, in some of the huts, and is used once (power.ts aidAt). Whoever is hurt takes it by hand and winds it on (BINDING). A hut with neither is a dark house.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AID } from '../data/breach.ts'
import { BINDING } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { packOf } from './power.ts'
import { usableOf } from './usable.ts'

/** The night's huts with their dressings laid: about `AID.share` of them, far apart, those without rounds first and one that has both. */
export function withAid(level: BreachLevel): BreachLevel {
  const huts = level.stations.filter((s) => s.cell !== level.strongpoint)
  const at = (cell: SiteCell): Vec2 => cellCentreWorld(cell, level.cellWorldMetres)
  const chosen: SiteCell[] = []
  // The first is the nearest to where he comes out, each other the farthest from those that have one.
  const off = (cell: SiteCell): number => (chosen.length === 0 ? -distance(at(cell), level.opening.door) : Math.min(...chosen.map((c) => distance(at(c), at(cell)))))
  const take = (from: typeof huts, most: number): void => {
    while (chosen.length < most) {
      const left = from.filter((s) => !chosen.includes(s.cell))
      if (left.length === 0) return
      chosen.push(left.reduce((a, b) => (off(b.cell) > off(a.cell) ? b : a)).cell)
    }
  }
  const most = Math.round(huts.length * AID.share)
  take(huts.filter((s) => s.rounds === 0), most - 1)
  take(huts.filter((s) => s.rounds > 0), most)
  return { ...level, stations: level.stations.map((s) => ({ ...s, aid: chosen.includes(s.cell) })) }
}

/** Use at a hut's box, or at a dead keeper's pack with the cross on it (far-4, 112): the dressing is out of it for the night, and goes on (stepBinding), or whole he takes it with him. Null: it is not what use works now. */
export function takeAid(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const u = usableOf(level, b)
  if (u?.kind !== 'aid' || b.hands === undefined) return null
  events.push({ kind: 'tried', what: 'aid', at: u.at })
  // He has seen it empty: his hand does not go back to it (locked.ts).
  const hands = { ...b.hands, tried: [...(b.hands.tried ?? []), 'lie' in u ? packOf(u.lie) : `aid:${u.station}`] }, out = { ...b, ...('lie' in u ? {} : { aidUsed: [...(b.aidUsed ?? []), u.station] }), hands }
  return b.hurt !== undefined ? binds(out) : { ...out, hands: { ...hands, roll: true, took: { tick: b.tick, what: 'roll', rounds: 0 } } }
}

/** Hurt, and with hands of your own: you begin to wind a dressing round your arm, from a hut's box or, in a keepers' room, your own coat. One begun goes on. */
export const binds = (b: BreachState): BreachState => (b.hurt === undefined || b.hands === undefined || b.hands.binding !== undefined ? b : { ...b, hands: { ...b.hands, binding: 0 } })

/** The one in his coat goes on by his own hands, once he is hurt, on his feet and nothing has been awake to him for a little (`minded`: something is now). */
export function bindsHisOwn(b: BreachState, minded: boolean): BreachState {
  const { hurt, hands, player } = b
  if (hands?.roll !== true || hurt === undefined || hands.binding !== undefined || minded || player.jeep !== undefined || player.up !== undefined || b.rooms?.move !== undefined || b.holding !== null) return b
  if (b.tick - Math.max(hurt.at, hurt.mindedAt ?? 0) < BINDING.quietSeconds * TICK_HZ) return b
  const { roll: _r, ...rest } = hands
  return binds({ ...b, hands: rest })
}

const TICKS = Math.round(BINDING.seconds * TICK_HZ)
const windAt = Array.from({ length: BINDING.turns }, (_, i) => Math.round((BINDING.from + ((BINDING.to - BINDING.from) * i) / BINDING.turns) * TICKS))
const tightAt = Math.round(BINDING.tightAt * TICKS)

/** One tick of a dressing going on: heard at each turn, and as its end is pulled tight you are mended. */
export function stepBinding(b: BreachState, events: GameEvent[]): BreachState {
  if (b.hands?.binding === undefined) return b
  const { binding, ...hands } = b.hands
  const at = binding + 1
  if (windAt.includes(at)) events.push({ kind: 'binds', did: 'wind' })
  if (at < tightAt) return { ...b, hands: { ...hands, binding: at } }
  if (at > tightAt) return { ...b, hands: at >= TICKS ? hands : { ...hands, binding: at } }
  events.push({ kind: 'binds', did: 'tight' })
  const { hurt, ...well } = b
  if (hurt !== undefined) events.push({ kind: 'mended', why: 'station' })
  return { ...well, hands: { ...hands, binding: at, bound: true } }
}
