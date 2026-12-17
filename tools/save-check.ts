// Usage: node tools/save-check.ts
// Proves the save on the built page, one browser, in four parts. The proof's player
// (tools/proof/player.ts) drives the run through window.__dino on a plain page (no ?headless=1);
// while it drives, the probe stubs requestAnimationFrame so the run moves only by its step calls.
// Every reloaded page runs its real frame loop.
//   1. Into Series A; a real click on a builder button leaves no focus for Space to press again;
//      reload, see Continue, ask New run and keep the run, Continue: the state is the one before.
//   2. ?headless=1 with that save in storage: no Continue, a new run, and not one storage access.
//   3. New run (discarding the save), into the breach and past its first moves; reload, Continue:
//      the same state, the pointer free, the paused sign, and no tick until the view is clicked;
//      the look speed slider keeps the pause and is stored.
//   4. Storage blocked: the game plays, says once that it cannot save, and asks before a reload.
// Prints the save's size at the IPO and in the breach. Fails (non-zero exit) on any difference.
import type { Page } from 'playwright'
import type { GameState } from '../src/contract/game.ts'
import { driveBuild } from './drive.ts'
import { proofPlayer } from './proof/player.ts'
import { jsonDiff } from './proof/run.ts'

const RUN_KEY = 'dinopark.run'
const log = (line: string): void => console.log(line)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  log(`  ok: ${what}`)
}

const game = (page: Page): Promise<GameState> => page.evaluate(() => window.__dino!.state().game)
const ready = (page: Page): Promise<unknown> => page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
const saveBytes = (page: Page): Promise<number> =>
  page.evaluate((key) => new TextEncoder().encode(window.localStorage.getItem(key) ?? '').length, RUN_KEY)
const flag = (page: Page, name: string, on: boolean): Promise<void> =>
  page.evaluate(([name, on]) => (on ? sessionStorage.setItem(name as string, '1') : sessionStorage.removeItem(name as string)), [name, on] as const)
/** A cancelable beforeunload, as the browser sends it: true when the page asks before leaving. */
const asksBeforeLeaving = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const e = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(e)
    return e.defaultPrevented
  })

