/**
 * What stands on a team's card on the control screen. One number, from the first picture to the last: how soon it can fire at the animal, before he sends it the same as after. Until 2026-12-31 the road alone stood there before
 * the click ("arrive in 5 s", and after it "reach Jack in 55 s"), and beside the animal it started again and again. It grows only by what he does or where the animal goes, and then why stands in place of what it is; and once
 * they have had the animal in reach there is no number any more, but what they are doing.
 */
import { CONTROL_TICKS } from '../data/control.ts'
import { hasIn, laterBy } from '../control/ahead.ts'
import { hasIt } from '../control/crew.ts'
import { LOOKS } from '../control/escape.ts'
import { dangerOf } from '../control/forecast.ts'
import { armed, loose, type Beast, type Escape, type Unit } from '../control/state.ts'
import { DOES, FAR_TO, LATER, REACH_IN, TEAM_IS } from './controlWords.ts'

export interface CardLine { readonly says: string; readonly seconds: number | null; /** The number comes first: they are not sent yet. */ readonly waits?: true }
/** A team that is not sent, and what it is worth to send it now (game/control/scout.ts). */
export interface Waits { readonly beast: Beast; readonly seconds: number; readonly runsOn: boolean }

/** Whom his next click would be for: the animal he has just pointed at or clicked, else the one nobody is after yet that attacks first; a quiet one when there is no other. */
export function nextFor(e: Escape, meant: number | null = null): Beast | null {
  const after = (b: Beast): boolean => e.units.some((u) => u.kind === 'team' && armed(u) && u.aim !== null && 'beast' in u.aim && u.aim.beast === b.id)
  return e.beasts.filter(loose).map((b) => ({ b, in: dangerOf(e, b)?.seconds ?? Infinity })).sort((p, q) => Number(q.b.id === meant) - Number(p.b.id === meant) || Number(p.b.wild.nature === 'grazer') - Number(q.b.wild.nature === 'grazer') || Number(after(p.b)) - Number(after(q.b)) || (p.in === q.in ? p.b.id - q.b.id : p.in - q.in))[0]?.b ?? null
}
/** Nobody has sent it anywhere, and it does not go by itself, as the one does that comes by the road: "if sent to Tilly, 35 s" had stood on the card of one that then drove up and fired unsent (2027-01-02). */
export const isWaiting = (e: Escape, u: Unit): boolean => u.kind === 'team' && armed(u) && u.aim === null && hasIn(e, u) === null && (u.comesAt === 0 || u.comesAt + LOOKS <= e.tick)

const never = (b: Beast | null): string => (b?.wild.nature === 'runner' ? TEAM_IS.late : TEAM_IS.noWay)
/** `waits`: of one that is not sent; null while that is not known. */
export function cardLine(e: Escape, u: Unit, waits: Waits | null): CardLine | null {
  // Of one that is taken already nothing counts down any more.
  const at = hasIn(e, u), has = at?.beast != null && !loose(e.beasts[at.beast]!) ? null : at, aimed = u.aim && 'beast' in u.aim ? e.beasts[u.aim.beast]! : null
  if (has) {
    const b = has.beast === null ? null : e.beasts[has.beast]!, later = laterBy(e, u)
    if (!Number.isFinite(has.seconds)) return { says: never(b), seconds: null }
    return { says: !later || !b ? REACH_IN(b?.name) : later.by === 'arms' ? LATER.guns : LATER.turned(b.name, Math.round(later.seconds)), seconds: has.seconds }
  }
  if (aimed && loose(aimed)) return { says: u.mode === 'stand' && hasIt(e, u, aimed, u.arms) ? (aimed.downAt >= 0 && u.arms === 'stun' ? DOES.waits(aimed.name) : DOES.fires(aimed.name)) : DOES.follows(aimed.name), seconds: null }
  if (!waits || u.aim) return u.comesAt > 0 && u.comesAt + LOOKS > e.tick ? { says: REACH_IN(), seconds: Math.max(0, u.comesAt - e.tick) / CONTROL_TICKS } : null
  return Number.isFinite(waits.seconds) ? { says: waits.runsOn ? LATER.runsOn(waits.beast.name) : FAR_TO(waits.beast.name), seconds: waits.seconds, waits: true } : { says: never(waits.beast), seconds: null }
}
