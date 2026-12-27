/** What one of those who came home with him says of the front seat, once (core/areas/seatTold.ts, D326): that there is one, and where. */
import type { HisRide } from '../areas/seatTold.ts'

export const SEAT_TOLD: Readonly<Record<HisRide['what'], string>> = {
  coaster: 'You can ride in front: the button is on the coaster’s card.',
  gondola: 'You can ride in a cabin: the button is on the gondola’s card.',
}
