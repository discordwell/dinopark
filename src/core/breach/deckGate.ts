/**
 * R402: the gate at the head of the stair to the high land's cable (the coordinating session, 2026-12-27: a pair came up the stair behind him, and the deck needs one thing he can do against it that is not a shot). It stands open; a press
 * of E shuts it, as a pen's keepers' gate is shut, and another opens it. Shut, nobody goes through it, neither he nor what is after him, on the stair or on the deck; nothing breaks it down and it is seen and bitten over by nobody.
 * It is no solid of the level's, whose ways are laid once: whoever has moved through it in a tick is put back to the side he was on.
 */
import type { Actor, BreachState, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { CABLE as C } from '../data/ownNight.ts'
import { add, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { feetOf } from '../ground/world.ts'
import { OUT } from './cableways.ts'
import { isLift } from './chair.ts'

/** Its middle at the head of the stair, on the deck's height, and the way out through it, down the stair, a unit step. */
export interface DeckGate { readonly line: number; readonly at: Spot; readonly out: Vec2; readonly half: number }
export function deckGate(level: Pick<BreachLevel, 'own'>): DeckGate | null {
  const line = level.own?.lines?.findIndex(isLift) ?? -1, c = line < 0 ? undefined : level.own!.lines![line]!
  if (c === undefined || !isLift(c)) return null
  const s = c.stations[c.lift.station]!
  return { line, at: { ...s.stair.head, y: s.deck }, out: OUT[s.turn], half: C.stair.half }
}
/** Whether it stands shut. */
export const gateShut = (g: Pick<DeckGate, 'line'>, b: Pick<BreachState, 'cables'>): boolean => b.cables?.[g.line]?.chair?.gate?.shut === true

/** Where somebody `wide` round his middle is, who stood at `was` and has moved to `to`, with that gate shut: on the side he was on. The same place where it does not hold him. */
export function heldBy(g: DeckGate, was: Vec2, to: Vec2, feet: number, wide: number): Vec2 {
  if (Math.abs(feet - g.at.y) > 1.3) return to
  const side = (p: Vec2): { readonly out: number; readonly across: number } => { const d = { x: p.x - g.at.x, z: p.z - g.at.z }; return { out: d.x * g.out.x + d.z * g.out.z, across: Math.abs(d.x * g.out.z - d.z * g.out.x) } }
  const [a, b] = [side(was), side(to)], hand = a.out >= 0 ? 1 : -1
  if (b.across > g.half + wide || b.out * hand >= wide) return to
  return add(to, scale(g.out, hand * wide - b.out))
}

/** He goes no farther than it. `was`: where he stood. */
export function atDeckGate(level: BreachLevel, b: Pick<BreachState, 'cables'>, was: Vec2, player: PlayerState): PlayerState {
  if (b.cables === undefined || player.underground !== null || player.up !== undefined) return player
  const g = deckGate(level)
  if (g === null || !gateShut(g, b)) return player
  const at = heldBy(g, was, player.at, player.feet ?? 0, 0.4)
  return at === player.at ? player : { ...player, at }
}
/** Nor does anything that has moved toward it. `before`: each as it was. */
export function animalsAtGate(level: BreachLevel, b: Pick<BreachState, 'cables' | 'actors'>, actors: readonly Actor[]): readonly Actor[] {
  if (b.cables === undefined) return actors
  const g = deckGate(level)
  if (g === null || !gateShut(g, b)) return actors
  let changed = false
  const out = actors.map((a): Actor => {
    const was = b.actors[a.id]
    if (was === undefined || a.mode === 'dead' || Math.abs(a.at.x - g.at.x) > 4 || Math.abs(a.at.z - g.at.z) > 4) return a
    const at = heldBy(g, was.at, a.at, feetOf(level, a), 0.75)
    if (at === a.at) return a
    changed = true
    return { ...a, at }
  })
  return changed ? out : actors
}
