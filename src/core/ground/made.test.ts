/** What the laying worker hands to the page with a night (made.ts): the ground worked out, so that the night's first frame has not to. */
import { expect, it } from 'vitest'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { groundOf } from '../land/ground.ts'
import { buffersOf, haveMade, nightMade } from './made.ts'
import { netOf } from './ways.ts'

it('is the ground a page would have worked out itself, and the night goes on the same with it', () => {
  const night = oneNight('compact'), made = nightMade(night.level)
  expect(buffersOf(made).length).toBeGreaterThan(8)
  // As a message to the page carries them: copies, the level's memos not among them.
  const [there, plain] = [structuredClone({ night, made }), structuredClone(night)]
  haveMade(there.night.level, there.made)
  expect(netOf(there.night.level).y, 'taken as it was handed over, not built').toBe(there.made.net.y)
  expect(groundOf(there.night.level.land!).top).toBe(there.made.ground!.top)
  let [a, b] = [there.night, plain]
  for (let i = 0; i < 60; i++) [a, b] = [stepNight(a, { ...IDLE_INPUT, moveZ: 1 }).act, stepNight(b, { ...IDLE_INPUT, moveZ: 1 }).act]
  expect(a.breach).toEqual(b.breach)
  expect(netOf(there.night.level).open).toEqual(netOf(plain.level).open)
}, 60_000)
