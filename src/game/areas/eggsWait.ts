/**
 * Eggs that wait for him to choose (core/areas/looksFor.ts eggsWaiting), told wherever he is: a letter for each clutch, a line in the bar while nobody speaks, and a sign over the house they
 * lie in, in every zone in view and from over the whole island. A press on any of the three holds them to the lamp; more than two clutches are one letter and one line, which open the window
 * of their house. On 2026-12-29 one who looked for them found them after twenty-five clicks,
 * by the sign in the one zone that has it, and for another the nurse had chosen before he knew of any.
 */
import { eggsWaiting } from '../../core/areas/looksFor.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Clutch, Isle } from '../../core/areas/state.ts'
import { NURSERY, areaSpec, heartOf, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { nurseHouse } from './breedBoard.ts'
import type { Letter } from '../bar/inbox.ts'
import type { News } from '../bar/seam.ts'
import { EGG, lampChip, yardChip, type YoungUse } from './broodUi.ts'
import { EGGS_MANY, EGGS_WAIT } from './broodWords.ts'

/** So many clutches have a letter each; with ten pairs there would be ten on top of all others. */
const EACH = 2
/** What a press leads to: a clutch before the lamp, or with null the window of the house in that zone. */
export interface EggsAt { readonly area: HeartId; readonly clutch: number | null }
/** The letter of them all has one key, so that it is not new again with each clutch that is laid. */
const ALL = 'eggs:all'
const keyOf = (area: HeartId, c: Clutch): string => `eggs:${area}:${c.key}`
/** Where a letter about eggs leads now; null for any other letter, or with nothing left to choose. */
export function eggsOf(isle: Isle, letter: string): EggsAt | null {
  if (letter === ALL) { const first = eggsWaiting(isle)[0]; return first ? { area: first.area, clutch: null } : null }
  const [kind, area, clutch] = letter.split(':')
  return kind === 'eggs' && area !== undefined ? { area: area as HeartId, clutch: Number(clutch) } : null
}
export const eggLetters = (isle: Isle, all = eggsWaiting(isle)): Letter[] => all.length > EACH ? [{ key: ALL, from: '', says: EGGS_MANY(all.length), picture: EGG, goes: true }]
  : all.map(({ area, clutch: c }) => ({ key: keyOf(area, c), from: `${c.parents[0]} and ${c.parents[1]}`, says: EGGS_WAIT(c), picture: EGG, goes: true }))
/** The line for those he has not had before him yet. It is the last of all that is said in the bar (bar.ts newsNow). */
export function eggNews(isle: Isle, seen: (area: HeartId, clutch: number) => boolean, opens: (at: EggsAt) => void): News | null {
  const all = eggsWaiting(isle), next = all.find(({ area, clutch }) => !seen(area, clutch.key)), many = all.length > EACH
  return next ? { text: `${many ? EGGS_MANY(all.length) : EGGS_WAIT(next.clutch)} ▸`, face: EGG, go: () => opens({ area: next.area, clutch: many ? null : next.clutch.key }) } : null
}

/** A sign over the ground (areasUi.ts pin): its place in the world, metres, and what a press on it does. */
export interface Sign { readonly key: string; readonly cls: string; readonly html: string; readonly at: { readonly x: number; readonly y: number; readonly z: number }; /** Pixels it stands higher, over another on the same roof. */ readonly up: number; readonly does: Readonly<Record<string, string>> }
/** Metres over the ground a sign on the hatchery's glass house and on a nursery stands. */
const ROOF = 26
/** The signs of the houses where animals are bred: `whole`: over the whole island, where only what waits for him is told; `active`: the zone in view, which tells of its yard as well. */
export function broodSigns(areas: readonly AreaReading[], active: HeartId, whole: boolean, calls: YoungUse['calls']): readonly Sign[] {
  return areas.flatMap((a): Sign[] => {
    const house = a.brood && nurseHouse(a.area), here = !whole && a.area.id === active
    if (!house) return []
    const o = areaSpec(a.area.id), lamp = lampChip(a, calls, whole), yard = here ? yardChip(a) : null, on = { x: o.x + house.x, y: ROOF, z: o.z + house.z }
    // The great yard lies beside its halls; a nursery's is under the same roof.
    const green = a.area.nursery ? undefined : heartOf(a.area).pieces.find((p) => p.what === 'nursery')
    const over = green ? { x: o.x + (green.x + green.w / 2) * M, y: 12, z: o.z + (green.y + green.d / 2) * M } : on
    return [
      ...(yard ? [{ key: 'yard', cls: `chip${yard.warn ? ' warn' : ''}`, html: `<div class="ic">${EGG}</div>${yard.html}`, at: over, up: 0, does: { a: 'inspect', kind: 'nursery', id: String(a.area.nursery?.id ?? 0) } }] : []),
      ...(lamp && (here || !lamp.quiet) ? [{ key: `lamp:${a.area.id}`, cls: lamp.quiet ? 'chip' : 'chip eggs', html: lamp.html, at: on, up: yard && !green ? 30 : 0, does: { b: 'lamp', area: a.area.id, id: String(lamp.clutch) } }] : []),
    ]
  })
}
/** The square of ground beside which the window of the house opens. */
export function hallAt(a: AreaReading): { readonly corner: number; readonly side: number } {
  const n = a.area.nursery, p = n ? null : heartOf(a.area).pieces.find((q) => q.what === 'incubator')
  return n ? { corner: n.corner, side: NURSERY.side } : { corner: p ? p.y * 30 + p.x : 7 * 30 + 15, side: p?.w ?? NURSERY.side }
}
