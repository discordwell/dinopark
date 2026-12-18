// Usage: node tools/test-door-proof.ts [outDir]   (after `pnpm build`)
// Proves the test door's addresses (public/test/) the way a person uses them: the built page served
// by `vite preview`, one headless Chromium, real clicks on the test page's links and on the view,
// real keys in the night and in the builder. The frame loop is held (requestAnimationFrame stubbed)
// so the night moves only by window.__dino.step, a tick or two at a time, while the keys are held:
// a software-drawn night on a loaded machine would otherwise run past every beat. The opening is
// played by turning the skilled scripted runner's wishes into keys and mouse travel; the builder by
// the palette and a click on the map. Saves the frames and docs/proof/test-door/README.md.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import { preview } from 'vite'
import type { FirstPersonInput } from '../src/contract/breach.ts'
import type { BuilderCommand } from '../src/contract/builder.ts'
import type { BreachAct, GameState } from '../src/contract/game.ts'
import type { SiteCell } from '../src/contract/ids.ts'
import { SITE } from '../src/core/data/scale.ts'
import { cellX, cellY } from '../src/core/ids.ts'
import { checkCommand } from '../src/core/park/commands.ts'
import { nextBreachInput, nextOpeningInput } from '../src/core/scripted/breachBot.ts'
import { nextFollowerInput } from '../src/core/scripted/followerBot.ts'
import { aim, keyboard, pickTool, turn } from './proof/input.ts'

const ALL_CELLS: readonly SiteCell[] = Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell)
const root = resolve(import.meta.dirname, '..')
const out = resolve(process.argv[2] ?? join(root, 'docs', 'proof', 'test-door'))
mkdirSync(out, { recursive: true })
const log = (line: string): void => console.log(line)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  log(`  ok: ${what}`)
}

interface Frame {
  readonly file: string
  readonly caption: string
}
interface Run {
  readonly title: string
  readonly address: string
  readonly pressed: string
  readonly frames: Frame[]
}
const runs: Run[] = []

const game = (page: Page): Promise<GameState> => page.evaluate(() => window.__dino!.state().game)
const step = (page: Page, seconds: number): Promise<void> => page.evaluate((s) => window.__dino!.step(s), seconds)
const statusLine = (page: Page): Promise<string> => page.evaluate(() => document.getElementById('test-door-note')?.textContent ?? '')
const ready = (page: Page): Promise<unknown> => page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 100 })

async function shot(page: Page, run: Run, name: string, caption: string): Promise<void> {
  const file = `${String(runs.indexOf(run) + 1).padStart(2, '0')}-${name}.png`
  await page.screenshot({ path: join(out, file) })
  run.frames.push({ file, caption })
  log(`  frame ${file}: ${caption}`)
}

/** The night as the page holds it, the level read once. */
async function breachOf(page: Page, cached: { level?: BreachAct['level'] }): Promise<BreachAct | null> {
  const slim = await page.evaluate(() => {
    const g = window.__dino!.state().game
    return g.act === 'breach' ? { ...g, level: null } : null
  })
  if (slim === null) return null
  cached.level ??= await page.evaluate(() => (window.__dino!.state().game as BreachAct).level)
  return { ...slim, level: cached.level } as BreachAct
}

/** The keys held for a first-person input: W A S D, Shift to run, C to crouch, E to use, M for the map. */
function codesOf(input: FirstPersonInput): string[] {
  const codes: string[] = []
  if (input.moveZ > 0) codes.push('KeyW')
  if (input.moveZ < 0) codes.push('KeyS')
  if (input.moveX > 0) codes.push('KeyD')
  if (input.moveX < 0) codes.push('KeyA')
  if (input.sprint) codes.push('ShiftLeft')
  if (input.crouch) codes.push('KeyC')
  if (input.use) codes.push('KeyE')
  if (input.map) codes.push('KeyM')
  return codes
}

const TICK = 1 / 30
/** Ticks the keys are held for between two readings of the picture. */
const HOLD_TICKS = 2

/**
 * Plays first person with real keys and mouse until `done`: each reading, the scripted runner's
 * wish becomes keys held and mouse travel, then the clock moves HOLD_TICKS ticks. `beats` photographs
 * a beat the first time its test passes.
 */
