/** R448: the corners beside a hall's terminal, by the kind of its zone (./seam.ts, src/core/data/hubs.ts). */
import { HUB_KINDS, type HubKind } from '../../../../core/data/hubs.ts'
import { arrivals } from './a-arrivals.ts'
import { breeding } from './a-breeding.ts'
import { flight } from './a-flight.ts'
import { forest } from './a-forest.ts'
import { lift } from './a-lift.ts'
import { range } from './a-range.ts'
import { riding } from './a-riding.ts'
import { road } from './a-road.ts'
import type { Corner } from './seam.ts'

const CORNERS: Readonly<Record<HubKind, Corner>> = { breeding, arrivals, riding, lift, range, flight, forest, road }
/** The corner of the kind in the `nth` place of HUB_KINDS. */
export const cornerOf = (nth: number): Corner => CORNERS[HUB_KINDS[nth] ?? 'arrivals']
