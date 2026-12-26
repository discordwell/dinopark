/**
 * The day's life beside the public walks (art/crowd's 'The ice cream walk', art/left's 'What the
 * day left behind', docs/art/looks/brochure.md): the belongings on their benches, and the flower
 * beds, flags, parasols, bins, ice cream kiosks and Pip signs along the paving. One layout for both
 * looks, laid run after run with one set of reservations, so the night finds the same benches
 * (src/core/view/walkLife.ts lays it).
 */
import type { Disc, EntityView } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { walkRadius } from '../../core/view/walkLife.ts'

// Ruling S (R212, 2026-12-21): the layout is the rules' now (the night's kiosks, parasols, flags and Pip signs have bodies).
export { walkLife, type WalkLife } from '../../core/view/walkLife.ts'

/** The walk's pieces, drawn instanced by asset and variant like the trees. */
export const WALK_LIFE_INSTANCED = ['prop.flowerbed', 'prop.flags', 'prop.parasol', 'prop.bin', 'prop.ices', 'prop.sign.pip', 'prop.left'] as const

/** The meadow's and the walk's own flowers and trees step aside for what the day laid beside the walk. */
export function besideLife(scatter: readonly EntityView[], life: readonly EntityView[]): EntityView[] {
  const room = PLAN_LOOK.walkLife.scatterClear
  return scatter.filter((s) => !life.some((e) => Math.hypot(s.at.x - e.at.x, s.at.z - e.at.z) < walkRadius(e.asset) + room))
}

/** What of the day's own dressing stays where the player has laid something of his: all that does not touch it. */
export function clearOf(pieces: readonly EntityView[], over: readonly Disc[]): EntityView[] {
  return pieces.filter((s) => !over.some((d) => Math.hypot(s.at.x - d.x, s.at.z - d.z) < d.r + (s.asset === 'plant.meadow' ? MEADOW_REACH : walkRadius(s.asset))))
}
/** What stood by the walk already and goes as he lays something of his over it, each once: it is told before the click (a bed and a lamp had swallowed a sunshade and a banner without a word; day-5, 2026-12-26, D194). */
export function makesWay(life: readonly EntityView[], before: readonly Disc[], after: readonly Disc[]): EntityView['asset'][] {
  const stood = clearOf(life, before), stands = new Set(clearOf(stood, after))
  return [...new Set(stood.filter((e) => !stands.has(e)).map((e) => e.asset))]
}
/** Metres a drift of meadow flowers reaches from its middle, for that. */
const MEADOW_REACH = 3

/** A scatter piece: the walk's flowers and trees, or the island's meadow (art/land). */
export const isScatter = (e: EntityView): boolean => e.asset === 'plant.meadow' || (e.key.startsWith('walk:') && (e.key.includes(':flower:') || e.key.includes(':tree:')))
