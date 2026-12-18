import { Scene } from 'three'
import { describe, expect, it } from 'vitest'
import { listAssets } from '../assets/registry.ts'
import { habitat } from './landscape.ts'

describe('the look page\'s habitat', () => {
  // Found by the builder lane (2026-12-17): `node src/lookpage/shots.ts` threw on eye-breach,
  // "Cannot read properties of undefined (reading 'set')": the breach's grey cast tinted the kit's own
  // shader materials, which carry no colour.
  it('dresses the breach as well as the day', () => {
    const registry = new Map(listAssets().map((def) => [def.name, def]))
    for (const breach of [false, true]) {
      const scene = new Scene()
      expect(() => habitat(scene, registry, breach)).not.toThrow()
      expect(scene.children.length).toBeGreaterThan(0)
    }
  })
})
