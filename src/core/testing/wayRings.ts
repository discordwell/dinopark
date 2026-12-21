/**
 * The coordinating session's ruling J (2026-12-21, R203): the rings of a map's night whose sign is read from too little of
 * the open ground inside them (src/core/breach/ringSight.ts, a point every `RING_CHECK.step` metres). Each kind's floor
 * is a little under the least measured over the 63 way parks (tools/way-rings.ts, 2 m steps; the check reads every 4 m).
 *
 * The coordinating session's rulings O and P (2026-12-21, R208, R209): a board sign is one closed box with the whole word
 * on each side, and the town's name is on each end of its gate as on its lintel's two faces. A sign is read where the
 * whole word is (its middle and both its ends) with nothing between that stands higher than the rising sight (a
 * station's jeep and crate, a wreck, pass under the raised words). Measured so: the town's name 0.82 (median 0.87; 0.40
 * and 0.58 with the lintel's two faces alone, and careful 46, a station in the gate's own cell, no longer below it), the
 * airfield's box 0.42 (median 0.78; careful 68, its wrecks before it), a sensor's 0.63 (median 0.97; optimiser 37, 13
 * and 35, the town's gate between). R203's crossing boards measured the same way: the airfield's 0.07 (median 0.82), a
 * sensor's 0.60 (median 1.00); R203 read a board at its middle alone, and held the airfield at 0.5, a sensor at 0.7.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { WaySign } from '../../contract/way.ts'
import { ringSight } from '../breach/ringSight.ts'

export const RING_CHECK = { step: 4, floors: { airfield: 0.35, town: 0.75, sensor: 0.55 } } as const

/** The rings below their kind's floor, each in words: `town: read from 12% of 111 points`. */
export function ringsNotRead(act: BreachAct): readonly string[] {
  const { level } = act
  const way = level.way
  if (way === undefined) return []
  return (way.signs ?? []).flatMap((sign: WaySign) => {
    const r = ringSight(level, way, sign, RING_CHECK.step)
    const share = r.open === 0 ? 0 : r.read / r.open
    return share >= RING_CHECK.floors[sign.place] ? [] : [`${sign.place}${sign.job === undefined ? '' : ` ${sign.job}`}: read from ${Math.round(share * 100)}% of ${r.open} points`]
  })
}
