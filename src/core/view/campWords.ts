/** What he had set by the island's roads and may take up there (R432; game/areas/roadHand.ts), and what stands under the painter's picture. */
import type { RoadKind } from '../../contract/journey.ts'

export const ROAD_UP: Readonly<Record<RoadKind, string>> = { bench: 'Sell the bench', lamp: 'Sell the lamp', roof: 'Sell the roof', flowers: 'Sell the flowers' }

/** Under the painter's picture, where it hangs one day (game/areas/painting.ts). */
export const PICTURE_SAYS = 'A gift from the painter'