/** Plays the proof's run from a new game until `done`, through act and step; `seen` sees each state. */
async function playUntil(page: Page, done: (s: GameState) => boolean, seen: (s: GameState) => Promise<void> = async () => {}): Promise<GameState> {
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
    await seen(state)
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

await driveBuild(3600, async (page, url) => {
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
  const plain = url('index.html?seed=1')

  log('1. Series A, reload, Continue')
  await page.goto(plain)
  await page.evaluate(() => window.localStorage.clear())
  await flag(page, 'probe.freeze', true)
  await page.reload()
  await ready(page)
  check((await firstScreen(page)) === null, 'a page with no save opens straight on the builder')
  // No frame between the click and Space (the frame loop is stubbed), so the button is not redrawn away.
  // The palette's fold button is on every builder screen (the coverage button shows only with a station in hand).
  const fold = page.locator('button[data-action="fold"][data-fold="left"]')
  await fold.click()
  const folded = await fold.getAttribute('aria-label')
  check(await page.evaluate(() => document.activeElement?.tagName !== 'BUTTON'), 'a real click on the palette fold leaves no button focused')
  await page.keyboard.press('Space')
  await page.keyboard.press('Enter')
  await page.evaluate(() => window.__dino!.step(0))
  check((await fold.getAttribute('aria-label')) === folded, 'Space and Enter did not press the palette fold again')
  await fold.click()
  const seriesA = await playUntil(page, (s) => s.act === 'build')
  await page.evaluate(() => window.__dino!.step(0))
  check(!(await asksBeforeLeaving(page)), 'with the run saved, leaving asks nothing')
  await flag(page, 'probe.freeze', false)
  await page.reload()
  const offer = await firstScreen(page)
  log(`  first screen: ${JSON.stringify(offer)}`)
  check(offer !== null && /Series A, building the park\. Valued at \$\d+M\./.test(offer) && /Saved (just now|\d+ minutes? ago)\./.test(offer), 'the first screen offers to continue Series A, saying when')
  await page.getByRole('button', { name: 'New run' }).click()
  check(/Start a new run\?/.test((await firstScreen(page)) ?? ''), 'New run asks first')
  await page.getByRole('button', { name: 'Keep my run' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await ready(page)
  const afterSeriesA = await game(page)
  check(jsonDiff(seriesA, afterSeriesA) === null, `the continued state is the state before the reload (${jsonDiff(seriesA, afterSeriesA) ?? 'no difference'})`)

  log('2. ?headless=1 with a save in storage')
  await page.goto(url('index.html?headless=1'))
  await ready(page)
  check((await firstScreen(page)) === null, 'no Continue')
  check((await game(page)).act === 'seed', 'a new run')
  await playUntil(page, (s) => s.act === 'seed' && s.park.pens.length > 0)
  await page.evaluate(() => window.__dino!.step(1))
  const calls = await page.evaluate(() => (window as unknown as { __storageCalls: number }).__storageCalls)
  check(calls === 0, `not one localStorage access while it played (${calls})`)

  log('3. The breach, reload, Continue')
  await flag(page, 'probe.freeze', true)
  await page.goto(plain)
  check(/Series A/.test((await firstScreen(page)) ?? ''), 'the save made before the headless page is still there')
  await page.getByRole('button', { name: 'New run' }).click()
  await page.getByRole('button', { name: 'Discard it and start again' }).click()
  await ready(page)
  check((await game(page)).act === 'seed', 'New run, confirmed, starts a new run')
  let ipoBytes = 0
  let breachMoves = 0
  const breach = await playUntil(
    page,
    (s) => s.act === 'breach' && s.breach.phase === 'crossing' && ++breachMoves > 24,
    async (s) => {
      if (s.act === 'ipo' && ipoBytes === 0) {
        await page.evaluate(() => window.__dino!.step(0))
        ipoBytes = await saveBytes(page)
      }
    },
  )
  await flag(page, 'probe.freeze', false)
  await page.reload()
  const night = await firstScreen(page)
  log(`  save size: ${ipoBytes} bytes at the IPO, ${await saveBytes(page)} bytes in the breach (written on leaving the page)`)
  log(`  first screen: ${JSON.stringify(night)}`)
  check(night !== null && /The breach: \d+ of \d+ relays on\./.test(night), 'the first screen offers to continue the breach')
  await page.getByRole('button', { name: 'Continue' }).click()
  await ready(page)
  const sign = () => page.evaluate(() => ({ text: document.querySelector<HTMLElement>('.lock')?.innerText ?? '', shown: document.querySelector<HTMLElement>('.lock')?.hidden === false }))
  check(jsonDiff(breach, await game(page)) === null, `the continued breach is the state before the reload (${jsonDiff(breach, await game(page)) ?? 'no difference'})`)
  check(await page.evaluate(() => document.pointerLockElement === null), 'the pointer is free')
  const paused = await sign()
  check(paused.shown && paused.text.startsWith('Paused. Click the view to go on.'), `the sign says so: ${JSON.stringify(paused.text)}`)
  await frames(page, 5)
  check(jsonDiff(breach, await game(page)) === null, 'five frames later not one tick has run')
  await page.locator('.lock .speed input').click()
  await frames(page, 2)
  const stored = await page.evaluate(() => window.localStorage.getItem('dinopark.lookSpeed'))
  check(stored !== null && Number(stored) !== 1, `the look speed slider set and stored a speed (${stored})`)
  check(jsonDiff(breach, await game(page)) === null && (await sign()).text.startsWith('Paused'), 'and the night is still paused')
  await page.mouse.click(200, 200)
  await frames(page, 3)
  const resumed = await game(page)
  check(resumed.act === 'breach' && breach.act === 'breach' && resumed.breach.tick > breach.breach.tick, 'a click on the view starts the night')

  log('4. Storage blocked')
  await flag(page, 'probe.block', true)
  await flag(page, 'probe.freeze', true)
  await page.goto(plain)
  await ready(page)
  const status = await page.evaluate(() => document.getElementById('status')?.innerText ?? '')
  check(/will not let Dinopark save/.test(status), `it says it cannot save: ${JSON.stringify(status)}`)
  check((await firstScreen(page)) === null && (await game(page)).act === 'seed', 'a new run starts')
  await playUntil(page, (s) => s.act === 'seed' && s.park.visitorCenter !== null)
  check(await asksBeforeLeaving(page), 'unsaved, leaving asks first')
  await flag(page, 'probe.block', false)
  await flag(page, 'probe.freeze', false)
  log('all checks passed')
})
