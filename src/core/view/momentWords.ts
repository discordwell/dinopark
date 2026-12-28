/** The words of a statue of a moment (R349): what the mason asks, what is cut under it, and what people say before it. Never how many there are, and never that there could be another. */
import type { AnswerKind } from '../data/coaster.ts'
import type { Moment } from '../frontback/park.ts'

export const inARow = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const DOES: Readonly<Record<AnswerKind, string>> = {
  races: 'Running beside', runs: 'Running beside', roars: 'Roaring at', charges: 'Charging beside', swings: 'Swinging at', peers: 'Looking in at', flies: 'Flying beside', looks: 'Looking up at',
  // At a ride's glass (data/tunnel.ts).
  leaps: 'Jumping at', spits: 'Spitting at', bites: 'Biting at', pushes: 'Pushing at', thumps: 'Thumping at', stoops: 'Looking down at', hops: 'Hopping over', lands: 'Sitting on', gathers: 'Gathered around',
}
export const MASON = {
  /** R390, the morning after a night that cost somebody: once, and no more is said if it is not wanted. */
  from: 'The mason',
  stone: (names: readonly string[]): string => `A free memorial stone for ${inARow(names)}? You write the words.`,
  yes: 'Yes',
  no: 'No',
  asks: 'Pose',
  asIs: (name: string): string => `As ${name} stands`,
  /** Beside the hand: it would stand where it happened; it would not, and that ground is lit. */
  here: 'Guests will stop here to look.',
  lit: 'On the gold squares guests stop to look.',
} as const

/** A moment, as the mason says it of `name`. */
export function momentSays(m: Moment, name: string): string {
  switch (m.what) {
    case 'out': return `When ${name} got out`
    case 'beside': return `${DOES[m.does ?? 'looks']} ${m.ride ?? 'the train'}`
    case 'hatched': return 'Just hatched'
    case 'posters': return 'Late opening'
    case 'night': return 'Out in the night'
    case 'day': return `On ${m.ride ?? 'its evening'}`
  }
}
/** The two lines cut under the name. */
export function cutLines(m: Moment): readonly [string, string] {
  switch (m.what) {
    case 'out': return ['The escape', m.when]
    case 'beside': return [DOES[m.does ?? 'looks'], `${m.ride ?? 'the train'} - ${m.when}`]
    case 'hatched': return ['Just hatched', m.when]
    case 'posters': return ['Late opening', m.when]
    case 'night': return ['Out in the night', m.when]
    case 'day': return [m.ride ?? 'Its evening', m.when]
  }
}
/** What one who stops before it says, `here` where it happened. */
export function momentTold(m: Moment, name: string, here: boolean): string {
  switch (m.what) {
    case 'out': return here ? `${name} escaped right here.` : `That’s when ${name} escaped.`
    case 'beside': return here ? `This is where ${name} always waits for the train.` : `That’s ${name} with ${m.ride ?? 'the train'}!`
    case 'hatched': return `Look how small ${name} was!`
    case 'posters': return `I’ve got that poster of ${name} at home.`
    case 'night': return `They say ${name} was loose all night.`
    case 'day': return `On ${m.ride ?? 'that evening'} ${name} went right past me.`
  }
}
