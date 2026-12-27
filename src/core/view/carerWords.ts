/**
 * What the six keepers say (R410): each in one voice of his own, whatever he says and wherever. By day they are keepers and nothing else: no line of theirs points
 * anywhere, and none is a hint, a praise or a reproach for what was chosen. What one says of an animal is true of that one in this zoo. In the order of ROSTER (data/risk.ts).
 *
 * Okafor cooked at sea for thirty years: slow, dry, content. Reyes talks, mostly to them. Dana was with horses: calm, and on the animal's side. Marsh is on time.
 * Abara waits until they come. Lindqvist is honest about being a little afraid.
 */
import { ROSTER } from '../data/risk.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { hourAt } from '../running/clock.ts'
import type { FbPark, FbPen } from '../frontback/park.ts'
import type { Run } from '../running/state.ts'
import { clockText } from './runWords.ts'

/** What there is to say of an animal, the first that is so: what stands by its rail, what it has done, what was done for it; and where nothing has happened yet, that. */
export type About = 'out' | 'held' | 'lamps' | 'statue' | 'none'
interface Told { readonly a: string; /** The hour it tried its fence, or the day it was out. */ readonly when: string; readonly hunts: boolean }
interface Voice {
  /** Half a line of himself; `one`: a hunter there is in this zoo. */
  readonly self: (one: string | null) => string
  /** Given an animal. */
  readonly takes: (a: string, hunts: boolean) => string
  readonly of: Readonly<Record<About, (x: Told) => string>>
}
const SIX: readonly Voice[] = [
  {
    self: () => 'Thirty years a ship’s cook. I know what hungry looks like.',
    takes: (a) => `${a}. Good. I shall find out what it likes.`,
    of: {
      none: () => 'Nothing to tell. That is the best I can say of anybody.',
      held: ({ a }) => `${a} went for the fence, and the fence held. Then it ate. I like that in an animal.`,
      out: ({ a }) => `${a} has been out. I count it twice a day now.`,
      lamps: ({ a }) => `That night with the lamps was for ${a}. I polished the bucket.`,
      statue: ({ a }) => `There is a statue of ${a} now. A good likeness. It never asks for seconds.`,
    },
  },
  {
    self: () => 'I talk to them all day. One day one of them is going to answer.',
    takes: (a) => `${a}! I was hoping for ${a}. Do not tell the others.`,
    of: {
      none: ({ a }) => `We had a long talk this morning, ${a} and I. I did the talking.`,
      held: ({ a }) => `${a} tried the fence. I have told it what that fence costs a day. It does not care.`,
      out: ({ a }) => `${a} got out, and everybody ran. I say good morning to it very politely now.`,
      lamps: ({ a }) => `They lit up the whole place for ${a}. Nobody has ever lit up anything for me.`,
      statue: ({ a }) => `People ask me which is the real ${a}. The one that smells, I say.`,
    },
  },
  {
    self: () => 'I was with horses before. These look you in the eye as well.',
    takes: (a) => `Then ${a} is mine. Nobody throws it chips.`,
    of: {
      none: ({ a }) => `${a} and I are getting used to each other. You cannot hurry that.`,
      held: ({ a }) => `${a} touched the wire. I stayed with it until it breathed slowly again.`,
      out: ({ a }) => `When ${a} was out, everybody was frightened. ${a} was frightened too. People forget that.`,
      lamps: ({ a }) => `All those people after dark, and ${a} kept its head. I was proud.`,
      statue: ({ a }) => `They have made a statue of ${a}. They got the neck right.`,
    },
  },
  {
    self: () => 'I like things to be on time. Animals are. It is people who are late.',
    takes: (a) => `${a}. Breakfast at eight, then.`,
    of: {
      none: ({ a }) => `${a}: eight o’clock and two o’clock. No complaints from either of us.`,
      held: ({ a, when }) => `${a} went for the fence at ${when}. I have written it down.`,
      out: ({ a, when }) => `${a} was out. ${when}. I was against it.`,
      lamps: ({ a }) => `The evening with the lamps was ${a}’s. I allowed it, once.`,
      statue: ({ a }) => `${a} has a statue. I have not.`,
    },
  },
  {
    self: () => 'I sit down by the fence, and I wait. They come when they like.',
    takes: (a) => `I shall go and say good morning to ${a}.`,
    of: {
      none: ({ a }) => `${a} knows my step by now. It looks up before I am there.`,
      held: ({ a }) => `${a} only wanted to see the other side. So would I.`,
      out: ({ a }) => `${a} has seen the other side now. Sometimes it looks at the gate, and then at me.`,
      lamps: ({ a }) => `I stood at the back that night and watched people look at ${a} by lamplight.`,
      statue: ({ a }) => `I pass the statue of ${a}, and then I pass ${a}. I greet them both.`,
    },
  },
  {
    // The coordinating session's own line, 2026-12-27 (keepers-brief.md), kept as given.
    self: (one) => (one ? `I am not afraid of ${one}. I am a little afraid of ${one}.` : 'I wanted to be a vet. I faint when I see a needle.'),
    takes: (a, hunts) => (hunts ? `${a}. Of course. It would be ${a}.` : `${a}. Oh, good. I like ${a}.`),
    of: {
      none: ({ a, hunts }) => (hunts ? `${a} and I have an agreement. I put it down, I go away, it eats.` : `${a} let me stand quite near today. I did not breathe.`),
      held: ({ a }) => `I was holding the bucket when ${a} went for the fence. I am still holding the bucket.`,
      out: ({ a }) => `I was the first to see that ${a} was out. I was also the first to say so, loudly.`,
      lamps: ({ a }) => `I did the lamps that evening. Everybody looked at ${a}, and ${a} looked at me.`,
      statue: ({ a }) => `I dust the statue of ${a}. It is easier than ${a}.`,
    },
  },
]

