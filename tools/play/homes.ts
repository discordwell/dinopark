/**
 * R389, 327: what one finds who goes to the pen of an animal he is fond of and stands there quietly (src/core/breach/atHome.ts). On each area of a night's journey he is put down outside the fence of each such pen,
 * on the side he can walk to that is nearest the area's gate, and stands for so many seconds.
 *
 *   node tools/play/homes.ts <seed>... [--seconds=40] [--before] [--rows]
 *
 * --before: the same without it, as the night was till then. ISLES: a folder with islands ways.ts has kept (SEED-16.v8). One row a pen: where it is tonight; the nearest it came with nothing between; when it was
 * first seen so, and heard; whether its tracks lie before him; and whether anything hunted him meanwhile.
 */
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { LovedPen } from '../../src/contract/journey.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { notAtHome, tracksOf, whereIs } from '../../src/core/breach/atHome.ts'
import { nothingAfterHim } from '../../src/core/breach/mapNight.ts'
import { penSquare } from '../../src/core/breach/roomPlace.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear, yourEye } from '../../src/core/ground/sight.ts'
import { fitsAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { lovedIn } from '../../src/core/journey/loved.ts'

const args = process.argv.slice(2), seeds = args.filter((a) => !a.startsWith('--')).map(Number), opt = (k: string): string | undefined => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1]
const seconds = Number(opt('seconds') ?? 40), before = args.includes('--before'), rowsToo = args.includes('--rows')

/** A place outside a pen's fence, two metres off it, that one stands on: of those round it the one nearest the gate he comes in by. */
export function besideThePen(act: BreachAct, l: LovedPen): Vec2 | null {
  const { level } = act, a = level.animals.find((x) => x.pen === l.pen)!, sq = penSquare(a.cells, level.cellWorldMetres), out = 2.2, gate = level.way!.town.gate.at, all: Vec2[] = []
  for (let k = 0.1; k < 0.95; k += 0.08) {
    const x = sq.min.x + (sq.max.x - sq.min.x) * k, z = sq.min.z + (sq.max.z - sq.min.z) * k
    all.push({ x, z: sq.min.z - out }, { x, z: sq.max.z + out }, { x: sq.min.x - out, z }, { x: sq.max.x + out, z })
  }
  return all.filter((p) => fitsAt(worldOf(level), p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand)).sort((p, q) => distance(p, gate) - distance(q, gate))[0] ?? null
}

export interface HomeRow { readonly seed: number; readonly area: string; readonly name: string; readonly species: string; readonly is: string; readonly nearest: number | null; readonly seenAt: number | null; readonly heardAt: number | null; readonly tracks: boolean; readonly hunted: boolean }

export function standsThere(act: BreachAct, l: LovedPen, at: Vec2, long: number): Omit<HomeRow, 'seed' | 'area'> {
  const { level } = act, given = act.breach, high = assetSpec(SPECIES[l.species].asset).size[1] * 0.8
  const sq = penSquare(level.animals.find((x) => x.pen === l.pen)!.cells, level.cellWorldMetres), mid = { x: (sq.min.x + sq.max.x) / 2, z: (sq.min.z + sq.max.z) / 2 }
  let state: BreachAct = { ...act, breach: { ...given, opening: null, phase: 'crossing', armed: true, tick: tickOf(TICK_HZ), player: { ...given.player, at, yaw: Math.atan2(-(mid.x - at.x), -(mid.z - at.z)), underground: null, inside: null, stance: 'walk' } } as BreachState }
  const w = whereIs(level, state.breach, l)
  let nearest: number | null = null, seenAt: number | null = null, heardAt: number | null = null, hunted = false
  for (let t = 0; t < long * TICK_HZ; t++) {
    const next = advanceBreach(state, IDLE_INPUT)
    if (next.state.act !== 'breach') break
    state = next.state
    const b = state.breach, n = b.homes?.find((x) => x.pen === l.pen), now = whereIs(level, b, l)
    if (!nothingAfterHim(b)) hunted = true
    if (n?.called !== undefined && heardAt === null) heardAt = t / TICK_HZ
    const it = now.is === 'out' ? (n?.home !== undefined && n.does !== 'gone' ? n.at! : null) : now.is === 'away' || now.is === 'dead' ? null : now.at
    if (it === null || t % 6 !== 0) continue
    const d = distance(it, b.player.at)
    if (d < 45 && clear(level, yourEye(level, b.player), { ...it, y: groundAt(level, it) + high })) { if (seenAt === null) seenAt = t / TICK_HZ; nearest = Math.min(nearest ?? Infinity, d) }
  }
  const b = state.breach
  return { name: l.name, species: l.species, is: w.is, nearest: nearest === null ? null : Math.round(nearest * 10) / 10, seenAt, heardAt, tracks: level.loved !== undefined && notAtHome(level, b, l) && tracksOf(level, l).some((p) => distance(p.at, at) < 9), hunted }
}

if (process.argv[1]?.endsWith('homes.ts')) {
  const rows: HomeRow[] = []
  for (const seed of seeds) {
    const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, journey = startJourney(isle)
    journey.areas.forEach((area, k) => {
      const laid = layLeg(isle, { ...journey, seen: journey.areas.slice(0, k + 1), done: journey.areas.slice(0, k), leg: { kind: 'area', area } }), { loved: _l, ...bare } = laid.level, act = before ? { ...laid, level: bare } : laid
      for (const l of lovedIn(isle, area)) {
        if (!act.level.animals.some((a) => a.pen === l.pen)) continue
        const at = besideThePen(act, l)
        if (at === null) { console.log(`  ${seed} ${area} ${l.name}: nowhere to stand by it`); continue }
        const row: HomeRow = { seed, area, ...standsThere(act, l, at, seconds) }
        rows.push(row)
        if (rowsToo) console.log(JSON.stringify(row))
      }
    })
  }
  const share = (of: readonly HomeRow[], f: (r: HomeRow) => boolean): string => `${of.filter(f).length} of ${of.length}`
  for (const is of ['all', ...new Set(rows.map((r) => r.is))]) {
    const of = rows.filter((r) => is === 'all' || r.is === is)
    console.log(`${is}: has it before him ${share(of, (r) => r.seenAt !== null)} (within 20 m ${share(of, (r) => (r.nearest ?? 99) < 20)}), hears it ${share(of, (r) => r.heardAt !== null)}, its tracks before him ${share(of, (r) => r.tracks)}, nothing at all ${share(of, (r) => r.seenAt === null && r.heardAt === null && !r.tracks)}; hunted ${share(of, (r) => r.hunted)}`)
  }
}
