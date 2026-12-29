/** The platforms a viewing tower could stand on, a ring round each, in the zoo and on the island: broad where one can stand, smaller the more is missing (core/view/towerHand.ts). */
import { SCENE_SPECIES } from '../../core/data/frontBack.ts'
import type { TowerAt } from '../../core/view/towerHand.ts'
import { ringsOn, type Ring } from './rings.ts'

const GOLD = '#ffb928', RED = '#ed4034', EDGE = '#123849', EDGE_M = 1.6

/** Each with a dark edge, for the walks are as pale as gold; the one he points at (`here`) is red where none can stand. In metres. */
export const towerRings = (all: readonly { readonly at: TowerAt; readonly x: number; readonly z: number; readonly here: boolean }[]): ReturnType<typeof ringsOn> =>
  ringsOn(all.flatMap(({ at, x, z, here }): Ring[] => {
    const can = at.priceM !== null, near = at.have === SCENE_SPECIES - 1, out = can ? 18 : near ? 15 : 9
    return [{ x, z, colour: EDGE, opacity: 0.9, out: out + EDGE_M, broad: EDGE_M }, { x, z, colour: here && !can ? RED : GOLD, opacity: 1, out, broad: can ? 6 : near ? 4 : 2.5 }]
  }))
