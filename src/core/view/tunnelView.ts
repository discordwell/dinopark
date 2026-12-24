/** What the card of a ride with a glass tunnel says of those who live there (R351): the words are tunnelWords.ts's. */
import { GLASS_TIRES } from '../data/tunnel.ts'
import type { Answer, Quiet } from '../frontback/answers.ts'
import type { FbCoaster, FbLine, FbPark } from '../frontback/park.ts'
import { blindsDown } from '../frontback/tunnel.ts'
import { namesOf } from './runWords.ts'
import { TUNNEL_CARD, capital } from './tunnelWords.ts'

/** The rows about its glass: how they bear it, whether its blinds are down, and once he has asked, whether it holds. */
export interface GlassCard { readonly says: string; readonly down: boolean; readonly asked: boolean }
/** Worn so far that it is said, before they turn their backs. */
const TELLS = 0.25
export function glassCard(park: FbPark, ride: FbCoaster | FbLine, r: { readonly answers: readonly Answer[]; readonly quiet: readonly Quiet[] }, trains: boolean, asked: boolean): GlassCard | null {
  if (!ride.glass) return null
  const down = blindsDown(park, ride), worn = r.quiet.filter((q) => q.why === 'worn').map((q) => q.name), wears = r.answers.filter((a) => (a.glass ?? 0) >= TELLS && (a.glass ?? 0) < GLASS_TIRES.turns).map((a) => a.name)
  const says = down ? TUNNEL_CARD.isDown : worn.length ? TUNNEL_CARD.worn(capital(namesOf(worn)), worn.length > 1, trains) : wears.length ? TUNNEL_CARD.wears(capital(namesOf(wears)), wears.length > 1) : ''
  return { says, down, asked }
}
