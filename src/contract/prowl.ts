/**
 * R231 to R233 (the coordinating session's, 2026-12-22, reversible; notes/design/round-11/prowl.md, round-13/night-rules.md): in the
 * one night the park's own pairs of hunters, those of its pens with them, walk rounds a player can watch and learn, each knows
 * only what its own eyes and ears tell it, and what stands between hides you. Laid by `withOneNight` (src/core/breach/oneNight.ts)
 * and nothing else; without it no field here exists.
 */
import type { Spot, Vec2 } from '../core/geom/vec2.ts'
import type { ActorId, PackId, SiteCell, Tick } from './ids.ts'

/** What a pair does while nothing has stirred it. */
export type Habit = 'rounds' | 'feeds' | 'sleeps'

/** A place a round stops at, and what it is there (`why`, for tools and notes; no rule reads it). */
export interface ProwlPlace {
  readonly at: Spot
  /** The way it stands there, as `Actor.facing`: its back to what it stopped at, looking out over the open. */
  readonly faces: number
  /** The ways it looks while it stands there, in turn, where whoever laid the place said (a door, a window, a stair's head). Absent: out, then to either side. */
  readonly looks?: readonly number[]
  readonly seconds: number
  /** Metres along the round from its first point. */
  readonly along: number
  readonly why: 'thing' | 'pen' | 'fence' | 'water' | 'bend' | 'way' | 'sensor' | 'home' | 'bridge' | 'ramp' | 'yard' | 'look' | 'house'
}

/** A place a round stops at, laid with a place by hand (an area's heart): where, how high, how long, and the ways it looks there in turn. */
export interface GivenStop {
  readonly at: Spot
  readonly wait: number
  readonly looks: readonly number[]
}

/** A round laid by hand: the stops in order, joined over the walking net, walked by the nearest free pair that goes in at its doors (`small`) or by one that does not (`big`: in the open, and by any pair where the park has none that size). */
export interface GivenRound {
  readonly fit: 'small' | 'big'
  readonly stops: readonly GivenStop[]
}

export interface ProwlRound {
  readonly pack: PackId
  readonly habit: Habit
  /** Where it lives: where it eats or sleeps, and what its round is laid about. */
  readonly home: Spot
  /** The round, a closed ring of points a body walks straight between; empty for a pair that eats or sleeps in the open. */
  readonly ring: readonly Spot[]
  readonly metres: number
  readonly places: readonly ProwlPlace[]
  /** Its pace on it, metres a second, where it is not PROWLERS.round.pace. */
  readonly pace?: number
  /**
   * The pen of a zone it spends the night in (its hatch in `BreachLevel.rooms`), a fence or a wall round it: it stays there.
   * Asleep or at its kill, it walks this round once something wakes it.
   */
  readonly pen?: { readonly zone: number; readonly n: number }
}

export interface ProwlLevel {
  readonly rounds: readonly ProwlRound[]
  /**
   * R431: the places at which nobody is as this ground is laid, for he owns too few to be at all of them: a round each, by a number no pair has. Whoever is left behind goes to one of them
   * (animals/again.ts). Absent: each has its pair, or a night from before that.
   */
  readonly open?: readonly (ProwlRound & { /** The smallest that has room on all of it. */ readonly fit: 'small' | 'big' })[]
}

/**
 * What a pair knows of you, from what its own two animals saw or heard:
 * - 'unaware': on its round, eating or asleep.
 * - 'curious': it half saw or heard something: both stop, head up toward it; one goes a few steps and looks.
 * - 'searching': it goes to where it last sensed you (or to the sound), sniffs, looks behind the things nearest there,
 *   then farther out.
 * - 'coming': it is sure of you, and hunts you as the night's hunters always have (step.ts: the growl before the bite).
 * - 'givingUp': a long call, and it walks back to its round.
 * - 'guarding': it saw you go down a hatch, or the horns over its pen woke it: it lies at that hatch a while (09 rule 7).
 * - 'following': it goes by the hum of a cabin of his gondola, along the ground under it (R294, animals/follows.ts).
 * - 'shy': one fell to his gun, and it saw or heard it: it keeps out of that gun's sight, goes round, and comes with its mate from
 *   another side, or lies and waits for him to leave (animals/gunshy.ts).
 * - 'ending': it has nothing of you any more, and leaves off in its own way (`End`, animals/ends.ts).
 * - 'atGlass': it looks for you in a car whose door you have pulled to (R430, journey/atTheGlass.ts).
 * - 'above': one of them has you in its eyes through the iron grate over a keepers' tunnel, and stands on the bars (animals/atGrates.ts).
 */
