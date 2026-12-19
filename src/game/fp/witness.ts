/**
 * Lane/actors round two and three (R108, R123): a member spent for you goes down over his scene, whose clock is the
 * rules' (`intercept.seconds`), so at 8 frames a second it is as long as at 60.
 *
 * The owner, 2026-12-19 (Addendum 14, "The guard who saves you": "Game should not cut to each guard"): the eye's turn
 * to him that round eight put here (sceneTurn, createWitness, witnessed; WITNESS's turn) is deleted. Nothing takes the
 * view from the player: the man runs into what you already look at, and the mouse alone turns your look.
 */
import { WITNESS } from '../../core/data/look.ts'

/** R123: the share of his death clip played `seconds` into the scene (WITNESS.fall). */
export function fallShare(seconds: number): number {
  const keys = WITNESS.fall
  if (seconds <= keys[0]![0]) return keys[0]![1]
  for (let i = 1; i < keys.length; i++) {
    const [t1, s1] = keys[i]!
    const [t0, s0] = keys[i - 1]!
    if (seconds <= t1) return s0 + ((s1 - s0) * (seconds - t0)) / (t1 - t0)
  }
  return keys[keys.length - 1]![1]
}
