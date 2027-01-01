/**
 * The glass tunnel's words (R351), shared by the coaster and the gondola: what the hand says of it before the click, why it will not go where it is held,
 * and what its ride's card says of those who live there.
 */
import type { SceneryKind } from '../data/scenery.ts'
import { TUNNEL } from '../data/tunnel.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { Place } from '../frontback/tunnel.ts'
import { KEY } from './keyNames.ts'
import { NO_WHY } from './refusals.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** What of the player's own things in a pen has to go for it. */
const THING: Readonly<Partial<Record<SceneryKind, string>>> = { rack: 'the feeder', pool: 'the pool', shade: 'the shade tree', post: 'the scratching post' }

export const TUNNEL_HAND = {
  /** On its button, the same for a gondola and a coaster: its price stood on the one and not on the other (8 of the strangers' pictures, 2026-12-29). Its two ends cost as well. */
  get tile() { return `Glass tunnel (${KEY.glass})` },
  does: 'Through a pen or water',
  costs: `$${TUNNEL.priceM.mouths}M plus ${sum(TUNNEL.priceM.square)} a square`,
  /** Where what he points at is in the way: what would take the ride past it, and only there. Over every pen it was read as a choice, and nobody knew through what (6, 7 of the strangers' pictures, 2026-12-29). */
  offer: (kind: Place['kind']): string => `Glass tunnel ${kind === 'water' ? 'under' : 'through'} the ${kind} (${KEY.glass})`,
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
  /** From where it can is shown on the ground (tunnelWay.ts leadsIn). */
  reach: () => 'Cannot get in here from there.',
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
