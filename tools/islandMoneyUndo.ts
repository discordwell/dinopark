// `--undo` on tools/island-money.ts: play with core eighteen's step 2 mend (data/island.ts ISLAND_TOWN, the investors'
// letter asks for a zone beside the town) at its undo, so the table prints with and without it from one tree.
// `--undo-eggs` plays core seventeen's step 3 mend (ISLAND_EGGS) at its undo as well.
import { ISLAND_EGGS, ISLAND_MISS, ISLAND_TOWN } from '../src/core/data/island.ts'
import { PLAYER_RULES } from '../src/core/data/islandPlayers.ts'

export const ISLAND_TOWN_UNDONE = { besideTown: false } as const
export const ISLAND_EGGS_UNDONE = { rises: false } as const
if (process.argv.includes('--undo')) Object.assign(ISLAND_TOWN as { -readonly [K in keyof typeof ISLAND_TOWN]: unknown }, ISLAND_TOWN_UNDONE)
if (process.argv.includes('--undo-eggs')) Object.assign(ISLAND_EGGS as { -readonly [K in keyof typeof ISLAND_EGGS]: unknown }, ISLAND_EGGS_UNDONE)
// Core nineteen: `--undo-miss` plays ISLAND_MISS at its undo (a miss repays nothing), `--undo-lift` the players who
// read IslandView.holds' lift (PLAYER_RULES.readsLift) at theirs.
if (process.argv.includes('--undo-miss')) Object.assign(ISLAND_MISS as { -readonly [K in keyof typeof ISLAND_MISS]: unknown }, { missRepaysM: 0 })
if (process.argv.includes('--undo-lift')) Object.assign(PLAYER_RULES as { -readonly [K in keyof typeof PLAYER_RULES]: unknown }, { readsLift: false })
export const MONEY_NOTE = [
  process.argv.includes('--undo') ? "without core eighteen's step 2 mend (ISLAND_TOWN at its undo)" : "with core eighteen's step 2 mend (ISLAND_TOWN)",
  process.argv.includes('--undo-eggs') ? "without core seventeen's ISLAND_EGGS" : 'with ISLAND_EGGS',
  process.argv.includes('--undo-miss') ? 'without ISLAND_MISS' : 'with ISLAND_MISS',
  process.argv.includes('--undo-lift') ? 'players not reading the lift' : 'shown and no-safari reading the lift',
].join('; ')