/**
 * What a keeper says of one of his that goes for its fence where nothing is wrong with it (R387), on THREAT's card and on its own: before it has tried, and for a day after.
 * That it is well comes first, whoever says it. Two each, one for every other animal of his: day-7 had "the keeper with one sentence for all of them" (D304, 2026-12-27).
 * Abara's first two are the coordinating session's own (R387), and are kept as given.
 */
const WELLS: readonly { readonly wants: readonly [string, string]; readonly wanted: readonly [string, string] }[] = [
  {
    wants: ['It has eaten. Now it wants to know what the neighbours are having.', 'The bucket was empty. It is not food it is looking for out here.'],
    wanted: ['It has had its look round. It has not missed a meal.', 'I filled the bucket as on any other day, and it came.'],
  },
  {
    wants: ['I tell it what goes on out here. That may have been a mistake.', 'I said there was nothing out here worth seeing. It did not believe me.'],
    wanted: ['I asked what it wanted out here. It is thinking about it.', 'I told it everything it had missed out here. It yawned.'],
  },
  {
    wants: ['It has seen all there is to see in there. That is all it is.', 'Horses do this too. The best grass is always over the fence.'],
    wanted: ['It only wanted a look. Let it be for today.', 'I stayed with it a while. There was nothing to put right.'],
  },
  {
    wants: ['It is on time for every meal, and in between it looks at the fence.', 'It wants to go out. I have told it what the hours are.'],
    wanted: ['It has seen what there is to see. Breakfast is at eight all the same.', 'None of this was in the plan for today.'],
  },
  {
    wants: ['It wants to see the other side.', 'It watches where people go when they have seen it. I wonder about that too.'],
    wanted: ['It only wanted to see the other side.', 'We sat by the fence for a while afterwards. Neither of us said anything.'],
  },
  {
    wants: ['It looks past me now. I am not sure that is better.', 'It has walked all the way round the fence, on its side. I stayed on mine.'],
    wanted: ['So am I, thank you. Nobody asked.', 'I have looked, from here.'],
  },
]
/** Before they have names it is one or another of them who says it, and of each animal another, in this order: Abara's first. */
const NOBODY = [4, 0, 1, 2, 3, 5] as const
/** `who`: whoever looks after it, or undefined while nobody does; `nth`: which of his it is, or which of the zoo's. */
export function wellSays(who: number | undefined, nth: number, name: string, how: 'wants' | 'wanted'): string {
  const k = who ?? NOBODY[nth % 6]!, second = (who === undefined ? Math.floor(nth / 6) : nth) % 2
  return `${ROSTER[who ?? -1] ?? 'A keeper'}: “${name} is well. ${WELLS[k]![how][second]}”`
}

