// The game: the builder (app/fbGame.ts) on the new rules, the cut to the night on that park (the
// core's nightOf), and the morning after in the builder again. The builder's run and the night are
// saved apart: the builder's stands at the cut while the night is played, and takes the night's report
// when it ends (round fourteen).
@@
// Fetched while the first screen is up, not before it: the first screen comes first.
const fbGameModule = import('./app/fbGame.ts')
// R263: the day shows the night's ground, from the test page only: loaded here and nowhere else (plainAddress.test.ts).
const dayLand = testing && params.get('night') === 'one' ? (await import('./builder/dayLand.ts')).createDayLand : undefined
let startFbGame: typeof import('./app/fbGame.ts').startFbGame

let game: FbGame | null = null
// A run that cannot be saved is lost on a reload, so the browser asks first once something is built.
if (!headless) {
  window.addEventListener('beforeunload', (e) => {
    if (game && game.hooks.phase() !== 'end' && builderSaving && !builderSaving.works && game.run().steps.some((s) => s.kind === 'act')) e.preventDefault()
  })
}
/** The builder on the page, from `options`; the cut takes it off for the night. */
const playBuilder = (options: Pick<FbOptions, 'run' | 'at' | 'flow'>, seedOfRun: number): void => {
  const started = startFbGame(stage, seedOfRun, {
    ...options,
    headless,
    ...(dayLand ? { land: dayLand(seedOfRun) } : {}),
    onStep: (r) => builderSaving?.save(r),
    onCut: () => toNight(started.flow(), false, true),
  })
  game = started
  window.__fb = started.hooks
  if (builderSaving && !builderSaving.works) tellNoSave()
}
/**
 * The morning after the night cut from `cut` (04 8.5): when the night ends its report goes into the run
 * (fbFlow's 'night' step) and the run is saved then, when `save`; the ending card's button opens the
 * builder on it. A night not cut by the rules (the test door's B before the project's cut) has none.
 */
const morningAfterNight = (cut: Flow, save: boolean): MorningHook => {
  let morning: Flow | null = null
  return {
    ended(level, card) {
      morning = flowMorning(cut, nightReportOf(cut.park, level, card))
      if (morning && save) builderSaving?.save({ seed: morning.seed, steps: morning.steps })
      return morning && lostLines(morning.park)
    },
    go() {
      if (!morning) return
      nightApp?.app.dispose()
      nightApp = null
      window.__dino = undefined
      playBuilder({ flow: morning }, morning.seed)
    },
  }
}
/**
 * The cut: the night on the park of `cut`, the builder taken off. `real`: the cut the rules made (the
 * player's click, or a saved run that stands at it), whose morning is saved; the test door's B is not.
 */
const toNight = (cut: Flow, atDoor: boolean, byClick: boolean, real = byClick): void => {
  // The verdict's click is the cut, as the IPO card's was: it holds the mouse, and the night starts
  // at once. Asked first, while the click's gesture lasts: making the night takes a while.
  if (byClick && !headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
  // The cut's beats, marked for tools/cut-freeze.ts (round sixteen: the page stood still while the night was made).
  performance.mark('cut')
  game?.dispose()
  game = null
  window.__fb = undefined
  performance.mark('cut:builder-gone')
  const act = door ? door.cut(cut.park, cut.seed, atDoor) : theNight.lay(nightOf(cut.park, cut.seed as Seed).act, cut.park)
  const start = (night: BreachAct): void => {
    performance.mark('cut:level')
    // The builder's save stays as it was at the cut (round fourteen): the night's own save comes first on a
    // reload, and the morning is written into the builder's run when the night ends. B's night saves nothing.
    playNight(night, nightSaving, byClick, morningAfterNight(cut, real))
    performance.mark('cut:mounted')
    armN(cut)
  }
  if (act instanceof Promise) whileItIsLaid(act, start)
  else start(act)
}
/** Behind the test door, N ends the night on the page (testDoor's endNight): its card, and the morning after `cut`. */
const armN = (cut: Flow | undefined): void => {
  if (!testDoor || !door) return
  door.armNight(() => {
    const g = nightApp?.app.hooks.state().game
    if (g?.act === 'breach') nightApp!.app.replace(testDoor.endNight(g, cut?.park))
  })
}

const builderFound = builderSaving?.found
/** The builder's saved run, replayed, when it stands at the cut: the night a saved night belongs to. */
const cutSaved = builderFound?.ok ? flowReplay(builderFound.run) : null
let night = door?.night
// A night saved in this browser comes first; its builder's run, saved at the cut, gives its morning.
if (!night && !door && ownNight?.found) {
  say(null)
  night = ((await firstScreen(ownNight.found, Date.now(), () => { ownNight.clear(); ownBuilder?.clear() })) ?? undefined) as BreachAct | undefined
}
if (night) {
  ;({ startFbGame } = await fbGameModule)
  const cutOf = door ? door.cutFlow : cutSaved?.beat.kind === 'end' ? cutSaved : undefined
  playNight(night, nightSaving, false, cutOf ? morningAfterNight(cutOf, !door) : undefined)
  armN(cutOf)
} else if (door?.morning) {
  ;({ startFbGame } = await fbGameModule)
  playBuilder({ flow: door.morning }, door.morning.seed)
} else {
  let run: FbRun | undefined
  if (builderFound && !builderFound.ok) await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
  else if (builderFound?.ok && cutSaved && !(!door && ownNight?.found)) {
    if (await firstBuilderScreen(whereBuilt(cutSaved), builderFound.savedAt, Date.now(), () => builderSaving?.clear())) run = builderFound.run
  }
  ;({ startFbGame } = await fbGameModule)
  // (A night found and not continued was discarded with its builder's run, or refused.)
  // A run saved at the cut with no night saved after it (the night's save was lost): the night again, from the door.
  if (run && cutSaved?.beat.kind === 'end') toNight(cutSaved, false, false, true)
  else {
    playBuilder({ run, at: door?.park }, run?.seed ?? seed)
    if (door) door.arm((atDoor) => game && toNight(game.flow(), atDoor, false))
  }
}
