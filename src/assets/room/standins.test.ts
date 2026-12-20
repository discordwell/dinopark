import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { assets } from './standins.ts'

describe('the room\'s stand-ins', () => {
  // The step-mode walk, 2026-12-20 (frames 241, 244): the wheel let go at half its turn looked as it did untouched.
  it('a hatch\'s wheel stands at its own angle for every share of its turn, so a kept turn shows', () => {
    const made = assets.find((a) => a.name === 'standin.room.hatch')!.make()
    const handle = made.root.getObjectByName('wheel-handle')!
    const at = (share: number): T.Vector3 => {
      made.setPose('turn', share)
      made.root.updateMatrixWorld(true)
      return handle.getWorldPosition(new T.Vector3())
    }
    const shares = [0, 0.125, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1]
    const places = shares.map(at)
    for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) expect(places[i]!.distanceTo(places[j]!), `${shares[i]} against ${shares[j]}`).toBeGreaterThan(0.05)
    made.dispose()
  })
})