export type Knows = 'unaware' | 'curious' | 'searching' | 'coming' | 'givingUp' | 'guarding' | 'following' | 'shy' | 'ending' | 'atGlass' | 'above'

/** Over you at an iron grate, by its square: since when it stands there, or is on its way; until when it stands (a large one); when it last growled down; and since when it has let it be again, for it does not come back at once. */
export interface Above { readonly cell: SiteCell; readonly since: Tick; readonly until?: Tick; readonly growls?: Tick; readonly left?: Tick }

/**
 * How a pair leaves off that looked for you, or half noticed you, and has nothing of you any more (2026-12-24, animals/ends.ts; far-1: "The dilophosaurs did the same 'huh,
 * sniff, snort, gone' three times. By the third I was no longer afraid"):
 * - 'rounds': it goes wide round to where you would come out, and stands there. Feet going round, that stop; no call.
 * - 'returns': the long call, and it walks off; its feet stop within your hearing, and it comes back from another side.
 * - 'calls': two short calls, and the other comes to it; they look together. One alone calls another pair over.
 * - 'lies': it lets itself down where it is. No feet that go; a breath low down.
 * - 'trails': its nose goes along the way you went, sniff by sniff.
 * - 'gone': the long call, or a snort, and home.
 */
export type End = 'rounds' | 'returns' | 'calls' | 'lies' | 'trails' | 'gone'

/** R386 (animals/temper.ts), a pair's own way after its bite, or after one of it has fallen: it stands where he has to come out; it goes round and round him; it comes back to the one that fell and stays by it; it runs, and is not near him again. */
export type OwnEnd = 'waits' | 'circles' | 'mourns' | 'flees'
  /** 266 (animals/knowsHim.ts): it has gone by him before and nobody shot: it walks up to him, looks at him, has its nose at him, and goes. */
  | 'greets'
  /** R431: one alone goes to and fro behind him, out of his reach, heard and hardly seen; it comes as he has his hands full, or runs, or has not looked round to it for too long. */
  | 'rings'

/** What a pair that leaves off does now: a leg of its end. `to`: where each goes (null: it stays); there it `does` that. Without `until` the leg is done once they are there. */
export interface EndLeg {
  readonly how: Exclude<End, 'gone'> | OwnEnd
  /** Where it last had you; and which of the two leads (`to` and `does` have it first). */
  readonly from: Spot
  readonly lead: ActorId
  readonly leg: number
  readonly since: Tick
  readonly until?: Tick
  readonly to: readonly (Spot | null)[]
  readonly does: readonly Does[]
  /** It hurries, or it walks; and it keeps wide of `from`. */
  readonly quick?: true
  readonly wide?: true
  /** 'rings': the way he looked as it set out on this leg, and it goes where he does not see it; `flits`: it stood before his eyes, and is out of them as fast as it can. */
  readonly look?: number
  readonly flits?: true
  /** 'trails': what is left of the way you went. 'returns': the way it went off by, as a yaw from `from`. 'mourns': where the one lies that fell. */
  readonly along?: readonly Spot[]
  readonly off?: number
  /** 'trails': how far off his last steps were when it had its nose down the time before. */
  readonly gap?: number
}

/** Where one of a 'shy' pair lies out of the gun's sight, and the way there from where it stood at `since`. `side`: on another side of him than any fell on, and than its mate's. */
export interface ShyPost {
  readonly actor: ActorId
  readonly at: Spot
  readonly side?: true
  readonly way: readonly Spot[]
  readonly since: Tick
}

