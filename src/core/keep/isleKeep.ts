/**
 * An island in a save, and out of one (keep.ts): as text, for a night keeps the island it was cut from beside itself. The island and its clock as
 * they stand, the guests and keepers of every area on their feet, the escape in the middle of it, and the night just over.
 */
import type { Fight } from '../control/escape.ts'
import { crewSince } from '../areas/crew.ts'
import * as areas from '../data/areas.ts'
import type { NightReport } from '../frontback/morning.ts'
import { penById, type FbPen } from '../frontback/park.ts'
import { stampOf } from '../frontback/stamp.ts'
import { DAY_TICKS } from '../running/clock.ts'
import type { Run } from '../running/state.ts'
import { RUN_RULES_STAMP } from '../running/step.ts'
import { animalIn } from '../areas/lost.ts'
import { readIsle } from '../areas/reading.ts'
import { withHouseNames } from '../areas/resortNames.ts'
import { enterIsle, isleAt, isleRuns, tickIsle, type IsleEntry, type IsleRun } from '../areas/run.ts'
import { crossingsOn } from '../areas/crossings.ts'
import { joined } from '../areas/joins.ts'
import { lent } from '../areas/site.ts'
import type { Area, Crate, Isle } from '../areas/state.ts'
import { onItsHeart } from './heartKeep.ts'
import { isleRunShape, isleShape } from './isleShape.ts'
import { namesBack } from './namedKeep.ts'
import { allHome } from '../areas/roamers.ts'
import { KEPT, backOf, counting, fitted, type Gone } from './keep.ts'
import { fightShape } from './runShape.ts'
import { TODAY, maybe } from './shape.ts'

/** This build's rules of the areas: every number they are played by, the zoo's, its clock's and the scenery's among them. */
export const AREAS_STAMP = `${stampOf(areas)}.${RUN_RULES_STAMP}`

/** An island as it is left. */
export interface IsleAsLeft {
  readonly run: IsleRun
  /** The escape on the control screen, left in the middle of it. */
  readonly fight?: Fight | undefined
  /** The night just over, while this is still the morning after it. */
  readonly night?: NightReport | undefined
}
export interface IsleOpened extends IsleAsLeft {
  readonly gone: readonly Gone[]
  readonly savedAt: number
}

export const encodeIsle = ({ run, fight, night }: IsleAsLeft, savedAt: number): string =>
  JSON.stringify({ areas: 3, kept: KEPT, stamp: AREAS_STAMP, savedAt, run: isleRunShape.write({ ...run, walks: new Map([...run.walks].map(([id, w]) => [id, w.run])) }), ...(fight ? { fight: fightShape.write(fight) } : {}), ...(night ? { night } : {}) })

/** An animal whose pen no longer stands is in a crate by its area's road (areas/acts.ts `crate`). */
const crated = (p: FbPen, area: Area, key: number): Crate => ({ key, ...animalIn(area, p), ...(area.id === 'landing' ? {} : { at: area.id }) })

/** An island read, made to fit today's rules; `stirred`: the areas something moved in. */
function fits(old: Isle): { readonly isle: Isle; readonly gone: readonly Gone[]; readonly stirred: ReadonlySet<string> } {
  const gone: Gone[] = [], stirred = new Set<string>(), read = namesBack(old)
  let isle = read
  for (const was of read.areas) {
    const heart = onItsHeart(read.seed, was, crossingsOn(read).flatMap(({ a, b }) => (a.id === was.id ? [a.cell] : b.id === was.id ? [b.cell] : []))), { area } = heart, fit = fitted(area.site, (site) => lent({ ...area, site }))
    if (!fit.stirred && area === was) continue
    const f = { ...fit, gone: [...heart.gone, ...fit.gone], pens: [...heart.pens, ...fit.pens] }
    stirred.add(area.id)
    gone.push(...f.gone, ...f.pens.map((p): Gone => ({ what: 'animal', name: p.name, backM: 0, crated: true })))
    const here = new Set(f.park.pens.map((p) => p.id))
    const brood = area.brood && { ...area.brood, courting: area.brood.courting.filter((c) => here.has(c.a) && here.has(c.b)) }
    isle = {
      ...isle, areas: isle.areas.map((a) => (a === was ? { ...area, site: f.park, ...(brood ? { brood } : {}) } : a)),
      crates: [...isle.crates, ...f.pens.map((p, i) => crated(p, was, isle.nextCrate + i))], nextCrate: isle.nextCrate + f.pens.length,
    }
    // One laid anew has the walks of its house, and none to the zones beside it.
    if (area !== was) isle = joined(isle, area.id)
  }
  // Whoever had a name on a range whose ground is another's now is in its crate (R425).
  for (const was of read.areas) for (const r of was.ranges) if (r.named?.length && !isle.areas.find((a) => a.id === was.id)!.ranges.some((x) => x.id === r.id)) isle = allHome(isle, was, r)
  return { isle: { ...isle, cashM: isle.cashM + backOf(gone) }, gone, stirred }
}

