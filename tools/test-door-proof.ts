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
import { advice } from '../src/core/frontback/players.ts'
import { playFollower } from '../src/core/testing/fbPlay.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'
import { paintByClick, placeByClick } from './fb-drive.ts'
import { fitCorners, shownPalette } from '../src/core/view/fbView.ts'
import { TURNS, type FbPark } from '../src/core/frontback/park.ts'
import { placing } from '../src/core/frontback/view.ts'
import type { Action } from '../src/core/frontback/actions.ts'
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
/** Words of the test door on the game's screen: none since round twenty-two (its keys are on the test page). */
const doorWords = (page: Page): Promise<string[]> => page.evaluate(() => document.body.innerText.split('\n').filter((l) => /test door/i.test(l)))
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
  /** What the door said, to the console only. */
  const doorSaid: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    else if (m.type() === 'info' && m.text().startsWith('Test door:')) doorSaid.push(m.text())
  })

  /** Opens the test page and clicks the link to this address (`park=compact&attack=1`), as a person does. */
  const follow = async (run: Run, address: string, first = false): Promise<void> => {
    await page.goto(new URL('test/', base).href)
    if (first) await shot(page, run, 'test-page', 'The test page at /test/, which nothing in the game links to')
    // The row of the page's table; a note above it may link the same address again.
    await page.locator(`td a[href="../?${address}"]`).click()
    // The night's app, or the builder (app/fbGame.ts) when the address opens it.
    await page.waitForFunction(() => window.__dino?.ready === true || window.__fb !== undefined, undefined, { timeout: 0, polling: 100 })
    if (await page.evaluate(() => window.__dino?.ready === true)) await step(page, 0)
    else await page.evaluate(() => window.__fb!.step(0))
    const words = await doorWords(page)
    check(words.length === 0, `nothing of the test door on the game's screen at ?${address} (${JSON.stringify(words)})`)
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
    const run = begin('The compact park in the builder, then B', '/?park=compact', "the link; the advisor's next part by its tile, R to turn it and a click on the map; B; a click on the view; the opening played to the map")
    await follow(run, 'park=compact')
    check((await page.evaluate(() => window.__fb!.phase())) === 'build', 'the park opens in the builder, in its build at the IPO')
    await shot(page, run, 'builder', 'As the address opens: the compact park in the builder, at the IPO')
    // The advisor's part, or (round twenty-three) where he names none, as on the saved compact park ('open': the park
    // does what is asked), the cheapest pen the palette shows that fits somewhere, as a player would try one; and where
    // nothing on the palette fits (the saved compact park at the IPO is full: no part fits, no pen turns), a coat
    // painted on its first pen's animal by its card's swatch, a change the night shows.
    const saved = referencePark('compact').park
    const named = advice(saved).click
    const click = named && (named.type === 'pen' || named.type === 'building') ? named : fittingPen(saved)
    if (click) {
      log(`  ${named === click ? "the advisor's part" : 'no part named by the advisor: the cheapest pen that fits'}: ${click.type === 'pen' ? click.species : click.kind}`)
      log(`  clicked ${await placeByClick(page, click)}`)
      await shot(page, run, 'placed', "The advisor's next part placed by its tile and a click")
    } else {
      log(`  nothing on the palette fits (the advisor names ${JSON.stringify(named)}): ${await paintByClick(page, saved.pens[0]!.id)}`)
      await shot(page, run, 'placed', 'Nothing on the palette fits the full park: its first animal painted from its card')
    }
    const pens = (await page.evaluate(() => window.__fb!.park().pens.length)) as number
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
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 100 })
    await step(page, 0)
    await page.waitForTimeout(600)
    await step(page, 2)
    const g = await game(page)
    // The night's one box says to click the view (look round twenty-five, app/hooks.ts signSays: "to look around" until the
    // view has first held the mouse, "Paused ... to go on" after; hooks.ts does not load under node).
    const paused = await page.evaluate(() => /Click the view to (look around|go on)\./.test(document.body.innerText))
    check(g.act === 'breach' && g.park.pens.length === pens && g.breach.opening?.beat === 'dome', `B cuts to the attack on the park as changed (${pens} animals)`)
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
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 100 })
    await step(page, 0)
    await fromTheDoor(page, run)
  }
  {
    const run = begin('B in your own run, in Seed', '/?attack=key', "the link; the letter's button; the advisor's first animal by its tile and a click; B; a click on the view; the opening to the map")
    await follow(run, 'attack=key')
    check((await page.evaluate(() => window.__fb!.phase())) === 'letter', "a new run of your own, on Seed's letter")
    await page.locator('button[data-action="close"]:visible').click()
    await page.evaluate(() => window.__fb!.step(0))
    const seedOfPage = await page.evaluate(() => window.__fb!.seed())
    // The page's own seed: the follower's first pen there.
    const own = playFollower(seedOfPage, (f) => f.steps.some((x) => x.kind === 'act')).steps.find((x) => x.kind === 'act')
    if (own?.kind !== 'act' || (own.action.type !== 'pen' && own.action.type !== 'building')) throw new Error('the follower has no first pen on this seed')
    log(`  clicked ${await placeByClick(page, own.action)}`)
    await shot(page, run, 'first-pen', 'Your run: the first animal placed by a click, nothing else built')
    const saved = await page.evaluate(() => localStorage.getItem('dinopark.builder'))
    check(saved !== null, 'the run is saved in this browser, as a plain page saves it')
    await page.keyboard.press('KeyB')
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 100 })
    await step(page, 0)
    const g = await game(page)
    check(g.act === 'breach' && g.park.pens.length === 1 && (await doorWords(page)).length === 0, `B cuts to the attack on a park with one animal, nothing of the door on screen (the console: ${JSON.stringify(doorSaid.at(-1) ?? null)})`)
    await shot(page, run, 'cut-supplied', 'B pressed: the dome; what the door added for the night is in the console, not on the screen')
    await clickView(page)
    await play(page, run, mapTaken, OPENING_BEATS.slice(3))
    check((await page.evaluate(() => localStorage.getItem('dinopark.builder'))) === saved, 'the night never wrote over your save')
    check((await page.evaluate(() => localStorage.getItem('dinopark.run'))) === null, 'nor saved the night')
    // With a save found, the plain page asks Continue or New run before the game starts.
    await page.goto(base)
    await page.waitForSelector('.card.first', { timeout: 300_000 })
    const card = await page.evaluate(() => document.querySelector<HTMLElement>('.card.first')?.innerText ?? '')
    check(/Continue/.test(card) && /Seed, day 1\. One animal/.test(card), `the plain address offers your run as it was before B (${JSON.stringify(card.split('\n').slice(0, 2).join(' / '))})`)
    await shot(page, run, 'continue', 'The plain address afterwards: Continue offers Seed as you left it')
  }
  for (const form of ['1', 'door'] as const) {
    const run = begin(`The attack on the run saved in this browser${form === 'door' ? ', at the door' : ''}`, `/?attack=${form}`, form === '1' ? 'the link; a click on the view; the opening to the map; M held' : 'the link; a click on the view; to the map, E; M held')
    await follow(run, `attack=${form}`)
    const g = await game(page)
    check(g.act === 'breach' && g.park.pens.length === 1, 'the attack is on the saved run: its one animal')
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

/** The cheapest pen the palette shows that the cash pays for and that fits somewhere, at its first corner; null when none does. */
function fittingPen(park: FbPark): Extract<Action, { type: 'pen' }> | null {
  const pens = shownPalette(park, advice(park).need).filter((t) => t.part.type === 'pen' && t.affordable).sort((a, b) => a.priceM - b.priceM)
  for (const t of pens) {
    for (const turn of TURNS) {
      const corner = fitCorners(park, { kind: 'part', part: t.part }, turn)[0]
      if (corner !== undefined) return placing(t.part, corner, turn) as Extract<Action, { type: 'pen' }>
    }
  }
  return null
}
