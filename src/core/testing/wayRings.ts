/**
 * The coordinating session's ruling J (2026-12-21, R203): the rings of a map's night whose sign is read from too little of
 * the open ground inside them (src/core/breach/ringSight.ts, a point every `RING_CHECK.step` metres). Each kind's floor
 * is a little under the least measured over the 63 way parks when the ruling was carried out (tools/way-rings.ts, 2 m
 * steps): a sensor's four-faced board 0.71 (median 1.00), the airfield's 0.54 (median 0.86, its wrecks and shelter
 * hiding it from part of the ring), the town's gate's name on its lintel's two faces 0.40 (median 0.58; from beside the
 * gate the gate is in sight and its name edge-on). Before the ruling, the paper's ring of about 50 m and a board lettered
 * back to back gave medians of 0.25 (a sensor's place), 0.19 and 0.14. One class is let through: the town's gate with a
 * station's building in its own cell (careful 46 of the 63), which hides the name from all of its ring (R199 noted it).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { WaySign } from '../../contract/way.ts'
import { ringSight } from '../breach/ringSight.ts'

export const RING_CHECK = { step: 4, floors: { airfield: 0.5, town: 0.35, sensor: 0.7 } } as const

/** The rings below their kind's floor, each in words: `town: read from 12% of 111 points`. */
export function ringsNotRead(act: BreachAct): readonly string[] {
  const { level } = act
  const way = level.way
  if (way === undefined) return []
  const stationAtTheGate = level.stations.some((s) => s.cell === way.town.cell)
  return (way.signs ?? []).flatMap((sign: WaySign) => {
    if (sign.place === 'town' && stationAtTheGate) return []
    const r = ringSight(level, way, sign, RING_CHECK.step)
    const share = r.open === 0 ? 0 : r.read / r.open
    return share >= RING_CHECK.floors[sign.place] ? [] : [`${sign.place}${sign.job === undefined ? '' : ` ${sign.job}`}: read from ${Math.round(share * 100)}% of ${r.open} points`]
  })
}
