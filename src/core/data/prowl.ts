/**
 * R231, R232, R233 (the coordinating session's, 2026-12-22, reversible; docs/design/round-11/prowl.md): how the map's night's
 * hunters prowl under `&night=one`. Every number is a [guess] set by play and by tools/play/one-night.ts. Not `as const`, so a
 * tool can turn one for a run. The night without the switch reads none of it.
 */
export const PROWLERS = {
  /** R418 (animals/lonely.ts): one alone calls as he comes within `heard`, or notices him, waits so long for the other, and then minds nothing. Nearer than `upon`, coming, it is as any other. */
  lone: { heard: 38, waits: 8.5, upon: 4 },
  /** R231: which pairs walk a round and which eat or sleep: of every `of`, counted along the night's ways, these eat and these sleep. */
  habits: { of: 7, eats: [3], sleeps: [5] },
  round: {
    /**
     * Where the pairs prowl: along the ways the night walks (from the checkpoint to each ringed place and between them) a pair
     * every so many metres, the first this far from the start, each by the pair that lives nearest, no farther than `postMetres`.
     */
    everyMetres: 115,
    firstMetres: 70,
    postMetres: 190,
    /**
     * R369: of the rounds that came with an area's houses, `least` are walked where there are animals for them, and up to `enough` while more than `leaves` pairs are left for
     * the rest of its ground; `outsideMetres`: how far off a stop inside a house a pair too big for it still stands to look in.
     */
    through: { least: 2, enough: 3, leaves: 2 },
    outsideMetres: 13,
    /** A round's places lie within this of its pair's post or home, each leg this long, in a straight line, and `most` places at most. */
    reachMetres: 46,
    legMetres: [14, 46],
    places: 4,
    /** No place nearer than this to another pair's, nor to the door and the checkpoint, nor to a station's door. */
    apartMetres: 18,
    doorMetres: 42,
    stationMetres: 13,
    /** How long it stands at a place, and its pace between them (you walk at 3 and crouch at 1.5). */
    standSeconds: [6, 9],
    pace: 1.7,
    /** The second walks this far behind the first. */
    gapMetres: 3.2,
    /** Standing, it turns to look this far to each side of the way it faces, a third of its stand each. */
    turnsDegrees: 60,
  },
  /**
   * R232: its eyes. How far off it can see you, in front of it, by what you do: standing or walking in the dark, crouched
   * and moving, crouched and still, in a lamp's light (each by `lit`), running (light or dark). Within `wideDegrees` of the way it faces it sees that far,
   * falling to `edgeShare` of it at `blindDegrees`, and nothing past that but what stands within `touchMetres`.
   */
  eyes: {
    standMetres: 21,
    crouchMetres: 9,
    stillMetres: 6,
    runMetres: 34,
    lit: 1.7,
    wideDegrees: 55,
    blindDegrees: 115,
    edgeShare: 0.35,
    touchMetres: 1.6,
    /** Its head down at its food it sees this share as far; asleep nothing. */
    eats: 0.35,
    /** How high its eyes stand, and how tall you are, standing and crouched: what stands between hides what is under its line. */
    height: { velociraptor: 1.35, dilophosaurus: 2.3 } as Readonly<Record<string, number>>,
    you: { stand: 1.7, crouch: 0.86 },
    /** Upright this far or more over its feet (a bank's crest, a deck), you are seen so much farther. */
    skyline: { over: 1.2, share: 1.4 },
    /** Half your width: three lines are drawn to you, and it sees the share of you they reach. */
    halfWidth: 0.24,
  },
  /**
   * How sure it gets, a second: `slow` at the edge of its sight, `quick` at its nose (by the square of how near for its
   * reach), for the whole of you in view; let go at `fades` a second while it does not see you. At `curious` it stops and
   * looks; at 1 it comes, and never sooner than `leastSeconds` after it lifted its head: that is yours to go down or go.
   */
  sure: { slow: 0.22, quick: 1.7, curious: 0.2, fades: 0.16, leastSeconds: 1.1 },
  /** R232: its ears: how far off each thing you do is heard, on paving and on grass; crouched your feet are silent. */
  ears: {
    step: { paving: 9, grass: 6 },
    run: { paving: 28, grass: 23 },
    bump: { walk: 10, sprint: 18 },
    gate: 24,
    /** You landing off an edge. */
    fall: 20,
    shot: 48,
    /** A large animal woken in a stall of a heart kicks its boards: heard as far as a shot, and it is you they come to find. */
    kick: 44,
    /** Heard within this share of its reach it knows where, and goes to look; farther off it lifts its head. */
    knowsShare: 0.55,
    /** Asleep, or eating, it hears this share as far. */
    sleeps: 0.55,
    eats: 0.8,
  },
  /** Curious: it stands and looks, comes as many metres toward it as this, looks again, and lets it go; wary for a while after. */
  curious: {
    looksSeconds: 1.8, comesMetres: 8, holdsMetres: { open: 2, houses: 5 }, pace: 1.6, looksAgainSeconds: 2.6, warySeconds: 25,
    /** Not sure yet of what it sees, it looks this long, comes this much nearer, noses and looks again (2026-12-23: it stood fourteen seconds before one crouched six metres off, still as a post). */
    harderSeconds: 1.4, nearerMetres: 2.2,
    /** One in its pen, he outside: it cannot come nearer, and noses at him so long; then it lets him go, and does not mind him for `warySeconds`. It sniffed every four seconds for as long as he was in its sight (far-7: "the same sniff at the same faintness, for minutes"). */
    beyondSeconds: 11,
    /** The other of the two looks to one side and the other meanwhile, this long each. */
    asideSeconds: 1.9,
  },
  /**
   * Searching: how it goes, how long it stands at each spot, how far round it looks behind things and then where it widens
   * to, how many spots each of the two takes, and the seconds it searches at most.
   */
  search: { pace: 3, sniffSeconds: 2.2, looksSeconds: 1.5, nearMetres: 13, widerMetres: [13, 20], spotsEach: 4, seconds: 26, againSeconds: 1.5, glimpseSeconds: 12, /** However many glimpses it has of him. */ mostSeconds: 45 },
  /**
   * Coming: how far off it can still see you as it hunts you, by what you do; the seconds out of its senses that lose you; and how far off your running
   * feet hold it (12 until 2026-12-22: one who ran through the night was hurt no more than one who sneaked, 3.4 times to 2.7; at 24, 4.2).
   */
  hunt: {
    standMetres: 30, crouchMetres: 13, lit: 1.4, losesSeconds: 2.5, barkSeconds: 1.6, runHeardMetres: 24,
    /**
     * 2026-12-23 (all three of one-1, one-2 and one-4: a raptor in reach "stood for a second and a half while I changed guns", "stayed in front of
     * mine and let me finish loading, a little like it was posing"): near you it is never still. While it may not strike (its bark, its mate's turn,
     * the rest after a bite) or is about to, it steps from side to side before you, `sidleMetres` each way, `sidleSeconds` a side, at `sidlePace`;
     * coiled, it creeps so at `coilPace`. What it can reach with its teeth it bites, open ground or not (`overMetres`).
     */
    sidleMetres: 1.5, sidleSeconds: 1.2, sidlePace: 2, coilPace: 0.75, keepsMetres: 2.4, overMetres: 2.6, neckMetres: 1,
    /**
     * 2026-12-24 (new-1, 160 to 164: the mate of one shot dead stood and stared behind the body while two rounds missed, "a bit too patient"): it stares for
     * `staresSeconds`, and until `wildSeconds` after it goes from side to side at `wildPace` as it growls and coils.
     */
    /**
     * 2026-12-24 (new-1 had two behind him at a hatch's wheel for 4.5 s, far-1 one for 5: "I felt it had been told to wait"; far-2, bitten there and turning on: "best moment
     * of the whole night so far"): at one whose hands are on a wheel or the crank its bark is so short, and its growl behind him counts as one he sees.
     * Not where that bite would be his death: then it warns him as ever.
     */
    busy: { barkSeconds: 0.7 },
    /**
     * 2026-12-24 (animals/atTheWire.ts; far-4 at a pen's gate): no way to you, it stands `standsSeconds` and, by which one it is, up to twice `moreSeconds` longer with its nose `offMetres` off what lies
     * between, no farther than `farMetres` from you, and goes at `pace` to another place at least `stepsMetres` on; the two of a pair `apart` noses from each other. Its places are looked for
     * `every` radians round you, `looks` to each side of where it is; you gone `hisMetres` from where you stood, it looks anew.
     */
    wire: { standsSeconds: 2.4, moreSeconds: 0.9, offMetres: 0.05, farMetres: 7, pace: 2.2, stepsMetres: 1.6, apart: 0.9, every: 0.2, looks: 5, hisMetres: 1.2, thereMetres: 0.2, /** Its breath through the wire, every so often. */ breathSeconds: 2.1 },
    wild: { staresSeconds: 0.5, wildSeconds: 5, wildPace: 3 },
    /** Its blood had, it is off at this pace for so long, and does not stand beside you or stroll away (one-2, 385 s). */
    offSeconds: 4, offPace: 5.5, offMetres: 18,
  },
  /**
   * 2026-12-24 (animals/gunshy.ts; new-2, 2073 to 2088, four killed at one fence: "none ran away or learnt from it"; far-2: "a little like targets"). One fell to his gun:
   * those who saw or heard it come no more by that way. All of it from where the shot was heard and where the dead lie.
   */
  gun: {
    /** Stands and stares so long first. Nearer than this, with open ground between, it is in its spring's reach and comes on: turning about there is the worse of the two. */
    staresSeconds: 0.45, pressMetres: 5, /** One that keeps out of his sight, or goes home from there, lets him be but where he is as near as this; and shows itself for no more on its way home. */ nearMetres: 5, /** Nearer than this whatever stands between. */ onHimMetres: 3.5,
    /** It lies this far off him, on a side at least so far round from where any fell, the second so far round from the first. */
    postMetres: [8, 10.5, 13, 16.5, 20], awayDegrees: 60, apartDegrees: 75, /** While he has one of them before him the other goes to lie so far round from there, and goes unseen outside his picture, so far to each side. */ besideDegrees: 65, pictureDegrees: 48, /** On foot no farther than this from him. */ walkMetres: 30,
    /** Fired from inside a pen that is shut, no farther than this from its keeper's gate: they lie about that, for by it he comes out. */
    gateMetres: 30,
    /** Each step in the gun's sight costs it so many metres of going round; the whole way there may show it for so long (more where he has the other before him), and be so long. */
    dearMetres: 3, shownMetres: 15, shownBesideMetres: 20, roundMetres: 55, /** In his sight and this near one that fell, it does not go at all but where it has to. */ byDeadMetres: 5, /** Nor nearer to him than this, or than it stood. */ offMetres: 8,
    /** With nothing near to be behind it goes so far off him, into the dark. */
    farMetres: 28,
    /** With so many dead there they do not go in to him at all: they wait. */
    deadEnough: 2,
    /** What it takes for in his sight, metres round where he fired; how many places of the net a way is looked for over. */
    sightMetres: 42, looksFor: 9000,
    /** In his sight it runs; out of it, it goes round at this, and is heard. */
    dashPace: 6.5, roundPace: 3.4,
    /** Out of sight it stops so long, comes back to the edge, looks round it so long and draws back; not when he is nearer than this. */
    stopsSeconds: 1, peeksSeconds: 0.8, peekPace: 1.7, peekMetres: 9,
    /** The two in place: one calls, the other answers after so long, and so long after that they come, at this pace. One that waits longer than this for the other lets it be. */
    answersSeconds: 0.9, comesSeconds: 1.7, comesPace: 5, patienceSeconds: 14,
    /** One alone, or with no way to him, lies and waits for him to leave so long, looking round its corner now and again; then the long call, and home. */
    waitsSeconds: 26, waitsMetres: 12.5, peeksEverySeconds: 6, peeks: 3, /** Looking round it, it sees him look so far past it: then it comes, with its bark and its growl as ever. */ backDegrees: 80,
    /** Home again after that gun, it minds him no more for so long, but for one who comes this near. */
    letsBeSeconds: 25,
    /** So long after it still minds that gun: what it sees or hears within so far of there sends it round again, and not in. */
    mindsSeconds: 120, mindsMetres: 9,
    /** On him this near as it lies or goes round, it is on him. */
    springsMetres: 8,
    /** It hears or sees him this far from where it took him to be: it thinks again, no oftener than this; and gives it all up after so long. */
    movedMetres: 5, againSeconds: 3, mostSeconds: 75,
    /** One that looks for him and comes on a dead one, this near, knows as much. */
    bodyMetres: 14, bodyNearMetres: 24,
  },
  /**
   * R372, 2026-12-25 (animals/learned.ts; the owner: "too goofy and not horror enough", "the enemies should be intelligent"; far-5: "from about 26:00 I was more a hunter than
   * a hunted man", 25 dead by 31 rounds, for each walked up to him): once so many of theirs lie by his gun tonight, whatever the area, all of them know what the bang and the
   * light mean. Who hides teaches them nothing, and who goes back to it is forgotten: three within a few minutes, and each counts for half as much after so many more. (Three in the
   * whole night, as first thought, had them know one who hid and shot nine in an hour, each of them in his own defence: he was bitten as often as one who shot at everything.)
   */
  learns: {
    /**
     * R375, far-6 (animals/ducks.ts): once so much of theirs has fallen to his gun lately (0.9 at first: who hides shoots some nine an hour in his own defence, and began again in 6 nights of 24 for 3), of two that come at him the one that waits its turn goes behind the nearest thing within `metres` that hides it, no
     * nearer and no farther from him than `off`, stays there so long, and does so again no sooner than `again`. As he fires, no farther off than `rushMetres` it comes in, for so long as good as the first.
     */
    ducks: { after: 1.8, metres: [2.5, 4.5, 7, 9.5], off: [6, 20], stays: 1.8, again: 5, pace: 6.5, rushMetres: 16, rushSeconds: 3, everyTicks: 8 },
    after: 2.6, halves: 7,
    /** So sure of him (`sure`) they go about him; the others come at 1. */
    sure: 0.55,
    /** Sure of him no farther off than this, and nothing between, it comes on as ever: turning about there is the worse of the two. */
    inMetres: 6.5,
    /** He looks so far past one that lies there: it is his side, or his back. */
    backDegrees: 70,
    /** Lying for him it is on him as he comes so near; and from so far off when he shows it his back, has his gun open or his hands full, or runs. It knows of him what it saw or heard so lately. */
    springsMetres: 5.5, /** From where it lay, on its feet so soon. */ springs: { barkSeconds: 0.2 }, opensMetres: 13, freshSeconds: 1.5,
    /** Behind what he has to pass: so far along his way, so far off it, out of his sight till he is as near as `hidden`; on foot at this pace, and only where it is there before him. It lies there so long with nothing of him, and then they look for him. */
    /** It has him yet, on its way round what it lay behind, by his steps and for so long without them. */ losesSeconds: 5,
    lair: { metres: [9, 27], offMetres: [1.7, 2.7, 4], hidden: 5, pace: 5.4, his: 3, apart: 4, waitsSeconds: 14, /** From there on it is not on his way any more. */ leftMetres: 28 },
    /** Standing, he is come at from the side: the other of the two lets itself be seen, no nearer and no farther than this, every so often for so long, until his back is turned to the one that lies there, or so long. */
    shows: { metres: [10, 21], everySeconds: 2.2, seconds: 1.4, patienceSeconds: 10, callsSeconds: 0.5, stillSeconds: 2, stillMetres: 2.5 },
    /** His shot tells them where he is from so far off (`ears.shot` those that do not know it). */
    shotMetres: 75,
    /** What has fled from his gun is back after so long, where he is no farther off than this, and comes looking for him from this near; without a way to him it tries again after `againSeconds`. */
    back: { seconds: [18, 45], fromMetres: 190, shortMetres: 13, againSeconds: 15 },
  },
  /**
   * R372: from the third area of the night on they waste no breath: the "huh" is shorter, and one bark in so many is the only one. (the owner, 2026-12-21: "know the gameplay rule before
   * breaking the gameplay rule": by then he has heard both a good many times.)
   */
  late: { fromArea: 3, once: 2 },
  /**
   * 2026-12-24 (animals/ends.ts; far-1, twenty minutes in and unhurt: "the same 'huh, sniff, snort, gone' three times. By the third I was no longer afraid"): how one leaves
   * off that has lost him, by the place and the night's own chance, never as the last did that he could hear or see.
   */
  ends: {
    /** How much each is taken before the others, where the place allows it. */
    weights: { rounds: 1.2, returns: 1.2, calls: 1.1, lies: 1, trails: 1.2, gone: 1 },
    /** Heard or seen this far off, it counts as the last he had (a call, as far as it carries). */
    toldMetres: 40,
    /** 'rounds': so far from where it had him, and no farther on foot; at least so far round from where it stands, keeping this wide; and it stands there so long. */
    outMetres: [10, 13, 16], outWalkMetres: 24, roundDegrees: 95, wideMetres: 8, standSeconds: 15,
    /** 'returns': it walks this far off, stands there so long without a sound, and comes back to so near, at least so far round. */
    offMetres: 25, stillSeconds: 7, backMetres: 6, backDegrees: 75,
    /** 'calls': the other answers after so long, and stands so near it; one alone calls over a calm pair no farther off than this, and waits so long. */
    answersSeconds: 0.9, besideMetres: 2.6, behindMetres: 0.9, overMetres: 70, waitsSeconds: 20,
    /** 'lies': so long, from and to; its breath is heard this often, this near. */
    liesSeconds: [20, 30], breathSeconds: 5.5, breathMetres: 11,
    /** 'trails': along so much of his way, its nose down for so long every so many metres; his way is kept so many points of a metre long, and is lost in water, below and off the ground. */
    trailMetres: 16, /** R372: where he bleeds they have more of it, over any ground, and choose that so much sooner; and one that comes so near a drop of the last so many metres of his way finds it. */ blood: { metres: 34, weight: 9, smells: 7, fresh: 60 }, noseMetres: 4.5, noseSeconds: 1.3, trailPoints: 48,
    /**
     * 2026-12-26 (playtest far-7: "the same sniff behind me at the same faintness, for minutes. Dread at first, then habit"): with its stops it goes as fast as one who creeps. So where it has not come nearer by
     * `gainsMetres` from one stop to the next, it runs up his way to `comesMetres` from him, and is heard to; where his way is broken (paving, water, a drop) it gives him up there.
     */
    gainsMetres: 3, comesMetres: 9, /** It runs after him no more often than that in one following. */ runs: 9,
    /** Come to where a leg sends it, the one that leads waits no longer for the other; with its nose on his way, not at all. */
    otherSeconds: 2.5,
    /** Whatever holds it on its way, a leg is over after so long. */
    legSeconds: 24,
  },
  /** Giving up: the long call's seconds. */
  givesUp: { callSeconds: 1.8 },
  /**
   * R215 under the prowl (QUIET_SENDS says how far off): the pace a pair comes by at, how long it stands there, and how far it may live from you.
   * After `afterSeconds` with none within `nearMetres`, and to where your walk of the last `overSeconds` will have taken you by then, `aheadMetres` on
   * at most: sent to where you stood (until 2026-12-22, after 100 s) it never met one who kept walking, and a park's width was four minutes of rain.
   */
  visits: { pace: 2.4, standSeconds: 9, fromMetres: 240, afterSeconds: 30, nearMetres: 34, overSeconds: 8, aheadMetres: 90, soonSeconds: 20 },
  /** What stops its body as it walks, metres round its middle; how many places of the net it looks at for a way before it takes the nearest it has found; how near its pen's wall it comes. */
  bodyMetres: 0.4,
  looksFor: 24000,
  penInset: 2.5,
  /** R256: about one place for longer than `seconds` (within `metres` of where you were), the nearest calm pair comes casting to `shortMetres` off you; then not again for `againSeconds`. */
  linger: { metres: 9, seconds: 75, shortMetres: 6, againSeconds: 60 },
  /** It turns its body at this many degrees a second, quicker when something has caught its eye. */
  turn: { easy: 110, quick: 260 },
  /** A bark brings the nearest other pair within this to look, curious. */
  barkHeardMetres: 34,
  /** Its feet are heard this far off on its round, and as it searches or comes (a raptor's own carry 12, FOOTFALLS). */
  stepsHeardMetres: { walks: 26, goes: 34 },
  /** Its quiet clicks as the two keep in touch, and its other voices, are told of this far off. */
  contactHeardMetres: 45,
  voiceHeardMetres: 110,
  /** Your eyes' height crouched (just under the top of you: what you cannot see over, it cannot see you over), and how quick you go down and get up (shares of the way a second). */
  stoop: { eyeHeight: 0.8, perSecond: 5 },
}

