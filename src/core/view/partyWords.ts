/**
 * What those say who write and want something else than more guests (core/areas/parties.ts, R378). Each is somebody with a voice of his own; what it would cost is said after
 * it, in plain figures, by nobody in particular. `a` and `b` are his own animals by name.
 */
import { lastDayOf } from '../areas/parties.ts'
import type { Party } from '../areas/state.ts'

interface About { readonly a: string; readonly b: string; readonly day: number; readonly to: number; readonly most: number }
interface Voice {
  readonly from: string
  readonly says: (x: About) => string
  /** Once he has had it. */
  readonly thanks: (x: About) => string
  /** At the rail, on a day that is his. */
  readonly there?: readonly ((a: string) => string)[]
}

const SEES: Readonly<Record<NonNullable<Party['how']>, readonly Voice[]>> = {
  water: [
    { from: 'A painter', says: ({ a }) => `I get up for nobody. Give me one window with ${a} in it, and water, and I paint from my bed.`, thanks: ({ a }) => `${a} has kept still for me all morning, and I am still in my nightshirt.` },
    { from: 'A man who writes books', says: ({ a }) => `My last chapter is late. I can only write with water before me and ${a} beside it. One window would do.`, thanks: ({ a }) => `It is finished. ${a} is in it.` },
    { from: 'An old sea captain', says: ({ a }) => `I sleep by the water or not at all, and my wife sleeps by ${a} or not at all. One window, please.`, thanks: () => 'We both slept. It is the first time in forty years.' },
  ],
  window: [
    { from: 'A keeper who has retired', says: ({ a, b }) => `Forty years I fed them, and never once sat down to look at one. A window with ${a} and ${b} before it, and I shall sit.`, thanks: ({ a, b }) => `So that is what ${a} and ${b} do all day.` },
    { from: 'Two sisters', says: ({ a, b }) => `She wants to wake up to ${a}, I want ${b}, and we have booked one room.`, thanks: () => 'We have not quarrelled once. It is very dull.' },
    { from: 'A judge', says: ({ a, b }) => `I am to say which is the finer of the two, ${a} or ${b}. I should like to do it from one chair, by one window.`, thanks: () => 'I find for both of them.' },
  ],
  rail: [
    { from: 'A photographer', says: ({ a, b }) => `The calendar wants ${a} and ${b}, and I own one lens. Could they stand so near that I see both from one rail?`, thanks: () => 'Both of them in one frame, and neither of them blinked.' },
    { from: 'Class 5a', says: ({ a, b }) => `Half of us have drawn ${a}, and half of us ${b}. We have one hour, and one teacher. Both from one rail, please.`, thanks: () => 'Forty drawings, and nobody cried.' },
    { from: 'A man from the radio', says: ({ a, b }) => `I tell people who cannot see what is before me. I want ${a} and ${b} in one breath, from one rail.`, thanks: () => 'I ran out of words. They kept it in.' },
  ],
  loop: [
    { from: 'A riding school', says: ({ a }) => `Our girls can ride past anything, they say. They have not ridden past ${a}. Does your loop go by there?`, thanks: ({ a }) => `They rode past ${a} eleven times. We have told their mothers it was twice.` },
    { from: 'A man of eighty', says: ({ a }) => `I have seen ${a} from a rail. Before I am too stiff for a saddle I should like to ride by.`, thanks: ({ a }) => `${a} looked up at me. I am eighty-one tomorrow, and I shall come again.` },
    { from: 'A tailor of riding coats', says: ({ a }) => `I have cut a coat in the colours of ${a}. It has to be seen going past ${a} on the riding loop, or nobody will understand it.`, thanks: ({ a }) => `Nobody could tell where the coat ended and ${a} began.` },
  ],
}
const RAIL: readonly Voice[] = [
  { from: 'A sculptor', says: ({ a, day }) => `${a} will not hold still with people about. I need the rail to myself, all of day ${day}.`, thanks: ({ a }) => `${a} stood for six hours. I shall need more clay.`, there: [(a) => `Chin up, ${a}. No, your other left.`, () => 'Nobody breathe.'] },
  { from: 'A string quartet', says: ({ a, day }) => `We have written something for ${a}, and ${a} should hear it before anybody else does. Day ${day}, and nobody besides us at the rail.`, thanks: ({ a }) => `${a} stayed to the end. That is more than most do.`, there: [(a) => `Softer. ${a} is listening.`, () => 'From the top, please.'] },
  { from: 'A father', says: ({ a, day }) => `My son has asked for one thing three birthdays running: ${a}, and nobody in front of him. He is ten on day ${day}.`, thanks: () => 'He did not say a word all day. Thank you.', there: [(a) => `${a} looked at me!`, () => 'Can we stay till it is dark?'] },
  { from: 'A house that makes coats', says: ({ a, day }) => `Twelve coats, one afternoon, and ${a} behind them. We need the whole rail on day ${day}.`, thanks: ({ a }) => `${a} has eaten one of the coats. We are naming the others after you.`, there: [(a) => `Stand nearer to ${a}. Nearer. It is only a coat.`, () => 'Lovely. Next coat!'] },
]
const QUIET: readonly Voice[] = [
  { from: 'The bird counters', says: ({ most, day, to }) => `There is a bird here that nobody has heard for thirty years. We need quiet to hear it: no more than ${most} guests on the island on days ${day} and ${to}.`, thanks: () => 'We heard it. Twice. One of us wept.' },
  { from: 'Somebody whose face you know', says: ({ most, day, to }) => `I have not been alone on a beach in eleven years. No more than ${most} people on days ${day} and ${to}, and none of them with a camera.`, thanks: () => 'Nobody asked me for anything. I shall tell no one where I was.' },
  { from: 'Thirty bad sleepers', says: ({ most, day, to }) => `We have not slept since spring, and we hear that your island has no traffic. No more than ${most} others with us on days ${day} and ${to}.`, thanks: () => 'We are told that we slept through lunch. Both of them.' },
]
function voiceOf(p: Pick<Party, 'kind' | 'nth' | 'how'>): Voice {
  const all = p.kind === 'sees' ? SEES[p.how!] : p.kind === 'rail' ? RAIL : QUIET
  return all[p.nth % all.length]!
}
const about = (p: Party, names: readonly string[]): About => ({ a: names[0] ?? '', b: names[1] ?? '', day: p.by, to: lastDayOf(p), most: p.most ?? 0 })
export const PARTY_FROM = (p: Pick<Party, 'kind' | 'nth' | 'how'>): string => voiceOf(p).from
export const PARTY_SAYS = (p: Party, names: readonly string[]): string => voiceOf(p).says(about(p, names))
export const PARTY_THANKS = (p: Party, names: readonly string[]): string => voiceOf(p).thanks(about(p, names))
export const PARTY_THERE = (p: Party): readonly ((a: string) => string)[] => voiceOf(p).there ?? []