/** One pair's mind, by pack (BreachState.prowl). */
export interface PairMind {
  readonly pack: PackId
  /** R431: the place it has taken since: the round of this number, of the open ones or of another pair, and not its own. Absent: it is on its own. */
  readonly on?: PackId
  /** R431: how often it has had him before it tonight, and he got away: from the first on it has learnt (`AGAIN.learnt`). Absent: never, or a night from before that. */
  readonly had?: number
  /** R431: where it lost him the last time, on this ground: by the thing he hid by it looks first. */
  readonly lost?: Spot
  /** R431: it is about to set off: from where to where, round him where he stood then, and the round it takes up there; the way is looked for from tick to tick, and it goes at the `until`th (animals/again.ts). */
  readonly seeks?: { readonly from: Spot; readonly to: Spot; readonly him: Vec2; readonly on: PackId; readonly along: number; readonly until: Tick }
  /** R431: the last tick it was about him: it knew of him, or he could have seen or heard it. Absent: not since this ground began, or on a night whose places all have their pair. */
  readonly about?: Tick
  readonly knows: Knows
  readonly since: Tick
  /** How sure its eyes are of you, 0 to 1: at PROWLERS.sure.curious it stops and looks, at 1 it comes. */
  readonly sure: number
  /** Where it last sensed you, or where what it heard was; and the way you were going when it last saw you (a unit step). */
  readonly sensed?: Spot
  readonly heading?: Vec2
  /** The last tick one of its animals had you, by eye or by a sound you made. */
  readonly hadYou?: Tick
  /** Which of the two sensed you: it goes and looks, the other stands. */
  readonly senser?: ActorId
  /** On its round: the first one's metres along it, and while it stands at a place, which, and the tick it stands until. */
  readonly along: number
  readonly stands?: { readonly place: number; readonly until: Tick }
  /**
   * R215 under the prowl: nothing has been near you for a while, and this pair, unaware, walks over to here, a little way off
   * from where you were; it stands there and looks round until `until`, and goes home. `by`: the tick it turns back whether or not it got there.
   */
  readonly visits?: { /** R384: it goes along with what rolls under the ground. */ readonly under?: true; readonly at: Spot; readonly by: Tick; readonly until?: Tick; /** R256: there it looks round for you, as after one it lost, and does not only pass. */ readonly casts?: true; /** Out of your hearing it hurries until this tick (PASSES). */ readonly hurries?: Tick; /** How long it stands there, seconds, where not as any (PROWLERS.visits). */ readonly stands?: number; /** It goes by where you see it (PASSES). */ readonly passes?: true; /** R438: it ran after the train he rides till that was gone from it, and does not hear it come home. */ readonly far?: true }
  /** Guarding: the hatch, the place each of the two lies at, and until when. */
  readonly guards?: { readonly zone: number; readonly n: number; readonly at: readonly Spot[]; readonly until: Tick; /** R354: not at the hatch: called off it, they eat there. */ readonly eats?: true; /** R377: on its feet, its head up, it looks that way and not at the hatch. */ readonly looks?: Vec2 }
  /**
   * R294, following: which of his lines, and where the cabin was last heard, and on which `side` its door is; how many went by it before this pair (`rank`), for they do not walk on each other; once that has stopped, where it `waits` by the stair, and until when. `saw`: it has had
   * him in its eyes up there; `second`: another pair has gone to the stair for it.
   */
  readonly follows?: { readonly line: number; readonly at: Spot; readonly side?: Vec2; readonly rank?: number; readonly waits?: Spot; readonly until?: Tick; readonly saw?: true; readonly second?: true; /** One of them has drawn in to the window of his jeep. */ readonly close?: { readonly actor: ActorId; readonly at: Vec2; readonly ahead: Vec2; readonly pace: number }; /** R340, by a jeep's motor: how fast it runs with it now; and `near`: it stands, and they go right up to it. */ readonly pace?: number; readonly near?: true }
  /**
   * R326 (animals/alongside.ts), following too: which of his coasters' trains, where that is or was last heard (`train`, at the tick `heard`), and where on the ground it goes for it (`at`; `aside`, a step
   * square to the rails there). `ran`: it ran beside the train by day and runs beside it now; else it only comes to see. `low`: down at the place where it always ran, it waits for the train. How many
   * keep to the train before it (`rank`); once the train is home, where it `waits` by the stair, and until when; `saw`: it has had him in its eyes over it.
   */
  readonly runs?: { readonly coaster: number; readonly train: Spot; readonly heard: Tick; readonly at: Spot; readonly aside: Vec2; readonly rank: number; readonly ran?: true; readonly low?: true; readonly pace?: number; readonly waits?: Spot; readonly until?: Tick; readonly saw?: true; /** R438: where along the rails it is before the one he rides, metres. */ readonly meets?: number; /** R438: it was about the station as that left. */ readonly near?: true }
  /**
   * 'shy': where the gun fired from, as far as they know (`at`), since `asked`, and where each of them goes to be out of its sight (`tries`: places looked at in vain for the next one).
   * `comes`: whether they come at him, both at once from two sides, or lie and wait for him to leave: one alone, no way to him, or two dead there already.
   * `both`: each lies ready, they have called to each other, and at this tick they come. `lain`: since when they lie and wait, and whether so `still` that they do not even look round their corner.
   * Kept as they come, search and give up, and for a while after: they go round that place on their way home, and do not go in there again when something calls them to it.
   */
  readonly gun?: { readonly at: Spot; readonly asked: Tick; readonly posts: readonly ShyPost[]; readonly tries: number; /** R375: it had seen that gun before, and is off without a look. */ readonly quick?: true; /** R372 (animals/learned.ts): they know the gun, and this is how they go about him: 'waits' where he has to pass, or 'sides', one of them (`shows`) let be seen. */ readonly plan?: 'sides' | 'waits'; readonly shows?: ActorId; /** The places thought of for the next of them, the best first. */ readonly places?: readonly { readonly at: Spot; readonly side: boolean; readonly within?: number }[]; readonly comes?: boolean; readonly both?: Tick; readonly lain?: Tick; readonly still?: true }
  /** R372, 'coming': the one that lay for him, which has the first bite. */
  readonly leads?: ActorId
  /** R372: it fled from his gun, and from this tick on it is back. */
  readonly back?: Tick
  /**
   * 266 (animals/knowsHim.ts): what it has had of him that did it no hurt: how often it was by him, or after him, and is gone again (`times`); whether it is by him now (`by`); a shot of his it has heard that hurt
   * one, or that went close by it, and then it is none of these any more (`hurt`, R401); since when it has stood before him and knows him (`met`); and when a bang that hit
   * nobody last sent it off (`bang`). Absent: nothing yet.
   */
  readonly his?: { readonly times: number; readonly by?: true; readonly hurt?: true; readonly met?: Tick; readonly bang?: Tick }
  /** 'ending': what it does now. */
  readonly ends?: EndLeg
  /** The last end of its own you could hear or see, and when: the newest of all the pairs' is not taken again next. */
  readonly ended?: { readonly how: End; readonly at: Tick }
  /** R418, of one that is alone (animals/lonely.ts): when it last called the other, and from where. Absent: it has not, or it is one of a pair. */
  readonly lone?: { readonly at: Tick; readonly from: Spot }
  /** A pen's pair that slept or ate, up for the night (RoomsNight's `risen`). */
  readonly up?: true
  /** One that was up and has lain down again (a stall has no room for a round): since when. Its pen's `risen` goes with it (holders.ts). */
  readonly lay?: Tick
  /** R430, 'atGlass': where each of the two goes now, the first alive first (null: it is at the car, and moved there by journey/atTheGlass.ts), and how fast. */
  readonly glass?: { readonly to: readonly (Spot | null)[]; readonly pace: number }
  /**
   * 'coming', into one of his tunnels (animals/comesIn.ts): by which way that stands open, which of the two goes in, since when he is in there, the tick it sets foot in there, since when it stands at the head of the way and noses (`nosed`), since when it is down there with him (`went`), and since when it
   * has nothing of him down there (`lost`). Absent: he is not in one, or none of it can follow.
   */
  readonly inside?: { readonly by: string; readonly who: ActorId; readonly since: Tick; readonly sets: Tick; readonly nosed?: Tick; readonly went?: Tick; readonly lost?: Tick }
  /** 'above': at which grate; kept a while after. Absent: at none yet. */
  readonly above?: Above
  /** It has looked in through a car's glass and found nobody: it does not look there for long a second time. */
  readonly looked?: Tick
  /** Until this tick it is wary: the next thing it half senses it goes and searches. */
  readonly wary?: Tick
  /** Searching: the tick it gives up. */
  readonly until?: Tick
}

