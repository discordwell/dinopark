/**
 * An island whose player builds everything there is to build. The scripted players (areas/players.ts) lay pens, resorts, ranges and a trail, and no garden, ride, tower, nursery or second yard, so a count over
 * them alone says nothing of those. This one lays in every zone of the night, by the rules and wherever it first goes, one of each: tools/areas/nightGround.ts `--furnished`.
 */
import { areaAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { lent } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { SCENERY, SCENERY_KINDS } from '../../src/core/data/scenery.ts'
import { N, TURNS } from '../../src/core/frontback/park.ts'
import { SH, SW, refusedAt } from '../../src/core/frontback/pieces.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'

const PURSE = 2000

export function furnish(given: Isle): Isle {
  let isle: Isle = { ...given, cashM: PURSE }
  const does = (act: AreaAct): boolean => {
    try {
      const out = areaAct({ ...isle, cashM: PURSE }, act)
      if (out.ok) isle = out.isle
      return out.ok
    } catch { return false }
  }
  for (const area of startJourney(given).areas) furnishZone(area, does, () => isle)
  return { ...isle, cashM: given.cashM }
}

function furnishZone(area: HeartId, does: (act: AreaAct) => boolean, now: () => Isle): void {
  const rng = createRng(now().seed).fork(`furnished:${area}`), site = () => lent(areaOf(now(), area)!, now().day), turn = () => TURNS[rng.int(4)]!
  /** The first of so many tries that goes. */
  const some = (tries: number, act: () => AreaAct): void => { for (let k = 0; k < tries; k++) if (does(act())) return }
  const house = (kind: 'yard' | 'station' | 'control' | 'shelter') => some(160, () => ({ do: 'site', area, action: { type: 'building', kind, corner: rng.int(N), turn: turn() } }))
  // The rides first: they want the most room.
  const coaster = goodCoaster(site(), rng.fork('coaster'), 45)
  if (coaster) does({ do: 'site', area, action: coaster })
  const line = goodLine(site(), rng.fork('line'), 16, 0)
  if (line) does({ do: 'site', area, action: line })
  for (const kind of ['yard', 'station', 'control', 'shelter'] as const) house(kind)
  some(200, () => ({ do: 'nursery', area, corner: rng.int(N), turn: turn() }))
  if (kindOf(area) === 'aviary') some(200, () => ({ do: 'lookout', area, corner: rng.int(N), turn: turn() }))
  for (const [k, p] of site().pens.entries()) {
    does({ do: 'site', area, action: { type: 'dress', id: p.id, look: { fence: 1 + (k % 3), ground: 1, plants: 1, sign: 1, ...(k % 2 ? { walk: { day: now().day } } : {}) } } })
    does({ do: 'site', area, action: { type: 'tower', id: p.id } })
    if (k % 3 === 1) does({ do: 'site', area, action: { type: 'fence', id: p.id, fence: 'moat' } })
  }
  // Two of each of the garden's kinds.
  for (const kind of SCENERY_KINDS) for (let n = 0; n < 2; n++) {
    const pens = site().pens
    for (let k = 0; k < 900; k++) {
      const put = { kind, spot: rng.int(SW * SH), turn: turn(), look: rng.int(SCENERY[kind].looks), ink: rng.int(SCENERY[kind].inks), ...(kind === 'statue' && pens.length ? { of: pens[n % pens.length]!.id } : {}) }
      if (refusedAt(site(), put) === null && does({ do: 'site', area, action: { type: 'decor', put: [put], take: [] } })) break
    }
  }
}
