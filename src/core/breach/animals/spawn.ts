/** Unit `breach-animals`. The actors and the headline when the breach starts, and where each pen is. */
import type { Actor, HeadlineState } from '../../../contract/breach.ts'
import type { PenId, SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel, CellKind, LevelAnimal } from '../../../contract/level.ts'
import { FODDER } from '../../data/animals.ts'
import { SITE } from '../../data/scale.ts'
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
      cause: animalCause(animal),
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
  return { strikeIndex: 0, walkedCells: 0, phase: 'away', at: penCentre(level, level.headline.pen), facing: 0, unseenFor: 0 }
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

/**
 * A loose animal carries its fence or stun cause; a held animal has none in the level, so its hits
 * name its fence tier: the fence held it, and you walked into its pen (r70, r87).
 */
function animalCause(animal: LevelAnimal): Actor['cause'] {
  return animal.cause ?? { kind: 'fence', pen: animal.pen }
}

// ---------------------------------------------------------------- pens

const PEN_KINDS: readonly CellKind[] = ['emptyPen', 'heldPen']
const penMemo = new WeakMap<BreachLevel, Map<PenId, readonly SiteCell[]>>()

/** The world centre of a pen. */
export function penCentre(level: BreachLevel, pen: PenId): Vec2 {
  const cells = penCells(level, pen)
  const m = level.cellWorldMetres
  if (cells.length === 0) return cellCentreWorld(penAnchor(level, pen), m)
  let x = 0
  let z = 0
  for (const c of cells) {
    const p = cellCentreWorld(c, m)
    x += p.x
    z += p.z
  }
  return { x: x / cells.length, z: z / cells.length }
}

/**
 * The cells of a pen. The level names a pen only by id, so this finds a cell the level ties to the
 * pen (the headline's gate, the pen's keeper hatch, its territory or its relay), then the nearest
 * pen cell to it, then every pen cell of that kind joined to that one.
 */
export function penCells(level: BreachLevel, pen: PenId): readonly SiteCell[] {
  let byPen = penMemo.get(level)
  if (!byPen) {
    byPen = new Map()
    penMemo.set(level, byPen)
  }
  const known = byPen.get(pen)
  if (known) return known
  const cells = floodPen(level, penAnchor(level, pen))
  byPen.set(pen, cells)
  return cells
}

function penAnchor(level: BreachLevel, pen: PenId): SiteCell {
  if (pen === level.headline.pen) return level.ending.headlineGate
  const hatch = level.tunnels.find((t) => t.pen === pen)?.hatch
  if (hatch !== undefined) return hatch
  const territory = level.territories.find((t) => t.pen === pen)?.cells
  if (territory && territory.length > 0) return middleCell(territory)
  const relay = level.relays.find((r) => r.pen === pen)?.cell
  return relay ?? level.door
}

/** The cell nearest the mean of `cells`. */
function middleCell(cells: readonly SiteCell[]): SiteCell {
  const w = SITE.width
  const mx = cells.reduce((s, c) => s + (c % w), 0) / cells.length
  const my = cells.reduce((s, c) => s + Math.floor(c / w), 0) / cells.length
  let best = cells[0] as SiteCell
  let bestD = Infinity
  for (const c of cells) {
    const d = (c % w - mx) ** 2 + (Math.floor(c / w) - my) ** 2
    if (d < bestD) {
      best = c
      bestD = d
    }
  }
  return best
}

function floodPen(level: BreachLevel, anchor: SiteCell): readonly SiteCell[] {
  const start = nearestOfKinds(level, anchor, PEN_KINDS)
  if (start === null) return []
  const kind = level.grid[start]
  const seen = new Set<number>([start])
  const queue: number[] = [start]
  for (let head = 0; head < queue.length; head++) {
    for (const n of neighbours(queue[head] as number)) {
      if (!seen.has(n) && level.grid[n] === kind) {
        seen.add(n)
        queue.push(n)
      }
    }
  }
  return queue.sort((a, b) => a - b) as SiteCell[]
}

function nearestOfKinds(level: BreachLevel, from: SiteCell, kinds: readonly CellKind[]): SiteCell | null {
  const seen = new Set<number>([from])
  const queue: number[] = [from]
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head] as number
    const kind = level.grid[c]
    if (kind !== undefined && kinds.includes(kind)) return c as SiteCell
    for (const n of neighbours(c)) {
      if (!seen.has(n)) {
        seen.add(n)
        queue.push(n)
      }
    }
  }
  return null
}

function neighbours(c: number): number[] {
  const { width, height } = SITE
  const x = c % width
  const y = Math.floor(c / width)
  const out: number[] = []
  if (x > 0) out.push(c - 1)
  if (x < width - 1) out.push(c + 1)
  if (y > 0) out.push(c - width)
  if (y < height - 1) out.push(c + width)
  return out
}
