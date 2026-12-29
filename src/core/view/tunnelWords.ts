/**
 * The glass tunnel's words (R351), shared by the coaster and the gondola: what the hand says of it before the click, why it will not go where it is held,
 * and what its ride's card says of those who live there.
 */
import type { SceneryKind } from '../data/scenery.ts'
import { TUNNEL } from '../data/tunnel.ts'
import type { Refusal } from '../frontback/actions.ts'
import { KEY } from './keyNames.ts'
import { NO_WHY } from './refusals.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** What of the player's own things in a pen has to go for it. */
const THING: Readonly<Partial<Record<SceneryKind, string>>> = { rack: 'the feeder', pool: 'the pool', shade: 'the shade tree', post: 'the scratching post' }

export const TUNNEL_HAND = {
  tile: 'Glass tunnel',
  /** Under it, once it is chosen. */
  says: 'Point at a pen, a herd or water.',
  get offer() { return `To go through: glass tunnel (${KEY.glass})` },
  through: (name: string, squares: number, m: number): string => `${name ? `Glass tunnel at ${name}` : 'Glass tunnel'}: ${Math.max(1, Math.round(squares))} ${Math.round(squares) > 1 ? 'squares' : 'square'}, ${sum(m)}`,
  empty: 'This pen is empty.',
  takes: (what: readonly SceneryKind[]): string => {
    const all = [...new Set(what)].map((k) => THING[k] ?? 'what stands there')
    return `Removes ${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] ?? ''}`
  },
} as const

type Why = Extract<Refusal, { readonly code: 'glass' }>['why']
/** Why it will not go there. `ride`: whose glass, or whose cable, is in the way. */
export const TUNNEL_REFUSED: Readonly<Record<Why, (ride: string) => string>> = {
  none: () => 'Must go through a pen, a herd or water.',
  two: () => 'Only one pen or herd per tunnel.',
  long: () => NO_WHY.long(TUNNEL.most),
  taken: (ride) => `Only one tunnel per pen: ${ride || 'another ride'} has one.`,
  mouth: () => 'Needs a free square at both ends.',
  reach: () => 'The track cannot get in here: start farther away.',
  strikes: () => NO_WHY.taken,
  half: () => 'Place the other end of the tunnel.',
  home: (ride) => (ride ? `Remove ${ride.endsWith('s') ? `${ride}’` : `${ride}’s`} tunnel first.` : 'Remove the tunnel first.'),
  cable: (ride) => NO_WHY.under(ride || 'A gondola'),
}

export const TUNNEL_CARD = {
  worn: (names: string, trains: boolean): string => `Too many ${trains ? 'trains' : 'cabins'} for ${names}: run fewer or close the blinds.`,
  wears: (names: string, many: boolean): string => `${names} ${many ? 'are' : 'is'} getting tired of the ride.`,
  /** A tunnel of a standing gondola, picked. */
  out: 'Remove the tunnel',
  down: 'Close tunnel blinds this month',
  up: 'Open tunnel blinds',
  isDown: 'Tunnel blinds closed: riders see no animals.',
} as const
/** One close by who will not come to the glass. */
export const GLASS_NOT = {
  worn: (n: string): string => `${capital(n)} has had enough of the glass`,
  blinds: (n: string): string => `Blinds closed: no Thrill from ${n}`,
} as const
