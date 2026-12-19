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
  // The owner's wording, 2026-12-19 ("How the game teaches", R144): said by the advisor in the chat the first
  // time the player places another pen nearby. As written, typos kept ("diplodicus", "dinosuars") until he says otherwise.
  tower: 'Hey, so adding a bunch of viewing platforms with the same sights is... well, we\'re not exactly overcrowded here, and nobody\'s going to climb all those stairs for a slightly better angle of diplodicus butt. But if we could get one with a preem view like, say, three or more dinosuars with a shared characteristic, it\'ll make sense to upgrade it to a themed dinosaur viewing tower.',
} as const

/**
 * The `tower` line speaks of an upgrade the player chooses and of a spot that repeats another's sights adding
 * little: two rules the core lane is building (its round ten, step 2), with the moment (its step 3). Until they
 * land the line stays switched off, as the `expect` line waited for its diplodocus (R50).
 */
export const TOWER_LINE_ON = false

/** The species the `expect` line names: the line stays switched off until the park has it (R50). */
export const EXPECT_NEEDS_SPECIES = 'diplodocus'

/** The one instruction on screen, by what the round still needs. `{n}` is filled from the rules' tables. */
export const STEP_LINES = {
  demoPen: 'Pick an animal, then give it a pen.',
  demoView: 'Investors need somewhere to stand. A viewing platform, right by the pen.',
  demoOther: 'Nearly there. One more thing for the investors.',
  demoLow: 'Thrill’s thin. A scarier animal, or a closer view.',
  demoReady: 'That’ll do. Present the demo when you’re ready.',
  bunker: 'You’ll want a command center. Somewhere to run the park from.',
  strongpoint: 'And a strongpoint, at least {n} cells from the command center. The insurers insist.',
  // R78: the walk lays itself. No line speaks of the walk's end or of closing a loop.
  walk: 'Guests need a way in. A viewing point at a pen brings its own path.',
  view: 'Now a viewing point at the {species} fence.',
  walkLoop: 'The walk has to reach the visitor center.',
  /** A viewing point the walk has not reached yet: the walk is still being laid, so no scolding (first-timer, 2026-12-17). */
  walkOn: 'Each viewing point needs the walk to reach it.',
  walkOrder: 'The walk misses a viewing point. Reroute it, or change the order.',
  stations: 'Security stations by the walk. Press R to see the gaps.',
  // R67: once nothing is missing, the line names what is worth the most toward the IPO, or says the park is there.
  open: 'That’s an IPO number. Open when you’re ready.',
  /** R75: the advisor's aim in Series A is two thirds of the gate; it never calls that an IPO number (a stranger opened at $314M of $355M on it). */
  openEarly: 'That’ll open. The rest of the way to the IPO is yours.',
  deck: 'A feeding deck at the {species} fence. Lunchtime sells.',
  look: 'Another platform on the {species}. A second look sells.',
  /** By the tier it goes down to, so two steps down one fence never read the same. */
  lighter: 'That fence hides the {species}. Electric wire sells more.',
  lighterWire: 'Guests still can’t see the {species} for the fence. Plain wire sells more.',
  short: 'That’s all we can afford. Open, and the board may pay for a {species}.',
  other: 'Something’s missing. Hover the button to see what.',
  rebuild: 'Changes cost full price now. Back to the console when done.',
  /** R75: Series B is the player's; the advisor says so once and then only what the park still needs. */
  yours: 'Series B is yours, boss. Spend it where the screams are.',
} as const

/**
 * R67: the animal the advisor asks for next, by name: the one worth the most toward the IPO that
 * the money allows (src/core/ratings/advice.ts).
 */
export const ASK_ANIMAL_LINES: Readonly<Record<SpeciesId, string>> = {
  gallimimus: 'Gallimimus next. Cheap, and guests love a stampede.',
  stegosaurus: 'A stegosaurus next. Every photo of it sells.',
  triceratops: 'A triceratops next. Horns fill seats.',
  dilophosaurus: 'A dilophosaurus next. The frill sells itself.',
  velociraptor: 'Raptors next. Nothing sells like teeth.',
  tyrannosaurus: 'A tyrannosaurus next. Investors pay for the big one.',
  diplodocus: 'A diplodocus next. Families queue to feed it.',
}

/**
 * R67: how the advisor plans the money. It asks for animals while the park as planned is worth
 * less than `aimShare` of the IPO gate (above it, for the week's incidents and the drill), keeping
 * back what the park still needs to open: the command center, the strongpoint, `stations` security
 * stations (`spareStations` once one stands, for a walk that grows) and `walkM` of walk, and a
 * platform for each pen. It prices a new exhibit with `exhibitWalkM` of walk to reach it, or
 * `rerouteWalkM` once the walk is laid: a pen added to a finished walk re-routes part of it (the
 * sprawling follower, seed 20, spent $12.6M on its bridge round's re-route). Three stations, not
 * two, since a pen's delivery is free (R39): the sprawling follower on seed 4 took the triceratops it
 * was offered and could not then afford the third station its walk needed, and stood stuck.
 */
export const ADVISOR_PLAN = {
  aimShare: 1.2,
  /**
   * R75: in Series A the advisor leads until the park is worth this share of the gate, then steps
   * back: the last third is the player's, chosen with the money Series B pays. The bridge round,
   * after a miss, leads again to `aimShare`.
   */
  firstAimShare: 0.67,
  stations: 3,
  spareStations: 1,
  walkM: 8,
  exhibitWalkM: 4,
  rerouteWalkM: 12,
} as const

