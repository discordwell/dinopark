/**
 * The scripted first-timer ends the map's night on the three nights where it once stood still for good (2026-12-20,
 * found by tools/play/batch.ts while the coordinating session's ruling E (R198) was built):
 * - compact 7: a wreck's blade stood out from its boom at a narrow angle and it walked into the notch between them
 *   (WAY_BODIES now leaves the blades out);
 * - sprawling 1: pressed against a wall with a belief a metre across it; with the map's error carried from raise to
 *   raise, reading again showed the same error (mapReader.ts: a reading begun stuck reads to the tightest and ends
 *   knowing where it stands);
 * - exposed 1: it reached where its belief put the lever, 15 m off, and did not see it (mapReader.ts: at a goal it does
 *   not see where the map put it, it reads to the tightest).
 */
import { describe, expect, it } from 'vitest'
import { playOne, policyNamed, type BatchOptions } from './batch.ts'

const OPTIONS: BatchOptions = { reactionMs: 250, switches: { way: 'map' }, racks: 'full', minutes: 45, out: null }

describe("the scripted first-timer gets out on the map's night", () => {
  for (const [place, seed] of [['compact', 7], ['sprawling', 1], ['exposed', 1]] as const) {
    it(`${place} ${seed}`, async () => {
      const night = playOne(await policyNamed('firstTimer'), place, seed, OPTIONS).summary
      expect(night.ended).toBe('escape')
    }, 240_000)
  }
})
