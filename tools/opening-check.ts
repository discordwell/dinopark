// Usage: pnpm check:opening [seed]
// Plays the breach's opening scene (R41, R51) on the built page with real keys and the mouse, and
// photographs each beat into docs/proof/opening/01-cut.png to 07-map.png.
// The page plays the builder (since round twelve, app/fbGame.ts) as the advisor's follower plays it in
// Node (src/core/testing/fbPlay.ts) up to Series A's verdict, and a real click on the verdict's button
// is the cut. From there the probe holds keys and moves the mouse as a person would
// (turn to the tunnel, hold Shift and W, look back once, hold E at the door, E at the map) while it
// steps the page's clock itself (requestAnimationFrame is stubbed, as tools/save-check.ts does), so
// a software-drawn frame cannot make a beat pass unseen. It fails if the click does not hold the
// mouse, if a beat is not reached, or if the player is stuck for a while in one beat.
// Then it plays the cut again standing still: twenty seconds without a key and the player is not caught
// (the feel lane, round one); then a key that moves nothing, and the raptor catches the player, the scene
// starts again at the grab, the mouse is still held, and the screen is the same one (nothing remounts):
// frames still-1-caught.png and still-2-restart.png.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import type { OpeningState } from '../src/contract/breach.ts'
import type { BreachAct, GameState } from '../src/contract/game.ts'
import type { FirstPersonView } from '../src/contract/view.ts'
import { GRAB_AT, mapReadyAt, openingPoint, planPoint } from '../src/core/breach/opening.ts'
import { OPENING, OPENING_PLAN } from '../src/core/data/opening.ts'
import { playFollower } from '../src/core/testing/fbPlay.ts'
import type { FbRun } from '../src/core/view/fbFlow.ts'
import { feedRun } from './fb-drive.ts'
import { driveBuild, isFlat, root } from './drive.ts'

const seedArg = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 1)
const out = join(root, 'docs', 'proof', 'opening')
const log = (line: string): void => console.log(line)
const fail = (what: string): never => {
  throw new Error(`FAILED: ${what}`)
}

/** The follower's run on this seed, to the cut: every step but the last, which is the verdict's click. */
function toTheVerdict(): FbRun {
  const f = playFollower(seedArg, (x) => x.beat.kind === 'end')
  if (f.beat.kind !== 'end' || f.steps.at(-1)?.kind !== 'read') fail('the follower did not reach the cut')
  return { seed: seedArg, steps: f.steps.slice(0, -1) }
}

/** One mouse pixel turns this many radians at the standard look speed (src/game/tech/input.ts). */
const RADIANS_PER_PIXEL = 0.0025
const STEP = 1 / 30

interface Look {
  readonly game: GameState
  readonly view: FirstPersonView | null
  readonly help: string
  readonly locked: boolean
}

const look = (page: Page): Promise<Look> =>
  page.evaluate(() => {
    const view = window.__dino!.view()
    return {
      game: window.__dino!.state().game,
      view: view.screen === 'firstPerson' ? view.view : null,
      help: document.querySelector('.help')?.textContent ?? '',
      locked: document.pointerLockElement === document.querySelector('canvas'),
    }
  })
// Look's round fifteen (05 section 6): with keys a prompt is a keycap on what it works, and the help line is empty.
// What the screen tells the player is either: the line's words, or the key drawn.
const cap = (x: Look, key: 'E' | 'W' | 'Shift'): boolean => (x.view?.keycaps ?? []).some((k) => k.keys.includes(key))
const tells = (x: Look, words: RegExp, key: 'E' | 'W' | 'Shift'): boolean => words.test(x.help) || cap(x, key)
const opening = (s: GameState): OpeningState | null => (s.act === 'breach' ? s.breach.opening : null)

/** Advances the page's clock by `seconds` in ticks, as its frame loop would, drawing once. */
const step = (page: Page, seconds: number): Promise<void> => page.evaluate((s) => window.__dino!.step(s), seconds)

