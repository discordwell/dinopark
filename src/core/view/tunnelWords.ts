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
  spits: { will: (n) => `${n} will spit at the tunnel`, does: (n) => `${n} spitting at the tunnel`, rode: (n) => `${n} spat at us!` },
  bites: { will: (n) => `${n} will bite the tunnel`, does: (n) => `${n} biting the tunnel`, rode: (n) => `I looked straight down ${whose(n)} throat.` },
  pushes: { will: (n) => `${n} will push against the tunnel`, does: (n) => `${n} pushing against the tunnel`, rode: (n) => `${n} hit the tunnel. BONG!` },
  thumps: { will: (n) => `${n} will hit the tunnel with its tail`, does: (n) => `${n} hitting the tunnel with its tail`, rode: (n) => `${whose(n)} tail came down right on top of us!` },
  stoops: { will: (n) => `${n} will look into the tunnel`, does: (n) => `${n} looking into the tunnel`, rode: (n) => `${whose(n)} eye is bigger than my head.` },
  hops: { will: (n) => `${n} will hop over the tunnel`, does: (n) => `${n} hopping over the tunnel`, rode: (n) => `${n} jumped right over us!` },
  lands: { will: (n) => `${n} will land on the tunnel`, does: (n) => `${n} landing on the tunnel`, rode: (n) => `${n} sat on top and looked in.` },
  gathers: { will: (n) => `${n} will gather around the tunnel`, does: (n) => `${n} gathering around the tunnel`, rode: () => 'The whole herd was around us!' },
}
const each = <T>(f: (k: GlassKind) => T): Readonly<Record<GlassKind, T>> => Object.fromEntries((Object.keys(AT) as GlassKind[]).map((k) => [k, f(k)])) as Record<GlassKind, T>
export const GLASS_WILL = each((k) => (name: string, worth: number): string => `${capital(AT[k].will(name))}: Thrill ${more(worth)}`)
export const GLASS_DOES = each((k) => (name: string): string => AT[k].does(name))
export const GLASS_RODE = each((k) => (name: string): string => capital(AT[k].rode(name)))

/** What of the player's own things in a pen has to go for it. */
const THING: Readonly<Partial<Record<SceneryKind, string>>> = { rack: 'the feeder', pool: 'the pool', shade: 'the shade tree', post: 'the scratching post' }

export const TUNNEL_HAND = {
  tile: 'Glass tunnel',
  /** Under it, once it is chosen. */
  says: 'Point at a pen, a herd or water.',
  get offer() { return `Or right through, in glass: ${KEY.glass}` },
  through: (name: string, squares: number, m: number): string => `${name ? `Through ${whose(name)} home` : 'Through the water'}: ${Math.max(1, Math.round(squares))} ${Math.round(squares) > 1 ? 'squares' : 'square'} of glass, ${sum(m)}`,
  empty: 'This pen is empty.',
  takes: (what: readonly SceneryKind[]): string => {
    const all = [...new Set(what)].map((k) => THING[k] ?? 'what stands there')
    return `${capital(all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] ?? '')} will have to go`
  },
} as const

type Why = Extract<Refusal, { readonly code: 'glass' }>['why']
/** Why it will not go there. `ride`: whose glass is in the way; `what`: what else is (day-4, 2026-12-26: "something stands in its way" at fourteen places, and never what). */
export const TUNNEL_REFUSED: Readonly<Record<Why, (ride: string, what?: string | null) => string>> = {
  none: () => 'Must go through a pen, a herd or water.',
  two: () => 'Only one pen or herd per tunnel.',
  long: () => `Too long: ${TUNNEL.most} squares at most.`,
  taken: (ride) => `${ride || 'A ride'} goes through here already: one to a home.`,
  mouth: () => 'Needs a free square at both ends.',
  reach: () => 'The track cannot get in here: start farther away.',
  strikes: (_, what) => `${capital(what || 'something')} is in the way.`,
  half: () => 'Place the other end of the tunnel.',
  home: (ride) => `${ride || 'A ride'} goes through here in glass: take that out first.`,
  /** `ride`: whose cable. */
  cable: (ride) => `${whose(ride || 'A gondola')} cable hangs too low there: raise its towers or keep off.`,
}

export const TUNNEL_CARD = {
  worn: (names: string, many: boolean, trains: boolean): string => `${names} ${many ? 'have' : 'has'} had enough: run fewer ${trains ? 'trains' : 'cabins'}, or lower the blinds.`,
  wears: (names: string, many: boolean): string => `${names} ${many ? 'are' : 'is'} getting tired of the glass.`,
  /** A tunnel of a standing gondola, picked. */
  out: 'Remove the tunnel',
  down: 'Close tunnel blinds this month',
  up: 'Open tunnel blinds',
  isDown: 'Tunnel blinds closed: riders see no animals.',
  ask: 'Will the glass hold?',
  /** Asked for, and only then. */
  holds: 'It is as strong as the fence: nothing gets out by it.',
} as const
/** One close by who will not come to the glass. */
export const GLASS_NOT = {
  worn: (n: string): string => `${capital(n)} has had enough of the glass`,
  blinds: (n: string): string => `Blinds closed: no Thrill from ${n}`,
} as const
