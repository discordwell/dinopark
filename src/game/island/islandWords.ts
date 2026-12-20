/**
 * Every word the island's first screen shows (07's build order step 7), and nothing else: 07 section 15 lists them and
 * section 21 counts them. A word added here needs its row in docs/design/words.md and a reason in the lane's notes;
 * islandWords.test.ts fails on a word nobody has judged (src/core/data/words.ts). The player is never shown "scene".
 * The assistant's lines are said once each, when the player first does what makes them matter (islandLines.ts).
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { IslandAct, IslandRefusal } from '../../core/island/state.ts'
import type { BuildWhat } from '../../core/island/view.ts'
import type { IslandTerrain, LetterId, Setting } from '../../core/data/island.ts'
import { BEDS, ISLAND_BRIDGE } from '../../core/data/island.ts'
import { SPECIES } from '../../core/data/species.ts'
import { ICE_AGE_PART } from '../../core/view/fbWords.ts'

/** Money as the island prints it: whole millions bare ("$4M", "$604M"), the rest to one place ("$52.3M"). */
export const islandMoney = (m: number): string => {
  const a = Math.abs(m)
  const n = Number.isInteger(Math.round(a * 10) / 10) ? String(Math.round(a)) : a.toFixed(1)
  return `${m < 0 ? '−' : ''}$${n}M`
}

/** The assistant's lines (07 section 2). Every one but `landing` is ours. */
export const ISLAND_LINES = {
  // (owner, 2026-12-19) His line, word for word with his typo: the assistant's first line on the island, at the landing.
  // (owner, 2026-12-19, R168) Shown from his own first word, "See...": the sentence runs on from it.
  landing: "See... now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts.",
  /** With the first crate taken in hand (07 section 2, island minute 0.3). */
  crates: "This one's ours. Drop the crates here.",
  /** With the first zone taken (the brief of round two: "the zone line comes when the first zone is taken, not on the first hover"). */
  zone: "Each square's a zone. Far from town it's dirt cheap.",
  /** The first month's end with every bed full (07 section 2, island minute 11). */
  bedsFull: `Beds are full! A resort sleeps ${BEDS.resort} more.`,
  /** With the first lot from the animal bar taken in hand (07 section 2, island minute 8.7). */
  prey: "Prey first! A dozen gallimimus on grass'll double in a few months. Then raptors.",
  /** When a zone's chip first shows (07 section 2, island minute 10.5, from his words). */
  rating: 'Every zone gets a security rating, 0 to 10. People are most comfortable between 3 and 7.',
  /** At the first red head (07 section 2, island minute 16.4). */
  keep: "Red raptors eat faster than the gallimimus breed. Set a keep and I'll sell any above it.",
  /** At the first zone set to Roam (07 section 15). */
  stable: 'A stable lets guests ride the big ones, four or more.',
  /** At the first zone set to Hunt (07 section 15). */
  hunt: 'Hunters pay to shoot raptors down to your keep, and they sleep in your beds.',
  /** When a pack that starved falls to half its peak; the zone flashes (07 section 15). */
  crash: 'Half the raptors here starved. They ate faster than the gallimimus bred.',
  /** After the crash line, or when a zone's prey arrow has pointed down two months running: the bar lights the field (07 section 15). */
  field: 'Plant a field and the land feeds more. Takes two months.',
  /** At the first zone under 3 that has a station (07 section 15). */
  shelters: 'Guests like a way out. A guest shelter or escape adds a point.',
  /** When a zone first rises above 7 (07 section 15). */
  over7: 'Too many guns here. Guests came for the dinosaurs.',
  /** When the seats the airstrip lands are full: the bar lights the runway (07 section 2, island minute 37.3). */
  runway: `Airstrip's full! A runway lands ${BEDS.runwaySeats} a month.`,
  /** After the hunter's own line, the month he comes (07 section 8). */
  hunter: "He'll start smaller. Set a zone to Hunt and give him a raptor.",
  /** When the investors' guests first ask for a T. rex (07 section 2, island minute 20.9; the rules' rexAsked). */
  rex: 'Guests on the drive all ask for a T. rex.',
  /** When the build bar first lights the restaurant: the first month a pack is cut to its keep (07 section 15). */
  restaurant: 'Dinosaur on the menu! It serves six a month from above your keep.',
  /** The Ice Age's letter, when the rules first ask it (07 section 2, island minute 38). */
  ice: 'Mammoths land in six months. Mark out their ground on the high land.',
  /**
   * The rules' cut on the island's own test page (`?island=1`), where nothing follows: two cold players took the stop for
   * a freeze (the coordinator's 20:18Z: "one plain line says the day is over"). It says only that the page ends here:
   * nothing by day may say what the game becomes (R185), and where the night takes the screen no line is set at all.
   * Edited by the builder lane, 2026-12-19 (R185, the coordinator's 23:03Z): shortened from "The day is over. Night comes
   * next.", since nothing by day names the night.
   */
  dayOver: 'The day is over.',
} as const

