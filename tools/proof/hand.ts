// Plays a page by hand from the shell: one headless Chromium held open, driven with real mouse
// and keyboard events sent one at a time over HTTP, a screenshot after each. For playing the game
// as a person would, from the picture alone. notes/play/HOW.md says how an agent playtester uses it.
//
//   node tools/proof/hand.ts <url> [outDir] [port] [--step [--reaction-ms=250]]   (then, from another shell)
//
// Step mode (--step): the page's clock moves only in op=step, by a counted number of the game's ticks, so thinking
// costs no game time and a slow machine plays the same night as a fast one. The page draws one frame a tick (30 a
// second of game time) and starts its sounds as for a person; only its frames and its time come from the tool
// (tools/proof/stepClock.ts). Without --step the page runs in real time, as before.
//
//   curl 'localhost:47811/?op=step&ticks=15&k=w,Shift&dx=200&click=1'
//                                                         step mode: runs the game 15 ticks (a tick is 1/30 s; ms=500
//                                                         is the same, rounded to whole ticks) and prints the ticks run,
//                                                         the screenshot's path, op=clock's line and each sound started
//                                                         since the last read: `+0.27s animal.hiss (a hiss) loud 0.512 behind near`,
//                                                         its time into the step, its name and the plain words of
//                                                         src/core/data/heardWords.ts, its loudness (1 is a sound at its full
//                                                         strength, as near as it gets; a few are louder by design, a
//                                                         raptor's tell is 2), its side of the way the player faces (ahead,
//                                                         left, right, behind, each a quarter, so ahead is within 45
//                                                         degrees of the facing; `at you` for your own hands, feet and
//                                                         breath and the radio) and near (within PLACE.nearMetres, 10 m,
//                                                         where a sound plays at full loudness) or far. A sound that lasts
//                                                         (an animal eating, a relay's hold) is listed as it starts and
//                                                         again as it ends (`animal.feed:stop`, `relay.hold:home`), the end
//                                                         with where it was and how loud. A sound on a day screen, which has
//                                                         no facing, has its stereo side alone: left, right or middle.
//                                                         In the same call: k, the keys held (none when absent; the keys
//                                                         of the step before are let go); dx and dy, a turn by that much
//                                                         mouse travel (at the standard look speed 100 px is about 14
//                                                         degrees); click=1, the main button (at x,y while the pointer is
//                                                         free); aim=1, the other button held down through the step (the
//                                                         night with no screen raises the gun with it). They reach the page REACTION_MS of game time after the
//                                                         step begins, a person's reaction to the picture before it; until
//                                                         then the step before's keys stay held. A step shorter than that
//                                                         leaves its inputs to land in the next.
//                                                         wheel=N turns the wheel N notches away from you as the inputs
//                                                         land (-N toward you): a map in the hands comes to the face, and
//                                                         aim=1 holds it there for the step (home/paper-map).
//   curl 'localhost:47811/?op=shot'                      saves outDir/NNN.jpg, prints its path
//   curl 'localhost:47811/?op=click&x=640&y=400'         ops: click rclick dbl move down up wheel drag key
//                                                         keydown keyup type wait shot reload close
//   curl 'localhost:47811/?op=rclick&x=640&y=400'        a right click at x,y (what a page's right button does)
//   curl 'localhost:47811/?op=wheel&dy=-300&x=640&y=400' the wheel: dy up and down, dx sideways (a trackpad's or a
//                                                         tilting wheel's horizontal scroll), at x,y when given, else
//                                                         where the pointer stands
//                                                         while the page holds the pointer (a first-person view)
//                                                         a click fires where the view points and moves nothing:
//                                                         x and y count only on a page with a free pointer
//   curl 'localhost:47811/?op=goto&u=?state=ops.json'    goto opens a URL relative to the first one
//   curl 'localhost:47811/?op=heard'                     the sounds started since the last call, one a line, as op=step
//                                                         lists them but timed by the page's clock
//   curl 'localhost:47811/?op=turn&dx=200&dy=0'          turns a first-person look by that much mouse travel,
//                                                         as drags that stay on the page however long the turn
//   curl 'localhost:47811/?op=clock'                     `412.3 breach night 301.0`: the page's time in seconds
//                                                         (it runs on while paused), the act, and in the night and
//                                                         on its ending card the night's own time, seconds played
//                                                         with pauses left out (the card's count)
//   curl 'localhost:47811/?op=text'                      the words on screen
//   curl 'localhost:47811/?op=fps'                       frames the page drew in the last two seconds, per second
//   curl 'localhost:47811/?op=pause'                     pauses the night as letting the pointer go does (the page
//                                                         holds the pointer, not the browser: pagePointer.ts);
//                                                         a click on the view goes on. For reading a picture without
//                                                         the game running (op=clock's night time stands still).
//   curl 'localhost:47811/?op=until&re=HOLD%20E&ms=20000' waits, keys held as they are, until words on
//                                                         screen match: a person's reaction to a prompt on
//                                                         a machine too slow to watch frame by frame
//   curl 'localhost:47811/?op=hold&k=Shift,w&ms=8000&stop=hiss|call|chitter'
//                                                         holds keys together, letting go early when a sound
//                                                         matching `stop` starts: walking on until you hear one
//                                                         (checked by node tools/proof/hand.check.ts)
//   curl 'localhost:47811/?op=played&name=night1'         writes outDir/played-night1.json: the night as the page's own state
//                                                         showed it since the page loaded, a row a few ticks (lane/pack,
//                                                         2026-12-19); node tools/pack-played.ts <that file> reads it
//
// In step mode: the tool answers once the page has loaded and made itself (at the start and after goto and reload), so
// a click sent at once meets the page a person would; shot and text first draw the page as it stands, with no game time
// (the night's prompts are pictures, so text has none of them); op=fps gives the game's frame rate and how fast the
// machine drew the last step; heard, clock, played, wait, goto, reload and close are as above; pause, hold, until and
// turn say what to use instead; Escape in a step's keys lets the view's pointer go, as a person's browser does, and the
// night pauses on it; and while the view holds the pointer (a night being played) the input ops (click, key and the
// rest) are refused, since op=step carries input a reaction time late. On macOS the view holds the pointer only with
// HAND_CHANNEL=chromium (below). Checked by node tools/proof/hand.check.ts.
import { onFoot } from '../../src/core/breach/roomPlace.ts'
import { createServer } from 'node:http'
import { appendFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { TICK_HZ, TICK_SECONDS } from '../../src/core/data/scale.ts'
import type {} from '../../src/contract/hooks.ts'
import { playedScript } from '../pack-played.ts'
import { installStepClock } from './stepClock.ts'
import { keepPointerInPage } from './pagePointer.ts'
import { heardWords } from '../../src/core/data/heardWords.ts'
import { type Heard, heardLine } from '../../src/game/sound/ears.ts'

const args = process.argv.slice(2)
const flags = args.filter((arg) => arg.startsWith('--'))
const [url, outArg = '.audit/hand', portArg = '47811'] = args.filter((arg) => !arg.startsWith('--'))
const USAGE = 'usage: node tools/proof/hand.ts <url> [outDir] [port] [--step [--reaction-ms=250]]'
if (!url) throw new Error(USAGE)
for (const flag of flags) if (flag !== '--step' && !/^--reaction-ms=\d+(\.\d+)?$/.test(flag)) throw new Error(`unknown ${flag}; ${USAGE}`)
const stepMode = flags.includes('--step')
// 2026-12-20, the tool's choice (08 section 12, "[mine: the quarter second]"): a person answers what they see a quarter
// of a second later, so a step's inputs reach the page this long into the step. --reaction-ms sets it.
const REACTION_MS = Number(flags.find((flag) => flag.startsWith('--reaction-ms='))?.split('=')[1] ?? 250)
const TICK_MS = TICK_SECONDS * 1000
/** HAND_DRAW=all draws every frame of a step as before 2026-12-22, for comparing the two. */
const DRAW_ALL = process.env.HAND_DRAW === 'all'
/** The first tick of a step that reads its inputs: the first that comes at or after REACTION_MS. */
const REACTION_TICK = Math.max(1, Math.ceil(REACTION_MS / TICK_MS - 1e-9))

const out = resolve(outArg)
mkdirSync(out, { recursive: true })
const log = (line: string) => appendFileSync(join(out, 'log.txt'), `${new Date().toISOString()} ${line}\n`)

// What a listener hears: the game pushes each sound it starts, by name, loudness and side, to
// window.__heard when the page has set it to an array (src/game/sound/sound.ts).
const listen = (): void => {
  ;(window as unknown as { __heard: unknown[] }).__heard = []
}

// HAND_CHANNEL=chromium runs the full browser in its new headless mode. On macOS the default headless
// shell refuses pointer lock, so the view never holds the mouse and the rifle never fires (two
// strangers played forty minutes that way on 2026-12-18); the full browser holds it.
const channel = process.env.HAND_CHANNEL || undefined
const browser = await chromium.launch({ channel, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(600_000)
// Before anything that wraps these calls: a real lock would move the pointer of whoever is at this Mac.
await page.addInitScript(keepPointerInPage)
// First, so every frame loop on the page, the played rows' among them, runs on the tool's frames. 2026-12-20, the tool's
// choice: one frame a tick, the game's own step, so each frame is one tick and one picture.
if (stepMode) await page.addInitScript(installStepClock, TICK_MS)
await page.addInitScript(listen)
await page.addInitScript({ content: playedScript() })
page.on('pageerror', (error) => log(`PAGE ERROR ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') log(`console ${message.type()} ${message.text()}`)
})
/**
 * Step mode: the page's clock waits for the tool, but its loading does not. After its load event the game still fetches
 * the parts it imports and makes the night from them, in wall time (src/game/main.ts), and a click sent at once could
 * meet a page not yet made and miss (check-step-r1: one run in four began its night 17 ticks late). So after a load the
 * tool waits until no request has been in flight for half a second (Playwright's networkidle) and the page's thread has
 * then been idle once. 2026-12-20, the tool's choice.
 */
async function made(): Promise<void> {
  if (!stepMode) return
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => new Promise<void>((done) => requestIdleCallback(() => done())))
}

await page.goto(url)
await made()
// A driver restarted on the same folder numbers its frames on from the last one.
let shots = readdirSync(out).filter((name) => /^\d{3}/.test(name)).length

const CENTRE = { x: 640, y: 400 }
// The longest drag that stays on the 1280x800 page from its middle.
const TURN_DRAG_PX = 320

/**
 * Addendum 33, for the tool: the sound's line (src/game/sound/ears.ts) with what a person would call it after its name,
 * from the one table of plain words (src/core/data/heardWords.ts): `+0.27s animal.hiss (a hiss) loud 0.512 behind near`.
 */
function spoken(heard: Heard, from: number, sign: '' | '+'): string {
  const line = heardLine(heard, from, sign)
  const words = heardWords(heard.key)
  return words === null ? line : line.replace(` ${heard.key} `, ` ${heard.key} (${words}) `)
}

const takeHeard = (): Promise<Heard[]> => page.evaluate(() => (window as unknown as { __heard: Heard[] }).__heard.splice(0))
const locked = (): Promise<boolean> => page.evaluate(() => document.pointerLockElement !== null)
/** In step mode, waits for the browser to answer every pointer lock asked for or given up, before the next frame. */
const settle = async (): Promise<void> => {
  if (stepMode) await page.evaluate(() => window.__handClock!.settle())
}

/** The game's own clocks and act, nothing else of its state: a stranger counts time, not positions. */
function clockLine(): Promise<string> {
  // The page's time came first and stays first, so earlier accounts still read; the night's (its ticks,
  // which stand still while paused) follows it.
  return page.evaluate((tickSeconds) => {
    const dino = window.__dino
    if (!dino) return 'no clock'
    const { time, game } = dino.state()
    const night = game.act === 'breach' ? game.breach.tick * tickSeconds : game.act === 'ending' ? game.card.breachSeconds : null
    return `${time.toFixed(1)} ${game.act}${night === null ? '' : ` night ${night.toFixed(1)}`}`
  }, TICK_SECONDS)
}

async function shoot(name: string | null): Promise<string> {
  // JPEG: a software-drawn frame on a busy machine is slow enough without a PNG encode after it.
  const file = join(out, `${String(++shots).padStart(3, '0')}${name ? `-${name}` : ''}.jpg`)
  await page.screenshot({ path: file, type: 'jpeg', quality: 80 })
  return file
}

/**
 * Turns a first-person look by dx, dy of mouse travel. A move that leaves the page is lost past its edge (+1100 px
 * turned about 45 degrees on the fourth night), so a turn goes as drags from the page's middle that each stay on the
 * page. A drag looks only while the pointer is free, so each starts by letting the pointer go; the view takes it back
 * on the drag's press.
 */
async function turn(dx: number, dy: number): Promise<number> {
  const drags = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / TURN_DRAG_PX))
  for (let i = 0; i < drags; i++) {
    await page.evaluate(() => document.exitPointerLock())
    await settle()
    await page.mouse.move(CENTRE.x, CENTRE.y)
    await page.mouse.down()
    await page.mouse.move(CENTRE.x + dx / drags, CENTRE.y + dy / drags, { steps: Math.max(4, Math.round(Math.hypot(dx, dy) / drags / 25)) })
    await page.mouse.up()
    await settle()
  }
  return drags
}

// ---------------------------------------------------------------- step mode

/** What one op=step gives the page: held, not pressed, so a step names every key it wants down. */
interface StepInputs {
  readonly keys: readonly string[]
  readonly dx: number
  readonly dy: number
  /** Notches of the wheel, away from the hand. */
  readonly wheel: number
  /** The main button, pressed and let go; where, while the pointer is free. */
  readonly click: { readonly x: number; readonly y: number } | null
}

/** Inputs given and not yet landed, in order, each with the first frame that reads it. */
let landing: { readonly frame: number; readonly inputs: StepInputs }[] = []
/** The keys the last landed inputs hold down. */
let held: readonly string[] = []
/** The other mouse button, among the held keys. */
const AIM = 'Mouse2'
/** The last step's frames and the wall time they took, for op=fps. */
let drawn: { frames: number; ms: number } | null = null

async function land({ keys, dx, dy, click, wheel }: StepInputs): Promise<void> {
  // lane/no-screen: the other mouse button is held as a key is (aim=1), and let go with the first step that does not ask for it.
  for (const key of held) if (!keys.includes(key)) await (key === AIM ? page.mouse.up({ button: 'right' }) : page.keyboard.up(key))
  for (const key of keys) if (!held.includes(key)) await (key === AIM ? page.mouse.down({ button: 'right' }) : page.keyboard.down(key))
  // A person's Escape lets the view's hold on the pointer go: their browser does it, a headless one does not
  // (check-step-r1 (e): the pause a person gets was out of reach). The night pauses on it.
  if (keys.includes('Escape') && !held.includes('Escape') && (await locked())) await page.evaluate(() => document.exitPointerLock())
  held = keys
  for (let i = 0; i < Math.abs(wheel); i++) await page.mouse.wheel(0, -100 * Math.sign(wheel))
  if (dx !== 0 || dy !== 0) await turn(dx, dy)
  if (click) {
    // A held pointer fires where the view points; a move to x,y first would turn it.
    if (await locked()) {
      await page.mouse.down()
      await page.mouse.up()
    } else await page.mouse.click(click.x, click.y)
  }
  await settle()
}

/** Lets go of the keys a step held and forgets inputs not yet landed: a page loaded again starts its clock again. */
async function forgetSteps(): Promise<void> {
  for (const key of held) await (key === AIM ? page.mouse.up({ button: 'right' }) : page.keyboard.up(key))
  held = []
  landing = []
}

function stepInputs(q: URLSearchParams): StepInputs {
  const number = (name: string, otherwise: number): number => {
    const value = q.has(name) ? Number(q.get(name)) : otherwise
    if (!Number.isFinite(value)) throw new Refusal(`${name}=${q.get(name)} is not a number`)
    return value
  }
  return {
    keys: [...(q.get('k') ?? '').split(',').filter(Boolean), ...(q.get('aim') === '1' ? [AIM] : [])],
    dx: number('dx', 0),
    dy: number('dy', 0),
    wheel: Math.round(number('wheel', 0)),
    click: q.get('click') === '1' ? { x: number('x', CENTRE.x), y: number('y', CENTRE.y) } : null,
  }
}

/** 2026-12-20, the tool's choice: ms rounds to the nearest whole tick, and a step is at least one tick. */
function ticksOf(q: URLSearchParams): number {
  const ticks = q.has('ticks') ? Number(q.get('ticks')) : q.has('ms') ? Math.round(Number(q.get('ms')) / TICK_MS) : NaN
  if (!Number.isInteger(ticks) || ticks < 1) throw new Refusal(`op=step needs ticks=N, a whole number from 1 (a tick is 1/${TICK_HZ} s), or ms=M of at least ${Math.ceil(TICK_MS / 2)}`)
  return ticks
}

/** How many of a step's last frames have to be drawn, 0 for all of them. */
async function toDraw(): Promise<number> {
  // Only the night and the control screen's fight draw themselves whole each frame. A day screen draws what changed and keeps it (the island showed two
  // players nothing but sea, 2026-12-22: it had drawn itself in a frame that was not made), so there every frame is drawn.
  // The running zoo (`?day=run`, 2026-12-22) and the island of areas (`?areas=1`) draw themselves whole each frame too: a
  // month's step is a minute's frames, one of them seen. The chair's turn is drawn all through.
  return DRAW_ALL
    ? 0
    : page.evaluate(() => {
        const control = (window as { __control?: { beat(): string } }).__control
        if (control) return control.beat() === 'fight' ? 1 : 0
        return window.__dino?.state().game.act === 'breach' || '__areas' in window || (window as { __run?: unknown }).__run ? 1 : 0
      })
}

/** Runs the page's frames from `start` to `end`, each input given landing at its own, and returns the wall milliseconds they took. `seen`: how many of the last are drawn, 0 for all. */
async function runTo(start: number, end: number, seen: number): Promise<number> {
  let at = start
  let ms = 0
  while (at < end) {
    while (landing[0] && landing[0].frame <= at + 1) await land(landing.shift()!.inputs)
    const next = Math.min(end, (landing[0]?.frame ?? Infinity) - 1)
    const began = performance.now()
    // The step shows its last frame alone; the rest run unseen (stepClock.ts).
    await page.evaluate(([count, unseen]) => window.__handClock!.run(count!, unseen), [next - at, seen > 0 ? Math.max(0, next - at - (next === end ? seen : 0)) : 0])
    ms += performance.now() - began
    at = next
  }
  return ms
}
const frameNow = (): Promise<number> => page.evaluate(() => window.__handClock!.frame)

/** Milliseconds a person's finger keeps a button down, and in step mode the whole ticks of it; ticks between the two presses of a double click. */
const PRESS_MS = 120
const PRESS_TICKS = Math.round(PRESS_MS / TICK_MS), BETWEEN_TICKS = 2
/**
 * A click as a person makes it: the button stays down while the page draws some frames. Down and up between two frames, it never met a panel that was
 * written anew in between and lost every real click on it (2026-12-25: 10 of 12 on the buttons for time, and no play-test had seen it).
 */
/** The frame at which the last click let go. The page answers a press in the frame after it; a second one sent before that fell on the page as it had been (2026-12-29: a tab and then an egg in it, "three clicks, and nothing was marked"). No person is so quick. */
let letGo = -1
async function clickAt(x: number, y: number, button: 'left' | 'right', times: 1 | 2): Promise<string> {
  const m = page.mouse
  await m.move(x, y)
  const seen = stepMode ? await toDraw() : 0, start = stepMode ? await frameNow() : 0
  if (stepMode && start === letGo) await runTo(start, start + 1, seen)
  const passes = async (ticks: number): Promise<void> => {
    if (!stepMode) return void (await page.waitForTimeout(ticks * TICK_MS))
    const at = await frameNow()
    await runTo(at, at + ticks, seen)
  }
  for (let clickCount = 1; clickCount <= times; clickCount++) {
    if (clickCount > 1) await passes(BETWEEN_TICKS)
    await m.down({ button, clickCount })
    await passes(PRESS_TICKS)
    await m.up({ button, clickCount })
  }
  if (!stepMode) return 'ok'
  letGo = await frameNow()
  const ticks = letGo - start
  return `ok, the button was down for ${PRESS_TICKS} ticks${times > 1 ? ' each time' : ''}: the game went on by ${ticks} (${(ticks * TICK_SECONDS).toFixed(3)} s)`
}

async function step(q: URLSearchParams): Promise<string> {
  const ticks = ticksOf(q)
  const inputs = stepInputs(q)
  await settle()
  // A loop's first frame moves it no time (src/game/tech/loop.ts); one drawn now, at no time, lets every tick of the
  // step count, a loop started since the last step's included (2026-12-20, the tool's choice, as the draw before
  // op=shot and op=text).
  const seen = await toDraw()
  await page.evaluate((unseen) => window.__handClock!.redraw(unseen), seen > 0)
  const start = await frameNow()
  landing.push({ frame: start + REACTION_TICK, inputs })
  drawn = { frames: ticks, ms: await runTo(start, start + ticks, seen) }
  const heard = (await takeHeard()).map((h) => spoken(h, start * TICK_MS, '+'))
  return [
    `${ticks} ticks = ${(ticks * TICK_SECONDS).toFixed(3)} s (a tick is 1/${TICK_HZ} s); its inputs land ${(REACTION_MS / 1000).toFixed(3)} s in, read from tick ${REACTION_TICK}`,
    // A turn given in a step of five ticks came in the next one, and a playtester wrote that the view had jumped "with no input" (far-3, 655 to 656).
    ...(landing.length > 0 && ticks < REACTION_TICK && (inputs.keys.length > 0 || inputs.dx !== 0 || inputs.dy !== 0 || inputs.wheel !== 0 || inputs.click !== null) ? [`NOT YET IN THIS PICTURE: this step was shorter than that, so its keys and its turn come ${REACTION_TICK - ticks} ticks into the next step`] : []),
    await shoot(q.get('name')),
    await clockLine(),
    ...(heard.length > 0 ? heard : ['heard nothing']),
  ].join('\n')
}

/** An op the tool will not do as asked; the reply says why and what to use. */
class Refusal extends Error {}

/** Ops with no use in step mode, and what to use instead. */
const NOT_IN_STEP_MODE: Readonly<Record<string, string>> = {
  pause: 'step mode has no use for op=pause: the game stands still between steps already, and moves only in op=step; for the pause a person gets, with its screen, give k=Escape in a step',
  hold: 'step mode has no use for op=hold: give the keys to op=step (k=Shift,w), which lists every sound heard during the step, and stop when you hear one',
  until: 'step mode has no use for op=until: the screen changes only in op=step; step, then read op=text',
  turn: 'in step mode a turn goes with op=step (dx=, dy=), so it lands a reaction time after the picture it answers',
}
/**
 * Ops that send input. 2026-12-20, the tool's choice: in step mode they are refused while the view holds the pointer,
 * since a night being played takes its input in op=step, a reaction time late, and an input between steps would land
 * with none.
 */
const INPUT_OPS: ReadonlySet<string> = new Set(['click', 'rclick', 'dbl', 'move', 'down', 'up', 'wheel', 'drag', 'key', 'keydown', 'keyup', 'type'])

async function run(op: string, q: URLSearchParams): Promise<string> {
  if (stepMode) {
    const instead = NOT_IN_STEP_MODE[op]
    if (instead) throw new Refusal(instead)
    if (INPUT_OPS.has(op) && (await locked())) throw new Refusal('the view holds the pointer, so a night is being played: in step mode its keys, turns and clicks go with op=step (k=, dx=, dy=, click=1)')
  }
  const result = await perform(op, q)
  if (INPUT_OPS.has(op)) await settle()
  return result
}

async function perform(op: string, q: URLSearchParams): Promise<string> {
  const n = (name: string) => Number(q.get(name) ?? 0)
  const m = page.mouse
  const k = page.keyboard
  switch (op) {
    case 'step':
      if (!stepMode) throw new Refusal(`op=step needs step mode: start the tool with --step (${USAGE})`)
      return step(q)
    case 'click':
      // A held pointer turns the view by every move, so a click that went to x,y first turned it by that
      // travel: a click at the centre straight after a turn swung the view back (night-local-5 to -7).
      if (await locked()) {
        await m.down()
        await page.waitForTimeout(PRESS_MS)
        await m.up()
      } else return clickAt(n('x'), n('y'), 'left', 1)
      break
    case 'rclick': return clickAt(n('x'), n('y'), 'right', 1)
    case 'dbl': return clickAt(n('x'), n('y'), 'left', 2)
    case 'move':
      await m.move(n('x'), n('y'), { steps: Math.max(1, n('steps')) })
      break
    case 'turn': {
      const drags = await turn(n('dx'), n('dy'))
      return `ok ${drags} drag${drags > 1 ? 's' : ''}`
    }
    case 'clock': return clockLine()
    case 'down': await m.down(); break
    case 'up': await m.up(); break
    case 'wheel':
      if (q.has('x') || q.has('y')) await m.move(n('x'), n('y'))
      await m.wheel(n('dx'), n('dy'))
      break
    case 'drag':
      await m.move(n('x'), n('y'))
      await m.down()
      await m.move(n('x2'), n('y2'), { steps: 12 })
      await m.up()
      break
    case 'key': await k.press(q.get('k') ?? '', { delay: n('hold') || 80 }); break
    case 'keydown': await k.down(q.get('k') ?? ''); break
    case 'keyup': await k.up(q.get('k') ?? ''); break
    // Asked with another name for them it typed nothing and said ok: a player took the handbook's search for broken (2026-12-29).
    case 'type':
      if (!q.get('t')) throw new Refusal('op=type needs the letters: t=fence')
      await k.type(q.get('t')!)
      break
    case 'wait': await page.waitForTimeout(n('ms')); break
    case 'reload':
      if (stepMode) await forgetSteps()
      await page.reload()
      await made()
      break
    case 'goto':
      if (stepMode) await forgetSteps()
      await page.goto(new URL(q.get('u') ?? '', url).href)
      await made()
      break
    case 'shot':
      // Step mode: the page as it stands, a click or a key since the last frame included, with no game time.
      if (stepMode) await page.evaluate(() => window.__handClock!.redraw())
      return shoot(q.get('name'))
    case 'heard': return (await takeHeard()).map((h) => spoken(h, 0, '')).join('\n')
    case 'text':
      if (stepMode) await page.evaluate(() => window.__handClock!.redraw())
      return page.evaluate(() => document.body.innerText)
    case 'played': {
      const file = join(out, `played${q.get('name') ? `-${q.get('name')}` : ''}.json`)
      writeFileSync(file, await page.evaluate(() => JSON.stringify((window as unknown as { __played: unknown }).__played)))
      return file
    }
    case 'player': {
      // For hand.check.ts and tools that steer (HAND_CHECK=1): where the player stands and faces, how high his feet are, and the night's tick,
      // which a person never reads as numbers.
      if (process.env.HAND_CHECK !== '1') throw new Refusal('unknown op player')
      return page.evaluate(() => {
        const game = window.__dino?.state().game
        if (game?.act !== 'breach') return 'no player'
        const { at, yaw, feet } = game.breach.player
        return `${at.x} ${at.z} ${yaw} feet ${feet ?? 0} tick ${game.breach.tick}`
      })
    }
    case 'where': {
      // For a builder steering a play to a place, who says so (&builder=1), and never for a playtester: where he is, what is near him and which leg of the night it is.
      if (q.get('builder') !== '1') throw new Refusal('unknown op where')
      return page.evaluate(() => {
        const game = window.__dino?.state().game
        if (game?.act !== 'breach') return JSON.stringify({ act: game?.act ?? null })
        const { breach: b, level, journey: j } = game, p = b.player
        const near = b.actors.filter((a) => Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z) < 60 && a.mode !== 'dead')
          .map((a) => [a.pack ?? -1, a.at.x, a.at.z, a.feet ?? 0, a.mode, a.prowl?.does ?? '', b.prowl?.find((m) => m.pack === a.pack)?.knows ?? '', a.kind])
        return JSON.stringify({ act: 'breach', tick: b.tick, x: p.at.x, z: p.at.z, y: p.feet ?? 0, yaw: p.yaw, rounds: b.rounds, hurt: b.hurt !== undefined, under: p.underground, party: b.dead.length, near,
          leg: j?.leg.kind === 'road' ? `road ${j.leg.road.from}` : (j?.leg.area ?? null), done: j?.done, ends: level.road?.ends, jeeps: b.jeeps?.map((n) => [n.at.x, n.at.z, n.yaw, n.runs, n.dead ?? null, n.struck, n.road ?? null]), huts: level.stations.map((h) => [h.cell % 30 * 24 + 12, Math.floor(h.cell / 30) * 24 + 12, h.rounds, h.aid === true]), finds: level.finds, seat: p.jeep, blocks: level.road?.blocks.map((x) => [x.what, x.at.x, x.at.z]), big: [b.headline.phase, b.headline.at.x, b.headline.at.z], hatches: level.rooms?.[0]?.pens.map((h) => [h.pen, h.hold, onFoot(h).outside.x, onFoot(h).outside.z, h.gate.inside.x, h.gate.inside.z]), gate: level.way?.town.gate.at })
      })
    }
    case 'at': {
      // For a builder (&builder=1): what is drawn at x, y of the picture (0 to 1), nearest first.
      if (q.get('builder') !== '1') throw new Refusal('unknown op at')
      return (await page.evaluate(([x, y]) => (window as unknown as { __fpAt?: (u: number, v: number) => string[] }).__fpAt?.(x!, y!) ?? [], [Number(q.get('x')), Number(q.get('y'))])).join('\n')
    }
    case 'drawn': {
      // For a builder (&builder=1): the moving things of the scene whose name holds `like`, where each stands and whether it is hidden.
      if (q.get('builder') !== '1') throw new Refusal('unknown op drawn')
      return (await page.evaluate((like) => (window as unknown as { __fpDrawn?: (like: string) => string[] }).__fpDrawn?.(like) ?? [], q.get('like') ?? '')).join('\n')
    }
    case 'night': {
      // For tools that steer a play by the ground's own ways (HAND_CHECK=1), and never for a player: the act as it stands, its typed arrays named.
      if (process.env.HAND_CHECK !== '1') throw new Refusal('unknown op night')
      const file = join(out, 'night.json')
      writeFileSync(file, await page.evaluate(() => JSON.stringify(window.__dino?.state().game, (_, v: unknown) => (ArrayBuffer.isView(v) ? { typed: v.constructor.name, of: Array.from(v as Uint8Array) } : v))))
      return file
    }
    case 'pause':
      // The page pauses on pointerlockchange when the canvas does not hold the pointer (src/game/app/hooks.ts).
      await page.evaluate(() => { document.exitPointerLock(); document.dispatchEvent(new Event('pointerlockchange')) })
      return 'ok'
    case 'fps':
      if (stepMode) {
        const machine = drawn ? `; the last step drew ${drawn.frames} frames in ${(drawn.ms / 1000).toFixed(1)} s of wall time, ${((drawn.frames * 1000) / Math.max(1, drawn.ms)).toFixed(1)} a second` : ''
        return `step mode: ${TICK_HZ} frames a second of game time, one a tick, however fast the machine${machine}`
      }
      return String(
        await page.evaluate(
          () =>
            new Promise<number>((done) => {
              let frames = 0
              const start = performance.now()
              const tick = (): void => {
                frames++
                if (performance.now() - start < 2000) requestAnimationFrame(tick)
                else done(frames / ((performance.now() - start) / 1000))
              }
              requestAnimationFrame(tick)
            }),
        ),
      )
    case 'hold': {
      // Keys held down together for up to ms, let go early the moment a sound whose cue name matches
      // `stop` starts: a person walking on until they hear something. Without it a walk is one request
      // that runs on through a pack's hiss (two deaths on the seventh night that a person would have
      // turned from). Leaves window.__heard alone, so op=heard still lists everything.
      const keys = (q.get('k') ?? '').split(',').filter(Boolean)
      const stop = q.get('stop') ? new RegExp(q.get('stop') ?? '', 'i') : null
      const limit = n('ms') || 3000
      const heardSoFar = (): Promise<string[]> =>
        page.evaluate(() => (window as unknown as { __heard: { key: string }[] }).__heard.map(({ key }) => key))
      const before = (await heardSoFar()).length
      const start = Date.now()
      let stoppedBy: string | undefined
      for (const key of keys) await k.down(key)
      try {
        while (Date.now() - start < limit && !stoppedBy) {
          await page.waitForTimeout(100)
          if (stop) stoppedBy = (await heardSoFar()).slice(before).find((key) => stop.test(key))
        }
      } finally {
        for (const key of [...keys].reverse()) await k.up(key)
      }
      const held = ((Date.now() - start) / 1000).toFixed(1)
      return stoppedBy ? `stopped after ${held}s: ${stoppedBy}` : `held ${held}s`
    }
    case 'until': {
      const re = new RegExp(q.get('re') ?? '', 'i')
      const end = Date.now() + (n('ms') || 30_000)
      while (Date.now() < end) {
        const text = await page.evaluate(() => document.body.innerText)
        if (re.test(text)) return `matched after ${((Date.now() - end + (n('ms') || 30_000)) / 1000).toFixed(1)}s: ${text}`
        await page.waitForTimeout(150)
      }
      return 'timed out'
    }
    case 'close':
      setTimeout(() => void browser.close().finally(() => process.exit(0)), 50)
      return 'closing'
    default: throw new Error(`unknown op ${op}`)
  }
  return 'ok'
}

createServer(async (request, response) => {
  const q = new URL(request.url ?? '/', 'http://localhost').searchParams
  const op = q.get('op') ?? ''
  try {
    const result = await run(op, q)
    log(`${op} ${q.toString()}`)
    response.end(result + '\n')
  } catch (error) {
    if (error instanceof Refusal) response.writeHead(400).end(error.message + '\n')
    else response.writeHead(500).end(String(error) + '\n')
  }
}).listen(Number(portArg), '127.0.0.1', () => console.log(`hand on ${portArg}${stepMode ? `, step mode (reaction ${REACTION_MS} ms)` : ''}, shots in ${out}`))
