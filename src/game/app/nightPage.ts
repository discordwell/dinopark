/**
 * A night on the page (R267), played by the app of acts (hooks.ts) and handed back to whoever cut to it for the morning after.
 * Everything the night is comes with this module, so whoever plays by day imports it as the night comes and never with the page.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Stage } from '../../gfx/stage.ts'
import { createApp, type App, type LegsHook, type MorningHook } from './hooks.ts'
import type { Saving } from './saving.ts'

export { nightReportOf } from '../../core/frontback/night.ts'
export { dropUnready, journeyOn, layIsleAhead, layIsleLeft, layOneNight, layOnIsle, whileItIsLaid } from './cutNight.ts'
export { legsOf } from './journeyLegs.ts'
export { startJourney } from '../../core/journey/areas.ts'
export { cutJourney, layingOf } from '../../core/journey/legs.ts'
export { nightDeeds } from '../../core/journey/deeds.ts'
export { allTheFallen, morningsOf } from '../../core/journey/morning.ts'

/** How a night in play is kept: `keep` hears it as it stands, and never its ending. */
export const keptBy = (keep: (night: BreachAct) => void, works: () => boolean): Saving => ({
  get works() { return works() },
  save: (game) => { if (game.act === 'breach') keep(game) },
})

export interface NightOnPage {
  readonly headless: boolean
  readonly saving?: Saving | undefined
  /** The player's own click cut to it, and holds the mouse. */
  readonly byClick: boolean
  readonly morning?: MorningHook | undefined
  /** The night goes across the island: who lays its legs (R339). */
  readonly legs?: LegsHook | undefined
  /** When its first picture is due (cutNight.ts `whileItIsLaid`). */
  readonly due?: Promise<void> | undefined
}

/** Mounts a night that is laid, and gives the page its hooks. */
export function playNight(stage: Stage, start: BreachAct, { headless, saving, byClick, morning, legs, due }: NightOnPage): App {
  // Every way here is behind the picture failing (cutNight.ts), which runs on until the night's own is up (`App.settled`).
  const app = createApp(stage, { headless, start, saving, cutByClick: byClick, behind: due ?? true, morning, ...(legs === undefined ? {} : { legs }) })
  window.__dino = app.hooks
  if (headless) app.hooks.step(0)
  void app.settled.then(() => { app.hooks.ready = true })
  return app
}
