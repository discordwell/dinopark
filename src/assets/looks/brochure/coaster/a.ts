import type { CoasterHand } from './seam.ts'
import { car, seats, nose } from './a-car.ts'

export const handA: CoasterHand = {
  car, seats, nose,
  station() {},
  track() {},
  band() {},
  chain() {},
  bent() {},
}