interface File { readonly areas: number; readonly kept?: number; readonly stamp: string; readonly savedAt: number; readonly run?: unknown; readonly isle?: unknown; readonly entries?: readonly IsleEntry[]; readonly tick?: number; readonly fight?: unknown; readonly night?: NightReport }

/** The island a file holds, with nobody on his feet where `alone`. Throws where it cannot be read. */
function readFile(file: File, alone: boolean): { readonly run: IsleRun; readonly gone: readonly Gone[]; readonly night?: NightReport | undefined } {
  const on = counting(file.kept ?? 0)
  // One from before saves held the island as it stands: as it was at its last dawn, and what of the day's doings today's rules take.
  if (file.areas === 2) {
    const { isle, gone } = fits(isleShape.read(file.isle, on)), run = isleAt({ isle, tick: isle.day * DAY_TICKS, inM: 0, outM: 0, cut: false, escape: null })
    for (const e of file.entries ?? []) {
      while (run.tick < e.tick && isleRuns(run)) tickIsle(run)
      enterIsle(run, e)
    }
    while (run.tick < (file.tick ?? 0) && isleRuns(run)) tickIsle(run)
    const last = file.entries?.at(-1)
    return { run, gone: [...on.gone, ...gone], ...(last?.kind === 'morning' ? { night: last.report } : {}) }
  }
  const { walks, isle: read, ...clock } = isleRunShape.read(file.run, on), { isle, gone, stirred } = fits(read)
  const stands = clock.escape && isle.areas.find((a) => a.id === clock.escape!.area)?.site
  if (clock.escape && !(stands && clock.escape.case.pens.every((id) => penById(stands, id)))) clock.escape = null
  const on_ = new Map([...walks].map(([id, w]): [string, Partial<Run>] => [id, alone || stirred.has(id) ? { ...w, parties: [], keepers: [] } : w]))
  return { run: isleAt({ ...clock, isle: { ...isle, cashM: isle.cashM + backOf(on.gone) } }, on_), gone: [...on.gone, ...gone], night: file.night }
}

/** Whether today's rules can play it: a day of it, on a copy. */
function lives(run: IsleRun): boolean {
  try {
    run.escape = null
    run.cut = false
    for (let i = 0; i < DAY_TICKS; i++) tickIsle(run)
    return readIsle(run.isle).guests >= 0 && Number.isFinite(run.isle.cashM)
  } catch { return false }
}

/** An island as it was left, whichever version it was left in; null for one this build cannot make anything of. */
export function openIsle(text: string): IsleOpened | null {
  let file: File
  try { file = JSON.parse(text) as File } catch { return null }
  if (typeof file?.areas !== 'number') return null
  const same = file.stamp === AREAS_STAMP && file.kept === KEPT
  for (const alone of [false, true]) {
    try {
      if (!same && !lives(readFile(file, alone).run)) continue
      const { run, gone, night } = readFile(file, alone)
      // Not while its night is ahead: the morning after that makes them.
      if (!run.cut) run.isle = withHouseNames(crewSince(run.isle, night !== undefined))
      return { run, gone, night, fight: run.escape ? maybe(fightShape).read(file.fight, TODAY) : undefined, savedAt: Number(file.savedAt) }
    } catch { /* with nobody on it, then; or not at all */ }
  }
  return null
}