/**
 * (owner, 2026-12-19) The big game hunter's line, his words as he wrote them ("man, I sure would pay a lot of money to
 * mount one of these big ol' T-Rex heads on my lodge"), said by the hunter the month he comes (07 section 8: 21 words).
 */
export const HUNTER_LINE = "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge."


/**
 * A letter's date passed short: the zoo's built line for a bridge and a miss (fbWords DAY_END), days read as months
 * (07 rule 9: "built: BRIDGE, days read as months"), the bridge's money said as the island pays it.
 */
export const LETTER_SHORT = {
  // Round five, step 4: the $10M is paid in, not owed (the rules add it to the cash and never take it back).
  bridge: (month: number, count: number, ask: number): string => `${monthWord(month)}: ${count} of ${ask}. ${ISLAND_BRIDGE.months} more months, and ${islandMoney(ISLAND_BRIDGE.loanM)} paid in.`,
  missed: (month: number, count: number, ask: number): string => `${monthWord(month)}: ${count} of ${ask}. Missed; on to the next.`,
  /** A letter met: the zoo's built day line for it (fbWords DAY_END.met), shown with the seal stamped before the next letter. */
  met: (month: number, count: number, ask: number): string => `${monthWord(month)}: ${count} of ${ask}. Done.`,
} as const

/** The letters as the top bar says them in one line (07 section 2: 13 words each). */
export const LETTER_FROM: Readonly<Record<LetterId, string>> = { council: 'Island council', tourism: 'Tourist Board', investors: 'The investors' }
export const letterLine = (id: LetterId, count: number, ask: number, by: number): string => `${LETTER_FROM[id]}: ${count} of ${ask} guests in beds a month by month ${personMonth(by)}`

/**
 * The rules count months from the landing as 0, 1, 2 (`IslandView.month`, `LetterView.by`, `MonthReport.month`); a person
 * counts the first as month 1 (round three, step 1 (a)). Every month the screen says goes through here, so the corner,
 * the letter's "by month N" and its met and missed lines agree and the rules' index is never shown.
 */
export const personMonth = (index: number): number => index + 1
/** "Month N" for the rules' month index. */
export const monthWord = (index: number): string => `Month ${personMonth(index)}`
/** The top bar after the morning (core's TopBar 'mammoths' and 'town', 07 step 11): the mammoths' date and ground, then the town at its price. */
export const MORNING_BAR = {
  mammoths: (landsAt: number, parts: number, of: number): string => `Mammoths land in month ${personMonth(landsAt)}: ${ICE_WORD} ${parts} of ${of}`,
  town: (priceM: number): string => `The town: ${islandMoney(priceM)}`,
}

/** The land's names, for the hover's "Grass $4M". */
export const LAND_WORD: Readonly<Record<IslandTerrain, string>> = { grass: 'Grass', forest: 'Forest', scrub: 'Scrub', beach: 'Beach', high: 'High land' }

/** What hovering says (07 section 15): wild land with its price; our zone, the town, the strip by name. */
export const HOVER = {
  wild: (t: IslandTerrain, priceM: number): string => `${LAND_WORD[t]} ${islandMoney(priceM)}`,
  ours: 'Ours',
  town: 'Town',
  airstrip: 'Airstrip',
} as const

/**
 * Under the letter, what holds the guests (round five, step 2b): "73 wanted, 200 beds", and the seats the strip lands
 * where they are fewer than the beds.
 */
export const HOLD_WORD = { wanted: 'wanted', beds: 'beds', seats: 'seats' } as const
/** Each scale on a wild zone's tip says its name beside its mark (round five, step 4). */
export const TIP_WORD = { feeds: 'Feeds', view: 'View', cover: 'Cover' } as const
/** A pen the night broke, on its tag: what happened and the month it mends (round five, step 4; "night" is never said by day). */
export const BROKEN = (mendsAt: number): string => `Broken until ${monthWord(mendsAt)}`

/** Wild land held by a first click (R163 (1): "the second on the same square buys"). */
export const BUY_AGAIN = 'Click again to buy'
/** The guests who wanted to come against the beds there are (R161 (3)): why the count stopped where it did. */
/** Guests are people: the rules' wanted can carry a fraction (39.501), shown whole. */
export const guestsAgainstBeds = (wanted: number, beds: number): string => `${wanted} wanted, ${beds} beds`
/** What a wild zone adds, beside its price (ZoneView.take.adds): the mark for the small prey its plants feed, and its view's draw. */
export const FEEDS_TITLE = 'Small prey its plants feed'
/** The land's cover on its hover, the mark's title (round four, step 3: take.adds.cover, prey the meat-eaters cannot reach). */
export const COVER_TITLE = "Small prey the raptors can't reach"
/** The view's scale's accessible label (round four, step 2: the eye and its bars replace the words "View ×0.32" on the screen). */
export const VIEW_LABEL = 'View'

