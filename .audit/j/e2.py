p='src/game/app/hooks.ts'; s=open(p).read()
i=s.index("function sceneryOf(game: GameState): SceneryView {"); j=s.index("const ACT_TITLES",i)
s=s[:i]+"""function sceneryOf(game: GameState): SceneryView {
  if (game.act !== 'breach') throw new Error(`no first-person scenery for the ${game.act} act`)
  // The posts the hunters keep off are read from the scenery once a night: here, not in the tick that first asks (posts.ts).
  postsOf(game)
  return { ...breachScenery(game.level, game.park, game.risk), ...(faced(game.breach) ? { horror: true as const } : {}), ...(game.journey === undefined ? {} : { isle: isleSheetOf(game.journey) }) }
}

"""+s[j:]
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("readonly cutByClick?: boolean;","readonly cutByClick?: boolean; /** Something else is drawn over the page, and goes on while the night's screen is built behind it. */ readonly behind?: boolean;") if "readonly cutByClick?: boolean;" in s else None
r("import type { ScreenUi, ScreenView, SoundCue } from","import type { SceneryView, ScreenUi, ScreenView, SoundCue } from")
r("  const draw = (alpha: number, frameSeconds: number): void => {\n    if (stopped) return\n","""  /** The night waits, still and undrawn, until its screen is made (`settle`). */
  let held = options.behind === true && !options.headless && screenOf(session.game, session.ui) === 'firstPerson'
  let ready: Mounted | null = null
  /** The first screen built a piece a frame behind what stands before it: its scenery, then what moves in it a few kinds at a time, then the card's programs, none of which the page waits for. */
  const settle = async (): Promise<void> => {
    const frame = (): Promise<unknown> => new Promise((done) => requestAnimationFrame(done))
    const { game, ui } = session
    try {
      overlay.replaceChildren()
      const steps = mounting(host, sceneryOf(game))
      let step = steps.next()
      for (; step.done !== true; step = steps.next()) await frame()
      const screen = typed('firstPerson', step.value), view = viewOf(game, ui, [])
      if (view.screen === 'firstPerson') {
        const { entities } = view.view, seen = new Set<string>()
        for (let n = 0, fresh = 0; n < entities.length; n++) {
          const kind = `${entities[n]!.asset}:${entities[n]!.variant ?? 0}`
          if (!seen.has(kind)) { seen.add(kind); fresh++ }
          if (fresh < 3 && n < entities.length - 1) continue
          fresh = 0
          await frame()
          if (stopped) return
          screen.draw({ ...view, view: { ...view.view, entities: entities.slice(0, n + 1), sounds: [], moments: [] } }, 0)
        }
      }
      await stage.readied()
      ready = { key: mountKey(game, ui), ...screen }
    } finally {
      held = false
    }
    await frame()
    await frame()
  }

  const draw = (alpha: number, frameSeconds: number): void => {
    if (stopped) return
""")
r("      mounted?.dispose()\n      overlay.replaceChildren()\n","      const made = ready?.key === key ? ready : null\n      ready = null\n      mounted?.dispose()\n      if (made === null) overlay.replaceChildren()\n")
r("      const screen = (view && mountScreen(","      const screen = made ?? (view && mountScreen(")
r("        if (stopped) return\n        previous = playerOf(session.game)","        if (stopped || held) return\n        previous = playerOf(session.game)")
r("      render(alpha, frameSeconds) {\n        time += frameSeconds","      render(alpha, frameSeconds) {\n        if (held) return\n        time += frameSeconds")
r("  return { hooks, replace, dispose }\n","  return { hooks, settled: held ? settle() : Promise.resolve(), replace, dispose }\n")
open(p,'w').write(s)
