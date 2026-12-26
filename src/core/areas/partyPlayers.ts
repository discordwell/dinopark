/** What a scripted player answers to one who writes and wants something else than guests (parties.ts): yes, unless the open letter's number is near; and a thing to be seen is done where it pays. */
import { tryAct, type AreaAct } from './acts.ts'
import { wayTo } from './partyAsks.ts'
import { letterNow, type Isle } from './state.ts'

/** As near as this to the letter's number he keeps every guest he has. */
const NEAR = 0.82
/** Guests fewer who would want to come, for a thing that is to be seen: over that he lets it be. */
const LOSES = 6
/** The one place he looked for this morning. */
let looked = ''
export function partyClick(isle: Isle): AreaAct | null {
  const p = isle.party
  if (!p) return null
  if (p.kind !== 'sees') {
    if (p.yes || p.by <= isle.day + 1) return null
    const l = letterNow(isle)
    return { do: 'party', yes: !(l && isle.guests < l.ask && isle.guests >= l.ask * NEAR) }
  }
  const key = `${isle.seed}:${isle.day}:${p.on}:${p.who.join()}`
  if (looked === key) return null
  looked = key
  const way = wayTo(isle, p, isle.day)
  if (!way || way.priceM > p.paysM) return null
  const t = tryAct(isle, way.act)
  return t.ok && t.wanted > -LOSES ? way.act : null
}
