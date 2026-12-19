// Usage: node tools/look/landmarks.ts [--parks compact,sprawling,exposed] [--islands] [--json <file>]
// Look round twenty-nine, step 4b (R182 (5), 08 section 2.6: "Landmarks carry the whole mechanic"): over the map's
// night on the test parks (and with --islands the reference islands too), two checks, the eyes' half of the way lane's
// rules:
//  (1) from every point of a main walk (each walk or road cell's middle) one lit thing that the map draws is in view:
//      a lamp of a built thing that burns (FirstPersonView.lamps, `on`), within FAR_LIGHTS.reach (the farthest a lamp
//      shows, as a white point) with no building or wood cell across the line from the eye (walls and trees hide it; a
//      fence does not). Counted twice: as the night starts (the relays dead) and with every relay on.
//  (2) every ringed place (the airstrip's pad, the town's gate, each job's lever) and every weapon station (a station
//      with a rack) stands within TALL.nearMetres of something TALL.metres high or more that the map's picture draws and
//      the skyline shows (a building or a tower of the scenery; no tree, lamp or fence).
// Prints per park the share of walk points with no lit thing in view (both counts), the worst stretches with where they
// are, and each place with no tall thing beside it; with --json writes them for the report.
import { writeFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { rackAt } from '../../src/core/breach/power.ts'
import { FAR_LIGHTS } from '../../src/core/data/look.ts'
import { cellAt, cellCentreWorld } from '../../src/core/ids.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland, type ReferenceIslandName } from '../../src/core/testing/islands.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import type { BuildAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { islandNight } from '../../src/core/island/night.ts'
import { newRisk } from '../../src/core/park/newPark.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => (args.includes(name) ? (args[args.indexOf(name) + 1] ?? or) : or)
const parks = flag('--parks', 'compact,sprawling,exposed').split(',')
const islands = args.includes('--islands') ? [...REFERENCE_ISLAND_NAMES] : []
/** [mine] Something tall: this many metres high or more, within this many metres of the place. */
const TALL = { metres: 5, nearMetres: 24 }

function night(name: string): BreachAct {
  const island = (REFERENCE_ISLAND_NAMES as readonly string[]).includes(name) ? referenceIsland(name as ReferenceIslandName) : null
  // An island at its cut as the test door's ?islandcut= builds it (tools/night-lead.ts islandBuild).
  const build: BuildAct = island ? { version: 1, act: 'build', seed: island.seed as Seed, park: islandNight(island.island).state, risk: newRisk(), round: 'seriesA' } : buildReferencePark(name as ReferenceParkName)
  return withWay(atTheDoor(cutAt(build).act), 'map')
}

type P = { readonly x: number; readonly z: number }

/** Whether the eye at `a` sees `b`: no building or wood cell of the level's grid along the line, stepped every 2 m. */
function seen(act: BreachAct, a: P, b: P): boolean {
  const { level } = act
  const m = level.cellWorldMetres
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  const steps = Math.max(1, Math.ceil(d / 2))
  const own = (p: P) => cellAt(Math.floor(p.x / m), Math.floor(p.z / m)) ?? -1
  const from = own(a)
  const to = own(b)
  for (let i = 1; i < steps; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / steps, z: a.z + ((b.z - a.z) * i) / steps }
    const c = own(p)
    if (c === from || c === to) continue
    const kind = c < 0 ? undefined : level.grid[c]
    if (kind === 'blocked' || kind === 'forest') return false
  }
  return true
}

const report: Record<string, unknown> = {}
for (const name of [...parks, ...islands]) {
  const act = night(name)
  const { level } = act
  const m = level.cellWorldMetres
  const ground = breachView(act, []).hud.map?.ground ?? breachView({ ...act, breach: { ...act.breach, map: { raisedSeconds: 1, circle: null, notes: [] } } }, []).hud.map?.ground ?? []
  const walk = ground.flatMap((g, i) => (g === 'walk' || g === 'road' ? [cellCentreWorld(i as never, m)] : []))
  const lampsOf = (a: BreachAct) => breachView(a, []).lamps.filter((l) => l.on).map((l) => ({ x: l.at.x, z: l.at.z }))
  const dark = lampsOf(act)
  const lit = lampsOf({ ...act, breach: { ...act.breach, relaysOn: level.relays.map(() => true) } })
  const blind = (lamps: readonly P[]) => walk.filter((p) => !lamps.some((l) => Math.hypot(l.x - p.x, l.z - p.z) <= FAR_LIGHTS.reach && seen(act, p, l)))
  const blindStart = blind(dark)
  const blindAll = blind(lit)
  // What would mend (1) at the start: lamps on no relay's power (burning all night) stood at walk points, chosen greedily,
  // each covering the most blind points it sees, until none is blind.
  const mend: P[] = []
  let left = blindStart
  while (left.length > 0) {
    const sees = (c: P) => left.filter((p) => Math.hypot(c.x - p.x, c.z - p.z) <= FAR_LIGHTS.reach && seen(act, p, c))
    const best = left.map((c) => ({ c, n: sees(c).length })).sort((a, b) => b.n - a.n)[0]!
    mend.push(best.c)
    const covered = new Set(sees(best.c))
    left = left.filter((p) => !covered.has(p))
  }
  // (2) the places and the tall things beside them.
  const scenery = breachScenery(level, act.park)
  const tall = [...scenery.entities, ...breachView(act, []).entities].filter((e) => {
    if (e.asset.startsWith('plant.') || e.asset.startsWith('prop.') || e.asset.startsWith('ground.') || e.asset.startsWith('fence')) return false
    return assetSpec(e.asset).size[1] * (e.scale ?? 1) >= TALL.metres
  })
  const way = level.way!
  const places: { what: string; at: P }[] = [
    { what: 'airfield', at: way.airfield.at },
    { what: 'town gate', at: way.town.gate.at },
    ...level.relays.map((r) => ({ what: `job ${r.id}`, at: r.box })),
    ...level.stations.filter((s) => s.cell !== level.strongpoint && rackAt(level, act.breach, s.cell) > 0).map((s) => ({ what: `rack ${s.cell}`, at: cellCentreWorld(s.cell, m) })),
  ]
  const lonely = places.flatMap((p) => {
    // From the place to the thing's own footprint (its centre less half its widest side), so a large building beside it counts.
    const near = tall.map((t) => ({ t, d: Math.max(0, Math.hypot(t.at.x - p.at.x, t.at.z - p.at.z) - (Math.max(assetSpec(t.asset).size[0], assetSpec(t.asset).size[2]) * (t.scale ?? 1)) / 2) })).sort((a, b) => a.d - b.d)[0]
    return near && near.d <= TALL.nearMetres ? [] : [{ ...p, nearest: near ? `${near.t.asset} ${near.d.toFixed(0)} m` : 'none' }]
  })
  const row = {
    walkPoints: walk.length,
    lampsOnAtStart: dark.length,
    lampsOnAllRelays: lit.length,
    blindAtStart: blindStart.length,
    blindAllRelays: blindAll.length,
    blindAtStartPoints: blindStart.map((p) => `(${p.x.toFixed(0)}, ${p.z.toFixed(0)})`),
    blindAllPoints: blindAll.map((p) => `(${p.x.toFixed(0)}, ${p.z.toFixed(0)})`),
    mendLamps: mend.map((p) => `(${p.x.toFixed(0)}, ${p.z.toFixed(0)})`),
    places: places.length,
    noTallBeside: lonely.map((p) => `${p.what} at (${p.at.x.toFixed(0)}, ${p.at.z.toFixed(0)}), nearest tall: ${p.nearest}`),
  }
  report[name] = row
  console.log(`${name}: ${walk.length} walk points; no lit thing in view at the start ${blindStart.length} (${((100 * blindStart.length) / Math.max(1, walk.length)).toFixed(0)}%), with every relay on ${blindAll.length} (${((100 * blindAll.length) / Math.max(1, walk.length)).toFixed(0)}%); lamps on ${dark.length} / ${lit.length}`)
  console.log(`  mended at the start by ${mend.length} lamps burning all night, at ${row.mendLamps.join(' ')}`)
  console.log(`  places ${places.length}; with nothing ${TALL.metres} m tall within ${TALL.nearMetres} m: ${lonely.length}`)
  for (const l of row.noTallBeside) console.log(`    ${l}`)
}
if (args.includes('--json')) writeFileSync(flag('--json', 'landmarks.json'), JSON.stringify(report, null, 1))