async function play(page: Page, run: Run, done: (b: BreachAct) => boolean, beats: { name: string; caption: string; at: (b: BreachAct) => boolean }[] = [], maxReadings = 2000): Promise<BreachAct> {
  const keys = keyboard(page)
  const cached: { level?: BreachAct['level'] } = {}
  const taken = new Set<string>()
  for (let i = 0; i < maxReadings; i++) {
    const act = await breachOf(page, cached)
    if (act === null) throw new Error('left the breach')
    for (const beat of beats) {
      if (taken.has(beat.name) || !beat.at(act)) continue
      taken.add(beat.name)
      await keys.set([])
      await shot(page, run, beat.name, beat.caption)
    }
    if (done(act)) {
      await keys.set([])
      return act
    }
    const input = act.breach.opening !== null ? nextOpeningInput(act) : nextBreachInput(act, 0.7, 'escape')
    await keys.set(codesOf(input))
    if (Math.abs(input.yawDelta) > 1e-3) await turn(page, input.yawDelta)
    if (input.fire) await page.mouse.click(480, 300)
    await step(page, TICK * HOLD_TICKS)
  }
  await keys.set([])
  throw new Error(`${run.address}: not done after ${maxReadings} readings`)
}

/** Clicks the view, as the paused sign asks, and checks the night then moves. */
async function clickView(page: Page): Promise<void> {
  await page.mouse.click(480, 300)
  await step(page, TICK)
}

/** Holds M for two seconds: the map in the hands. */
async function raiseMap(page: Page, run: Run): Promise<void> {
  await page.keyboard.down('KeyM')
  for (let i = 0; i < 20; i++) await step(page, TICK * 3)
  await shot(page, run, 'map-raised', 'M held two seconds: the map in the hands, the circle closing on where you stand')
  await page.keyboard.up('KeyM')
  const g = await game(page)
  check(g.act === 'breach' && g.breach.map !== null && g.breach.opening === null, 'the map is taken and the night is on')
}

const OPENING_BEATS = [
  { name: 'claw', caption: 'In the dome after the click: the claw through the wall, the member taken', at: (b: BreachAct) => (b.breach.opening?.claw?.sweep ?? 0) > 0.5 },
  { name: 'tunnel', caption: 'Running down the tunnel (W, Shift), the raptor dropped in behind', at: (b: BreachAct) => b.breach.opening?.beat === 'tunnel' && b.breach.opening.raptor !== null },
  { name: 'pair', caption: 'The door shut (E held): the view turned to the pair outside', at: (b: BreachAct) => b.breach.opening?.beat === 'outside' && (b.breach.opening.view?.share ?? 0) > 0.6 },
  { name: 'door', caption: 'At the door: the park underfoot, the map at your feet, not yet taken', at: (b: BreachAct) => b.breach.opening?.beat === 'map' },
]
const mapTaken = (b: BreachAct): boolean => b.breach.opening === null

/** From the cut: plays the opening to the map, takes it, raises it. */
async function fromTheCut(page: Page, run: Run): Promise<void> {
  const g = await game(page)
  check(g.act === 'breach' && g.breach.opening?.beat === 'dome' && g.breach.opening.sinceCut === 0, 'the page opens at the cut: in the dome, the scene not begun')
  await shot(page, run, 'cut-paused', 'As the address opens: the dome, paused until a click')
  await clickView(page)
  await play(page, run, mapTaken, OPENING_BEATS)
  await shot(page, run, 'map-taken', 'E at the map: the map in hand, the night begun')
  await raiseMap(page, run)
}

/** At the door: takes the map, raises it. */
async function fromTheDoor(page: Page, run: Run): Promise<void> {
  const g = await game(page)
  check(g.act === 'breach' && g.breach.opening?.beat === 'map' && g.breach.map === null, 'the page opens at the door, the map not yet taken')
  await shot(page, run, 'door-paused', 'As the address opens: outside the door, the pair at their kill, the map at your feet; paused until a click')
  await clickView(page)
  await play(page, run, mapTaken)
  await shot(page, run, 'map-taken', 'E at the map: the map in hand, the night begun')
  await raiseMap(page, run)
}

/** A cell where a station can stand by the walk now, in the round the screen builds in. */
function stationCell(g: GameState): BuilderCommand {
  if (g.act !== 'operations' && g.act !== 'build' && g.act !== 'seed') throw new Error(`no builder in ${g.act}`)
  const round = g.act === 'operations' ? 'betweenDays' : g.act === 'seed' ? 'seed' : g.round
  const walk = new Set(g.park.walk)
  const near = ALL_CELLS.filter((c) => !walk.has(c) && g.park.walk.some((w) => Math.abs(cellX(w) - cellX(c)) + Math.abs(cellY(w) - cellY(c)) === 1))
  for (const cell of near) {
    const command: BuilderCommand = { kind: 'placeStation', cell }
    if (checkCommand(g.park, g.risk, command, round).ok) return command
  }
  throw new Error('no legal station by the walk')
}