/** What one animal of a pair is doing, as it is drawn and heard, while it is not coming at you (Actor.prowl; mode 'prowl'). */
export type Does =
  /** Walking its round, or home. */
  | 'walks'
  /** Going to where it sensed something, quicker. */
  | 'goes'
  /** Standing at a place of its round, head up, turning to look and listen. */
  | 'listens'
  /** Standing with its head up toward what it noticed. */
  | 'looks'
  /** Nose down where you were. */
  | 'sniffs'
  /** The long call as it gives you up. */
  | 'calls'
  | 'eats'
  | 'sleeps'
  /** Lying at a hatch, its eyes on it. */
  | 'guards'
  /** Let down where it was, as it leaves off; or, knowing his gun, where he has to pass. */
  | 'lies'
  /** R326: flat out beside his coaster's train, its eyes on that; or out of a gun's sight. */
  | 'runs'
  /** R423: a round in its tail or a foot, it has thrown itself round and screams at him. */
  | 'screams'

export interface Prowling {
  readonly does: Does
  readonly since: Tick
  /** Shy: 0 on its way, 1 out of sight it stops, 2 it goes to the edge of that, 3 it looks round it and draws back, 4 it lies there. Curious: 0 it stands and looks, 1 it goes there, 2 it noses and looks about, 3 it is done, or not sure yet: 4 it goes nearer, 5 noses again, and 3. */
  readonly stage?: number
  /** Standing: the tick it goes on. */
  readonly until?: Tick
  /** Walking: the points left of its way. */
  readonly way?: readonly Spot[]
  /** Searching: the places it has still to look behind, each the spot it stands at and the way it looks from there. Shy: the last place it stood at in the gun's sight; none left once it has looked back from there. */
  readonly spots?: readonly { readonly at: Spot; readonly toward: Vec2 }[]
  /** The place it stands to look at, while it looks behind something. */
  readonly toward?: Vec2
}