/**
 * R232: how each thing a prowling pair does is drawn: the clip, and the seconds after which a standing one begins its clip
 * again (its head comes up once in `listen`). How far off its body still reads is NIGHT_BODY's and FAR_SHAPES' (look.ts).
 */
export const PROWL_LOOK = {
  /** The owner, 2026-12-22: "too goofy and not horror enough": what has noticed something goes low and still, its eyes on the place; it does not stand up like a meerkat. */
  clips: { walks: 'walk', goes: 'walk', listens: 'listen', looks: 'guardHatch', sniffs: 'sniff', calls: 'mourn', eats: 'eat', sleeps: 'sleep', guards: 'guardHatch', lies: 'guardHatch', runs: 'run', screams: 'warn' } as const,
  /** Listening on its round its head comes up this far into `listen` (0.37 s of it is all the way up) and stays. */
  listensToSeconds: 0.17,
  /** The long call is `mourn` from here on: its head comes up, and the cry holds (art/second-fight: the cry at frame 25 of 64). */
  callFromSeconds: 0.55,
  /** From one of these to the next its body eases in so long. */
  easesSeconds: 0.4,
  /** Its feet: a step every so many metres, on its round and going to look, and as it runs at you. */
  stepMetres: { walks: 0.85, goes: 1.1, runs: 1.6 },
  /** Asleep it is heard breathing this often, this far off. */
  asleep: { everySeconds: 4.2, metres: 24 },
}

