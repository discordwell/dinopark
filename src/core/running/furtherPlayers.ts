/**
 * How the scripted builders go about what a party would come to see (R406), so that what it is worth can be measured (tools/play/wise/further.ts):
 * the cheapest click that brings it nearer, for the money there is.
 */
import type { Rng } from '../rng.ts'
import { act, type Action } from '../frontback/actions.ts'
import { atItsRail } from '../frontback/furnish.ts'
import { kinOf } from '../frontback/looksOver.ts'
import { postAt } from '../frontback/line.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { penById, type FbPark, type LinePost } from '../frontback/park.ts'
import { fitsAnywhere, penOptions, unlockedSpecies } from '../frontback/players.ts'
import { moreDraw } from './advice.ts'
import { kindsFrom, shows } from './further.ts'
import { drawsOf } from './sights.ts'
import type { Further, Run } from './state.ts'

/** The first that does, for the money there is, or null. */
const cheapest = (park: FbPark, of: readonly Action[], does: (after: FbPark) => boolean): Action | null => {
  let best: { readonly action: Action; readonly worth: number } | null = null
  for (const action of of) {
    const out = act(park, action)
    if (!out.ok || !does(out.park)) continue
    const worth = drawsOf(out.park) - 12 * out.priceM
    if (!best || worth > best.worth) best = { action, worth }
  }
  return best?.action ?? null
}

/** A gondola between two stations that shows so many kinds. */
function lineOf(park: FbPark, rng: Rng, kinds: number): Action | null {
  const near = stationSpots(park).filter((s) => s.wayM <= 0.4), lines: Action[] = []
  const far = (a: LinePost, b: LinePost): number => { const p = postAt(a), q = postAt(b); return Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)) }
  for (let k = 0; k < 160 && near.length > 1 && lines.length < 60; k++) {
    const a = near[rng.int(near.length)]!.post, b = near[rng.int(near.length)]!.post
    if (far(a, b) < 6 || far(a, b) > 24) continue
    const way = towersToward(park, a, b, rng.next() < 0.3)
    if (way) lines.push({ type: 'line', do: 'lay', id: null, posts: [a, ...way, b], ring: false, set: { open: true } })
  }
  return cheapest(park, lines, (after) => kindsFrom(after, after.lines!.at(-1)!.id) >= kinds)
}

/** What brings it nearer now; null where it is there, or nothing he can pay does. */
export function towards(run: Pick<Run, 'park' | 'today'>, further: Further, rng: Rng): Action | null {
  const { park } = run, { want } = further, { has, of } = shows(run, want)
  if (has >= of && want.kind !== 'dusk') return null
  const pens = (kinds: ReturnType<typeof unlockedSpecies>): readonly Action[] => penOptions(park, kinds, () => 'wire', 60, false, false)
  switch (want.kind) {
    case 'kinds': return cheapest(park, pens(unlockedSpecies(park).filter((s) => park.pens.every((p) => p.species !== s) && fitsAnywhere(park, s, false))), (after) => shows(run, want, after).has > has)
    case 'close':
    case 'each': return cheapest(park, park.pens.flatMap((p) => { const a = atItsRail(park, p.id); return a ? [{ ...a, put: a.put.filter((x) => x.kind !== 'rack') }] : [] }), (after) => shows(run, want, after).has > has)
    case 'kin': { const p = penById(park, want.pen); return p ? cheapest(park, pens([p.species]), (after) => kinOf(after).has(want.pen)) : null }
    case 'ride': return lineOf(park, rng, of)
    case 'dusk': return moreDraw(park)?.action ?? null
  }
}
