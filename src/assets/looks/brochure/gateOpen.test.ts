// The coordinating session's ruling R214 (2026-12-21; night-step-42 took the open town's gate for shut for 4.1 minutes):
// open, the town's gate lights the way through it, before and behind, under its lintel (TOWN_GATE.open); shut, no lamp.
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { TOWN_GATE } from '../../../core/data/mapNight.ts'
import { assetLights } from '../../registry.ts'
import './index.ts'

it('open, the town gate lights its way before and behind it; shut, it lights nothing', () => {
  expect(assetLights('gate.containment', 'closed')).toEqual([])
  const lit = assetLights('gate.containment', 'open')
  expect(lit.map((l) => Math.sign(l[2]))).toEqual([-1, 1])
  expect(lit.every((l) => l[0] === 0 && l[1] === TOWN_GATE.open.lamp && l[1] < assetSpec('gate.containment').size[1] && l[3] === TOWN_GATE.open.power)).toBe(true)
})