/** R232: a prowling pair's voices (src/game/sound/prowlVoices.ts), and how loud each cue is asked for (`volume`; the engine's law halves it with each doubling past 10 m). */
export const PROWL_VOICES = {
  contact: { level: 0.9, hz: 1900, gapSeconds: 0.11, purrHz: 128 },
  huh: { level: 1.5, fromHz: 290, toHz: 520, seconds: 0.24, /** From the third area on. */ short: 0.11 },
  sniff: { level: 1.6, count: 4, seconds: 0.1, everySeconds: 0.19 },
  snort: { level: 1.5, seconds: 0.42 },
  seek: { level: 1.4, clicks: 9, hz: 1500, gapSeconds: [0.05, 0.17], throatHz: 86 },
  bark: { level: 1.9, hz: 640, seconds: 0.15, gapSeconds: 0.23 },
  longCall: { level: 1.7, fromHz: 330, toHz: 165, seconds: 1.75 },
  asleep: { level: 1.6, inSeconds: 1.1, outSeconds: 1.6 },
  /** The two short calls that bring the other. */
  summons: { level: 1.6, fromHz: 360, toHz: 610, seconds: 0.2, gapSeconds: 0.34 },
  /** A body let down on the ground, and the breath out after it. */
  lies: { level: 1.5, thudHz: 74, seconds: 0.5, breathSeconds: 1.3 },
  /** From a keepers' room, a voice up in the pens is this share as loud, before what the earth takes of it (WALLED: 9 dB and all that is bright). */
  throughEarth: 0.85,
  volume: { contact: 0.55, huh: 1, sniff: 0.9, letsGo: 0.8, searches: 1, casts: 0.75, lost: 1, bark: 1, givesUp: 1, calls: 1, lies: 0.8, breath: 0.45, asleep: 0.8, step: { walks: 0.8, goes: 1, runs: 1 } },
} as const