const sum = (m: number): string => `$${m < 10 ? m.toFixed(1) : Math.round(m)}M`
/** Within a sentence. */
const low = (from: string): string => `${from.charAt(0).toLowerCase()}${from.slice(1)}`

/** The letter that counts guests, where a day asked for falls on its own: whose it is, how many, by which night. */
export interface Counts { readonly from: string; readonly ask: number; readonly by: number }
/** What it costs him, in plain figures. */
export function PARTY_COSTS(p: Party, letter: Counts | null): string {
  const guests = `${p.fewer} ${p.fewer === 1 ? 'guest' : 'guests'}`
  switch (p.kind) {
    case 'sees': return p.how === 'rail' ? `They stand too far apart now. One of them moved beside the other is about ${sum(p.costM)}.`
      : p.how === 'loop' ? `The loop does not go by there now. The pen moved beside it is about ${sum(p.costM)}, or the loop is drawn anew.`
      : `No window has that now. ${p.way === 'animal' ? 'An animal moved before one' : p.way === 'resort' ? 'A resort moved to where it would' : 'A resort built where it would'} is about ${sum(p.costM)}.`
    case 'rail': return `${p.fewer} fewer ${p.fewer === 1 ? 'guest' : 'guests'} would come that day, about ${sum(p.costM)} less.${letter?.by === p.by ? ` And it is the last day of ${low(letter.from)}: ${letter.ask} guests by that night.` : ''}`
    case 'quiet': return `The night plane takes ${guests} home: about ${sum(p.costM)} less in the two days.${letter && letter.by <= lastDayOf(p) ? ` ${letter.from}: ${letter.ask} guests by day ${letter.by}. Have them here before day ${p.by}, or it is one or the other.` : ''}`
  }
}
/** Yes and no to one who asks for a day. */
export const PARTY_YES = (p: Party): string => `${p.kind === 'quiet' ? 'Keep it quiet' : `Day ${p.by} is theirs`} +${sum(p.paysM)}`
export const PARTY_NO = (p: Party): string => (p.kind === 'quiet' ? 'We stay open' : 'Not on that day')
/** Its row among what is asked for. */
export function PARTY_SHORT(p: Party, names: readonly string[], today: number): string {
  const [a, b] = names
  switch (p.kind) {
    case 'sees': return `${p.how === 'water' ? `${a} and water, out of one window` : p.how === 'window' ? `${a} and ${b}, out of one window` : p.how === 'loop' ? `The riding loop past ${a}` : `${a} and ${b}, seen from one rail`}, by day ${p.by}`
    case 'rail': return today === p.by ? `${a}’s rail is theirs today` : `${a}’s rail is theirs on day ${p.by}`
    case 'quiet': return today < p.by ? `No more than ${p.most} guests on days ${p.by} and ${lastDayOf(p)}` : `No more than ${p.most} guests till ${today === lastDayOf(p) ? 'tonight' : 'tomorrow night'}`
  }
}
/** Where they had no thanks to say. */
export const PARTY_ENDS = {
  missed: (from: string): string => `${from} waited till tonight, and has gone home without it.`,
  gone: (from: string, a: string): string => `${from} had the rail, and ${a} was not there. Nothing is paid for that.`,
} as const
/** On its card while its rail is somebody's. */
export const PARTY_HAS = (from: string): string => `${from} has the rail today, and nobody else.`
/** On the strip while the island is quiet. */
export const PARTY_QUIET = (from: string, most: number, wants: number): string => `${most} guests at the most, for ${low(from)}: ${wants} want to come`
