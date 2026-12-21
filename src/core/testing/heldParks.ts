/**
 * R213 (the coordinating session's, 2026-12-21): the headlong walker (headlong.ts) over a map's night. It walks to each
 * ringed place (the airfield's radio, the town's gate, each sensor the gate waits for) from the checkpoint, from each other
 * ringed place and from the middle of every cell of every fenced ground (where the two players of night-step-41 and -43
 * stood held), and keeps the longest time each walk went without getting nearer, with what held it.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BlockerKind } from '../../contract/breach.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { cellCentreWorld } from '../ids.ts'
import { levelNav } from '../../level/geometry.ts'
import { cellOf } from '../geom/grid.ts'
import { headlong, type HeldAt } from './headlong.ts'

export interface HeldWalk {
  readonly from: string
  readonly to: string
  readonly reached: boolean
  readonly seconds: number
  readonly held: HeldAt
}

const open = (act: BreachAct, p: Vec2): boolean => {
  const nav = levelNav(act.level)
  const { i, j } = cellOf(nav, p)
  return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && nav.blocked[j * nav.cols + i] === 0
}

/** The ringed places of a map's night, each named. */
export function ringedPlaces(act: BreachAct): readonly { readonly name: string; readonly at: Vec2 }[] {
  const way = act.level.way
  if (way === undefined) return []
  const jobs = doorRelaysOf(act.level).flatMap((job) => act.level.relays.filter((r) => r.id === job).map((r) => ({ name: `sensor ${job}`, at: r.box })))
  return [{ name: 'airfield', at: way.airfield.radio }, { name: 'town', at: way.town.at }, ...jobs]
}

/** Where the walks set out: the checkpoint, each ringed place, and the middle of each open cell of each fenced ground. */
export function startsOf(act: BreachAct, grounds = true): readonly { readonly name: string; readonly at: Vec2 }[] {
  const way = act.level.way
  if (way === undefined) return []
  const m = act.level.cellWorldMetres
  const fenced = (act.park.grounds ?? []).filter((g) => act.level.geometry.colliders.some((c) => c.id.startsWith(`groundFence:${g.id}:`)))
  const inGrounds = grounds ? fenced.flatMap((g) => g.cells.map((c) => ({ name: `ground ${g.id} cell ${c}`, at: cellCentreWorld(c, m) }))) : []
  return [{ name: 'checkpoint', at: way.checkpoint.back?.at ?? way.checkpoint.desk }, ...ringedPlaces(act), ...inGrounds].filter((s) => open(act, s.at))
}

/** Every walk of a night (each start to each ringed place it is not), at most `seconds` each. */
export function heldWalks(act: BreachAct, seconds: number, grounds = true): readonly HeldWalk[] {
  const out: HeldWalk[] = []
  for (const to of ringedPlaces(act)) {
    for (const from of startsOf(act, grounds)) {
      if (from.name === to.name) continue
      const w = headlong(act.level, from.at, to.at, seconds)
      out.push({ from: from.name, to: to.name, reached: w.reached, seconds: w.seconds, held: w.held })
    }
  }
  return out
}

/** The kinds of thing a person can walk along and through a gap in: what R213 holds the walker's time against. */
export const FENCES: ReadonlySet<BlockerKind> = new Set<BlockerKind>(['groundFence', 'groundGate', 'penFence', 'penGate', 'openGate', 'glass'])
