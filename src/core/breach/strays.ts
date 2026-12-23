/**
 * Those of the island's own that are out still when the night comes, and whose pen is not on this ground (R331): they are among
 * the park's own animals as any that is out of its pen is. One that hunts in a pack leads the first pack of its kind that no
 * pen has; any other wanders a piece of open ground as a loose one wanders round its pen. One whose own pen is here needs
 * nothing of this: its pen is empty and it is out (`PenState.strayed`, level/generate.ts).
 *
 * Undo: `withStrays` as given; nothing else reads `ParkState.strays` by night but the clause of a hit (view/cardView.ts).
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelAnimal, LevelPack } from '../../contract/level.ts'
import type { ParkState, ParkStray } from '../../contract/park.ts'
import { levelNav } from '../../level/geometry.ts'
import { LARGE } from '../data/animals.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { distance } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { gapBetween } from '../park/facts.ts'
import { createRng } from '../rng.ts'
import { clearLine } from './way.ts'

/** Squares from the door a wanderer's ground begins at: it is met on the way, not on the step. */
const FROM_DOOR = 7

/** The middles of pieces of open ground three squares across that one can walk over, away from the door and from every pen. */
function grounds(level: BreachLevel): SiteCell[] {
  const m = level.cellWorldMetres, nav = levelNav(level), door = cellCentreWorld(level.door, m), pens = level.animals.flatMap((a) => a.cells)
  const open = (c: number): boolean => { const k = level.grid[c]; return k === 'open' || k === 'path' || k === 'forest' }
  return level.grid.flatMap((_, i): SiteCell[] => {
    const x = i % SITE.width, y = Math.floor(i / SITE.width), c = i as SiteCell, at = cellCentreWorld(c, m)
    if (x < 1 || y < 1 || x > SITE.width - 2 || y > SITE.height - 2 || distance(at, door) < FROM_DOOR * m || (pens.length > 0 && gapBetween([c], pens) < 2)) return []
    const round = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => i + dy * SITE.width + dx))
    // Room to turn round in, and more than one way on from there: the land is seldom open for three squares together.
    const stands = [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([dx, dz]) => clearLine(nav, at, { x: at.x + dx!, z: at.z + dz! }))
    return round.every(open) && stands && round.filter((o) => o !== i && clearLine(nav, at, cellCentreWorld(o as SiteCell, m))).length >= 2 ? [c] : []
  })
}

export function withStrays(level: BreachLevel, park: Pick<ParkState, 'strays'>): BreachLevel {
  const away = (park.strays ?? []).filter((s) => !s.here)
  if (!away.length) return level
  const animals: LevelAnimal[] = [], territories = [...level.territories]
  let packs: readonly LevelPack[] = level.packs
  const own = (s: ParkStray, cells: readonly SiteCell[]): LevelAnimal => ({ pen: s.pen, species: s.species, state: 'loose', cause: { kind: 'fence', pen: s.pen }, cells, ...(s.coat ? { coat: s.coat } : {}), ...(s.genes ? { genes: s.genes } : {}) })
  let left: SiteCell[] | null = null
  for (const s of away) {
    if (SPECIES[s.species].breach.role.kind === 'fodder') {
      const led = packs.find((p) => p.species === s.species && p.cause.kind === 'scatter')
      if (!led) continue
      packs = packs.map((p) => (p === led ? { ...p, cause: { kind: 'fence', pen: s.pen } } : p))
      animals.push(own(s, [led.cell]))
      continue
    }
    left ??= grounds(level)
    if (!left.length) continue
    const mid: SiteCell = left[createRng(level.seed).fork(`stray:${s.pen}`).int(left.length)]!
    const beat = level.grid.flatMap((k, i) => (k !== 'blocked' && gapBetween([i as SiteCell], [mid]) <= LARGE.territoryCells ? [i as SiteCell] : []))
    animals.push(own(s, [mid]))
    territories.push({ pen: s.pen, cells: beat })
    // The next has ground of its own.
    left = left.filter((c) => gapBetween([c], [mid]) > LARGE.territoryCells)
  }
  return animals.length ? { ...level, animals: [...level.animals, ...animals], territories, packs } : level
}
