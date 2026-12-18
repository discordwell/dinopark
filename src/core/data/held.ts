/**
 * Held for the owner, Addendum 12, 2026-12-18: four of 05's decisions (section 13: 4, 6, 8 and 9) wait on
 * his reading. Each is one switch: false plays that point as the published night does (73f2ef5e), true
 * plays 05. All four are false on the branch that is published. A tool sets them per run with
 * `holding05` (src/core/breach/held.ts), never by editing this file.
 */
import type { Held05 } from '../../contract/level.ts'

// Held for the owner, Addendum 12, 2026-12-18: every switch false until he rules.
export const HELD_05: Held05 = { rifleAtDoor: false, everyHitKillsTheMan: false, bandOnlyAdds: false, noFlares: false }

/** 05 as written: every held decision taken its way. */
export const ALL_05: Held05 = { rifleAtDoor: true, everyHitKillsTheMan: true, bandOnlyAdds: true, noFlares: true }