/** Places `command` by its palette tile and a click on its cell. */
async function placeByClick(page: Page, command: BuilderCommand): Promise<void> {
  const before = JSON.stringify((await game(page)).park)
  await pickTool(page, command)
  const cell = command.kind === 'placeStation' ? command.cell : command.kind === 'placePen' ? command.corner : command.kind === 'placeView' ? command.cell : null
  if (cell === null) throw new Error(`cannot click ${command.kind}`)
  const at = await aim(page, cell)
  await page.mouse.click(at.x, at.y)
  // Between days a change goes to the console as a rebuild, applied on the next tick.
  await step(page, TICK)
  await step(page, TICK)
  await page.keyboard.press('Escape')
  await step(page, 0)
  check(JSON.stringify((await game(page)).park) !== before, `a click placed ${command.kind} at (${cellX(cell)}, ${cellY(cell)})`)
}

const started = performance.now()
const server = await preview({ root, logLevel: 'warn', preview: { port: 4317, strictPort: false, open: false } })
const base = server.resolvedUrls?.local[0]
if (!base) throw new Error('vite preview gave no address')
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } })
  // The frame loop held on every page: the night moves only by step (so waits poll by time, not by frame).
  await context.addInitScript(() => {
    window.requestAnimationFrame = () => 0
  })
  const page = await context.newPage()
  page.setDefaultTimeout(600_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  /** Opens the test page and clicks the link to this address (`park=compact&attack=1`), as a person does. */
  const follow = async (run: Run, address: string, first = false): Promise<void> => {
    await page.goto(new URL('test/', base).href)
    if (first) await shot(page, run, 'test-page', 'The test page at /test/, which nothing in the game links to')
    await page.locator(`a[href="../?${address}"]`).click()
    await ready(page)
    await step(page, 0)
  }
  const begin = (title: string, address: string, pressed: string): Run => {
    const run: Run = { title, address, pressed, frames: [] }
    runs.push(run)
    log(`${title} (${address})`)
    return run
  }

  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    const run = begin(`The attack on the ${park} park, from the cut`, `/?park=${park}&attack=1`, 'the link on /test/; a click on the view; W, A, S, D, Shift and E as the scripted runner would, the mouse to turn; E at the map; M held')
    await follow(run, `park=${park}&attack=1`, park === 'compact')
    await fromTheCut(page, run)
  }
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    const run = begin(`The attack on the ${park} park, at the door`, `/?park=${park}&attack=door`, 'the link on /test/; a click on the view; W, A, S, D and the mouse to the map, E; M held')
    await follow(run, `park=${park}&attack=door`)
    await fromTheDoor(page, run)
  }
  {
    const run = begin('The compact park in the builder, then B', '/?park=compact', 'the link; the Security tile and a click on the map (a station); B; a click on the view; the opening played to the map')
    await follow(run, 'park=compact')
    let g = await game(page)
    check(g.act === 'operations' && (await page.evaluate(() => window.__dino!.state().screen)) === 'builder', 'the park opens in the builder, at the bell')
    await shot(page, run, 'builder', 'As the address opens: the compact park in the builder, between the last day and the bell')
    await placeByClick(page, stationCell(g))
    await shot(page, run, 'station', 'A station placed by its tile and a click')
    const stations = g.park.stations.length + 1
    // A browser with a window grants the mouse a moment after it is asked: so here, for this one key
    // (stranger B, round seven: B took the mouse, and the opening ran unseen with no word on screen).
    await page.evaluate(() => {
      const ask = HTMLCanvasElement.prototype.requestPointerLock
      ;(window as unknown as { askLock: typeof ask }).askLock = ask
      HTMLCanvasElement.prototype.requestPointerLock = function (this: HTMLCanvasElement) {
        setTimeout(() => {
          Object.defineProperty(document, 'pointerLockElement', { value: this, configurable: true })
          document.dispatchEvent(new Event('pointerlockchange'))
        }, 200)
        return Promise.resolve()
      }
    })
    await page.keyboard.press('KeyB')
    await step(page, 0)
    await page.waitForTimeout(600)
    await step(page, 2)
    g = await game(page)
    const paused = await page.evaluate(() => document.body.innerText.includes('Paused. Click the view to go on.'))
    check(g.act === 'breach' && g.park.stations.length === stations && g.breach.opening?.beat === 'dome', 'B cuts to the attack on the park as changed, the new station in it')
    check(g.act === 'breach' && g.breach.opening?.sinceCut === 0 && paused, `B opens the attack paused until a click, saying so, as the links do (${g.act === 'breach' ? g.breach.opening?.sinceCut : g.act} s since the cut)`)
    await page.evaluate(() => {
      HTMLCanvasElement.prototype.requestPointerLock = (window as unknown as { askLock: HTMLCanvasElement['requestPointerLock'] }).askLock
      delete (document as unknown as { pointerLockElement?: unknown }).pointerLockElement
    })
    await shot(page, run, 'cut-paused', 'B pressed: the dome, paused until a click')
    await clickView(page)
    await play(page, run, mapTaken, OPENING_BEATS.slice(0, 1))
    await raiseMap(page, run)
  }
  {
    const run = begin('The exposed park in the builder, then Shift+B', '/?park=exposed', 'the link; Shift+B; a click on the view; to the map, E; M held')
    await follow(run, 'park=exposed')
    await shot(page, run, 'builder', 'As the address opens: the exposed park in the builder')
    await page.keyboard.press('Shift+KeyB')
    await step(page, 0)
    await fromTheDoor(page, run)
  }
  {
    const run = begin('B in your own run, from the seed round', '/?attack=key', 'the link; the demo pen by its tile and a click; B; a click on the view; the opening to the map')
    await follow(run, 'attack=key')
    let g = await game(page)
    check(g.act === 'seed' && g.park.pens.length === 0, 'a new run of your own, in the seed round')
    const pen = g.act === 'seed' ? nextFollowerInput(g, { shape: 'linear', demo: null }) : null
    if (pen === null || pen.command.kind !== 'placePen') throw new Error('the follower has no demo pen to place')
    await placeByClick(page, pen.command)
    await shot(page, run, 'demo-pen', 'Your run: the demo pen placed by a click, nothing else built')
    const saved = await page.evaluate(() => localStorage.getItem('dinopark.run'))
    check(saved !== null, 'the run is saved in this browser, as a plain page saves it')
    await page.keyboard.press('KeyB')
    await step(page, 0)
    g = await game(page)
    const said = await statusLine(page)
    check(g.act === 'breach' && /added/.test(said), `B cuts to the attack on a park with only a pen, the door saying what it added (${JSON.stringify(said)})`)
    await shot(page, run, 'cut-supplied', 'B pressed: the dome, with the line on what the door added for the night')
    await clickView(page)
    await play(page, run, mapTaken, OPENING_BEATS.slice(3))
    check((await page.evaluate(() => localStorage.getItem('dinopark.run'))) === saved, 'the night never wrote over your save')
    // With a save found, the plain page asks Continue or New run before the game starts.
    await page.goto(base)
    await page.waitForSelector('.card.first', { timeout: 300_000 })
    const card = await page.evaluate(() => document.querySelector<HTMLElement>('.card.first')?.innerText ?? '')
    check(/Continue/.test(card) && /seed round/.test(card), `the plain address offers your run as it was before B (${JSON.stringify(card.split('\n')[0])})`)
    await shot(page, run, 'continue', 'The plain address afterwards: Continue offers the seed round as you left it')
  }
  for (const form of ['1', 'door'] as const) {
    const run = begin(`The attack on the run saved in this browser${form === 'door' ? ', at the door' : ''}`, `/?attack=${form}`, form === '1' ? 'the link; a click on the view; the opening to the map; M held' : 'the link; a click on the view; to the map, E; M held')
    await follow(run, `attack=${form}`)
    const g = await game(page)
    check(g.act === 'breach' && g.park.pens.length === 1, 'the attack is on the saved run: its one pen')
    if (form === '1') await fromTheCut(page, run)
    else await fromTheDoor(page, run)
  }
  check(errors.length === 0, `no page or console error (${errors.join('; ') || 'none'})`)
  await context.close()
} finally {
  await browser.close()
  await server.close()
}

const readme = [
  '# The test door, played from the built page',
  '',
  `Made by \`node tools/test-door-proof.ts\` after \`pnpm build\` (the built page under \`vite preview\`, headless Chromium at 960x540, the frame loop held so the night moves only by \`window.__dino.step\`). Real clicks on the links of /test/ and on the view, real keys (W, A, S, D, Shift, E, M, B) and mouse travel; in the opening the keys are the skilled scripted runner's wishes. ${((performance.now() - started) / 60_000).toFixed(1)} minutes.`,
  '',
  ...runs.flatMap((r) => [`## ${r.title}`, '', `Address: \`${r.address}\`. Pressed: ${r.pressed}.`, '', '| Frame | What it shows |', '| --- | --- |', ...r.frames.map((f) => `| [${f.file}](${f.file}) | ${f.caption} |`), '']),
].join('\n')
writeFileSync(join(out, 'README.md'), readme)
log(`all checks passed; ${runs.reduce((n, r) => n + r.frames.length, 0)} frames in ${out}`)