/** A sound you made this tick that an animal can hear, `metres` off at most (src/core/breach/animals/prowl.ts soundsOf). `fall`: you landed off an edge; `wheel` and `lid`: a hatch's; `kick`: a large animal you woke in its stall, at its boards. */
export interface MadeSound {
  readonly kind: 'step' | 'run' | 'fall' | 'shot' | 'bump' | 'gate' | 'arch' | 'horn' | 'kick'
  readonly at: Vec2
  readonly metres: number
}

/** What a pair does that is seen and heard, for sound (src/core/view/sounds.ts) and the tools. */
export type ProwlEvent = {
  readonly kind: 'prowl'
  readonly pack: PackId
  readonly actor: ActorId
  readonly at: Vec2
  /**
   * 'contact': the two keep in touch at a place of their round; 'huh': it noticed something; 'sniff'; 'letsGo': it was
   * nothing; 'searches': it sets out to look for you; 'casts': still looking, it goes on to the next place; 'bark': it is sure of you and comes; 'lost': its mate and it cast
   * about where they lost you; 'givesUp': the long call; 'calls': it calls the other to it; 'lies': it lets itself down.
   */
  readonly what: 'contact' | 'huh' | 'sniff' | 'letsGo' | 'searches' | 'casts' | 'bark' | 'lost' | 'givesUp' | 'calls' | 'lies'
  /** Of a 'huh': it had the smell of him, and draws it in first (far-5, 1814: crouched and still, "I did not know what gave me away"). */
  readonly nose?: true
  /** R372: late in the night, a 'huh' cut short, a 'bark' that is one and not two. */
  readonly short?: true
}
