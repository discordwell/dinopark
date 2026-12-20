/**
 * lane/way, 2026-12-20 (R182 (5), the brief's step 3): the ringed places and weapon stations of a map's night with nothing
 * WAY_TALL.metres tall within WAY_TALL.nearMetres of them, as look's tools/look/landmarks.ts measures it (the thing's
 * footprint, its centre less half its widest side). None on the first 63 parks at a4c6b7ba (767 places), so the cut adds
 * no tall thing; this holds it.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachAct } from '../../contract/game.ts'
import { rackAt } from '../breach/power.ts'
import { WAY_TALL } from '../data/mapNight.ts'
import { cellCentreWorld } from '../ids.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import * as exact from '../geom/exactMath.ts'

export function placesWithNothingTall(act: BreachAct): readonly string[] {
  const { level } = act
  const way = level.way
  if (way === undefined) return []
  const m = level.cellWorldMetres
  const tall = [...breachScenery(level, act.park).entities, ...breachView(act, []).entities].filter((e) => {
    if (e.asset.startsWith('plant.') || e.asset.startsWith('prop.') || e.asset.startsWith('ground.') || e.asset.startsWith('fence')) return false
    return assetSpec(e.asset).size[1] * (e.scale ?? 1) >= WAY_TALL.metres
  })
  const places = [
    { what: 'airfield', at: way.airfield.at },
    { what: 'town gate', at: way.town.gate.at },
    ...level.relays.map((r) => ({ what: `job ${r.id}`, at: r.box })),
    ...level.stations.filter((s) => s.cell !== level.strongpoint && rackAt(level, act.breach, s.cell) > 0).map((s) => ({ what: `rack ${s.cell}`, at: cellCentreWorld(s.cell, m) })),
  ]
  const gap = (t: (typeof tall)[number], at: { x: number; z: number }): number => {
    const size = assetSpec(t.asset).size
    return Math.max(0, exact.hypot2(t.at.x - at.x, t.at.z - at.z) - (Math.max(size[0], size[2]) * (t.scale ?? 1)) / 2)
  }
  return places.filter((p) => !tall.some((t) => gap(t, p.at) <= WAY_TALL.nearMetres)).map((p) => `${p.what} at ${p.at.x.toFixed(0)},${p.at.z.toFixed(0)}: nothing tall beside it`)
}
