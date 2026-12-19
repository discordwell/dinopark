/**
 * Every word the island's first screen shows (07's build order step 7), and nothing else: 07 section 15 lists them and
 * section 21 counts them. A word added here needs its row in docs/design/words.md and a reason in the lane's notes;
 * islandWords.test.ts fails on a word nobody has judged (src/core/data/words.ts). The player is never shown "scene".
 * The assistant's lines are said once each, when the player first does what makes them matter (islandLines.ts).
 */
import type { IslandRefusal } from '../../core/island/state.ts'
import type { IslandTerrain, LetterId } from '../../core/data/island.ts'
import { BEDS, ISLAND_BRIDGE } from '../../core/data/island.ts'

/** Money as the island prints it: whole millions bare ("$4M", "$604M"), the rest to one place ("$52.3M"). */
export const islandMoney = (m: number): string => {
  const a = Math.abs(m)
  const n = Number.isInteger(Math.round(a * 10) / 10) ? String(Math.round(a)) : a.toFixed(1)
  return `${m < 0 ? '−' : ''}$${n}M`
}

/** The assistant's lines (07 section 2). Every one but `landing` is ours. */
export const ISLAND_LINES = {
  // (owner, 2026-12-19) His line, word for word with his typo: the assistant's first line on the island, at the landing.
  landing: "now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts.",
  /** With the first crate taken in hand (07 section 2, island minute 0.3). */
  crates: "This one's ours. Drop the crates here.",
  /** At the first hover on wild land (07 section 15: "zone (its line, at the first hover of wild land)"). */
  zone: "Each square's a zone. Far from town it's dirt cheap.",
  /** The first month's end with every bed full (07 section 2, island minute 11). */
  bedsFull: `Beds are full! A resort sleeps ${BEDS.resort} more.`,
} as const

/**
 * A letter's date passed short: the zoo's built line for a bridge and a miss (fbWords DAY_END), days read as months
 * (07 rule 9: "built: BRIDGE, days read as months"), the bridge's money said as the island pays it.
 */
export const LETTER_SHORT = {
  bridge: (month: number, count: number, ask: number): string => `Month ${month}: ${count} of ${ask}. ${ISLAND_BRIDGE.months} more months, and ${islandMoney(ISLAND_BRIDGE.loanM)}.`,
  missed: (month: number, count: number, ask: number): string => `Month ${month}: ${count} of ${ask}. Missed; on to the next.`,
} as const

/** The letters as the top bar says them in one line (07 section 2: 13 words each). */
export const LETTER_FROM: Readonly<Record<LetterId, string>> = { council: 'Island council', tourism: 'Tourist Board', investors: 'The investors' }
export const letterLine = (id: LetterId, count: number, ask: number, by: number): string => `${LETTER_FROM[id]}: ${count} of ${ask} guests in beds a month by month ${by}`

export const monthWord = (n: number): string => `Month ${n}`

/** The land's names, for the hover's "Grass $4M". */
export const LAND_WORD: Readonly<Record<IslandTerrain, string>> = { grass: 'Grass', forest: 'Forest', scrub: 'Scrub', beach: 'Beach', high: 'High land' }

/** What hovering says (07 section 15): wild land with its price; our zone, the town, the strip by name. */
export const HOVER = {
  wild: (t: IslandTerrain, priceM: number): string => `${LAND_WORD[t]} ${islandMoney(priceM)}`,
  ours: 'Ours',
  town: 'Town',
  airstrip: 'Airstrip',
} as const

/** The refusals, as the hand's tickets say them (07 section 15: built). A click the rules simply ignore says nothing. */
export const REFUSAL = (r: IslandRefusal): string | null =>
  r.code === 'cash' ? `NEED ${islandMoney(r.priceM)}` : r.code === 'not-next-to-ours' ? 'NOT NEXT TO OURS' : r.code === 'not-ours' ? 'NOT OURS YET' : null

/** The build bar's one piece in this round (07 section 2: "Beds full: the build bar lights the resort"). */
export const BUILD_WORD = { resort: 'Resort' } as const

/** The assistant's face, as the move names it on hover. */
export const ASSISTANT = 'Your assistant'
