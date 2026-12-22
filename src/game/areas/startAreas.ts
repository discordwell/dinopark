/**
 * What `?areas=1` opens: the zoo a scripted player leaves at the end of its third round, landed on the island
 * (island/islandStart.ts landingZoo), as a player who moved at the lease would land. `&seed=N` picks the zoo and the
 * island. Main.ts loads this for that address only.
 */
import type { Stage } from '../../gfx/stage.ts'
import { landingZoo } from '../island/islandStart.ts'
import { playIsle } from '../../core/areas/play.ts'
import type { IslePlayer } from '../../core/areas/players.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

export function startAreas(stage: Stage, params: URLSearchParams, page: { readonly headless: boolean; readonly save: boolean }): void {
  const seed = Number(params.get('seed') ?? 1), zoo = landingZoo(seed)
  // `&months=N` opens on the island a scripted player has built in N months, for a look at a later one.
  const months = Number(params.get('months') ?? 0)
  const isle = months > 0 ? playIsle(seed, zoo, (params.get('player') ?? 'sensible') as IslePlayer, months).isle : undefined
  window.__areas = openAreas(stage, { seed, headless: page.headless, zoo, isle })
}
