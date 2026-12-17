/** Unit `breach-animals`. The actors and the headline when the breach starts, and where each pen is. */
import type { Actor, HeadlineState } from '../../../contract/breach.ts'
import type { PenId, SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { FODDER } from '../../data/animals.ts'
import { PACKS, SPECIES } from '../../data/species.ts'
import { actorId, cellCentreWorld } from '../../ids.ts'
import type { Vec2 } from '../../geom/vec2.ts'

/** Large animals hold -1 rounds: rifle fire does not stop them (r81). */
export const UNSTOPPABLE = -1

/**
 * Every animal that is not the headline gets an actor: loose large animals and flocks wander at
 * their pens (r70, r71), held animals stay home (r70), and each pack puts `count` animals at its
 * cell, each falling to the pack's strength in rounds (r81). Loose fodder species become packs in
 * the level (r78), so they get no actor of their own. Ids run from 0 in this order.
 */
export function spawnActors(level: BreachLevel): Actor[] {
  const actors: Actor[] = []
  const nextId = () => actorId(actors.length)
  for (const animal of level.animals) {
    if (animal.state === 'headline') continue
    const role = SPECIES[animal.species].breach.role
    if (animal.state === 'loose' && role.kind === 'fodder') continue
    actors.push({
      id: nextId(),
      kind: animal.species,
      at: penCentre(level, animal.pen),
      facing: 0,
      mode: animal.state === 'held' ? 'home' : 'wander',
      timer: 0,
      rounds: role.kind === 'fodder' ? SPECIES[animal.species].breach.strength : UNSTOPPABLE,
      pack: null,
      pen: animal.pen,
      cause: animal.cause,
    })
  }
  for (const pack of level.packs) {
    for (let i = 0; i < pack.count; i++) {
      actors.push({
        id: nextId(),
        kind: pack.species,
        at: feedingSpot(level, pack.cell, i, pack.count),
        facing: 0,
        mode: 'feeding',
        timer: 0,
        rounds: pack.strength,
        pack: pack.id,
        pen: null,
        cause: pack.cause,
      })
    }
  }
  return actors
}

/** Away at its pen, strike index 0, nothing walked (r89). */
export function startHeadline(level: BreachLevel): HeadlineState {
  return { strikeIndex: 0, walkedCells: 0, phase: 'away', at: penCentre(level, level.headline.pen), facing: 0, unseenFor: 0, lure: null }
}

/** The speed of a pack animal or an exhibited one, world metres a second (table 3.5). */
export function speedOf(kind: Actor['kind']): number {
  return kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES].breach.speedWorld : PACKS[kind as keyof typeof PACKS].speedWorld
}

/** Where the i-th animal of a pack of `count` feeds: on a small ring round the pack's cell. */
export function feedingSpot(level: BreachLevel, cell: SiteCell, i: number, count: number): Vec2 {
  const c = cellCentreWorld(cell, level.cellWorldMetres)
  const angle = (2 * Math.PI * i) / Math.max(1, count)
  return { x: c.x + Math.cos(angle) * FODDER.feedSpreadMetres, z: c.z + Math.sin(angle) * FODDER.feedSpreadMetres }
}

// ---------------------------------------------------------------- pens

/** The world centre of a pen. */
export function penCentre(level: BreachLevel, pen: PenId): Vec2 {
  const cells = penCells(level, pen)
  const m = level.cellWorldMetres
  if (cells.length === 0) return cellCentreWorld(level.door, m)
  let x = 0
  let z = 0
  for (const c of cells) {
    const p = cellCentreWorld(c, m)
    x += p.x
    z += p.z
  }
  return { x: x / cells.length, z: z / cells.length }
}

/** The cells of a pen, as the level lists them. */
export function penCells(level: BreachLevel, pen: PenId): readonly SiteCell[] {
  return level.animals.find((a) => a.pen === pen)?.cells ?? []
}