/**
 * R431 (animals/again.ts, journey/cameAlong.ts): where he owns fewer hunters than the night has places for, those he has are met again. Undo: `HIS_HUNTERS.again` false (data/journey.ts).
 */
export const AGAIN = {
  /** Every so many ticks it is asked whether one is about him: so near that he could hear it, or so near that he could see it, with nothing between. `below`: from under the ground. */
  looks: 15, hears: 46, sees: 110, below: 20,
  /** Out of that for so many seconds it is left behind. */
  behind: 20,
  /**
   * A place ahead: no nearer to him than this, best so far, and each metre farther counts so much; and it goes only where that lies so much better than where it is, in metres out of his way. On a road he is
   * bound for so far along it.
   */
  ahead: { least: 55, best: 85, farther: 0.5, gain: 45, road: 180 },
  /** Once he has hurt one they do not stand in his way any more: no nearer than this, best so far; from there each comes after him by itself (quiet.ts), and is behind him as soon as its nose has him. */
  shuns: { least: 90, best: 120 },
  /** By a road he is on it within so many metres. */
  offRoad: 40,
  /** Its way keeps so far off him: a metre of it nearer counts for so many more. So many of the best pairs and places are tried by turns, one every `sets` seconds, over so many places of the net, no farther than `hop` at a time. */
  wide: 34, dear: 30, tries: 4, sets: 2, looksFor: 14000, hop: 230,
  /** That is done in so many ticks: in one it was 27 ms of a picture (2026-12-27, tools/look/again-frames.ts). */
  spread: 14,
  /** There it stands so many seconds before it takes up the round. */
  stands: 2,
  /** One that has lost him is wary for so long. */
  waryMinutes: 12,
  /**
   * One that has had him before it, and he got away, has learnt: it notices him from so many times as far, by eye and by ear; looks for him so many times as long, behind so many things more, and first behind the one he hid by
   * the last time, where that is within `near` of there; and his lamp shows him to it from every side. How it warns before it strikes is as it was.
   */
  learnt: { farther: 1.33, longer: 1.5, things: 2, near: 24 },
  /**
   * One alone that is sure of him keeps behind him, so far off, a step at a time to one of these sides of his back and to the other (radians), calling at every so many; so many steps at the most. As he turns to it, by more
   * than `turns` degrees, it goes round again, at `flits` where he has it in his picture (`picture` degrees to each side). It comes as he has his hands full, runs, or is as near as `upon`; and after so many steps in
   * which he has not looked round, more of them where he creeps. Its nose has him from `nose` metres, and one who lies still and low from `still`; without him for `loses` seconds, it looks for him. So much of being sure of him sends it round him, no
   * farther off than `from`; and coming, he turned to it before it was as near as `breaks` and had growled, it is off round him again: walking up to him before his eyes it was shot, 13 times in 14 (whose.ts `hunts`, 2026-12-27).
   */
  rings: { on: true as boolean, metres: [7.5, 10.5], sides: [0.35, 1.05], calls: 2, most: 18, upon: 4.2, patient: { upright: 3, low: 9 }, turns: 50, picture: 55, flits: 8.5, nose: 24, still: 7, loses: 5, sure: 0.4, from: 32, breaks: 5 },
  /** Two of a kind that have lost each its other, he having left both behind, find each other: from no farther than this; within `together` they are two. */
  twos: { on: true as boolean, from: 230, together: 14, /** It goes about him no longer than so many seconds, and sets off as soon as he does not see it; he may hear it go. */ leaves: 5 },
  /** With fewer than four of his on their feet on a ground with open places, one that was only hurt is up again after so much of its time. */
  fewUp: 0.5,
  /** And one that falls to his gun there counts for so many: of five, one is a fifth (PROWLERS.learns.after). */
  fewTeach: 4,
  /**
   * Where he owns too few for a ground, and has hurt one of them, one that has bitten him lets him be for so much of its time (YOU_HURT.packLetsBeSeconds): elsewhere the next is on him by then. Whoever has hurt none
   * has all of it: the same one had him twice on one ground, and that was most of what a hider's night began again for (2026-12-28).
   */
  letsBe: 0.5,
  /** From the second time he falls on one ground on, the pair that had him lets him be for so long as he begins again. */
  fillSeconds: 180,
  /** From the last ground on to this one: a way is so much longer than the straight line, and none comes within so many metres of him. */
  winds: 1.25, comes: 60,
}

