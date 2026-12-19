// Usage: node tools/save-check.ts
// Proves the saves on the built page, one browser. Since round twelve the page plays the builder
// (app/fbGame.ts, saved as its run in dinopark.builder) and then the night (saved as its state in
// dinopark.run). The builder is driven through window.__fb with a run the advisor's follower plays in
// Node (src/core/testing/fbPlay.ts), the night through window.__dino by the proof's player; while it
// drives, the probe stubs requestAnimationFrame so nothing moves but its step calls.
//   1. Into Series A; a real click on a palette tile leaves no focus for Space to press again;
//      reload, see Continue, ask New run and keep the run, Continue: the park is the one before.
//   2. ?headless=1 with that save in storage: no Continue, a new run, and not one storage access.
//   3. New run (discarding the save), through the cut round's verdict to the cut, into the night and past
//      its first moves; reload, Continue: the same state, the pointer free, the paused sign, and no
//      tick until the view is clicked; the look speed slider keeps the pause and is stored. The
//      builder's run stays saved at the cut while the night is played.
//   3b. The morning after (round fourteen): the builder's run with the night's report in it and no night
//      saved, as the page leaves them when the night ends: reload, Continue: the morning after, the
//      same park as Node's morning, where it stands (seed 1's follower is cut at the bell: the last card).
//   4. A save from the old rules (a run in the old builder): refused in plain words and discarded,
//      and a new run starts.
//   5. Storage blocked: the game plays, says once that it cannot save, and asks before a reload.
// Prints the saves' sizes. Fails (non-zero exit) on any difference.
import type { Page } from 'playwright'
import type { GameState } from '../src/contract/game.ts'
import { newGame } from '../src/core/game.ts'
import { seedOf } from '../src/core/ids.ts'
import { encodeSave } from '../src/core/save.ts'
import { atTheDoorAgain } from '../src/core/breach/hits.ts'
import { playFollower } from '../src/core/testing/fbPlay.ts'
import type { Seed } from '../src/contract/ids.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import { flowMorning, type FbRun } from '../src/core/view/fbFlow.ts'
import { encodeFbRun } from '../src/game/app/fbSaving.ts'
import { whereBuilt } from '../src/core/view/fbWords.ts'
import { driveBuild } from './drive.ts'
import { feedRun } from './fb-drive.ts'
import { proofPlayer } from './proof/player.ts'
import { jsonDiff } from './proof/run.ts'

const RUN_KEY = 'dinopark.run'
const BUILDER_KEY = 'dinopark.builder'
const log = (line: string): void => console.log(line)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  log(`  ok: ${what}`)
}

const game = (page: Page): Promise<GameState> => page.evaluate(() => window.__dino!.state().game)
/**
 * How long a page may take to start its night or its builder. A stall is a failure with a sentence, not a gate that
 * waits for ever (round twenty: stage 5 waited fifty minutes for a builder that never came, on a loaded worker).
 */
const START_MS = 300_000
async function started(page: Page, what: string, test: () => boolean): Promise<void> {
  try {
    await page.waitForFunction(test, undefined, { timeout: START_MS, polling: 200 })
  } catch {
    const status = await page.evaluate(() => document.getElementById('status')?.textContent ?? null).catch(() => null)
    throw new Error(`FAILED: ${what} did not start within ${START_MS / 1000} s${status ? ` (the page says "${status}")` : ' and the page says nothing'}: the page stalled`)
  }
}
const ready = (page: Page): Promise<void> => started(page, 'the night', () => window.__dino?.ready === true)
const builderReady = (page: Page): Promise<void> => started(page, 'the builder', () => window.__fb !== undefined)
const phase = (page: Page): Promise<string> => page.evaluate(() => window.__fb!.phase())
/** The builder's park as plain JSON (its typed arrays as lists), to compare across a reload. */
const builderPark = (page: Page): Promise<unknown> =>
  page.evaluate(() => JSON.parse(JSON.stringify(window.__fb!.park(), (_k, v: unknown) => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v))))
const saveBytes = (page: Page, key: string): Promise<number> =>
  page.evaluate((key) => new TextEncoder().encode(window.localStorage.getItem(key) ?? '').length, key)
const flag = (page: Page, name: string, on: boolean): Promise<void> =>
  page.evaluate(([name, on]) => (on ? sessionStorage.setItem(name as string, '1') : sessionStorage.removeItem(name as string)), [name, on] as const)
/** A cancelable beforeunload, as the browser sends it: true when the page asks before leaving. */
const asksBeforeLeaving = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const e = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(e)
    return e.defaultPrevented
  })

