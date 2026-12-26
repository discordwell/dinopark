/**
 * The glass tunnel's words (R351), shared by the coaster and the gondola: what the hand says of it before the click, what each kind does
 * at the glass, why it will not go where it is held, and what its ride's card says of those who live there.
 */
import type { SceneryKind } from '../data/scenery.ts'
import { TUNNEL, type GlassKind } from '../data/tunnel.ts'
import type { Refusal } from '../frontback/actions.ts'
import { KEY } from './keyNames.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
const more = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(1)}`
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const whose = (name: string): string => (name.endsWith('s') ? `${name}’` : `${name}’s`)

/** What each does: before the click, as it is told after, and as a rider has it. */
const AT: Readonly<Record<GlassKind, { readonly will: (n: string) => string; readonly does: (n: string) => string; readonly rode: (n: string) => string }>> = {
  leaps: { will: (n) => `${n} will jump on the glass and run along over them`, does: (n) => `${n} running along the glass over their heads`, rode: (n) => `${n} was ON THE ROOF!` },
  spits: { will: (n) => `${n} will spit at the glass`, does: (n) => `${n} spitting at the glass`, rode: (n) => `${n} spat at us! It ran down the glass!` },
  bites: { will: (n) => `${n} will bend down and bite at the glass`, does: (n) => `${n} biting at the glass over their heads`, rode: (n) => `I looked straight down ${whose(n)} throat.` },
  pushes: { will: (n) => `${n} will put its horns to the glass and push`, does: (n) => `${n} pushing at the glass with its horns`, rode: (n) => `${n} pushed. The whole tunnel went BONG.` },
  thumps: { will: (n) => `${n} will bring its tail down on the glass`, does: (n) => `${n} bringing its tail down on the glass`, rode: (n) => `${whose(n)} tail came down right on top of us!` },
  stoops: { will: (n) => `${n} will put its head down and look in`, does: (n) => `${n} putting its head down to look in`, rode: (n) => `${whose(n)} eye is bigger than my head.` },
  hops: { will: (n) => `${n} will race it and hop over the glass`, does: (n) => `${n} hopping over the glass`, rode: (n) => `${n} jumped right over us!` },
  lands: { will: (n) => `${n} will land on top of it`, does: (n) => `${n} landing on the glass`, rode: (n) => `${n} sat on top and looked in.` },
  gathers: { will: (n) => `${n} will come and stand round it`, does: (n) => `${n} standing all round them`, rode: () => 'We were in the middle of the whole herd!' },
}
const each = <T>(f: (k: GlassKind) => T): Readonly<Record<GlassKind, T>> => Object.fromEntries((Object.keys(AT) as GlassKind[]).map((k) => [k, f(k)])) as Record<GlassKind, T>
export const GLASS_WILL = each((k) => (name: string, worth: number): string => `${capital(AT[k].will(name))}: Thrill ${more(worth)}`)
export const GLASS_DOES = each((k) => (name: string): string => AT[k].does(name))
export const GLASS_RODE = each((k) => (name: string): string => capital(AT[k].rode(name)))

/** What of the player's own things in a pen has to go for it. */
const THING: Readonly<Partial<Record<SceneryKind, string>>> = { rack: 'the rack', pool: 'the pool', shade: 'the shade tree', post: 'the post' }

export const TUNNEL_HAND = {
  tile: 'Glass tunnel',
  /** Under it, once it is chosen. */
  says: 'Through a pen, through water or through a herd. Point at it.',
  get offer() { return `Or right through, in glass: ${KEY.glass}` },
  through: (name: string, squares: number, m: number): string => `${name ? `Through ${whose(name)} home` : 'Through the water'}: ${Math.max(1, Math.round(squares))} ${Math.round(squares) > 1 ? 'squares' : 'square'} of glass, ${sum(m)}`,
  empty: 'Nobody lives here now.',
  takes: (what: readonly SceneryKind[]): string => {
    const all = [...new Set(what)].map((k) => THING[k] ?? 'what stands there')
    return `${capital(all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] ?? '')} will have to go`
  },
} as const

type Why = Extract<Refusal, { readonly code: 'glass' }>['why']
/** Why it will not go there. `ride`: whose glass is in the way; `what`: what else is (day-4, 2026-12-26: "something stands in its way" at fourteen places, and never what). */
export const TUNNEL_REFUSED: Readonly<Record<Why, (ride: string, what?: string | null) => string>> = {
  none: () => 'Nobody lives here. Point at a pen, at water or at a herd.',
  two: () => 'It would go through two homes at once.',
  long: () => `Too long: ${TUNNEL.most} squares of glass at most.`,
  taken: (ride) => `${ride || 'A ride'} goes through here already. One to a home.`,
  mouth: () => 'No way in: it wants a free square outside the fence, and one where it comes out.',
  reach: () => 'It cannot come down to the fence from here. Come from farther off.',
  strikes: (_, what) => `${capital(what || 'something')} is in its way.`,
  half: () => 'A tunnel wants a way in and a way out.',
  home: (ride) => `${ride || 'A ride'} goes through here in glass. Take the glass out of the ride first.`,
  /** `ride`: whose cable. */
  cable: (ride) => `${whose(ride || 'A gondola')} cable hangs too low over the glass there. Go through farther from it, or set its towers there high.`,
}

export const TUNNEL_CARD = {
  worn: (names: string, many: boolean, trains: boolean): string => `${names} ${many ? 'have' : 'has'} had enough of the glass and ${many ? 'turn their backs' : 'turns its back'}. Fewer ${trains ? 'trains' : 'cabins'}, or a day with the blinds down.`,
  wears: (names: string, many: boolean): string => `${names} ${many ? 'are' : 'is'} getting tired of the glass.`,
  /** A tunnel of a standing gondola, picked. */
  out: 'Take the glass out',
  down: 'Blinds down for today',
  up: 'Blinds up again',
  isDown: 'The blinds are down till tomorrow.',
  ask: 'Will the glass hold?',
  /** Asked for, and only then. */
  holds: 'It is as strong as the fence round it. Nothing gets out by the glass.',
} as const
/** One close by who will not come to the glass. */
export const GLASS_NOT = {
  worn: (n: string): string => `${capital(n)} has had enough of the glass`,
  blinds: (n: string): string => `The blinds are down: ${n} has some peace`,
} as const