/**
 * 266 (animals/knowsHim.ts): what a pair does that finds him, has had him by it `times` before (within `byMetres` with nothing of him on its mind, and off again past `offMetres`; or after him and given him
 * up), and has never heard his gun: it walks up to `comesMetres` from him, again where he has gone on, `tries` times at the most, its other `besideMetres` off; looks at him, has its nose at him; and goes.
 * On its round after that it goes by him where he is in its way, `asideMetres` off, put aside no quicker than `backsMetres` a tick. Undo: `on` false.
 */
/**
 * R401 (playtest far-9, who has worked with dogs for eleven years and does not shoot at animals: "I pointed the rifle straight up and FIRED ONE SHOT AT THE SKY. BOTH RAN"): a bang that hits nobody drives off a pair that is
 * about him, or after him, and hears it no farther off than `metres`: at the first it runs some way, at the next within `tires` seconds only out of his way, and after that none of them minds it: they have
 * all heard it, and nobody was the worse for it (HandsState.bangs). Every second time it is back
 * to see what that was. It is as loud as ever, and calls whoever hunts within its hearing. (Measured with tools/play/hidden.ts `skies`, who fires up at every growl: with a longer run and no coming back that made a night
 * safe, 1.8 bites against 4.9 of one who never fires; with each pair counting its own bangs, 2.3.) What is meant for one it knows: a shot that goes by within `misses.by` of one no farther off than `misses.metres` is as if it had hurt it.
 */
