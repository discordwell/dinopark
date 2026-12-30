/** People at the rails round a pen for a picture of a park nobody walks in: some at each, by the square alone. On the page they are the park's own guests (core/running/sights.ts railsOf). */
import type { GuestView } from '../../src/contract/view.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { lookouts } from '../../src/game/builder/staffway.ts'

/** Metres to either side of a square's middle at which people stand at such a rail, and how far from the walk's middle. */
const STAND = { along: [-7.6, -5.4, 5.2, 7.4, -1.2, 1.4], out: 8.6 } as const
export const atRails = (park: FbPark): GuestView[] => lookouts(park).flatMap(({ key, at, facing }, k) => {
  // A rail's own front is to the south at no turn.
  const rng = createRng(park.mapSeed).fork(`rail:${key}`), dx = Math.sin(facing), dz = Math.cos(facing)
  return STAND.along.flatMap((along, i): GuestView[] => (rng.next() < 0.3 ? [] : [{
    x: at.x + dx * STAND.out + dz * (along + rng.next()), z: at.z + dz * STAND.out - dx * (along + rng.next()), facing: facing + (rng.next() - 0.5) * 0.7, variant: (k * 5 + i * 7) % 12, clip: rng.next() < 0.25 ? 'wave' : 'idle',
  }]))
})