/**
 * R85: the sprawling first-timer's habit once it chooses for itself: a dead end of the walk at most
 * `maxCells` of free ground from a part of the walk farther round, it joins to it when the hand shows
 * that gains, weighing the nearest `perDeadEnd` such parts.
 */
export const SPRAWLING_JOIN = { maxCells: 8, perDeadEnd: 3 } as const

/**
 * R75, the owner's `expect` line: the advisor's own taste. While it asks for animals it asks for
 * these first, in this order, whenever one is affordable and adds value: a good pick, not the best
 * one (the most dangerous park is still worth more, "But you're the boss!").
 */
export const ADVISOR_TASTE: readonly SpeciesId[] = ['velociraptor', 'diplodocus']

/**
 * The order the advisor asks for what is missing: what a later part depends on comes first (the
 * strongpoint must stand near the walk, so the walk comes before it), whatever order the rules
 * check in. R67: in Series A the animals come before all of it (src/core/view/advisor.ts).
 */
export const ASK_ORDER: readonly string[] = ['visitorCenter', 'lab', 'demoPen', 'demoMoment', 'bunker', 'walk', 'view', 'walkNotJoined', 'walkNotClosed', 'stopNotReached', 'strongpoint', 'regulation']

/** What the advisor says when a pen of each animal lands. */
export const ARRIVAL_LINES: Readonly<Record<SpeciesId, string>> = {
  gallimimus: 'Gallimimus. Mostly legs. Guests like legs.',
  stegosaurus: 'Stegosaurus. Big, slow, very photogenic.',
  triceratops: 'Triceratops. Nobody has ever been unhappy to see a horn.',
  diplodocus: 'Diplodocus. Twenty-four metres, and all of it wants your sandwich.',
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
  // R39: the advisor calls a seat by the animals risky, the first time you move into one; `{species}` is the nearest it watches.
  // What the seat finds is drawn on the map (a mended bay on the fence), not said.
  seatNear: 'Right next to the {species}? Risky, boss. You’ll see everything from there, mind.',
  refused: 'Can’t. {why}',
} as const

/** The console's one instruction. `{species}` and `{day}` are filled from the state. */
export const CONSOLE_LINES = {
  firstDay: 'Gates open when you say. Start day one.',
  nextDay: 'Day {day} done. Start the next, or rebuild.',
  /** R75: the day before Series B; `{amount}` is what the board pays. */
  seriesB: 'Day {day} done. The board liked the takings: Series B, {amount}. Rebuild with it.',
  lastDay: 'That’s the week. Ring the bell.',
  running: 'Guests in. Watch the pens.',
  /** A quiet day after the first: the player has read `running`, so the advisor says nothing ("There's way too much text"). */
  quiet: '',
  // R70: the siren says who is at risk; `{risk}` is one of LOOSE_RISK.
  loose: '{species} is out. {risk} Stun or lethal, then send a team.',
  responding: 'Team’s on the way.',
  /** The advisor's reaction on the console when a guest is hurt (with the concerned face). */
  guestHurt: 'A guest got hurt. The papers will have it by morning.',
} as const

/**
 * R94: what an animal's two bars are, one word each, said the first time they are seen: the gold bar
 * (awe) is what it draws, the red bar (menace) is what it does to a fence (SMALL_BREACH: the chance
 * it gets out a day grows with it).
 */
export const ANIMAL_BARS = { awe: 'Draws', menace: 'Escapes' } as const

/** R93: Series B as a moment on the console: its money and what it is for. `{amount}`, `{next}` (the day it waits for). */
export const SERIES_B_MOMENT = {
  title: 'Series B',
  line: '{amount} from the board. Build with it before day {next}.',
} as const

/** R70: who a loose animal puts at risk, said in the siren's line. `{place}` is the viewing point facing it. */
export const LOOSE_RISK = {
  guests: 'Guests at the {place} are in reach.',
  team: 'A stun puts a keeper in reach.',
  both: 'Guests at the {place} are in reach, and a stun puts a keeper in reach.',
  // R86: "Nobody's in reach yet" went: every stun now sends a member, so without one to send only lethal is left.
  animal: 'Lethal rounds cost the animal.',
} as const

/** A viewing point's kind as a guest would say it. */
export const VIEW_PLACES = { platform: 'platform', deck: 'feeding deck', glass: 'glass tunnel' } as const

/**
 * R68: the line each operations day ends with, said over the console. `{species}`, `{place}`,
 * `{fence}` and `{n}` are filled from the day (src/core/ops/dayReport.ts).
 */
export const DAY_LINES = {
  hurt: 'Guests hurt at the {species} {place}. That one makes the papers.',
  caught: 'The {species} was back behind its fence in {n} seconds. Nobody hurt.',
  /** By the pen's fence tier, so each reads as said ("leaned on the moat and wall fence" did not, round one). */
  nearMiss: {
    1: 'The {species} leaned on the wire today. It held.',
    2: 'The {species} tested the electric fence today. It held.',
    3: 'The {species} tried the moat and wall today. They held.',
  },
  loved: 'Guests loved the {species} {place} today.',
  /** Each further animal out the same day, after the day's own line (the fourth stranger met only the first of two). */
  alsoOut: 'The {species} got out too.',
} as const

/** Seconds a reaction stays before the instruction comes back, and the beat before the first large predator's line. */
export const ADVISOR_TIMING = { reactionSeconds: 4.5, refusalSeconds: 3.5, ownerLineSeconds: 9, beatSeconds: 2.5 } as const
