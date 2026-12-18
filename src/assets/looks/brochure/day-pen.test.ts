import { Box3 } from 'three'
import { it, expect } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { SPECIES, SPECIES_IDS } from '../../../core/data/species.ts'
import { FODDER } from '../../../core/data/animals.ts'
import { getAsset } from '../../registry.ts'
import { penDisplay } from './day-pen.ts'
import type { Resident } from './exhibits.ts'

const species: Resident[] = [...SPECIES_IDS, 'compy']
it.each(species)('keeps %s inside its smallest enclosure through both bends and rests', (s) => {
  const side = s === 'compy' ? 3 : SPECIES[s].builder.side
  const name = s === 'compy' ? 'animal.compy' : SPECIES[s].asset
  const a = getAsset(name, assetSpec(name).size)
  const span = side * 24
  const pen = { x: 0, z: 0, span }
  const box = new Box3()
  let margin = span,
    min = Infinity,
    max = 0
  function check(x: number, z: number, facing: number, t: number) {
    const pose = { x, z, facing }
    const d = penDisplay(s, pen, pose, 273)
    min = Math.min(min, d.scale)
    max = Math.max(max, d.scale)
    for (const clip of ['idle', 'walk']) {
      a.setPose(clip, t)
      a.root.scale.setScalar(d.scale)
      a.root.rotation.y = d.facing
      a.root.position.set(x, 0, z)
      box.setFromObject(a.root, true)
      margin = Math.min(margin, box.min.x, box.min.z, span - box.max.x, span - box.max.z)
    }
  }
  for (let i = 0; i < 144; i++) {
    const u = (i * Math.PI) / 72
    check(
      (0.5 + 0.32 * Math.sin(u)) * span,
      (0.72 + 0.16 * Math.sin(2 * u)) * span,
      Math.atan2(Math.cos(u), Math.cos(2 * u)),
      i * 0.137,
    )
  }
  // No new actors in play. Stress the corner clearances with a herd
  // or both packs at once, phase shifted around the same circuit.
  for (let i = 0; i < 2 * FODDER.packSize; i++) {
    const u = (i * Math.PI) / 3 + 0.22
    check(
      (0.5 + 0.32 * Math.sin(u)) * span,
      (0.72 + 0.16 * Math.sin(2 * u)) * span,
      Math.atan2(Math.cos(u), Math.cos(2 * u)),
      i * 0.53,
    )
  }
  if (process.env.LOOK_COSTS) console.log(s, min, max, margin)
  expect(margin).toBeGreaterThan(0)
  a.dispose()
})
