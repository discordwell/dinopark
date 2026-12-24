/**
 * The test page's parks and islands (`?park=`, `?islandcut=`, testDoor.ts): a night on one at once, or a test park on the running clock, in
 * its round, to the cut its rounds make or B brings; and the morning after, on the clock again. `&escape=<kind>` as testDays.ts has it.
 * Nothing of it is saved, and the game never loads it.
 */
import { morningAfter } from '../../core/frontback/morning.ts'
import { settled } from '../../core/running/rounds.ts'
import { zooOf } from '../../core/keep/zooKeep.ts'
import type { RunLog, RunStart } from '../../core/running/step.ts'
import { lostLines } from '../../core/view/fbView.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Stage } from '../../gfx/stage.ts'
import { endZoo, playZoo } from '../running/runDay.ts'
import { escapeAsked } from '../running/testDays.ts'
import type { MorningHook } from './hooks.ts'
import { nightReportOf, playNight, whileItIsLaid } from './nightPage.ts'
import { atItsCut, dawnAfter, endNight, openTestDoor, type AtItsCut } from './testDoor.ts'

export function openTestPark(stage: Stage, params: URLSearchParams, headless: boolean): void {
  const door = openTestDoor(params)
  const escape = escapeAsked(params)

  const zoo = (start: RunStart, log?: RunLog): void => {
    const cut = (from: AtItsCut, atDoor: boolean, byClick: boolean): void => {
      unarm()
      // The cut's click holds the mouse, and the night starts at once.
      if (byClick && !headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
      night(door.cut(from.park, from.start.seed, atDoor), from, { byClick })
      endZoo(game)
    }
    const game = playZoo(stage, {
      start, ...(log ? { left: zooOf(log, start) } : {}), headless, ...(escape ? { escape } : {}),
      // What the rounds brought keeps the days before it; what B brings is a park as it stands.
      onCut: (run) => cut({ park: run.park, start, log: game.hooks.log() }, false, true),
    })
    const unarm = door.arm((atDoor) => { const run = game.hooks.run(); cut(atItsCut(run.seed, settled(run)), atDoor, false) })
  }
  /** `from`: the park it was cut from; without one (an island) the ending card's button loads the page again. `byClick`: the player's click cut to it. `gone`: no zoo stood on the page before it. */
  const night = (laid: Promise<BreachAct>, from: AtItsCut | undefined, { byClick = false, gone = false }): void => whileItIsLaid(laid, (act, due) => {
    let morning: (() => void) | null = null
    const after = from && ((park): MorningHook => ({
      ended(level, card) {
        const report = nightReportOf(park, level, card)
        morning = () => zoo(from.start, dawnAfter(from.log, report))
        return lostLines(morningAfter(park, report))
      },
      go() {
        if (!morning) return
        app.dispose()
        window.__dino = undefined
        morning()
      },
    }))(from.park)
    const app = playNight(stage, act, { headless, saving: { works: true, save: () => {} }, byClick, morning: after, due })
    // N ends the night on the page: its card, and the morning after.
    door.armNight(() => {
      const g = app.hooks.state().game
      if (g.act === 'breach') app.replace(endNight(g, from?.park))
    })
    return app.settled
  }, gone, headless ? 0 : undefined)

  const { cutFrom } = door
  if (door.night) night(door.night, cutFrom, { gone: true })
  else if (door.morning) zoo(cutFrom!.start, dawnAfter(cutFrom!.log, door.morning))
  else zoo({ seed: door.zoo!.seed, endsAt: null, park: door.zoo!.park })
}
