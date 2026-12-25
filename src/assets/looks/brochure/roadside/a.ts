import { random, tile } from '../ink.ts'
import type { RoadsideHand } from './seam.ts'
import { landing } from './a-landing.ts'
import { stables } from './a-stables.ts'
import { safari } from './a-safari.ts'
import { aviary } from './a-aviary.ts'
import { hatchery } from './a-hatchery.ts'
import { high } from './a-high.ts'
import { woods } from './a-woods.ts'
import { townroad } from './a-townroad.ts'

const sets = { landing, stables, safari, aviary, hatchery, high, woods, townroad }

export const roadside: RoadsideHand = {
  draw(m, of, piece, seed) {
    const surface = m.surface
    m.surface = tile.enamel
    sets[of][piece](m, random(701 + seed * 7919))
    m.surface = surface
  },
}
