/**
 * The night's actors as Astra drew them (docs/art/looks/brochure.md, "### Night life"): each animal
 * that looks at you shows a level pair of eyes read from its own posed head, and one warning you or
 * coming for you is eased back along its own -Z so a long muzzle stays in front of the eye.
 *
 * The screen (fpScreen.ts) calls `begin` with each frame's view, the entity layer calls `placed` on
 * every entity once it is placed and posed, and `pairs` is then the frame's eyes for `eyePairs`.
 */
import { animalGaze, approachFace, type Gaze } from '../../assets/looks/brochure/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint } from '../../contract/view.ts'
import { EYES } from '../../core/data/look.ts'

type Species = keyof typeof EYES.assets

/** Clips in which an animal facing you is warning you or coming for you. */
const TOWARD_YOU: ReadonlySet<string> = new Set(['warn', 'attack', 'leap', 'charge', 'run'])

const isAnimal = (asset: string): asset is Species => asset in EYES.assets

export interface Actors {
  begin(view: FirstPersonView): void
  placed(e: EntityView, instance: AssetInstance): void
  /** The eyes of every animal placed since `begin` that the view says is looking at you. */
  pairs(): readonly Gaze[]
}

export function createActors(): Actors {
  let looking: ReadonlyMap<string, Glint['kind']> = new Map()
  let you = { x: 0, z: 0 }
  let pairs: Gaze[] = []
  return {
    begin(view) {
      looking = new Map(view.glints.map((g) => [g.key, g.kind]))
      you = { x: view.camera.at.x, z: view.camera.at.z }
      pairs = []
    },
    placed(e, instance) {
      if (!isAnimal(e.asset)) return
      // The gap from where the rules stand it: travel, hits and collision keep that place.
      const to = { x: you.x - e.at.x, z: you.z - e.at.z }
      const gap = Math.hypot(to.x, to.z)
      const facing = gap < 1e-6 || (Math.sin(e.facing) * to.x + Math.cos(e.facing) * to.z) / gap >= Math.cos((EYES.facingDegrees * Math.PI) / 180)
      if (facing && e.clip !== null && TOWARD_YOU.has(e.clip)) approachFace(instance, e.asset, gap)
      const kind = looking.get(e.key)
      if (kind) pairs.push(animalGaze(e.asset, instance.root, kind === 'marked'))
    },
    pairs: () => pairs,
  }
}
