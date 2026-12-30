/** One island for `nightGround.ts --things`: a line a zone, `INV` and JSON: its kinds by how each comes into the night (src/core/convert/compare.ts), what of that nobody has named, its staff paths (below.ts), and its ground by day against its ground by night. */
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { roundTheDome } from '../../src/core/areas/relief.ts'
import { areaNight, standsOf } from '../../src/core/areas/night.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { onGround, sentTo, walksOf } from '../../src/core/breach/wayThrough.ts'
import { changesOf } from '../../src/core/convert/changes.ts'
import { differencesOf, owedFor, unnamed } from '../../src/core/convert/compare.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { KIND, W, cellOf, isLane } from '../../src/core/frontback/park.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { isReached } from '../../src/core/ground/ways.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { createRng } from '../../src/core/rng.ts'
import { furnish } from '../../src/core/testing/furnishedIsle.ts'
import { reliefAt, reliefOf } from '../../src/core/view/dayRelief.ts'
import { belowOf, type Below } from './below.ts'

export type How = 'same' | 'anew' | 'block' | 'moved' | 'changed' | 'missing' | 'added'
/** Of a kind, or a part of it: how many are each way, how far those are that moved (or how high or low), and the reasons given. */
export interface Tally { n: Partial<Record<How, number>>; by: number[]; why: Record<string, number> }
export interface ZoneRow { readonly name: string; readonly zone: string; readonly furnished: boolean; readonly things: Record<string, Tally>; /** Differences in no list. */ readonly unnamed: readonly string[]; /** Places the night sends him to and he does not get to (src/core/breach/wayThrough.ts); pens that stand level with the ground round them. */ readonly lost: readonly string[]; readonly level: number; readonly below: Below; readonly ground: Record<string, readonly [level: number, near: number, off: number]>; readonly sight: { readonly lines: number; readonly night: number; readonly day: number } }

/** By day's own heights (view/dayRelief.ts) and the night's, at every fourth metre of what is his: within 0.3 m of each other, within 1 m, farther. */
function groundsOf(area: Area, { level }: BreachAct): ZoneRow['ground'] {
  const { site } = area, land = level.land!, g = groundOf(land), relief = reliefOf(land, site, [...standsOf(area).flatMap((s) => s.cells), ...(area.ride ?? []), ...roundTheDome(area)]), out: Record<string, [number, number, number]> = {}
  // For one on his feet by day a pen guests look into lies as deep as by night (game/builder/sunkPens.ts).
  const drop = (pen: number): number => relief.drops.find((d) => d.pen === pen)?.deep ?? 0
  for (let z = 2; z < 480; z += 4) for (let x = 2; x < 720; x += 4) {
    const c = cellOf(Math.floor(x / M), Math.floor(z / M)), k = site.kind[c]!
    if (k === KIND.building || c >= W * 20) continue
    const what = site.terrain[c] === 'water' ? 'river' : k === KIND.pen ? 'in a pen' : isLane(k) ? 'staff path' : k === KIND.path ? 'guests\' walk' : 'open ground', by = Math.abs(reliefAt(relief, x, z) - (k === KIND.pen ? drop(site.owner[c]!) : 0) - surfaceAt(g, x, z))
    const row = (out[what] ??= [0, 0, 0])
    row[by < 0.3 ? 0 : by < 1 ? 1 : 2]++
  }
  return out
}

/**
 * How much the ground alone hides, by the night's heights and by the day's: of so many lines from one who creeps to a hunter's eyes, both on his ways or the open ground and 25 to 40 m apart, those the ground breaks. Nothing that stands on it is asked.
 */
