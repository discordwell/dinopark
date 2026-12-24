def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/game/paper/held.ts',[
("""const printedOnce = new WeakMap<ParkPaper, { readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }>()
""","""const printedOnce = new WeakMap<ParkPaper, Promise<{ readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }>>()
const drawnAhead = new WeakMap<ParkPaper, ReturnType<typeof drawAhead>>()

/** The small pictures on a sheet, drawn one at a time between the page's frames: for a sheet that is wanted soon, asked for ahead of it. */
export async function picturesFor(renderer: WebGLRenderer, paper: ParkPaper): Promise<Awaited<ReturnType<typeof drawAhead>>> {
  let pictures = drawnAhead.get(paper)
  if (pictures === undefined) {
    // A task of the page's between two pictures: the night's frames go on.
    const pause = (): Promise<void> => new Promise((done) => setTimeout(done))
    pictures = loadFaces([...brochure.faces, ...PEN_FACES]).then(() => drawAhead(renderer, (blank) => void printSheet(brochure, paper, blank, 64), pause))
    drawnAhead.set(paper, pictures)
  }
  return pictures
}
"""),
("""  const known = printedOnce.get(paper)
  if (known) return known
  await loadFaces([...brochure.faces, ...PEN_FACES])
  const pixels = Math.min(SHEET.pixels, renderer.capabilities.maxTextureSize)
  // A task of the page's between two pictures: the night's frames go on.
  const pause = (): Promise<void> => new Promise((done) => setTimeout(done))
  const pictures = await drawAhead(renderer, (blank) => void printSheet(brochure, paper, blank, 64), pause)
  const made = { ...printSheet(brochure, paper, pictures, pixels), drawing: brochure }
  printedOnce.set(paper, made)
  return made
""","""  let made = printedOnce.get(paper)
  if (made === undefined) {
    const pixels = Math.min(SHEET.pixels, renderer.capabilities.maxTextureSize)
    made = picturesFor(renderer, paper).then((pictures) => ({ ...printSheet(brochure, paper, pictures, pixels), drawing: brochure }))
    printedOnce.set(paper, made)
  }
  return made
"""),
])
sub('src/game/app/hooks.ts',[
("""  next(act: BreachAct): BreachAct | null
}
""","""  next(act: BreachAct): BreachAct | null
  /** What lies ready for him where he is headed, as it was laid; null: nothing yet. */
  waiting(): BreachAct | null
}
"""),
("""      await stage.readied()
      await options.behind
""","""      await stage.readied()
      // Between two legs the new area's map is printed in the dark, or whoever raised it at once held an old coarse one; it is not waited for beyond this.
      const sheet = legComes && game.act === 'breach' ? game.level.paper : undefined
      if (sheet !== undefined) await Promise.race([import('../paper/held.ts').then(({ sheetOf }) => sheetOf(stage.renderer, sheet)).catch(() => null), new Promise((done) => setTimeout(done, SHEET_WAITS))])
      await options.behind
"""),
("""    if (!legOver(game)) return void (game.breach.tick % 10 === 0 && legs.ahead(game))
""","""    if (!legOver(game)) {
      if (game.breach.tick % 10 !== 0) return
      legs.ahead(game)
      // Once he is out by the gate the small pictures of the next area's map are drawn, one between two frames.
      const sheet = game.journey.through === undefined || options.headless ? undefined : legs.waiting()?.level.paper
      if (sheet !== undefined) void import('../paper/held.ts').then(({ picturesFor }) => picturesFor(stage.renderer, sheet)).catch(() => null)
      return
    }
"""),
("export function createApp(stage: Stage,","/** So long, milliseconds, the dark between two legs waits for the printed map, most. */\nconst SHEET_WAITS = 2500\n\nexport function createApp(stage: Stage,"),
])
sub('src/game/app/journeyLegs.ts',[("    ahead: lay,\n","    ahead: lay,\n    waiting: () => ahead?.act ?? null,\n")])
