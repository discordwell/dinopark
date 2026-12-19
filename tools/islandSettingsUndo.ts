// `--undo` on tools/island-settings.ts: play with core seventeen's step 2 mend (data/island.ts ISLAND_RIDING) at its
// undo; `--undo-hunt`, with core eighteen's step 3 mend (data/island.ts HUNT.party, the guns a head shot brings) at
// its undo; so the table prints with and without each from one tree.
import { HUNT, ISLAND_RIDING } from '../src/core/data/island.ts'

export const ISLAND_RIDING_UNDONE = { raisesStable: false, draw: 1 } as const
const undo = process.argv.includes('--undo')
const undoHunt = process.argv.includes('--undo-hunt')
if (undo) Object.assign(ISLAND_RIDING as { -readonly [K in keyof typeof ISLAND_RIDING]: unknown }, ISLAND_RIDING_UNDONE)
export const HUNT_PARTY_UNDONE = 1
if (undoHunt) (HUNT as { party: number }).party = HUNT_PARTY_UNDONE
export const SETTING_NOTE = [
  undo ? "without core seventeen's step 2 mend (ISLAND_RIDING at its undo)" : "with core seventeen's step 2 mend (ISLAND_RIDING)",
  undoHunt ? "a head shot bringing one gun (HUNT.party at its undo)" : `a head shot bringing ${HUNT.party} guns (HUNT.party)`,
].join('; ')
