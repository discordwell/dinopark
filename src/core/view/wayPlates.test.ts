/**
 * The two ways to serve a pen stand for as long as the pen is in the hand (four newcomers of 2027-01-01: on the way to the two plates the pointer crossed ground where no pen fits, and they vanished and did not come back;
 * from the first view 0 of 227 straight ways of the pointer reached them in one zoo and 0 of 31 in another).
 */
import { expect, it } from 'vitest'
import { H, W } from '../frontback/park.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { playRunning } from '../running/play.ts'
import { tickRun } from '../running/step.ts'
import { handFrame, type Held } from './fbView.ts'
import { zooPlates } from './zooPlates.ts'

it('are there from when the pen is taken in hand, over every square of the zoo, and as he has chosen once he has pressed one', () => {
  const { run } = playRunning(3, 'optimiser', { days: 1, post: 'waits' })
  while (!hasKeepers(run.park)) tickRun(run)
  const park = { ...run.park, cashM: 60 }, held: Held = { kind: 'part', part: { type: 'pen', species: 'gallimimus', fence: 'wire' }, hand: true }
  let at = zooPlates(null, park, held, null), without = 0, moved = 0
  expect(at?.plates.length).toBe(2)
  for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) {
    const hand = handFrame(park, { held, turn: 'south', hover: y * W + (y % 2 ? W - 1 - k : k) }), was = at
    at = zooPlates(at, park, held, hand)
    expect(at?.plates.length).toBe(2)
    if (!hand?.choice?.first || !hand.choice.back) { without++; expect(at!.plates).toEqual(was!.plates) } else moved++
  }
  // There is much of both in this zoo: ground that offers the two, and ground that does not.
  expect(Math.min(without, moved)).toBeGreaterThan(50)
  for (const said of ['first', 'back'] as const) expect(zooPlates(at, park, { ...held, said }, null)!.plates.map((p) => p.on)).toEqual(said === 'first' ? [true, false] : [false, true])
  expect(zooPlates(at, park, null, null)).toBe(null)
})
