// A probe, not to be merged: which scripted parks have the case that four tests look for, with the gates where the day has them. `--what=gate|garden|slot|dark|racks --from=1 --to=60`.
import type { Seed } from '../../src/contract/ids.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { furnished } from '../../src/core/frontback/furnish.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { groundOf, alongWay } from '../../src/core/land/ground.ts'
import { playRunning } from '../../src/core/running/players.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../../src/core/testing/referenceParks.ts'
import { builtWayPark } from '../../src/core/testing/wayParks.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { worldOf } from '../../src/core/ground/world.ts'
import { blindNight } from '../night-blind.ts'

const arg = (n: string, or: string): string => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const [what, from, to] = [arg('what', 'gate'), Number(arg('from', '1')), Number(arg('to', '60'))]
if (what === 'racks') for (const name of REFERENCE_PARK_NAMES) for (const seed of { compact: [4, 1, 2], sprawling: [33, 1, 2], exposed: [16, 1, 2] }[name]) console.log(name, seed, JSON.stringify(nightOf(referencePark(name).park, seed as Seed).act.level.stations.map((s) => s.rounds)))
if (what === 'dark') for (const name of REFERENCE_PARK_NAMES) for (let seed = from; seed <= to; seed++) { const r = blindNight(name, seed, 20, 0, { world: true }); console.log(name, seed, r.ended, `lost ${(r.lostShare * 100).toFixed(0)} %`, JSON.stringify(r.jobs)) }
if (what === 'gate') for (let seed = from; seed <= to; seed++) { const n = builtWayPark(seed)?.act.level.way?.opened?.length ?? 0; if (n > 0) console.log('gate', seed, n) }
if (what === 'garden') for (let seed = from; seed <= to; seed++) { const { level } = withOneNight(nightOf(furnished(playRunning(seed, 'optimiser', { days: 9, leaves: true, lines: 'good', answers: 'closed' }).run.park), seed as Seed).act), p = level.own?.pieces ?? []; const dug = p.filter((x) => x.dug).length; if (dug > 0) console.log('garden', seed, 'dug', dug, 'broken', p.filter((x) => x.broken).length, 'of', p.length) }
if (what === 'slot') for (let seed = from; seed <= to; seed++) {
  const park = builtWayPark(seed)
  if (park === null) continue
  const { level } = withOneNight(atTheDoor(park.today)), { set } = worldOf(level), land = level.land!
  const clear = (p: { x: number; z: number }, by: number): boolean => land.ways.every((w) => alongWay(w, p.x, p.z).d > w.half + by) && collidersIn(set, { min: { x: p.x - by, z: p.z - by }, max: { x: p.x + by, z: p.z + by } }, (c) => c.blocksMove && !c.id.startsWith('edge:') && c.lets !== 'animal').every((c) => signedDistance(c.shape, p).distance > by)
  const wall = land.pits.filter((p) => p.id.startsWith('court:')).flatMap(({ box: b }) => Array.from({ length: Math.max(0, Math.floor(b.max.x - b.min.x) - 5) }, (_, i) => ({ x: Math.floor(b.min.x) + 3 + i, z: b.min.z }))).find((p) => clear({ x: p.x, z: p.z + 0.8 }, 0.9) && clear({ x: p.x, z: p.z - 0.8 }, 0.5))
  void groundOf
  if (wall !== undefined) console.log('slot', seed, JSON.stringify(wall), 'courts', land.pits.filter((p) => p.id.startsWith('court:')).length)
}