function sightsOf(area: Area, { level }: BreachAct): ZoneRow['sight'] {
  const { site } = area, land = level.land!, g = groundOf(land), relief = reliefOf(land, site, [...standsOf(area).flatMap((s) => s.cells), ...(area.ride ?? []), ...roundTheDome(area)]), rng = createRng(1).fork(area.id)
  const free = site.kind.reduce<number[]>((all, k, c) => { if (k !== KIND.pen && k !== KIND.building && k !== KIND.plot && site.terrain[c] !== 'water') all.push(c); return all }, []), out = { lines: 0, night: 0, day: 0 }
  if (free.length === 0) return out
  for (let n = 0; n < 4000 && out.lines < 600; n++) {
    const c = free[rng.int(free.length)]!, x = ((c % W) + rng.next()) * M, z = (Math.floor(c / W) + rng.next()) * M, a = rng.next() * 2 * Math.PI, long = 25 + 15 * rng.next(), x1 = x + Math.cos(a) * long, z1 = z + Math.sin(a) * long, to = cellOf(Math.floor(x1 / M), Math.floor(z1 / M))
    if (to < 0 || !free.includes(to)) continue
    out.lines++
    const breaks = (up: (x: number, z: number) => number): boolean => { const from = up(x, z) + 1, eyes = up(x1, z1) + 1.6; for (let k = 1; k < long; k++) { const t = k / long; if (up(x + (x1 - x) * t, z + (z1 - z) * t) > from + (eyes - from) * t) return true } return false }
    if (breaks((p, q) => surfaceAt(g, p, q))) out.night++
    if (breaks((p, q) => reliefAt(relief, p, q))) out.day++
  }
  return out
}

/** Every thing of the zone by its kind, and by itself each part of a kind that is another. */
function thingsOf(isle: Isle, id: Area['id'], act: BreachAct): Pick<ZoneRow, 'things' | 'unnamed'> {
  const { zone } = areaNight(isle, id)!, things: Record<string, Tally> = {}, all = differencesOf(zone, act), changes = changesOf(zone, act), whole = new Map(all.flatMap((d) => (d.part === undefined ? [[d.of, d] as const] : [])))
  const add = (kind: string, how: How, by?: number, why?: string): void => {
    const t = (things[kind] ??= { n: {}, by: [], why: {} })
    t.n[how] = (t.n[how] ?? 0) + 1
    if (by !== undefined) t.by.push(Math.round(by * 10) / 10)
    if (why !== undefined) t.why[`${how}: ${why}`] = (t.why[`${how}: ${why}`] ?? 0) + 1
  }
  const whyOf = (d: (typeof all)[number]): string | undefined => { const o = owedFor(zone, d); return o ? `${o.why} [${o.step}]` : changes.find((c) => c.does !== 'adds' && c.of === d.of && (c.part === undefined || c.part === d.part))?.why }
  for (const t of zone.things.values()) { const d = whole.get(t.id); if (d) add(t.kind, d.how, d.by, whyOf(d)); else add(t.kind, t.form?.stands === 'as a block' ? 'block' : 'same') }
  for (const d of all) if (d.part !== undefined) add(`${zone.things.get(d.of)!.kind}, its ${d.part.replace(/ (north|east|south|west)$/, '')}`, d.how, d.by, whyOf(d))
  for (const c of changes) if (c.does === 'adds') add(c.what, 'added', undefined, c.why)
  return { things, unnamed: unnamed(zone, act).map((d) => `${d.of} ${d.part ?? ''} ${d.how} ${d.by?.toFixed(1) ?? ''}`) }
}

const lostIn = ({ level }: BreachAct): string[] => { const { seen } = walksOf(level); return sentTo(level).flatMap((g) => (isReached(level, seen, onGround(level, g.at), g.within) ? [] : [`${g.name} at ${g.at.x.toFixed(0)},${g.at.z.toFixed(0)}`])) }

export function islandOf(what: string): void {
  const [seed, days, player, purse, all] = what.split(':') as [string, string, IslePlayer, string, string | undefined], zoo = landingZoo(Number(seed))
  const played = playIsle(Number(seed), { ...zoo, cashM: zoo.cashM * Number(purse) }, player, Number(days), { desk: 'good', ...(process.argv.includes('--keepers=tunnel') ? { keepers: 'tunnel' as const } : {}) }).isle, isle: Isle = all === undefined ? played : furnish(played), j = startJourney(isle)
  for (const [n, id] of j.areas.entries()) {
    const area = isle.areas.find((a) => a.id === id)!
    try {
      const act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } })
      const row: ZoneRow = { name: `${what} ${id}`, zone: id, furnished: all !== undefined, ...thingsOf(isle, id, act), lost: lostIn(act), level: (act.level.land?.pits ?? []).filter((p) => p.pen !== undefined && p.y >= 0).length, below: belowOf(area, act), ground: groundsOf(area, act), sight: sightsOf(area, act) }
      console.log(`INV ${JSON.stringify(row)}`)
    } catch (e) { console.log(`ERR ${what} ${id} ${String((e as Error).stack).split('\n').slice(0, 4).join(' | ')}`) }
  }
}
