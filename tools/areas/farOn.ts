/** Gondolas from zone to zone laid over a scripted island as the scripted player lays them, whatever they cost: for the tools that look at them. */
import { areaAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { farBetween } from '../../src/core/areas/farPlayers.ts'
import { waysOn, type Isle } from '../../src/core/areas/state.ts'
import type { HeartId } from '../../src/core/data/areas.ts'

type Laying = Extract<AreaAct, { do: 'far' }>
/** `n` of them, the farthest pairs of zones first, no zone twice while there are others; the island has its own money after as before. */
export function withFar(isle: Isle, n = 1): { readonly isle: Isle; readonly acts: readonly Laying[] } {
  const ids = isle.areas.map((a) => a.id), steps = waysOn(isle).steps, used = new Set<HeartId>(), acts: Laying[] = []
  const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b] as const)).sort((p, q) => steps(...q) - steps(...p))
  let now: Isle = { ...isle, cashM: 1e5 }
  for (const again of [false, true]) for (const [a, b] of pairs) {
    if (acts.length === n || (!again && (used.has(a) || used.has(b)))) continue
    const posts = farBetween(now, a, b), act: Laying | null = posts && { do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } }, out = act && areaAct(now, act)
    if (!out?.ok) continue
    now = out.isle
    acts.push(act!)
    used.add(a).add(b)
  }
  return { isle: { ...now, cashM: isle.cashM }, acts }
}
