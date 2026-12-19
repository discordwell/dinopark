// `--undo` on tools/island-money.ts: play with core seventeen's step 3 mend (data/island.ts ISLAND_EGGS) at its undo,
// so the table prints with and without it from one tree.
import { ISLAND_EGGS } from '../src/core/data/island.ts'

export const ISLAND_EGGS_UNDONE = { rises: false } as const
if (process.argv.includes('--undo')) Object.assign(ISLAND_EGGS as { -readonly [K in keyof typeof ISLAND_EGGS]: unknown }, ISLAND_EGGS_UNDONE)
export const MONEY_NOTE = process.argv.includes('--undo') ? "without core seventeen's step 3 mend (ISLAND_EGGS at its undo)" : "with core seventeen's step 3 mend (ISLAND_EGGS)"