const yawOf = (l: Look): number => (l.game.act === 'breach' ? l.game.breach.player.yaw : 0)
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * Turns the view by `radians` (positive turns left) with real mouse moves under the held pointer,
 * then steps one tick and fails unless the player's yaw turned that far.
 */
let mouseX = 480
let mouseY = 270
async function turn(page: Page, radians: number): Promise<void> {
  const before = yawOf(await look(page))
  const pixels = Math.round(-radians / RADIANS_PER_PIXEL)
  mouseX += pixels
  await page.mouse.move(mouseX, mouseY, { steps: 12 })
  await step(page, STEP)
  const l = await look(page)
  const turned = wrap(yawOf(l) - before)
  if (Math.abs(wrap(turned - radians)) > 0.15) fail(`a mouse move of ${pixels} px turned the view ${turned.toFixed(2)} rad, not ${radians.toFixed(2)} (${where(l)})`)
}

/** Where the player is in the scene, for a failure's message. */
function where(l: Look): string {
  if (l.game.act !== 'breach') return `act ${l.game.act}`
  const { breach: b, level } = l.game
  const o = b.opening
  const p = planPoint(level, b.player.at)
  return `beat ${o?.beat ?? b.phase}, ${o ? `${o.sinceCut.toFixed(1)} s after the cut, ${o.deaths} deaths, ` : ''}at u ${p.u.toFixed(1)} v ${p.v.toFixed(1)}, yaw ${b.player.yaw.toFixed(2)}, ${b.player.stance}, mouse ${l.locked ? 'held' : 'free'}`
}

/** Steps until `done`, failing if `seconds` of game time pass first: the player would be stuck. */
async function until(page: Page, what: string, done: (l: Look) => boolean, seconds: number, each = 0.1): Promise<Look> {
  let l = await look(page)
  for (let t = 0; !done(l); t += each) {
    if (t > seconds) fail(`stuck: ${what} did not happen within ${seconds} s (${where(l)}, help "${l.help}")`)
    await step(page, each)
    l = await look(page)
  }
  return l
}

async function frame(page: Page, file: string, what: string, l: Look): Promise<void> {
  const path = join(out, `${file}.png`)
  const png = await page.screenshot({ path, timeout: 300_000 })
  if (await isFlat(page, png)) fail(`${file} is one flat colour`)
  const o = opening(l.game)
  log(`  docs/proof/opening/${file}.png: ${what} (beat ${o?.beat ?? (l.game.act === 'breach' ? l.game.breach.phase : l.game.act)}, ${o ? `${o.sinceCut.toFixed(1)} s after the cut` : 'after the opening'}; help "${l.help}")`)
}

/** Opens the plain page with its clock stubbed, plays the builder to Series A's verdict, and clicks the verdict's button: the cut. */
async function cut(page: Page, url: (file: string) => string, run: FbRun): Promise<Look> {
  await page.goto(url(`index.html?seed=${seedArg}`))
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  // Polled on a timer: the default polls on requestAnimationFrame, which is stubbed here.
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0, polling: 200 })
  await feedRun(page, run)
  await page.evaluate(() => window.__fb!.step(0))
  const button = page.locator('button[data-action="verdict"]')
  log(`  the verdict says "${((await page.locator('.fb-letter, .dp-letter').first().textContent().catch(() => '')) ?? '').slice(0, 80)}" and its button "${(await button.textContent()) ?? ''}"`)
  // The click leaves the mouse on the button: later turns move it level from there.
  const box = await button.boundingBox()
  if (!box) fail('the verdict has no button on screen')
  mouseX = Math.round(box!.x + box!.width / 2)
  mouseY = Math.round(box!.y + box!.height / 2)
  await button.click({ timeout: 600_000, position: { x: mouseX - box!.x, y: mouseY - box!.y } })
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
  await step(page, STEP)
  const l = await look(page)
  if (opening(l.game)?.beat !== 'dome') fail(`the button did not cut to the dome (act ${l.game.act})`)
  if (!l.locked) fail('the click that cut to the breach did not hold the mouse')
  if (await page.locator('.lock').isVisible()) fail('a "click to look" sign stands between the verdict and the claw')
  log("  ok: the verdict's click holds the mouse; no sign between the verdict and the dome")
  return l
}

