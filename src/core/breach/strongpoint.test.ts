/**
 * Played by hand on a built zoo, 2026-12-23: running for the town's gate past the corner of the airfield's building he was stopped by nothing, a metre from its wall.
 * Its zone is a square, which the flat night shuts till the last relay; its walls as drawn stand in from it.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'

it('one walks past the corners of the airfield\'s building, up to its walls', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level } = act, zone = level.geometry.safeZones.find((z) => z.kind === 'strongpoint')!.bounds
  const from = { x: zone.min.x - 0.5, z: zone.min.z + 0.2 }
  act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: from, feet: groundAt(level, from), yaw: -Math.PI / 2, stance: 'walk' } } }
  for (let i = 0; i < 20; i++) act = stepNight(act, { ...IDLE_INPUT, moveZ: 1 }).act
  expect(act.breach.player.at.x).toBeGreaterThan(zone.min.x + 0.8)
})
