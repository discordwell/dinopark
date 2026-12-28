/**
 * People with something of their own to do (R443, 13 "People"; the owner, 2026-12-27: "I like the concept of people doing their own things and you have an option for each one to build something for them").
 * Ten, always the same ones, three about at the most; found by looking. Every number of theirs stands here. Who is where: core/running/folk.ts. What they do: game/running/folk.ts.
 */
import type { SceneryKind } from './scenery.ts'

export const FOLK = ['painter', 'gazer', 'flyer', 'small', 'camper', 'bandmaster', 'reporter', 'gardener', 'walker', 'postman'] as const
export type Folk = (typeof FOLK)[number]
/** What each would like to have built: of the garden's own things. A child has its swing (R439). */
export const FOLK_WANTS: Readonly<Record<Folk, SceneryKind>> = {
  painter: 'easel', gazer: 'telescope', flyer: 'kites', small: 'swing', camper: 'fireplace', bandmaster: 'bandstand', reporter: 'phone', gardener: 'tap', walker: 'shelter', postman: 'cycles',
}
/** The kinds that come to the Garden's tray when he builds one for somebody, and not before. */
export const FOLK_THINGS = ['easel', 'telescope', 'bandstand', 'kites', 'phone', 'tap', 'shelter', 'cycles', 'fireplace'] as const satisfies readonly SceneryKind[]
export type FolkThing = (typeof FOLK_THINGS)[number]
const THINGS: ReadonlySet<SceneryKind> = new Set<SceneryKind>(FOLK_THINGS)
export const isFolkThing = (kind: SceneryKind): kind is FolkThing => THINGS.has(kind)

/** Of the parties that come past what is built for one of them, one in so many stops at it if it is free, for so many ticks: a look through the telescope. It pays nothing. Whoever has walked a while rests there, as on a bench, while no more than so many parties do: twelve stood round one telescope (looked at, 2026-12-28). */
export const FOLK_USED = { every: 4, ticks: 18, most: 3 } as const

export const FOLK_ABOUT = {
  /** At most so many at once. */
  most: 3,
  /** Turns (`park.day`) somebody is about; each of the three changes on another one. */
  stays: 3,
  /** Metres from the middle of a stretch of walk within which he has his place, on the grass. */
  near: 24,
} as const
