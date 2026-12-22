/**
 * What `?areas=1` opens: the zoo a scripted player leaves at the end of its third round, landed on the island
 * (island/islandStart.ts landingZoo), as a player who moved at the lease would land. `&seed=N` picks the zoo and the
 * island. Main.ts loads this for that address only.
 */
import type { Stage } from '../../gfx/stage.ts'
import { landingZoo } from '../island/islandStart.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

export function startAreas(stage: Stage, params: URLSearchParams, page: { readonly headless: boolean; readonly save: boolean }): void {
  const seed = Number(params.get('seed') ?? 1)
  window.__areas = openAreas(stage, { seed, headless: page.headless, zoo: landingZoo(seed) })
}
