/**
 * Look round thirty-two (R199, ruling F, its drawing half: "What blocks walking has a collider and is drawn on the paper";
 * night-step-22: "about 1.2 minutes caught on walls among the buildings by the start", "did not know which way the railing
 * ran"): what stops a walk as the park was built, for the held paper (MapNightView.blocks): each pen's and ground's fence
 * with its gate where it was built, the glass tunnels' walls, the buildings' walls, the site's edge, the checkpoint's booth
 * and the town's gate, as lines in site cells.
 *
 * The owner (docs/owner-notes.md): "The map is of the park in a pristine state." So the fences stand whole as built,
 * whatever the night opened or broke (every pen held, every ground shut, R149's breaks left out), and nothing the night
 * left is drawn: not the wrecks, which the paper never shows (they are the lie the airfield's ring tells). Deep water is the
 * paper's shoreline already (mapFace.ts shoreline). Small solid things (a crate, a trunk, a platform's leg, a relay's case,
 * the airfield's sign) are not lines a map draws.
 */
import type { BlockerKind } from '../../contract/breach.ts'
import type { BreachLevel, CellKind } from '../../contract/level.ts'
import type { PublicPark } from '../../contract/park.ts'
import { blockerKindOf, buildGeometry } from '../../level/geometry.ts'
import type { Collider } from '../geom/shapes.ts'

/** One line that stops a walk, its two ends in site cells. */
export interface PaperBlock {
  readonly a: { readonly x: number; readonly y: number }
  readonly b: { readonly x: number; readonly y: number }
}

/** The kinds the paper draws (src/level/geometry.ts BLOCKERS). */
export const PAPER_BLOCKS: ReadonlySet<BlockerKind> = new Set<BlockerKind>(['siteEdge', 'building', 'glass', 'penFence', 'penGate', 'groundFence', 'groundGate', 'booth', 'townGate'])

/** How long a run of the world's walls is before the paper draws it. */
const PAPER_WALL_METRES = 9

const memo = new WeakMap<BreachLevel, readonly PaperBlock[]>()

/** The lines of `level` (laid for `park`) that stop a walk as the park was built, memoised per level. */
export function paperBlocks(level: BreachLevel, park: PublicPark): readonly PaperBlock[] {
  const known = memo.get(level)
  if (known) return known
  const m = level.cellWorldMetres
  const grid = level.grid.map((k): CellKind => (k === 'emptyPen' ? 'heldPen' : k))
  const built: PublicPark = park.grounds === undefined ? park : { ...park, grounds: park.grounds.map((g) => ({ ...g, out: false })) }
  const way = level.geometry.colliders.filter((c) => /^way:(booth|gate):/.test(c.id))
  const lines = [...buildGeometry(built, grid, m).colliders, ...way].flatMap((c) => {
    const kind = blockerKindOf(c)?.kind
    return kind !== undefined && PAPER_BLOCKS.has(kind) ? sides(c) : []
  })
  // home/world-enclosure: and the long walls the player built there, rock and boards; a hedge or a parapet is not a line a map draws.
  for (const r of level.world?.runs ?? []) if ((r.kind === 'rock' || r.kind === 'board') && Math.abs(r.b.x - r.a.x) + Math.abs(r.b.z - r.a.z) >= PAPER_WALL_METRES) lines.push([r.a, r.b])
  const out = lines.map(([a, b]) => ({ a: { x: a.x / m, y: a.z / m }, b: { x: b.x / m, y: b.z / m } }))
  memo.set(level, out)
  return out
}

/** A wall's line, or a box's four sides; a round thing has none. */
function sides(c: Collider): (readonly [{ readonly x: number; readonly z: number }, { readonly x: number; readonly z: number }])[] {
  const s = c.shape
  if (s.kind === 'wall') return [[s.a, s.b]]
  if (s.kind !== 'box') return []
  const [p, q, r, t] = [s.min, { x: s.max.x, z: s.min.z }, s.max, { x: s.min.x, z: s.max.z }]
  return [[p, q], [q, r], [r, t], [t, p]]
}