/** How an animal is his no more: fetched, for whoever bought it or was given it; sold with no van that anybody saw; dead in an escape; or got away from one. */
export type Parted = 'fetched' | 'sold' | 'dead' | 'off'
interface Part { readonly a: string; /** The hour. */ readonly when: string; readonly hunts: boolean }
type Says = (x: Part) => string
/**
 * And what he says that day, once, by its gate: in the order of ROSTER, one each. The van has just shut on it as the first is said (game/builder/fetched.ts), and he led
 * it there; `sold` is for three who speak of the van, where there was none. Nothing in the other two is a reproach.
 */
const PARTS: readonly (Readonly<Record<Exclude<Parted, 'sold'>, Says>> & { readonly sold?: Says })[] = [
  {
    fetched: ({ a }) => `I have put a bucket in with ${a}. Nobody should travel hungry.`,
    dead: ({ a }) => `I had ${a}’s bucket filled already.`,
    off: ({ a }) => `I leave a bucket out for ${a}. One never knows.`,
  },
  {
    fetched: ({ a }) => `I told ${a} all about it. It did not say a word. It never does.`,
    dead: ({ a }) => `I went to talk to ${a}, out of habit. I stood there a good while.`,
    off: ({ a }) => `If ${a} can hear me, it knows where the food is.`,
  },
  {
    fetched: ({ a }) => `${a} walked behind me to the ramp, and went up by itself.`,
    sold: ({ a }) => `${a} did not look back. That is how it should be.`,
    dead: ({ a }) => `${a} was only frightened. I should like somebody to know that.`,
    off: ({ a }) => `${a} will be frightened out there. After that it will be curious.`,
  },
  {
    fetched: ({ a, when }) => `${a} left at ${when}. The van was on time. I was not ready.`,
    sold: ({ a, when }) => `${a} left at ${when}. I was not ready.`,
    dead: ({ a, when }) => `${a}. ${when}. I have written nothing else.`,
    off: ({ a }) => `${a} is late. I have never had to say that of an animal.`,
  },
  {
    fetched: ({ a }) => `${a} looked round once, at the ramp. I waved. You do that.`,
    sold: ({ a }) => `I waved to ${a}. You do that.`,
    dead: ({ a }) => `I sat down by ${a}’s fence all the same.`,
    off: ({ a }) => `${a} is seeing the other side. I hope it is a good one.`,
  },
  {
    fetched: ({ a, hunts }) => (hunts ? `${a} is gone, and I still have ten fingers. I counted them twice.` : `I said goodbye to ${a} from quite near. I think we both noticed.`),
    dead: ({ a }) => `I was never afraid of ${a}. I only said so.`,
    off: ({ a }) => `I looked for ${a} as far as I dared to. Tomorrow I shall dare a little farther.`,
  },
]

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const hunts = (p: Pick<FbPen, 'species'>): boolean => FB_SPECIES[p.species].tags.includes('hunter')

export const CARERS = {
  /** The assistant, that morning, in place of "Nobody wants anything today": a click goes to them. */
  there: (yard: boolean): string => `The keepers are at ${yard ? 'their yard' : 'the lab'}, all six of them. They would like a word.`,
  /** One of them, over their heads. */
  asks: (animals: number): string => `There are six of us and ${COUNT[animals] ?? animals} of them. Who goes to whom?`,
  /** As the last one has somebody. */
  done: 'That is everybody. We are late already.',
  /** On an animal's card. */
  by: 'Looked after by',
  /** The same for one that has nobody yet. */
  nobody: 'Who looks after it?',
} as const
export const carerSelf = (who: number, park: Pick<FbPark, 'pens'>): string => SIX[who]!.self(park.pens.find(hunts)?.name ?? null)
export const carerTakes = (who: number, pen: Pick<FbPen, 'name' | 'species'>): string => SIX[who]!.takes(pen.name, hunts(pen))
/** `tick`: when it was, on the clock of the run. */
export const carerParts = (who: number, pen: Pick<FbPen, 'name' | 'species'>, how: Parted, tick: number): string => (PARTS[who]![how] ?? PARTS[who]!.fetched)({ a: pen.name, when: clockText(hourAt(tick)), hunts: hunts(pen) })