export const BANG = { metres: 24, runs: [[28, 22, 18, 14], [9, 7]] as readonly (readonly number[])[], tires: 420, /** It minds nothing else for so long at most, seconds. */ holds: 9, misses: { metres: 16, by: 1.4 } } as const

/**
 * R423 (animals/grazed.ts; playtests far-10 and far-11, in one night each: "Shot past the tail killed it", "only its tail there, yet it died. Not sure I believe it"): what one does with a round in its tail or in a
 * foot below the knee. Undo: `on` false, and it falls as from any other.
 */
export const GRAZE = {
  on: true as boolean,
  /** It throws itself round at him, so long in all, so many degrees a second; and where he is no farther off than `from`, after `at` seconds it comes at him, to so near, as quick as that. It does not bite. */
  turns: { seconds: 0.9, degrees: 560, at: 0.16, from: 8, metres: 2.3, pace: 6.5 },
  /** Then it is off, as far as there is a way, at this share of its kind's pace, */
  runs: { metres: [46, 36, 26, 16], share: 0.7 },
  /** drags itself on from there, */
  limps: { metres: [16, 11, 6], pace: 0.95 },
  /** and lies. With him so near and nothing between, or a shot of his so near, it gets up after so long, and is off again, so far. */
  lies: { minds: 8.5, shot: 26, after: 1.4, metres: [24, 16, 9] },
  /** One of its pair again after so long, where he is no nearer than that. */
  back: { seconds: [240, 330], metres: 32 },
  /** From then on it does not come first where its other can, keeps so much farther off meanwhile, and alone takes so much longer to be sure of him; and then it goes about him out of his sight, as after a death. */
  keeps: 5, sure: 0.6,
  /**
   * A drop of it lies every so many metres of its way, farther apart after the first so many; for so long, seconds; so many are kept. They are so many times as `large` as his own, the first and the later: of his own
   * size, by the lamp, there was one dot to see at his feet and no track (seen on the page, 2026-12-27).
   */
  drops: { every: [0.9, 1.9], first: 20, seconds: 100, most: 70, large: [2.4, 1.7] },
} as const

