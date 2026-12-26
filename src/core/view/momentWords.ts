/** The words of a statue of a moment (R349): what the mason asks, what is cut under it, and what people say before it. Never how many there are, and never that there could be another. */
import type { AnswerKind } from '../data/coaster.ts'
import type { Moment } from '../frontback/park.ts'

export const inARow = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const DOES: Readonly<Record<AnswerKind, string>> = {
  races: 'Running beside', runs: 'Running beside', roars: 'Roaring at', charges: 'Charging beside', swings: 'Swinging at', peers: 'Looking in at', flies: 'Flying beside', looks: 'Looking up at',
  // At a ride's glass (data/tunnel.ts).
  leaps: 'Up on the glass of', spits: 'Spitting at', bites: 'Biting at', pushes: 'Pushing at', thumps: 'Thumping at', stoops: 'Looking down at', hops: 'Hopping over', lands: 'Sitting on', gathers: 'All round',
}
export const MASON = {
  /** R390, the morning after a night that cost somebody: once, and no more is said if it is not wanted. */
  from: 'The mason',
  stone: (names: readonly string[]): string => `I would cut a stone for ${inARow(names)}. It costs nothing, it stands wherever you like, and there is room on it for words of your own.`,
  yes: 'Please do',
  no: 'No, thank you',
  asks: 'Which moment?',
  asIs: (name: string): string => `As ${name} stands`,
  /** Beside the hand: it would stand where it happened; it would not, and that ground is lit. */
  here: 'It happened here. People will stop before it.',
  lit: 'The gold ground is where it happened.',
} as const

/** A moment, as the mason says it of `name`. */
export function momentSays(m: Moment, name: string): string {
  switch (m.what) {
    case 'out': return `The day ${name} got out`
    case 'beside': return `${DOES[m.does ?? 'looks']} ${m.ride ?? 'the train'}`
    case 'hatched': return 'Just hatched'
    case 'posters': return 'On the posters'
    case 'night': return 'Out in the night'
    case 'day': return `On ${m.ride ?? 'its day'}`
  }
}
/** The two lines cut under the name. */
export function cutLines(m: Moment): readonly [string, string] {
  switch (m.what) {
    case 'out': return ['The day of the escape', m.when]
    case 'beside': return [DOES[m.does ?? 'looks'], `${m.ride ?? 'the train'} - ${m.when}`]
    case 'hatched': return ['Just hatched', m.when]
    case 'posters': return ['On the posters', m.when]
    case 'night': return ['Out in the night', m.when]
    case 'day': return [m.ride ?? 'Its day', m.when]
  }
}
/** What one who stops before it says, `here` where it happened. */
export function momentTold(m: Moment, name: string, here: boolean): string {
  switch (m.what) {
    case 'out': return here ? `It was right here! ${name}, loose!` : `That’s the day ${name} got out.`
    case 'beside': return here ? `This is where ${name} always waits for the train.` : `That’s ${name} with ${m.ride ?? 'the train'}!`
    case 'hatched': return `Look how small ${name} was!`
    case 'posters': return `I’ve got that poster of ${name} at home.`
    case 'night': return `${name} was out that whole night, they say.`
    case 'day': return `I was there on ${m.ride ?? 'that day'}! ${name} went right past me.`
  }
}