/** Of one that runs loose on a range (R425), two each, in the order of ROSTER. It is where he goes to see it that has changed, and nothing else has. */
const LOOSE: readonly (readonly [(a: string) => string, (a: string) => string])[] = [
  [(a) => `${a} finds its own breakfast out there. I bring one all the same.`, (a) => `I bang the bucket, and ${a} comes from the far end. That is what I call an appetite.`],
  [(a) => `It is a big field, so I shout. ${a} hears every word.`, (a) => `I walked all the way across to tell ${a} something. Then I had forgotten what.`],
  [(a) => `${a} ran the whole length of it this morning, for nothing at all. That is how you know.`, (a) => `Put a horse out on grass and it tells you what it thought of the stable. So does ${a}.`],
  [(a) => `${a} comes at eight and at two. Out there, without a clock. I was impressed.`, (a) => `I used to know where ${a} was at any hour. Now I know where it is at eight.`],
  [(a) => `I sit by the gate, and after a while ${a} is there. It takes longer now. I do not mind.`, (a) => `${a} looks up when I come, and then it goes on with its day. I like that.`],
  [(a) => `There is no fence between ${a} and me now. One of us has got used to it.`, (a) => `${a} runs up to me, and it stops in time. So far it has always stopped in time.`],
]
/** What its keeper says of one that runs loose; null while nobody looks after it. */
export function looseSays(who: { readonly id: number; readonly name: string; readonly carer?: number }): { readonly name: string; readonly text: string } | null {
  const name = ROSTER[who.carer ?? -1], voice = LOOSE[who.carer ?? -1]
  return name && voice ? { name, text: voice[who.id % 2 as 0 | 1](who.name) } : null
}

/** The two of them as what is always so of one that runs loose, the one looseSays has first: he has the other for the next of his (view/keeperTalk.ts). */
export type Loosely = 'loose' | 'looser'
export const looselyOf = (id: number): readonly { readonly what: Loosely; readonly when: '' }[] => (id % 2 ? [{ what: 'looser', when: '' }, { what: 'loose', when: '' }] : [{ what: 'loose', when: '' }, { what: 'looser', when: '' }])

/** All that is true of an animal, the newest first; where nothing is, `none`. */
export function aboutOf(run: Pick<Run, 'park' | 'holds' | 'evenings'>, pen: FbPen): readonly { readonly what: About; readonly when: string }[] {
  const out = pen.had?.findLast((h) => h.what === 'out'), held = run.holds?.findLast((h) => h.pen === pen.id), lamps = run.evenings?.some((e) => e.pen === pen.id && e.guests !== null)
  const all: { what: About; when: string }[] = [
    ...(out ? [{ what: 'out' as const, when: out.when }] : []), ...(held ? [{ what: 'held' as const, when: clockText(hourAt(held.tick)) }] : []), ...(lamps ? [{ what: 'lamps' as const, when: '' }] : []),
    ...(run.park.decor?.some((d) => d.kind === 'statue' && d.of?.pen === pen.id) ? [{ what: 'statue' as const, when: '' }] : []),
  ]
  return all.length ? all : [{ what: 'none', when: '' }]
}
export const aboutSays = (who: number, pen: Pick<FbPen, 'name' | 'species'>, { what, when }: { readonly what: About | Loosely; readonly when: string }): string =>
  (what === 'loose' ? LOOSE[who]![0](pen.name) : what === 'looser' ? LOOSE[who]![1](pen.name) : SIX[who]!.of[what]({ a: pen.name, when, hunts: hunts(pen) }))

/** What whoever looks after an animal has to say of it, on its card, where he says nothing new today (view/keeperTalk.ts): the newest thing that is true of it. Null while nobody looks after it. */
export function carerSays(run: Pick<Run, 'park' | 'holds' | 'evenings'>, pen: FbPen): { readonly name: string; readonly text: string } | null {
  const name = ROSTER[pen.carer ?? -1]
  return name === undefined ? null : { name, text: aboutSays(pen.carer!, pen, aboutOf(run, pen)[0]!) }
}
