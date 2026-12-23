import { station } from './a-station.ts'
import type { CoasterHand } from './seam.ts'
import { car, seats, nose } from './a-car.ts'
import { track, band, chain, bent } from './a-track.ts'

export const handA: CoasterHand = {
  car, seats, nose,
  station,
  track, band, chain, bent,
}
