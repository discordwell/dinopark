/**
 * Every line the advisor says (R36): someone from the lab, talking to the boss, one line at a time.
 * Presentation only, never a rule. Three lines are the owner's and are kept word for word; every
 * other line is written to their voice: dry, quick, a little pleased with itself, at most about
 * fifteen words. Nothing here may hint that the game has another half (R32).
 */
import type { SpeciesId } from '../../contract/park.ts'

/** The owner's own lines, word for word, typographic quotes and all. */
export const OWNER_LINES = {
  // Owner's wording, 2026-12-17 (the owner's design document, R36): said when the first large predator arrives, after a beat.
  underwhelmed: '“Underwhelmed? That’s apex predators for you.”',
  // Owner's wording, 2026-12-17 (the owner's design document, R36): said the first time the player opens the animals the lab can make.
  clone: 'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!',
  // Owner's wording, 2026-12-17 (the owner's design document, R36, R50): said the first time the walk passes more than one pen, once a species with id `diplodocus` exists.
  expect: 'Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!',
} as const

/** The species the `expect` line names: the line stays switched off until the park has it (R50). */
export const EXPECT_NEEDS_SPECIES = 'diplodocus'

/** The one instruction on screen, by what the round still needs. `{n}` is filled from the rules' tables. */
export const STEP_LINES = {
  demoPen: 'Pick an animal from the lab’s list. Then give it a pen.',
  demoView: 'Investors need somewhere to stand. A viewing platform, right by the pen.',
  demoOther: 'Nearly there. One more thing for the investors.',
  demoLow: 'Thrill’s thin. A scarier animal, or a closer view.',
  demoReady: 'That’ll do. Present the demo when you’re ready.',
  bunker: 'You’ll want a command center. Somewhere to run the park from.',
  strongpoint: 'And a strongpoint, at least {n} cells from the command center. The insurers insist.',
  walk: 'Guests need a walk. Out of the visitor center, past the pens, back.',
  view: 'Now a viewing point on the walk, beside a pen.',
  walkLoop: 'The walk has to come back to the visitor center.',
  /** A viewing point the walk has not reached yet: the walk is still being laid, so no scolding (first-timer, 2026-12-17). */
  walkOn: 'Keep the walk going: past each viewing point, then back to the visitor center.',
  walkOrder: 'The walk misses a viewing point. Reroute it, or change the order.',
  stations: 'Security stations by the walk. Press R to see the gaps.',
  open: 'We could open. Or make it scarier first. Your call.',
  /** Ready to open but far short of the gate (under ADVICE.shortShare of it): back to the animals (first-timer, 2026-12-17). */
  short: 'Far short of the IPO. A scarier animal near the walk moves it.',
  other: 'Something’s missing. Hover the button to see what.',
  rebuild: 'Changes cost full price now. Back to the console when done.',
} as const

/** What the advisor says when a pen of each animal lands. */
export const ARRIVAL_LINES: Readonly<Record<SpeciesId, string>> = {
  gallimimus: 'Gallimimus. Mostly legs. Guests like legs.',
  stegosaurus: 'Stegosaurus. Big, slow, very photogenic.',
  triceratops: 'Triceratops. Nobody has ever been unhappy to see a horn.',
  dilophosaurus: 'Dilophosaurus. Small, but the frill sells tickets.',
  velociraptor: 'Raptors. Clever. I’d avoid eye contact.',
  tyrannosaurus: OWNER_LINES.underwhelmed,
}

/** Short reactions to what the player just did. */
export const REACTION_LINES = {
  viewPlaced: 'Good sightline.',
  walkLaid: 'Walk’s down.',
  stationPlaced: 'A station. The insurers will sleep tonight.',
  demoReached: 'That should impress them.',
  gateReached: 'That’s an IPO number.',
  removed: 'Gone. No refunds, sadly.',
  // R39: the advisor calls a seat by the animals risky, once each time you move into one; `{species}` is the nearest it watches.
  seatNear: 'Right next to the {species}? Risky, boss. You’ll see everything from there, mind.',
  // R39: what a near seat shows that a far one cannot: the hidden defect an inspection would have found (r17).
  defectFound: 'From here you can see it: a weak fence on the {species} pen. Fixed.',
  refused: 'Can’t. {why}',
} as const

/** The console's one instruction. `{species}` and `{day}` are filled from the state. */
export const CONSOLE_LINES = {
  firstDay: 'Gates open when you say. Start day one.',
  nextDay: 'Day {day} done. Start the next, or rebuild.',
  lastDay: 'That’s the week. Ring the bell.',
  running: 'Guests in. Watch the pens.',
  loose: '{species} is out. Stun or lethal, then send a team.',
  responding: 'Team’s on the way.',
  /** The advisor's reactions on the console: a guest hurt, and each day's end (the first-timer's "most days nothing happens"). */
  guestHurt: 'A guest got hurt. The papers will have it by morning.',
  dayQuiet: 'Day {day} done, nobody hurt. Worth {value}.',
  dayHurt: 'Day {day} done. Worth {value}.',
} as const

/** The advisor's own judgement: a park worth under `shortShare` of its gate is called far short. */
export const ADVICE = { shortShare: 0.5 } as const

/** Seconds a reaction stays before the instruction comes back, and the beat before the first large predator's line. */
export const ADVISOR_TIMING = { reactionSeconds: 4.5, refusalSeconds: 3.5, ownerLineSeconds: 9, beatSeconds: 2.5 } as const
