import { LAND } from '../../../core/data/land.ts'
import { BREAKS_IN } from '../../../core/data/breaksIn.ts'

/**
 * What an iron grate over a keepers' tunnel is made of, and what is left of it when a heavy one has broken in (core/breach/breaksIn.ts). All of it in one frame: the middle of the opening over the tunnel's floor, its long side along Z, the ground `TOP` over the floor.
 */
const T = LAND.tunnel
export const [ACROSS, ALONG] = [T.grate.across, T.grate.along]
export const TOP = T.high + T.cover.thin
export const HEAP = BREAKS_IN.heap
export const IRON = '#3f474a'
export const RUST = '#6a4a35'
export const SOIL = ['#4d4030', '#5a4a36', '#3f3528', '#66553d'] as const
export const SOD = ['#5c7a48', '#4f6b3f'] as const
export const STONE = ['#cdbf9a', '#a79f8b', '#8f8977'] as const
/** Where along the tunnel its bars lie, as their light has them (game/scene/throughGrates.ts). */
export const BARS: readonly number[] = Array.from({ length: 15 }, (_, k) => -ALONG + 0.12 + k * 0.22)