/** Plays the night by the proof's player until `done`, through act and step. */
async function playUntil(page: Page, done: (s: GameState) => boolean): Promise<GameState> {
  const player = proofPlayer()
  let state = await game(page)
  for (let moves = 0; !done(state); moves++) {
    if (moves > 4000 || state.act === 'ending') throw new Error(`the run did not get there: ${state.act} after ${moves} moves`)
    const move = player.next(state)
    if (move.act) {
      const result = await page.evaluate((input) => window.__dino!.act(input), move.act)
      if (result && !result.ok) throw new Error(`refused: ${JSON.stringify(result.refusal)}`)
    }
    if (move.step !== undefined) await page.evaluate((s) => window.__dino!.step(s), move.step)
    state = await game(page)
  }
  return state
}

/** Waits for `n` more frames of the page's own frame loop: a software-drawn night can take over a second a frame. */
const frames = (page: Page, n: number): Promise<void> =>
  page.evaluate(
    (n) =>
      new Promise<void>((done) => {
        let left = n
        const frame = (): void => void (--left <= 0 ? done() : requestAnimationFrame(frame))
        requestAnimationFrame(frame)
      }),
    n,
  )

const firstScreen = (page: Page): Promise<string | null> => page.evaluate(() => document.querySelector<HTMLElement>('.card.first')?.innerText ?? null)

// The follower's run on seed 1: to Series A's build, and to the cut.
const SEED = 1
const intoSeriesA = playFollower(SEED, (f) => f.park.round === 1 && f.beat.kind === 'build' && f.steps.at(-1)?.kind === 'act')
const toTheCut = playFollower(SEED, (f) => f.beat.kind === 'end')
const runOf = (steps: FbRun['steps']): FbRun => ({ seed: SEED, steps })
// From the IPO the cut is inside the round (04 8), so the flow's end is the cut, not a round passed.
if (toTheCut.beat.kind !== 'end') throw new Error('the follower did not reach the cut on seed 1')
// The morning after that cut, on a night as the night reports it: the first member waiting at a station lost.
const theNight = nightOf(toTheCut.park, SEED as Seed).act
if (theNight.act !== 'breach') throw new Error('no breach')
const lost = theNight.park.detail.find((m) => theNight.level.stations.some((st) => st.waiting.includes(m.id))) ?? theNight.park.detail[0]!
const report = nightReportOf(toTheCut.park, theNight.level, {
  ending: 'contain', valuationM: 0, sold: false, sharePercent: 0, hits: [], reloads: 0, breachSeconds: 0, causedShare: 1,
  fates: theNight.park.detail.map((m) => ({ member: m.id, name: m.name, fate: m.id === lost.id ? 'died' as const : 'survived' as const })),
})
const theMorning = flowMorning(toTheCut, report)
if (!theMorning) throw new Error('no morning after the cut on seed 1')

