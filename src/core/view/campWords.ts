/** What he had set by the island's roads and may take up there (R432; game/areas/roadHand.ts), and what stands under the painter's picture. */
import type { RoadKind } from '../../contract/journey.ts'

export const ROAD_UP: Readonly<Record<RoadKind, string>> = { bench: 'Take up the bench', lamp: 'Take up the lamp', roof: 'Take down the roof', flowers: 'Take up the flowers' }

/** Under the painter's picture, where it hangs one day (game/areas/painting.ts). */
export const PICTURE_SAYS = 'It is done, and I have no wall.'
