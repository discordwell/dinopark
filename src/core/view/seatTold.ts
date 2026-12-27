/** What one of those who came home with him says of the front seat, once (core/areas/seatTold.ts, D326). The words are the coordinating session's, 2026-12-27: they stay as they are. */
import type { HisRide } from '../areas/seatTold.ts'

export const SEAT_TOLD: Readonly<Record<HisRide['what'], string>> = {
  coaster: 'They run the first train round empty, before the gates. Nobody sits in front. I thought of you.',
  gondola: 'The first cabin goes over empty, before the gates. I thought of you.',
}
