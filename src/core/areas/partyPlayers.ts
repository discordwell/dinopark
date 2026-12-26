/** What a scripted player answers to one who writes and wants something else than guests (parties.ts): yes, unless the open letter's number is near; and a thing to be seen is done where it pays. */
import { tryAct, type AreaAct } from './acts.ts'
import { wayTo } from './partyAsks.ts'
import { isDone } from './setBy.ts'
import { letterNow, type Isle, type Party } from './state.ts'

/** As near as this to the letter's number he keeps every guest he has. */
const NEAR = 0.82
/** Guests fewer who would want to come, for a thing that is to be seen: over that he lets it be. */
const LOSES = 6
/** The day he last looked for a place for it: once a day is enough. */
const looked = new WeakMap<Party, number>()
export function partyClick(isle: Isle): AreaAct | null {
  const p = isle.party
  if (!p) return null
  if (!isDone(p)) {
    if (p.yes || p.by <= isle.day + 1) return null
    const l = letterNow(isle)
    return { do: 'party', yes: !(l && isle.guests < l.ask && isle.guests >= l.ask * NEAR) }
  }
  if (looked.get(p) === isle.day) return null
  looked.set(p, isle.day)
  const way = wayTo(isle, p, isle.day)
  if (!way || way.priceM > p.paysM) return null
  const t = tryAct(isle, way.act)
  return t.ok && t.wanted > -LOSES ? way.act : null
}
