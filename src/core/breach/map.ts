/**
 * Unit `breach-core`. R42, R56: the map in your hand. It tracks how long you have held it up without
 * a break (the circle closes in on you after a few seconds) and writes in blue ink what differs from
 * the park as built, the first time you come within sight of it.
 *
 * "Within sight" from what the level already knows: a place's cell centre within `MAP.noteCells`
 * with nothing that blocks sight between (the level's colliders, as the animals see you), or within
 * `MAP.besideCells` whatever stands between, since a building's own walls hide its centre.
 */
import type { BreachState, MapNote, MapNoteKind, MapState, PlayerState } from '../../contract/breach.ts'
import type { SiteCell, Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { MAP } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { levelColliders } from '../../level/geometry.ts'
import { underGround } from './aloft.ts'

/** A place that differs from the park as built; `cells` are where it can be seen from (a pen's every cell). */
interface Changed {
  readonly kind: MapNoteKind
  readonly at: SiteCell
  readonly cells: readonly SiteCell[]
}

const changedMemo = new WeakMap<BreachLevel, readonly Changed[]>()

/** Every changed place the level holds: loose pens, dead relays, the command center, the lab if its hatchery is out, incident wrecks. */
function changedPlaces(level: BreachLevel): readonly Changed[] {
  const memo = changedMemo.get(level)
  if (memo) return memo
  const out: Changed[] = []
  for (const a of level.animals) if (a.state === 'loose' || a.state === 'headline') out.push({ kind: 'fenceDown', at: a.cells[0] as SiteCell, cells: a.cells })
  for (const r of level.relays) out.push({ kind: 'relayDead', at: r.cell, cells: [r.cell] })
  if (level.packs.some((p) => p.cause.kind === 'feeding' && p.cause.site === 'lab')) out.push({ kind: 'brokenIn', at: level.lab, cells: [level.lab] })
  for (const p of level.packs) if (p.cause.kind === 'feeding' && p.cause.site === 'incident' && !out.some((c) => c.kind === 'wreck' && c.at === p.cell)) out.push({ kind: 'wreck', at: p.cell, cells: [p.cell] })
  changedMemo.set(level, out)
  return out
}

/** R51, R56: the map as you pick it up: blank but for the command center you just came out of. */
export function pickUpMap(level: BreachLevel, tick: Tick): MapState {
  return { raisedSeconds: 0, circle: null, notes: [{ kind: 'brokenIn', at: level.bunker, tick }] }
}

/** The cell of `cells` you see from where you stand, or null. */
function seen(level: BreachLevel, from: PlayerState, cells: readonly SiteCell[]): SiteCell | null {
  if (underGround(level, from) || from.inside !== null) return null
  const m = level.cellWorldMetres
  for (const c of cells) {
    const centre = cellCentreWorld(c, m)
    const d = distance(from.at, centre) / m
    if (d <= MAP.besideCells) return c
    if (d <= MAP.noteCells && lineOfSight(levelColliders(level), from.at, centre)) return c
  }
  return null
}

/**
 * One tick of the map: how long it has been up, the circle, and the notes for places first in
 * sight, for relays turned on this tick and for members who died this tick where you stand.
 */
export function stepMap(level: BreachLevel, b: BreachState, held: boolean, restored: readonly SiteCell[], bodies: number, knocks = false): MapState | null {
  const map = b.map
  if (map === null) return null
  const notes: MapNote[] = [...map.notes]
  const noted = (kind: MapNoteKind, at: SiteCell): boolean => notes.some((n) => n.kind === kind && n.at === at)
  for (const place of changedPlaces(level)) {
    if (noted(place.kind, place.at)) continue
    // A relay you have already turned on is no longer dead.
    if (place.kind === 'relayDead' && noted('relayRestored', place.at)) continue
    if (seen(level, b.player, place.cells) !== null) notes.push({ kind: place.kind, at: place.at, tick: b.tick })
  }
  for (const at of restored) if (!noted('relayRestored', at)) notes.push({ kind: 'relayRestored', at, tick: b.tick })
  const here = cellOfWorld(b.player.at, level.cellWorldMetres)
  if (here !== null) for (let i = 0; i < bodies; i++) notes.push({ kind: 'body', at: here, tick: b.tick })
  // R81: a warning near you knocks it down until you let go of the key (under the map's night a hurt does: knocksMap).
  const knocked = held && (knocks || map.knocked === true)
  const raised = held && !knocked
  const raisedSeconds = raised ? map.raisedSeconds + TICK_SECONDS : 0
  const showing = raisedSeconds - MAP.circleAfterSeconds
  const circle =
    showing < -1e-9
      ? null
      : { at: b.player.at, radiusMetres: MAP.circleStartMetres - (MAP.circleStartMetres - MAP.circleEndMetres) * Math.min(1, showing / MAP.circleCloseSeconds) }
  const shown = { raisedSeconds, circle, notes, ...(raised || map.heldOnce === true ? { heldOnce: true as const } : {}) }
  return knocked ? { ...shown, knocked } : shown
}
