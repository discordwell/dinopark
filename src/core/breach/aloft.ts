/**
 * Unit `breach-core`. Over the ground and what is on it (R294; notes/design/round-13/night-uses.md): on a station's deck, up a tower, in a
 * cabin. Several of the night's rules ask only where somebody stands on the plan: whether he is in a station, in a pen, at a
 * hatch, within a large animal's reach. For who is aloft each of them asks here first. Nobody is on a night with nothing to
 * climb: a footbridge over a cut, a pen's wall and a house's upper floor over plain ground are no higher than this, or stand over none of those.
 */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { ALOFT } from '../data/ownNight.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import type { LandGrate } from '../../contract/land.ts'
import { inItsLight } from '../ground/throughGrate.ts'
import { below, feetOf, groundAt, spotOf } from '../ground/world.ts'

type You = Pick<PlayerState, 'at' | 'feet' | 'underground'>

/** Metres his feet are over the ground under him; 0 below it, and on a night without heights. */
export const overTheGround = (level: BreachLevel, you: You): number =>
  level.heights === undefined || you.underground !== null || you.feet === undefined ? 0 : Math.max(0, you.feet - groundAt(level, you.at))

/** Whether he is out of what is done on the ground: feet farther over it than ALOFT.metres. */
export const aloft = (level: BreachLevel, you: You): boolean => overTheGround(level, you) > ALOFT.metres

/**
 * Whether he is under the ground: past a hall's door, or in one of his keepers' tunnels (R465), a cut of the land with a closed ceiling. Everything up there asks this before it goes by his place on the plan: whoever hears, sees or
 * meets him, and whatever he is near. The hall itself, a ground of its own, is `underground`.
 */
export const underGround = (level: Pick<BreachLevel, 'land'>, you: You): boolean => you.underground !== null || inATunnel(level, you)
/** Whether that is one of the tunnels; asked of an animal too. */
export const inATunnel = (level: Pick<BreachLevel, 'land'>, you: Pick<You, 'at' | 'feet'> & Partial<Pick<You, 'underground'>>): boolean => level.land?.below !== undefined && (you.underground ?? null) === null && you.feet !== undefined && below(level as BreachLevel, spotOf(level as BreachLevel, you)) !== null
/** The iron grate in whose light he stands in a tunnel: from over it he is seen there, and nobody comes at him by it. Null: he is in none, or not in a tunnel. */
export const underGrate = (level: Pick<BreachLevel, 'land'>, you: You & Pick<PlayerState, 'stance'>): LandGrate | null => (inATunnel(level, you) ? inItsLight(level, you, you.feet!) : null)
/** Off the ground and out of what is done on it, up or down. */
export const offTheGround = (level: BreachLevel, you: You): boolean => aloft(level, you) || inATunnel(level, you)

/** How high over its feet an animal's jaws come: a share of its drawn height, so the tallest still takes who leans from a deck. */
const jawsOver = (kind: Actor['kind']): number => assetSpec((kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES] : PACKS[kind as keyof typeof PACKS]).asset).size[1] * ALOFT.jaws

/** 468: down on the floor of a jeep he is under its door and its wheel: no head as large as a horned one's comes in so far (data/journey.ts JEEP.sits). A pair's does (JEEP.ducked). */
const underTheDoor = (kind: Actor['kind'], you: Partial<Pick<PlayerState, 'jeep' | 'stance'>>): boolean => you.jeep !== undefined && you.stance === 'crouch' && kind in SPECIES && ['large', 'gentle'].includes(SPECIES[kind as keyof typeof SPECIES].breach.role.kind)

/** Whether an animal below gets its jaws to him, however near it stands under him. On the ground, always, but for the floor of a jeep: how near is its own rule's. */
export const jawsReach = (level: BreachLevel, a: Pick<Actor, 'at' | 'feet' | 'kind'>, you: You & Partial<Pick<PlayerState, 'jeep' | 'stance'>>): boolean =>
  !underTheDoor(a.kind, you) && !inATunnel(level, you) && (!aloft(level, you) || feetOf(level, you) - feetOf(level, a) <= jawsOver(a.kind))
