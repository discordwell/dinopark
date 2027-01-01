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
import { BIND_ASKS, BINDING, tookFor } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { bigOneNear } from './animals/bigOneNight.ts'
import { packOf } from './power.ts'
import { usableOf } from './usable.ts'
import { underGround } from './aloft.ts'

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
  const journey = level.road !== undefined || level.rooms?.some((r) => r.hall !== undefined) === true
  // R375: on the night's first road every hut has one, whichever way he turns there. "A station. Somewhere with a light on", he said to himself after the first bite then (far-6), and 159 of 163 arms had none.
  // On a later one every second (212: "the first empty box was cruel and clear", and the next hung open too).
  const most = level.road !== undefined ? (level.road.spec.late === 0 ? huts.length : Math.floor(huts.length / 2)) : journey ? (huts.length < AID.leastOf ? 0 : Math.max(1, Math.round(huts.length * AID.journey))) : Math.round(huts.length * AID.share)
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

/** Hurt, and with hands of your own: you begin to wind a dressing round your arm, out of a hut's box or a pack with the cross. One begun goes on. */
export const binds = (b: BreachState): BreachState => (b.hurt === undefined || b.hands === undefined || b.hands.binding !== undefined ? b : { ...b, hands: { ...b.hands, binding: 0 } })

/** Whether he knows of something after him now: one that hunts him, one on its feet near enough to be heard, the big one come for him. */
export function knowsOfOne(level: BreachLevel, b: BreachState): boolean {
  if (bigOneNear(b)) return true
  const near = !underGround(level, b.player) && b.player.inside === null
  return b.actors.some((a) => {
    if (a.mode === 'dead' || a.mode === 'stunned') return false
    if (b.prowl?.find((m) => m.pack === a.pack)?.knows === 'coming') return distance(a.at, b.player.at) < 45
    const does = a.prowl?.does
    return near && a.pack !== null && (does === 'walks' || does === 'goes' || does === 'runs') && distance(a.at, b.player.at) <= BINDING.own.hearsMetres
  })
}

/** R377: whether his heart is up for something by him: what he knows of, and one that has just asked after him or looks for him, stand it as still as it may. One that lies silent for him is not told of: his heart would give it away. */
export const heartUp = (level: BreachLevel, b: BreachState): boolean =>
  knowsOfOne(level, b) || (!underGround(level, b.player) && b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && distance(a.at, b.player.at) <= BINDING.own.hearsMetres && ['curious', 'searching', 'atGlass'].includes(b.prowl?.find((m) => m.pack === a.pack)?.knows ?? '')))

const OWN = Math.round(BINDING.own.seconds * TICK_HZ), OWN_TIGHT = Math.round(BINDING.tightAt * OWN), FEELS = Math.round(0.35 * TICK_HZ)
/** 624: so far round, ticks, nothing but its last pull is left. */
const LAST_PULL = OWN_TIGHT - Math.round(BINDING.own.pullSeconds * TICK_HZ)
/** A dressing in his coat, or one going on out of a box: what he found when he felt for one is forgotten. */
function hasHad(b: BreachState): BreachState {
  if (b.hands?.felt === undefined || (b.hands.roll !== true && b.hands.binding === undefined)) return b
  const { felt: _had, ...hands } = b.hands
  return { ...b, hands }
}
/** One tick of E held on his arm (`asked`): the dressing he carries goes round it, and is undone if he lets go before only its last pull is left; without one he feels in his coat for it, once till he has one again (`felt`). */
export function stepArm(given: BreachState, asked: boolean, events: GameEvent[]): BreachState {
  const b = hasHad(given), h = b.hands
  if (h === undefined) return b
  const held = asked && h.felt !== true
  const { arm, nearly, ...hands } = h, stays = h.roll === true && b.hurt !== undefined && (nearly !== undefined || (arm ?? 0) >= LAST_PULL)
  if (!held || b.hurt === undefined) return arm === undefined && (nearly !== undefined) === stays ? b : { ...b, hands: { ...hands, ...(stays ? { nearly: true as const } : {}) } }
  const now = (arm ?? (stays ? LAST_PULL : 0)) + 1
  if (h.roll !== true) {
    // 608 (playtest day-6, 2026-12-27: "tried to bind the arm three times (E held): nothing; I had no bandage, or it was not allowed; nobody says which"): his hand goes into his coat for one, and comes out empty.
    // As soon as his hand is free.
    const { took } = h, feels = now >= FEELS && (took === undefined || b.tick - took.tick >= tookFor(took.what, took.own) * TICK_HZ)
    if (!feels) return { ...b, hands: { ...hands, arm: now } }
    events.push({ kind: 'binds', did: 'none' })
    return { ...b, hands: { ...hands, felt: true, took: { tick: b.tick, what: 'nothing', rounds: 0, own: true } } }
  }
  if (windsAt(OWN).includes(now)) events.push({ kind: 'binds', did: 'wind' })
  if (now < OWN_TIGHT) return { ...b, hands: { ...hands, arm: now } }
  events.push({ kind: 'binds', did: 'tight' }, { kind: 'mended', why: 'quiet' })
  const { hurt: _hurt, ...well } = b, { roll: _roll, ...rest } = hands
  // The end of it, as from a box: its last turns and the hand away.
  return { ...well, hands: { ...rest, binding: Math.round(BINDING.tightAt * TICKS) + 1, bound: true } }
}

const ASKS = BIND_ASKS * TICK_HZ
/** R404: whether the key that winds the dressing in his coat round his arm is told him now: the first time he is hurt and has one, while his hand would go to his arm (`wants`, usable.ts armWants) and has not. */
export const asksToBind = (b: Pick<BreachState, 'hurt' | 'hands'>, wants: boolean): boolean => wants && b.hands?.roll === true && b.hands.arm === undefined && (b.hands.asked ?? 0) < ASKS
/** One tick of it: it counts what it has stood, and once he has wound one on it never stands again. */
export function stepAsked(b: BreachState, wants: boolean): BreachState {
  const h = b.hands
  if (h === undefined || (h.asked ?? 0) >= ASKS) return b
  if (h.bound === true) return { ...b, hands: { ...h, asked: ASKS } }
  return asksToBind(b, wants) ? { ...b, hands: { ...h, asked: (h.asked ?? 0) + 1 } } : b
}

const TICKS = Math.round(BINDING.seconds * TICK_HZ)
const windsAt = (ticks: number): readonly number[] => Array.from({ length: BINDING.turns }, (_, i) => Math.round((BINDING.from + ((BINDING.to - BINDING.from) * i) / BINDING.turns) * ticks))
const windAt = windsAt(TICKS)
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