await driveBuild(3600, async (page, url) => {
  page.on('pageerror', (e) => log(`  page error: ${e.message}`))
  page.on('dialog', (dialog) => {
    log(`  a ${dialog.type()} dialog came up; accepted`)
    void dialog.accept()
  })
  // In this order: the stub and the block read sessionStorage before the counter wraps Storage.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('probe.freeze') === '1') window.requestAnimationFrame = () => 0
  })
  await page.addInitScript(() => {
    if (sessionStorage.getItem('probe.block') !== '1') return
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('blocked by the probe', 'SecurityError')
      },
    })
  })
  await page.addInitScript(() => {
    const w = window as unknown as { __storageCalls: number }
    w.__storageCalls = 0
    for (const name of ['getItem', 'setItem', 'removeItem', 'clear', 'key'] as const) {
      const original = Storage.prototype[name] as (...args: unknown[]) => unknown
      Object.defineProperty(Storage.prototype, name, {
        configurable: true,
        value(this: Storage, ...args: unknown[]) {
          w.__storageCalls++
          return original.apply(this, args)
        },
      })
    }
    const getter = Object.getOwnPropertyDescriptor(window, 'localStorage')?.get
    if (getter) {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          w.__storageCalls++
          return getter.call(window)
        },
      })
    }
  })
  const plain = url(`index.html?seed=${SEED}`)

  log('1. Series A, reload, Continue')
  await page.goto(plain)
  await page.evaluate(() => window.localStorage.clear())
  await flag(page, 'probe.freeze', true)
  await page.reload()
  await builderReady(page)
  check((await firstScreen(page)) === null, "a page with no save opens straight on the first round's letter")
  check((await phase(page)) === 'letter', 'the letter is up')
  await page.evaluate(() => window.__fb!.read())
  await page.evaluate(() => window.__fb!.step(0))
  // Stranger I (007, 270): the card the advisor names must not look like a card in hand.
  const fills = await page.evaluate(() => {
    const bg = (sel: string) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).backgroundColor : null }
    return { wanted: bg('.fb-pal .dp-tile.wanted'), plain: bg('.fb-pal .dp-tile:not(.wanted):not(.on)') }
  })
  check(fills.wanted !== null && fills.wanted === fills.plain, `the card the advisor names is ringed, not filled like a card in hand (${fills.wanted} beside ${fills.plain})`)
  // No frame between the click and Space (the frame loop is stubbed), so the tile is not redrawn away.
  const tile = page.locator('button[data-action="hold"]').first()
  await tile.click()
  await page.evaluate(() => window.__fb!.step(0))
  const held = await page.locator('button[data-action="hold"].on').count()
  check(await page.evaluate(() => document.activeElement?.tagName !== 'BUTTON'), 'a real click on a palette tile leaves no button focused')
  await page.keyboard.press('Space')
  await page.keyboard.press('Enter')
  await page.evaluate(() => window.__fb!.step(0))
  check(held === 1 && (await page.locator('button[data-action="hold"].on').count()) === 1, 'Space and Enter did not press the tile again (it is still held)')
  await page.keyboard.press('Escape')
  await feedRun(page, runOf(intoSeriesA.steps), 1)
  const seriesA = await builderPark(page)
  check(await page.evaluate(() => window.__fb!.park().round === 1), 'the page is in Series A')
  check(!(await asksBeforeLeaving(page)), 'with the run saved, leaving asks nothing')
  log(`  the builder's save in Series A: ${await saveBytes(page, BUILDER_KEY)} bytes`)
  await flag(page, 'probe.freeze', false)
  await page.reload()
  const offer = await firstScreen(page)
  log(`  first screen: ${JSON.stringify(offer)}`)
  check(offer !== null && /Series A, day \d+\. \d+ animals in the park\./.test(offer) && /Saved (just now|\d+ minutes? ago)\./.test(offer), 'the first screen offers to continue Series A, saying when')
  await page.getByRole('button', { name: 'New run' }).click()
  check(/Start a new run\?/.test((await firstScreen(page)) ?? ''), 'New run asks first')
  await page.getByRole('button', { name: 'Keep my run' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await builderReady(page)
  const afterSeriesA = await builderPark(page)
  check(jsonDiff(seriesA, afterSeriesA) === null, `the continued park is the park before the reload (${jsonDiff(seriesA, afterSeriesA) ?? 'no difference'})`)
  check((await phase(page)) === 'build', 'and it is in the build')

  log('2. ?headless=1 with a save in storage')
  await page.goto(url('index.html?headless=1'))
  await builderReady(page)
  check((await firstScreen(page)) === null, 'no Continue')
  check((await phase(page)) === 'letter', 'a new run')
  await feedRun(page, runOf(intoSeriesA.steps.slice(0, 3)))
  await page.evaluate(() => window.__fb!.step(1))
  const calls = await page.evaluate(() => (window as unknown as { __storageCalls: number }).__storageCalls)
  check(calls === 0, `not one localStorage access while it played (${calls})`)

  log('3. The cut, the night, reload, Continue')
  await flag(page, 'probe.freeze', true)
  await page.goto(plain)
  check(/Series A/.test((await firstScreen(page)) ?? ''), 'the save made before the headless page is still there')
  await page.getByRole('button', { name: 'New run' }).click({ timeout: 120_000 })
  await page.getByRole('button', { name: 'Discard it and start again' }).click({ timeout: 120_000 })
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 120_000, polling: 200 })
  check((await phase(page)) === 'letter', 'New run, confirmed, starts a new run')
  await feedRun(page, runOf(toTheCut.steps))
  await ready(page)
  check((await game(page)).act === 'breach', "the cut round's verdict, put away, is the cut to the night")
  check(await page.evaluate((key) => window.localStorage.getItem(key) !== null, BUILDER_KEY), "the builder's run stays saved at the cut, for the morning after")
  let breachMoves = 0
  const breach = await playUntil(page, (s) => s.act === 'breach' && s.breach.phase === 'crossing' && ++breachMoves > 24)
  await flag(page, 'probe.freeze', false)
  await page.reload()
  const night = await firstScreen(page)
  log(`  save size: ${await saveBytes(page, RUN_KEY)} bytes in the breach (written on leaving the page)`)
  log(`  first screen: ${JSON.stringify(night)}`)
  check(night !== null && /The breach: \d+ of \d+ relays on\./.test(night), 'the first screen offers to continue the breach')
  await page.getByRole('button', { name: 'Continue' }).click()
  await ready(page)
  const sign = () => page.evaluate(() => ({ text: document.querySelector<HTMLElement>('.lock')?.innerText ?? '', shown: document.querySelector<HTMLElement>('.lock')?.hidden === false }))
  // Gameplay twelve (05 step 4, R131): a night reloaded in the browser begins again at the door, keeping what was pulled.
  const atDoor = breach.act === 'breach' ? { ...breach, breach: atTheDoorAgain(breach.breach, breach.level) } : breach
  check(jsonDiff(atDoor, await game(page)) === null, `the continued breach is the night before the reload, begun again at the door (${jsonDiff(atDoor, await game(page)) ?? 'no difference'})`)
  check(await page.evaluate(() => document.pointerLockElement === null), 'the pointer is free')
  const paused = await sign()
  // The coordinator, 2026-12-19: since look's round twenty-five the one box says how to look around until this page's
  // view has first held the mouse, and "Paused" only after that; a reloaded night has not held it yet.
  check(paused.shown && paused.text.startsWith('Click the view to look around.'), `the sign says so: ${JSON.stringify(paused.text)}`)
  await frames(page, 5)
  check(jsonDiff(atDoor, await game(page)) === null, 'five frames later not one tick has run')
  await page.locator('.lock .speed input').click()
  await frames(page, 2)
  const stored = await page.evaluate(() => window.localStorage.getItem('dinopark.lookSpeed'))
  check(stored !== null && Number(stored) !== 1, `the look speed slider set and stored a speed (${stored})`)
  check(jsonDiff(atDoor, await game(page)) === null && (await sign()).shown, 'and the night still waits under its sign')
  await page.mouse.click(200, 200)
  await frames(page, 3)
  const resumed = await game(page)
  check(resumed.act === 'breach' && atDoor.act === 'breach' && resumed.breach.tick > atDoor.breach.tick, 'a click on the view starts the night')

  log('3b. The morning after, reload, Continue')
  await page.goto(url('index.html?headless=1'))
  await page.evaluate(([nightKey, builderKey, text]) => { window.localStorage.removeItem(nightKey!); window.localStorage.setItem(builderKey!, text!) }, [RUN_KEY, BUILDER_KEY, encodeFbRun({ seed: SEED, steps: theMorning.steps }, Date.now())] as const)
  await page.goto(plain)
  const morningOffer = await firstScreen(page)
  log(`  first screen: ${JSON.stringify(morningOffer)}`)
  // Seed 1's follower stakes nothing and is cut at the bell (04 8.4): its morning is the last card, after the bell.
  check((morningOffer ?? '').includes(whereBuilt(theMorning)) && /(The morning after|After the bell)\./.test(morningOffer ?? ''), `the first screen offers to continue it: ${JSON.stringify(whereBuilt(theMorning))}`)
  await page.getByRole('button', { name: 'Continue' }).click()
  await builderReady(page)
  check((await phase(page)) === theMorning.beat.kind, `it opens where the night left it: ${theMorning.beat.kind === 'last' ? 'the last card' : 'the build'}`)
  const morningPark = await builderPark(page)
  const nodeMorning = JSON.parse(JSON.stringify(theMorning.park, (_k, v: unknown) => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)))
  check(jsonDiff(nodeMorning, morningPark) === null, `the morning is Node's morning (${jsonDiff(nodeMorning, morningPark) ?? 'no difference'}): ${theMorning.park.broken.length} pens broken, ${theMorning.park.fallen.map((f) => f.name).join(', ')} lost`)
  check(await page.evaluate(() => window.__dino === undefined), 'and no night on the page')

  log('4. A save from the old rules')
  // A run in the old builder, as the page before round twelve saved it: refused, not converted.
  const old = newGame(seedOf(SEED))
  // From a headless page, which never saves: the night's page would write its own save on leaving.
  await page.goto(url('index.html?headless=1'))
  await page.evaluate(([key, text]) => { window.localStorage.clear(); window.localStorage.setItem(key!, text!) }, [RUN_KEY, encodeSave(old as never, Date.now())] as const)
  await page.goto(plain)
  const refused = (await firstScreen(page)) ?? ''
  log(`  first screen: ${JSON.stringify(refused)}`)
  check(/could not be opened/.test(refused) && /rules have changed/.test(refused) && /discarded/.test(refused), 'the old save is refused in plain words')
  await page.getByRole('button', { name: 'Start a new run' }).click()
  await builderReady(page)
  check((await phase(page)) === 'letter', 'and a new run starts')
  check(await page.evaluate((key) => window.localStorage.getItem(key) === null, RUN_KEY), 'the old save is gone')

  log('5. Storage blocked')
  await flag(page, 'probe.block', true)
  await flag(page, 'probe.freeze', true)
  await page.goto(plain)
  await builderReady(page)
  const status = await page.evaluate(() => document.getElementById('status')?.innerText ?? '')
  check(/will not let Dinopark save/.test(status), `it says it cannot save: ${JSON.stringify(status)}`)
  check((await firstScreen(page)) === null && (await phase(page)) === 'letter', 'a new run starts')
  await feedRun(page, runOf(intoSeriesA.steps.slice(0, 3)))
  check(await asksBeforeLeaving(page), 'unsaved, leaving asks first')
  await flag(page, 'probe.block', false)
  await flag(page, 'probe.freeze', false)
  log('all checks passed')
})
