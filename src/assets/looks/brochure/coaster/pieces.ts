// The coaster's pieces (R324). Two hands drew them; every piece here is the design model's, whose cars read as one train and
// whose roof follows three hills, and the other set is gone.
import { car, nose, seat, seats } from './car.ts'
import type { CoasterHand } from './seam.ts'
import { station } from './station.ts'
import { band, bent, brake, chain, girder, track } from './track.ts'

export const coaster: CoasterHand = { station, track, band, chain, brake, bent, girder, car, seat, seats, nose }