/**
 * The refusals, as the hand's tickets say them (07 section 15: built), each in the fewest words: every refusal a press on
 * the screen can meet says why (round five, step 3; the owner's "How the game teaches": "only as intrusive as
 * necessary"). A herd dropped where another kind lives says who (core seventeen's `other-kind`; the third cold player's
 * stegosaurus and gallimimus were refused with a sound alone), the Ice Age's part past the month's three says when.
 * `null` only where no press on the screen reaches it, each with why in UNREACHED; `what` is the click refused.
 */
export const REFUSAL = (r: IslandRefusal, what?: IslandAct): string | null => {
  switch (r.code) {
    case 'cash': return `NEED ${islandMoney(r.priceM)}`
    case 'not-next-to-ours': return 'NOT NEXT TO OURS'
    case 'not-ours': return 'NOT OURS YET'
    case 'other-kind': return `${SPECIES[r.kind].name.toUpperCase()} LIVE HERE`
    case 'this-month': return 'NEXT MONTH'
    case 'most': return what?.do === 'plant' || (what?.do === 'build' && what.what === 'station') ? 'TWO AT MOST' : 'ONE A ZONE'
    case 'needs-roam': return 'ROAM ONLY'
    case 'needs-hunt': return 'HUNT ONLY'
    case 'not-coast': return 'COAST ONLY'
    case 'not-high': return 'HIGH LAND ONLY'
    case 'town': return 'NOT FOR SALE'
    case 'locked': return SETTING_WORD.locked.toUpperCase()
    default: return null
  }
}
/**
 * The refusals no press on the island's screen reaches, and why: a code here says nothing (islandWords.test.ts fails on
 * any other code without words). 'night' would name what follows the day, and nothing can be pressed by then anyway.
 */
export const UNREACHED: Readonly<Partial<Record<IslandRefusal['code'], string>>> = {
  ours: 'a click on land of ours selects it',
  same: "the lit setting's button takes no click",
  night: 'after the cut no bar shows and no zone opens',
  none: 'a crate leaves the hand as it opens, and the bar offers no empty lot',
  'not-asked': "the Ice Age's button shows only once its letter came",
  'not-allowed': 'no button makes the clicks it answers (a zone that is not there, a pen that is not there)',
}

/** The build bar's pieces (07 section 15: each on its button with its "+N" and price). The restaurant and track are not on this round's bar. */
export const BUILD_WORD: Readonly<Record<Exclude<BuildWhat, 'track'> | 'field' | 'runway', string>> = {
  resort: 'Resort', station: 'Station', fence: 'Fence', moat: 'Moat', armoury: 'Armoury',
  guestShelter: 'Guest shelter', guestEscape: 'Guest escape', stable: 'Stable', field: 'Field', runway: 'Runway', restaurant: 'Restaurant',
}
/** A large animal's tick in a hunt zone (07 rule 13: "Can be hunted"), on its button with the animal's head and price. */
export const CAN_BE_HUNTED = 'Can be hunted'
/** The Ice Age's ground on its button (built: fbWords ICE_AGE_PART), and its parts so far of all (built: the stakes' count). */
export const ICE_WORD = ICE_AGE_PART
export const iceParts = (n: number, of: number): string => `${n} of ${of}`
/** A piece's button before its price: "Station +3" of "Station +3 $8M" (07 section 2, minute 10.5); a piece that adds nothing now, its name alone. */
export const pieceName = (word: string, adds: number): string => (adds > 0 ? `${word} +${adds}` : word)

/** The switch (07 rule 4): its four settings by name. */
export const SETTING_WORD: Readonly<Record<Setting, string>> = { locked: 'Locked', tours: 'Tours', roam: 'Roam', hunt: 'Hunt' }
/** A setting's price now and its pay a month (07 section 21, frame 2: "Tours −$4M +$0M a month"). */
export const switchPrice = (priceM: number): string => islandMoney(-priceM)
export const switchPay = (payM: number): string => `+${islandMoney(payM)} a month`
/** Hovering a setting says what it raises (frame 4: "Builds a track", "Builds a track and a resort"). */
export const builds = (what: readonly ('track' | 'resort')[]): string | null => (what.length === 0 ? null : `Builds a ${what.join(' and a ')}`)

/** A lot on the animal bar before its price: "Gallimimus 12" of "Gallimimus 12 $12M" (frame 3), the animal by the zoo's name for it. */
export const lotName = (kind: SpeciesId, heads: number): string => `${SPECIES[kind].name} ${heads}`

/**
 * A pen's name on its tag: the zoo's name for a crate's animal; a pen bought on the island, its kind by the zoo's name
 * for it (round four: the rules name a bought pen by its species id, so the T. rex's tag read "tyrannosaurus").
 */
export const penName = (p: { readonly name: string; readonly species: SpeciesId; readonly fromZoo: boolean }): string => (p.fromZoo ? p.name : SPECIES[p.species].name)

/** The assistant's face, as the move names it on hover. */
export const ASSISTANT = 'Your assistant'