export const KNOWS_HIM = { on: true as boolean, asideMetres: 1.6, backsMetres: 0.09, byMetres: 14, offMetres: 24, times: 2, comesMetres: 2.7, besideMetres: 5, tries: 3, looksSeconds: 3.2, sniffsSeconds: 2.2 } as const

/**
 * R386 (animals/temper.ts): what a pair does once it has had its blood, and what is left of one once one of it has fallen, by shares; each pair has one way and keeps it. `circle`: so far round where he is, by
 * his blood or where it last had him, so far on at each leg, so many legs; `waits`: it stands so long where he comes out, past the seconds in which it lets him be; `stays`: it runs so far first,
 * listens so long, stands so near the one that fell, and stays by it so long.
 */
export const TEMPERS = {
  bite: { leaves: 0.3, returns: 0.2, waits: 0.2, circles: 0.3 },
  fall: { shy: 0.5, stays: 0.3, runs: 0.2 },
  circle: { metres: 14, step: 1.15, legs: 5, knowsMetres: 34 },
  /** Done with it before the seconds are over in which it lets him be (YOU_HURT.packLetsBeSeconds). */
  waits: { seconds: 18 },
  stays: { offMetres: 16, listensSeconds: 4, bySeconds: 16, besideMetres: 1.5 },
  /** What runs for good runs so far, and calls once from there. */
  runs: { metres: [46, 34, 24] },
} as const
