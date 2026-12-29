/** R448, R449: the drawing of the small rooms under the later zones of a kind (./seam.ts), a file for each kind's three. */
import { HALL_IDS } from '../../../../../core/data/halls.ts'
import { LATER_IDS, type LaterId } from '../../../../../core/data/laterHalls.ts'
import type { LaterRoom } from './seam.ts'
import { nursery, shells, trays } from './hatchery.ts'
import { forge, hay, stocks } from './stables.ts'
import { cabin, drums, windlass } from './high.ts'
import { butts, ice, truck } from './safari.ts'
import { bones, fish, mews } from './aviary.ts'
import { cage, caps, saw } from './woods.ts'
import { heads, lost, wash } from './townroad.ts'
import { boilers, kitchen, linen } from './resort.ts'

export const later: Readonly<Record<LaterId, LaterRoom>> = { trays, nursery, shells, stocks, forge, hay, windlass, cabin, drums, truck, butts, ice, mews, fish, bones, saw, caps, cage, lost, heads, wash, kitchen, boilers, linen }

/** The room of a hall's number (core/view/hallView.ts `hallIndex`); undefined: it is an area's whole hall (../index.ts). */
export const laterOf = (hall: number): LaterRoom | undefined => { const id = LATER_IDS[hall - HALL_IDS.length]; return id === undefined ? undefined : later[id] }
