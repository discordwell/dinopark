/**
 * The test page's parks and islands (`?park=`, `?islandcut=`, testDoor.ts): a night on one at once, or the builder on a test park with
 * B to cut to it, and the morning after in the builder again. Nothing of it is saved, and the game never loads it.
 */
import type { BreachAct } from '../../contract/game.ts'
import { nightReportOf } from '../../core/frontback/night.ts'
import { flowMorning, type Flow } from '../../core/view/fbFlow.ts'
import { lostLines } from '../../core/view/fbView.ts'
import type { Stage } from '../../gfx/stage.ts'
import { whileItIsLaid } from './cutNight.ts'
import { startFbGame, type FbGame, type FbHooks, type FbOptions } from './fbGame.ts'
import type { App, MorningHook } from './hooks.ts'
import { playNight } from './nightPage.ts'
import { endNight, openTestDoor } from './testDoor.ts'

declare global {
  interface Window {
    /** The builder's checks (app/fbGame.ts), while the builder is on screen. */
    __fb?: FbHooks
  }
}

export async function openTestPark(stage: Stage, params: URLSearchParams, seed: number, headless: boolean): Promise<void> {
  const door = openTestDoor(params)
  // R263: with the one night in the address, the day shows that night's ground.
  const grounds = params.get('night') === 'one' ? await import('../builder/dayGround.ts') : undefined
  const groundFor = (of: number): FbOptions['land'] => {
    const laid = grounds?.createDayGrounds()
    return laid && { of: (park) => laid.of('park', grounds!.shapeOf(park), () => ({ seed: of, park })), dispose: laid.dispose }
  }
  let game: FbGame | null = null
  let night: App | null = null

  /** The builder on the page, from `options`; the cut takes it off for the night. */
  const playBuilder = (options: Pick<FbOptions, 'at' | 'flow'>, of: number): void => {
    const started = startFbGame(stage, of, {
      ...options,
      headless,
      land: groundFor(of),
      onCut: () => toNight(started.flow(), false, true),
    })
    game = started
    window.__fb = started.hooks
  }
  const mount = (act: BreachAct, cut: Flow | undefined, byClick: boolean): void => {
    night = playNight(stage, act, { headless, saving: { works: true, save: () => {} }, byClick, morning: cut && morningAfter(cut) })
    // N ends the night on the page: its card, and the morning after `cut`.
    door.armNight(() => {
      const g = night?.hooks.state().game
      if (g?.act === 'breach') night!.replace(endNight(g, cut?.park))
    })
  }
  /** The morning after the night cut from `cut` (04 8.5): the ending card's button opens the builder on it. */
  const morningAfter = (cut: Flow): MorningHook => {
    let morning: Flow | null = null
    return {
      ended(level, card) {
        morning = flowMorning(cut, nightReportOf(cut.park, level, card))
        return morning && lostLines(morning.park)
      },
      go() {
        if (!morning) return
        night?.dispose()
        night = null
        window.__dino = undefined
        playBuilder({ flow: morning }, morning.seed)
      },
    }
  }
  const toNight = (cut: Flow, atDoor: boolean, byClick: boolean): void => {
    // The cut's click holds the mouse, and the night starts at once.
    if (byClick && !headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    const act = door.cut(cut.park, cut.seed, atDoor)
    const laid = act instanceof Promise
    if (laid) whileItIsLaid(act, (night) => mount(night, cut, byClick))
    game?.dispose()
    game = null
    window.__fb = undefined
    if (!laid) mount(act, cut, byClick)
  }

  if (door.night) mount(door.night, door.cutFlow, false)
  else if (door.morning) playBuilder({ flow: door.morning }, door.morning.seed)
  else {
    playBuilder({ at: door.park }, seed)
    door.arm((atDoor) => game && toNight(game.flow(), atDoor, false))
  }
}
