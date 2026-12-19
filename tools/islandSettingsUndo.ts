// `--undo` on tools/island-settings.ts: play with core seventeen's step 2 mend (data/island.ts ISLAND_RIDING) at its
// undo, so the table prints with and without it from one tree.
import { ISLAND_RIDING } from '../src/core/data/island.ts'

export const ISLAND_RIDING_UNDONE = { raisesStable: false, draw: 1 } as const
if (process.argv.includes('--undo')) Object.assign(ISLAND_RIDING as { -readonly [K in keyof typeof ISLAND_RIDING]: unknown }, ISLAND_RIDING_UNDONE)
export const SETTING_NOTE = process.argv.includes('--undo') ? "without core seventeen's step 2 mend (ISLAND_RIDING at its undo)" : "with core seventeen's step 2 mend (ISLAND_RIDING)"