await driveBuild(3600, async (page, url) => {
  const started = performance.now()
  const run = toTheVerdict()
  log(`seed ${seedArg}: the follower reached Series A's verdict in ${run.steps.length} steps, ${Math.round(performance.now() - started)} ms`)
  await rm(out, { recursive: true, force: true })
  await mkdir(out, { recursive: true })
  // The page's frame loop runs only through window.__dino.step from here.
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0
  })

  // ---- the first play: run, look back once, shut the door, take the map
  log('playing the opening as a person would')
  let l = await cut(page, url, run)
  await step(page, 0.2)
  await frame(page, '01-cut', 'the cut: in the dome, facing the console', await look(page))

  l = await until(page, 'the claw taking the member', (x) => (opening(x.game)?.claw?.sweep ?? 0) >= 0.6, 3, STEP)
  await frame(page, '02-claw', 'the claw tears in above the console and has the member', l)

  await until(page, 'the grab', (x) => (opening(x.game)?.sinceCut ?? 0) >= GRAB_AT + 0.1, 2, STEP)
  // The tunnel is behind: turn round, then run for it. Turns go right first so the mouse stays at x >= 0.
  await turn(page, -Math.PI)
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  l = await until(page, 'running into the tunnel', (x) => opening(x.game)?.beat === 'tunnel' && opening(x.game)!.raptor !== null, 6)
  const act = () => l.game as BreachAct
  await frame(page, '03-tunnel', 'running down the tunnel toward the door', l)

  // Look back once, while still running.
  l = await until(page, 'the raptor in the tunnel behind', (x) => {
    const o = opening(x.game)
    return o?.raptor != null && planPoint((x.game as BreachAct).level, o.raptor.at).v < OPENING_PLAN.tunnel.lengthMetres - 2
  }, 4)
  await turn(page, Math.PI)
  l = await look(page)
  const gap = Math.hypot(l.game.act === 'breach' && l.game.breach.opening?.raptor ? l.game.breach.opening.raptor.at.x - act().breach.player.at.x : 0, l.game.act === 'breach' && l.game.breach.opening?.raptor ? l.game.breach.opening.raptor.at.z - act().breach.player.at.z : 0)
  await frame(page, '04-raptor', `looking back: the raptor in the tunnel ${gap.toFixed(1)} m behind`, l)
  await turn(page, -Math.PI)

  l = await until(page, 'reaching the door', (x) => opening(x.game)?.beat === 'door', 8)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  if (!tells(l, /door/i, 'E')) fail(`at the door the help line says "${l.help}" and no E is drawn: nothing says how to shut it`)
  await page.keyboard.down('KeyE')
  l = await until(page, 'the door a third shut', (x) => (opening(x.game)?.doorShut ?? 0) >= 0.35, 3, STEP)
  await frame(page, '05-door', 'holding E from outside: the door swinging shut on the tunnel, its bar a third full', l)
  l = await until(page, 'outside, the door shut', (x) => opening(x.game)?.beat === 'outside', 3)
  await page.keyboard.up('KeyE')

  // The game turns the view to the pair; the bite is drawn once the view shows them.
  l = await until(page, 'the large animal taking the small one', (x) => {
    const large = x.view?.entities.find((e) => e.key === 'opening:large')
    // The apex's strike brings its head down about 0.7 s into the attack.
    return large?.clip === 'attack' && large.clipTime >= 0.6
  }, 8, STEP)
  await frame(page, '06-outside', 'outside, the view turned for you: the large animal takes the small one', l)

  l = await until(page, 'the map to pick up', (x) => opening(x.game)?.beat === 'map', 4)
  // The map lies a few steps ahead along the turned view (OPENING_PLAN.map): walk to it, then take it.
  // The words say how only once it is in reach (the first stranger's F5: they showed out of reach and E did nothing).
  const inReach = (x: typeof l) => {
    const g = x.game
    if (g.act !== 'breach') return false
    const map = openingPoint(g.level, OPENING_PLAN.map)
    return Math.hypot(map.x - g.breach.player.at.x, map.z - g.breach.player.at.z) <= OPENING.mapReachMetres
  }
  if (!inReach(l) && (l.help !== '' || cap(l, 'E'))) fail(`out of reach of the map the help line says "${l.help}"${cap(l, 'E') ? ' and an E is drawn' : ''}`)
  await page.keyboard.down('KeyW')
  l = await until(page, 'within reach of the map', (x) => {
    const g = x.game
    if (g.act !== 'breach') return false
    const map = openingPoint(g.level, OPENING_PLAN.map)
    return Math.hypot(map.x - g.breach.player.at.x, map.z - g.breach.player.at.z) <= OPENING.mapReachMetres
  }, 4, STEP)
  await page.keyboard.up('KeyW')
  // R100: the words come once the bite and the look have played, E having been let go since the door.
  if (tells(l, /map/i, 'E') && opening(l.game)!.beatSeconds + OPENING.viewTurnSeconds < mapReadyAt()) fail(`the map's prompt showed before the look had played`)
  l = await until(page, 'the map\'s prompt once the look has played', (x) => tells(x, /map/i, 'E'), 3, STEP)
  if (!tells(l, /map/i, 'E')) fail(`in reach of the map the help line says "${l.help}" and no E is drawn: nothing says how to take it`)
  await page.keyboard.down('KeyE')
  l = await until(page, 'the map in hand', (x) => x.game.act === 'breach' && x.game.breach.opening === null, 3, STEP)
  await page.keyboard.up('KeyE')
  l = await until(page, 'the map held up', (x) => x.view?.opening?.mapRaised === true && x.view.entities.some((e) => e.key === 'held:map'), 1, STEP)
  await step(page, 0.6)
  l = await look(page)
  await frame(page, '07-map', 'the map picked up and held up: the park from above', l)
  if (!l.locked) fail('the mouse was let go during the opening')
  log(`  ok: from the cut to the map in ${(act().breach.tick / 30).toFixed(1)} s of game time, ${act().breach.opening?.deaths ?? 0} deaths, the mouse held throughout`)

  // ---- the second play: stand still
  log('standing still')
  await cut(page, url, run)
  await page.evaluate(() => document.querySelector('.fp-hud')?.setAttribute('data-probe', 'first'))
  // The feel lane, round one (strangers local-3 and local-4: caught "before I had pressed a key"): one who clicks in
  // and reads for twenty seconds without a key is not caught; the grace counts from the first key.
  await step(page, 20)
  l = await look(page)
  if ((opening(l.game)?.deaths ?? 0) > 0) fail(`a player who pressed no key for twenty seconds was caught (${where(l)})`)
  if (opening(l.game)?.raptor === null) fail(`twenty seconds in, the raptor has not dropped (${where(l)})`)
  log(`  ok: twenty seconds read without a key, not caught (${where(l)})`)
  // A key that moves nothing (C, crouch), held: the grace runs from it.
  await page.keyboard.down('KeyC')
  l = await until(page, 'the raptor catching the player', (x) => (opening(x.game)?.deaths ?? 0) >= 1, OPENING.stillSeconds + 2, STEP)
  await page.keyboard.up('KeyC')
  await frame(page, 'still-1-caught', 'caught: the frame goes red and the scene starts again at the grab', l)
  const o = opening(l.game)!
  if (Math.abs(o.sinceCut - GRAB_AT) > 0.2 || !o.taken?.held) fail(`the restart is not at the grab (${o.sinceCut.toFixed(2)} s, held ${o.taken?.held})`)
  if (!l.locked) fail('the mouse was let go at the restart')
  const same = await page.evaluate(() => document.querySelector('.fp-hud')?.getAttribute('data-probe') === 'first')
  if (!same) fail('the screen was mounted again at the restart')
  await step(page, 0.5)
  l = await look(page)
  await frame(page, 'still-2-restart', 'half a second after the restart: the claw still has the member; the line says how to run', l)
  log(`  ok: caught after standing still, back at the grab with the same screen and the mouse held; the help line says "${l.help}"`)
})
