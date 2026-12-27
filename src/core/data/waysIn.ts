/**
 * R402, 2026-12-27 (playtest far-8, after the whole night: "the same job four times over makes it longer than its story is"): the way to the wheel is another one in each park. An area's
 * house has a way down of its own, which is none of its pens' hatches: under the barn where the feed goes, through the nest, along the nets over the gorge. It is what the area is entered by who
 * looks and listens at its gate; every pen's hatch is there still, for whoever looks for it on the map. The landing keeps the hatch in a pen, which teaches it.
 *
 * One table for all of them. A way lies where the hatch of the area's heart lies (contract/houses.ts HeartStall) and is laid by zones.ts as a tunnel is; `m` everywhere below is metres along
 * it from the hall's door. Metres and seconds. Every number a [guess] that may be turned. Undo: WAY_OF empty.
 */
import type { HeartId } from './areas.ts'

/** Under the barn's boards; through the burrow under the mother's nest; along the face of the gorge. In the order of the art's variants (src/assets/looks/brochure/ways). */
export type WayIn = 'feed' | 'nest' | 'nets'
export const WAY_IDS: readonly WayIn[] = ['feed', 'nest', 'nets']

/** Whose hall has a way of its own. */
export const WAY_OF: Readonly<Partial<Record<HeartId, WayIn>>> = { stables: 'feed', hatchery: 'nest', aviary: 'nets' }

/** What the rules and the art share of a way: how high it is inside, and where its mouth's handle is, in the mouth's own frame (its front +Z, the opening in its middle). */
export interface WayShape {
  readonly high: number
  readonly handle: { readonly x: number; readonly y: number; readonly z: number }
}
export const WAY_SHAPE: Readonly<Record<WayIn, WayShape>> = {
  feed: { high: 2.2, handle: { x: 0, y: 0.95, z: 0.9 } },
  nest: { high: 1.45, handle: { x: 0, y: 0.6, z: 0.95 } },
  nets: { high: 2.7, handle: { x: 0.35, y: 1.05, z: 0.9 } },
}

/** The kinds of a way's bay in the art: plain ones, and the one where something may happen (a board gone, a hollow in the straw, a beam with hooks). */
export const WAY_BAYS = { plain: [0, 1, 2], thing: 3 } as const
