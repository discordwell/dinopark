/** R350: the ground of the corners on the night's land, a metre at a time, as the day lays it (assets/looks/brochure/corner/walk.ts): the stones, the pen's own earth beside them, and its floor. */
import { stoneInk } from '../../assets/looks/brochure/corner/index.ts'
import { dressOf } from '../../assets/looks/brochure/corner/seam.ts'
import type { SceneryView } from '../../contract/view.ts'
import { readPaving, readWear } from '../../core/data/corners.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { noise } from '../../core/land/ground.ts'
import { wornOn } from '../../core/view/landView.ts'
import type { CornerGround } from './land.ts'

/** Metres beside the paving that are the pen's own earth, ragged by as much again. */
const VERGE = 2.1
/** A draw of its own for each metre of ground. */
const roll = (x: number, z: number, n: number): number => { const v = Math.sin(Math.floor(x) * 127.1 + Math.floor(z) * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v) }

export function cornerGround(scenery: Pick<SceneryView, 'corners' | 'pens'>): CornerGround | null {
  const { corners } = scenery
  if (corners === undefined) return null
  const on = wornOn(corners), pens = (scenery.pens ?? []).filter((p) => p.look !== undefined)
  const penAt = (x: number, z: number) => pens.find((p) => x >= p.x && x < p.x + p.span && z >= p.z && z < p.z + p.span)
  const soils = new Map<number, ReturnType<typeof dressOf>['soil']>()
  const soilOf = (wears: number): ReturnType<typeof dressOf>['soil'] => { let s = soils.get(wears); if (!s) soils.set(wears, (s = dressOf(readWear(wears)!).soil)); return s }
  const pick = (s: ReturnType<typeof dressOf>['soil'], r: number): string => (r < 0.5 ? s.floor : r < 0.8 ? s.light : s.shade)
  return {
    at: (x, z) => on({ x, z }) !== undefined || penAt(x, z) !== undefined,
    stone(x, z) {
      const w = on({ x, z }), p = w === undefined ? null : readPaving(w.paving)
      return p === null ? null : stoneInk(p, w!.joins, x - (Math.floor(x / M) + 0.5) * M, z - (Math.floor(z / M) + 0.5) * M, roll(x, z, 1), roll(x, z, 2))
    },
    verge(x, z, out) {
      const w = on({ x, z })
      return w === undefined || w.edge === 0 || out > VERGE * (0.5 + noise(x / 2.6, z / 2.6)) ? null : pick(soilOf(w.edge), roll(x, z, 3))
    },
    floor(x, z) {
      const p = penAt(x, z)
      return p === undefined ? null : pick(dressOf({ species: p.species, fence: 0, ground: p.look!.ground, plants: p.look!.plants, sign: 0, ink: 0 }).soil, roll(x, z, 4))
    },
  }
}
