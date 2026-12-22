// Usage: node tools/first-half-check.ts [outDir] [seed] [--from-cut | --click-only | --island]
// (--from-cut: part 4 alone, the run's save at the cut written into the browser as the page leaves it;
// --click-only: part 0 alone; --island: the island day, parts 1 to 3 to Series B's verdict, then 5.)
// The game's first half on the built page, one browser, with real clicks and keys where a person
// clicks (round twelve: the builder of 04 on the new core, app/fbGame.ts):
//   1. A new run opens on the founders' letter; a click on its button opens the build: the palette
//      shows animals only, the advisor says the owner's cloning line (R118 (5)), the strip says the
//      party and its number.
//   2. Seed and Series A as the advisor's follower plays them (src/core/testing/fbPlay.ts), every
//      move by the screen: a palette tile, R to turn the hand, a click on the map; the day by its
//      button, a breakout answered by its card's button, each letter and verdict put away by its
//      button. Series A's verdict, put away, cuts to the night.
//   3. The test door stays shut on the plain address: B and Shift+B in the builder do nothing, the
//      door's code is never fetched, and no page text names it.
//   4. Past the cut by the test door (round fourteen): the same run opened at ?attack=key, Continue, the
//      night again from the cut, N ends it, the ending card's button opens the morning after: a broken
//      sign and a name at a station; a reload opens the morning; one pen mended by clicks (the advisor's
//      click); the days to the bell by the button; the IPO's verdict; the last card; the park left open.
//   5. --island: the zoo, the move, the island (07 step 10, the test page's ?day=island; round twenty-one). Parts 1
//      to 3 on that page to Series B's verdict; put away, it opens the move on the zoo just played, not the Ministry's
//      letter. The move by its buttons: the cards read, the months to the lease, the move; the last card says the cash
//      core's zooAtTheMove lands with; its button opens the island on the same page, the crates named as the pens were
//      and painted as they were; every crate opened in the landing zone by clicks, the months to the council's letter
//      met; a reload opens the island again.
// Every visible text on the way, and the page's title and description, are held against the spoiler
// list (src/core/view/spoilers.ts) and the roster: nothing on the way hints at the night. Saves
// screenshots to outDir (default shots/first-half).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { OWNER_LINES } from '../src/core/data/advisor.ts'
import { FB_VIEW } from '../src/core/data/fbLook.ts'
import { H, TURNS, W, cellOf, sideOf, xOf, yOf, type FbPark } from '../src/core/frontback/park.ts'
import { hand } from '../src/core/frontback/view.ts'
import { preview } from '../src/core/frontback/hand.ts'
import { letterNote, shownGain } from '../src/core/view/fbView.ts'
import { ROSTER } from '../src/core/data/risk.ts'
import { playFollower } from '../src/core/testing/fbPlay.ts'
import { CUT_AFTER_ROUND, atTheMove, flowAct, flowReplay, type Flow, type Step } from '../src/core/view/fbFlow.ts'
import { zooAtTheMove } from '../src/core/island/zoo.ts'
import { decodeIsland, encodeIsland } from '../src/core/island/save.ts'
import type { Island } from '../src/core/island/state.ts'
import { ISLAND_KEY, ISLAND_NIGHT_KEY } from '../src/game/app/saving.ts'
import { islandCutNight } from '../src/game/app/islandNightOf.ts'
import { islandAtTheLease } from '../src/core/island/fromRounds.ts'
import { ISLAND_CUT, MORNING_CARD, NIGHT_CARD } from '../src/game/move/moveWords.ts'
import { ISLAND_LINES } from '../src/game/island/islandWords.ts'
import { PLAYER_RULES } from '../src/core/data/islandPlayers.ts'
import { planMonth } from '../src/core/island/players.ts'
import { islandClick } from '../src/core/island/view.ts'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { MOVE_WORDS } from '../src/game/move/moveWords.ts'
import { landingOf, zooLeft } from '../src/game/move/moveView.ts'
import { MOVE_CLOCK } from '../src/core/data/theMove.ts'
import { stakeClick } from '../src/core/frontback/players.ts'
import { BY_DAY, ICE_AGE_LETTER, LACK_FIRST, LANES_LAID, LAST_CARD, LETTER, LETTER_NOTE, MORNING_LINE, OPEN_STRIP, STAMP, nearMissNeeds } from '../src/core/view/fbWords.ts'
import type { Seed } from '../src/contract/ids.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import { advice } from '../src/core/frontback/players.ts'
import { flowMorning } from '../src/core/view/fbFlow.ts'
import { endNight } from '../src/game/app/testDoor.ts'
import { READ_THEN_MORNING, TO_THE_MORNING } from '../src/game/app/cards.ts'
import { decodeFbRun, encodeFbRun, ZOO_KEY } from '../src/game/app/fbSaving.ts'
import { spoilersIn } from '../src/core/view/spoilers.ts'
import { FB_SPECIES, ICE_AGE, ROUNDS, SECTIONS } from '../src/core/data/frontBack.ts'
import { REGULATION } from '../src/core/data/regulation.ts'
import { driveBuild, root } from './drive.ts'
import { certifyByClick, ghostShown, placeByClick, stakeByClick } from './fb-drive.ts'

/** The run plays every round on screen: with no seed given, the first whose follower stands a tyrannosaur and certifies an armoury before the cut (seed 16 stopped doing so with R128). */
/**
 * The run the page is clicked through: the follower's, and once the Ice Age project opens its parts staked
 * as the core's own players stake them, until the click that is the cut (04 8.3).
 */
function runFor(seed: number): Flow {
  let run = playFollower(seed, (f) => f.beat.kind === 'end' || (f.beat.kind === 'build' && f.park.project))
  for (let i = 0; i < ICE_AGE.parts.length && run.beat.kind === 'build'; i++) {
    const click = stakeClick(run.park)
    run = (click && flowAct(run, click)) ?? playFollower(seed, (f) => f.beat.kind === 'end', run)
  }
  return run.beat.kind === 'end' ? run : playFollower(seed, (f) => f.beat.kind === 'end', run)
}
/** Every round on screen is played: a tyrannosaur stands and an armoury is certified before the cut. */
const playsItAll = (seed: number): boolean => {
  const acts = runFor(seed).steps.flatMap((s) => (s.kind === 'act' ? [s.action] : []))
  return acts.some((a) => a.type === 'certify') && acts.some((a) => a.type === 'pen' && FB_SPECIES[a.species].large)
}
const FROM_CUT = process.argv.includes('--from-cut')
/** --click-only: part 0 alone. */
const CLICK_ONLY = process.argv.includes('--click-only')
/** --island: the island day (part 5), on seed 1 unless one is given. */
const ISLAND = process.argv.includes('--island')
const SEED = process.argv[3] && !process.argv[3].startsWith('--') ? Number(process.argv[3]) : ISLAND ? 1 : Array.from({ length: 40 }, (_, i) => i + 1).find(playsItAll) ?? 1
const out = process.argv[2] ?? join(root, 'shots', 'first-half')
mkdirSync(out, { recursive: true })
const log = (line: string): void => console.log(line)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  log(`  ok: ${what}`)
}
const NAMED = new RegExp(`\\b(${ROSTER.join('|')})\\b`, 'g')
const DOOR = /test door|attack/i

const seen = new Set<string>()
/** Past the cut (part 4) the night is no secret and the door is open: nothing is held against the list. */
let pastTheCut = false
/** What a person can read on the page now, held against the spoilers, the roster and the door. */
async function read(page: Page, where: string): Promise<string> {
  const text = await page.evaluate(() => document.body.innerText)
  // R144 (the owner, 2026-12-19): the player is never shown the word "scene", in the builder before or after the night.
  const scene = text.split('\n').find((l) => /\bscenes?\b/i.test(l))
  if (scene !== undefined && (await page.evaluate(() => window.__fb !== undefined))) throw new Error(`FAILED: ${where}: ${JSON.stringify(scene)} says "scene"`)
  if (pastTheCut) return text
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (seen.has(line)) continue
    seen.add(line)
    const leaks = [...spoilersIn(line), ...(line.match(NAMED) ?? []), ...(DOOR.test(line) ? ['the test door'] : [])]
    if (leaks.length > 0) throw new Error(`FAILED: ${where}: ${JSON.stringify(line)} gives away ${leaks.join(', ')}`)
  }
  return text
}
/** The clock: the builder's, the night's while the night is on the page, or (part 5) the move's or the island's. */
const step = (page: Page, seconds: number): Promise<void> =>
  page.evaluate((s) => (window.__fb ? window.__fb.step(s) : window.__dino ? window.__dino.step(s) : window.__move ? window.__move.seconds(s) : window.__island?.seconds(s)), seconds)
const phase = (page: Page): Promise<string> => page.evaluate(() => window.__fb!.phase())
/** Each frame saved, with the words a person can read on it (for the frames' README). */
const frames: { file: string; words: number; text: string }[] = []
const shot = async (page: Page, name: string): Promise<void> => {
  await step(page, 0)
  writeFileSync(join(out, `${name}.png`), await page.screenshot())
  const text = await page.evaluate(() => document.body.innerText)
  frames.push({ file: `${name}.png`, words: text.split(/\s+/).filter((w) => /[\p{L}\p{N}$]/u.test(w)).length, text })
  log(`  saved ${join(out, `${name}.png`)}`)
}
/**
 * The same frame near: the wheel in over the middle of the square at `corner` (the last thing placed),
 * a notch at a time until four cells from it are about a third of the window wide, the shot, and back out.
 * (Round twelve's first frames wheeled a fixed four notches in and showed a fence and a pond.)
 */
const near = async (page: Page, name: string, corner: number, side: number): Promise<void> => {
  // Four cells across whatever the part's size: a 2-cell pen framed to a third of the window is nearer than the wheel goes.
  const far = cellOf(Math.min(W - 1, xOf(corner) + 3), Math.min(H - 1, yOf(corner) + 3))
  const width = async (): Promise<number> => page.evaluate(([a, b]) => {
    const p = window.__fb!.screenAt(a as number), q = window.__fb!.screenAt(b as number)
    return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 0
  }, [corner, far])
  let notches = 0
  for (; notches < 12 && (await width()) < 0.3 * (page.viewportSize()?.width ?? 960); notches++) {
    const mid = (await page.evaluate(([a, b]) => {
      const p = window.__fb!.screenAt(a as number), q = window.__fb!.screenAt(b as number)
      return p && q ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } : null
    }, [corner, far]))
    if (!mid) {
      log(`  ${name}: the square left the view after ${notches} notch(es) in`)
      break
    }
    await page.mouse.move(mid.x, mid.y)
    await page.mouse.wheel(0, -120)
    await step(page, 0.3)
  }
  log(`  ${name}: ${notches} notch(es) in, the square ${Math.round(await width())} px wide`)
  await step(page, 0.6)
  await shot(page, `${name}-near`)
  for (let i = 0; i < notches; i++) {
    await page.mouse.wheel(0, 120)
    await step(page, 0.3)
  }
  await step(page, 0.6)
}
/** Pans the view by its keys until `cell`'s middle is inside `box` (each key tried, kept while it brings the cell nearer). */
async function panTo(page: Page, cell: number, box: (at: { x: number; y: number } | null) => boolean): Promise<boolean> {
  const w = page.viewportSize()?.width ?? 960, h = page.viewportSize()?.height ?? 700
  const where = (): Promise<{ x: number; y: number } | null> => page.evaluate((c) => window.__fb!.screenAt(c), cell)
  const gap = (at: { x: number; y: number } | null): number => (at ? Math.hypot(at.x - w / 2, at.y - h / 2) : Infinity)
  for (let i = 0; i < 80; i++) {
    const at = await where()
    if (box(at)) return true
    const axis = at && Math.abs(at.x - w / 2) > Math.abs(at.y - h / 2) ? ['KeyA', 'KeyD'] : ['KeyW', 'KeyS']
    let moved = false
    for (const key of axis) {
      await page.keyboard.down(key)
      await step(page, 0.5)
      await page.keyboard.up(key)
      await step(page, 0)
      if (gap(await where()) < gap(at)) { moved = true; break }
    }
    if (!moved) return false
  }
  return box(await where())
}

let last: { corner: number; side: number } | null = null
let renamed = false
let underwhelmed = false
let saidIceAge = false

/** Clicks the visible button that does `action`. */
async function press(page: Page, action: string, nth = 0): Promise<void> {
  const button = page.locator(`button[data-action="${action}"]:visible`).nth(nth)
  await button.click()
  await step(page, 0)
}

/**
 * The day by its button: the clock stepped, each breakout answered by the card's button for the answer
 * the run gave (Stun or Lethal). Round thirteen: always Stun drifted the page's money from the run's
 * where the follower's first answer was lethal, and a later tile could not be paid for.
 */
async function runDay(page: Page, label: string, answers: readonly (readonly [number, unknown, 'stun' | 'lethal'])[] = []): Promise<void> {
  await press(page, 'run')
  let sirens = 0
  for (let i = 0; i < 4000 && ['day', 'closing'].includes(await phase(page)); i++) {
    if ((await page.evaluate(() => window.__fb!.waiting())) !== null) {
      // The view glides to the loose animal while the card is up; the frame is what a person sees a moment on.
      await step(page, FB_VIEW.glideSeconds + 0.1)
      if (sirens === 0) await shot(page, `${label}-siren`)
      await read(page, `${label}: the breakout`)
      if (sirens === 0) {
        const pen = await page.evaluate(() => { const fb = window.__fb!; const id = fb.waiting(); return fb.park().pens.find((p) => p.id === id) ?? null })
        if (pen) await near(page, `${label}-siren`, pen.corner, sideOf(pen.species))
      }
      const pen = await page.evaluate(() => window.__fb!.waiting())
      // Stranger I (039 to 041): the strip showed the whole day's count under the siren, then fell back after it.
      const count = async (): Promise<number> => Number((await page.locator('.fb-strip .guests').innerText()).split('/')[0]!.replace(/\D/g, ''))
      const under = await count()
      await press(page, 'answer', answers.find(([p]) => p === pen)?.[2] === 'lethal' ? 1 : 0)
      await step(page, 0)
      const after = await count()
      check(after >= under, `${label}: the day's count stands still under the siren (${under}) and goes on from there (${after})`)
      sirens++
    } else await step(page, 0.25)
    if (i === 12) {
      await read(page, `${label}: the day`)
      await shot(page, `${label}-day`)
    }
  }
  log(`  ${label}: the day ran${sirens ? `, ${sirens} breakout(s) answered by the card` : ''}`)
}

/**
 * 0. A click builds what the picture shows (stranger N, 139, 175 to 177: "the station was built where my pointer
 * was, not where the ghost had been drawn"). On its own page with the page's own frame loop at N's window: a
 * pen in hand rests at one spot until the picture shows it there, then the pointer moves and clicks at once
 * somewhere else. What is built stands where the ghost was drawn on the frame the click landed on, or nothing is.
 */
async function clickWhereDrawn(page: Page, url: (file: string) => string): Promise<void> {
  log('0. A click builds what the picture shows')
  const real = await page.context().browser()!.newPage()
  await real.setViewportSize({ width: 1280, height: 800 })
  const errors: string[] = []
  real.on('pageerror', (e) => errors.push(e.message))
  real.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await real.goto(url(`index.html?seed=${SEED}`))
  await real.evaluate(() => window.localStorage.clear())
  await real.reload()
  await real.waitForFunction(() => window.__fb !== undefined && window.__fb.phase() === 'letter', undefined, { timeout: 0, polling: 200 })
  await real.locator('button[data-action="close"]:visible').click()
  await real.waitForFunction(() => window.__fb!.phase() === 'build', undefined, { timeout: 0, polling: 200 })
  // The hand as the page saw it when the click was let go: the window hears the release before the map does.
  await real.evaluate(() => window.addEventListener('pointerup', () => { (window as unknown as { __atClick: unknown }).__atClick = window.__fb!.hand() }, { capture: true }))
  await real.locator('button[data-action="hold"]').first().click()
  // Where the ghost stands with the pointer on a spot, once the picture shows it there.
  const restAt = async (x: number, y: number): Promise<number | null> => {
    await real.mouse.move(x, y)
    await real.waitForFunction(([px, py]) => {
      const fb = window.__fb!, h = fb.hand()
      return h.hover !== null && h.drawn === h.corner && fb.screenAt(h.hover) !== null && Math.hypot(fb.screenAt(h.hover)!.x - px!, fb.screenAt(h.hover)!.y - py!) < 40
    }, [x, y], { timeout: 0, polling: 50 })
    return real.evaluate(() => window.__fb!.hand().drawn)
  }
  // Spots across the middle of the window, open to the pointer, each with the corner its ghost stands on.
  const spots: { x: number; y: number; corner: number }[] = []
  for (const [dx, dy] of [[0, 0], [-180, -90], [180, 90], [-180, 90], [180, -90], [-300, 0], [300, 0], [0, -150], [0, 150]] as const) {
    const x = 760 + dx, y = 420 + dy
    if ((await real.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.tagName, [x, y])) !== 'CANVAS') continue
    const corner = await restAt(x, y)
    if (corner !== null && !spots.some((s) => s.corner === corner)) spots.push({ x, y, corner })
  }
  check(spots.length >= 2, `the pen's ghost stands on ${spots.length} different corners across the window`)
  let lagged = 0
  for (let tries = 0; tries < 6 && lagged < 2; tries++) {
    const a = spots[tries % spots.length]!, b = spots[(tries + 1) % spots.length]!
    if ((await restAt(a.x, a.y)) === null) continue
    const before = await real.evaluate(() => window.__fb!.park().pens.map((p) => p.id))
    // Moved and clicked at once: the picture on screen still shows the ghost where it rested.
    await real.mouse.click(b.x, b.y)
    await real.waitForTimeout(1000)
    const atClick = await real.evaluate(() => (window as unknown as { __atClick: { drawn: number | null } }).__atClick)
    const built = await real.evaluate((ids) => window.__fb!.park().pens.filter((p) => !ids.includes(p.id)).map((p) => p.corner), before)
    check(built.length === 0 || built[0] === atClick.drawn, `a click with the ghost drawn on ${atClick.drawn} and the pointer over ${b.corner} builds on the ghost's corner, or nothing: built ${JSON.stringify(built)}`)
    if (atClick.drawn !== b.corner) lagged++
    // A pen built leaves the hand empty: the next in hand for the next try.
    if (built.length > 0) await real.locator('button[data-action="hold"]').first().click()
  }
  log(`  ${lagged} click(s) landed while the picture still showed the ghost at the last spot`)
  check(errors.length === 0, `no page errors (${errors.join('; ')})`)
  await real.close()
}

/**
 * 5. The island day past Series B's verdict, put away: the move on the zoo the page played, by its buttons, then the
 * island on the same page to the council's letter met, and a reload that opens the island again.
 */
async function islandDay(page: Page, run: Flow): Promise<void> {
  log('5. The zoo, the move, the island')
  await page.waitForFunction(() => window.__move !== undefined, undefined, { timeout: 120_000, polling: 200 })
  const left = zooLeft(run.park)
  const mv = await page.evaluate(() => ({ fb: window.__fb === undefined, letter: [...document.querySelectorAll<HTMLElement>('.fb-letter')].every((e) => e.offsetParent === null), cashM: window.__move!.state().park.cashM, pens: window.__move!.park().pens.map((p) => ({ name: p.name, species: p.species, coat: p.coat ?? null })) }))
  check(mv.fb && mv.letter, "Series B's verdict, put away, takes the builder off: the Ministry's letter never opens")
  check(Math.abs(mv.cashM - left.cashM) < 1e-6 && mv.pens.length === run.park.pens.length, `the move opens on the zoo the page played: ${mv.pens.length} pens, $${mv.cashM.toFixed(1)}M (its cash less round 4's grant)`)
  await page.evaluate(() => void ((window as unknown as { __sameDocument: boolean }).__sameDocument = true))
  const card = page.locator('.mv .card button[data-act="read"]')
  let cards = 0
  /** The chat's last line when each card opened: his order is the lease and then the resorts card (round twenty-two). */
  const chatAtCard: string[] = []
  const readCards = async (where: string): Promise<void> => {
    for (;;) {
      // A card said after a chat line waits FB_VIEW.chatBeforeCardSeconds: the page's clock is this check's.
      if ((await card.count()) === 0 && (await page.evaluate(() => window.__move!.cards())) > 0) {
        await shot(page, 'm-said-first')
        await signsClear(page, 'the beat before a card')
        // Round twenty-three: the beat is seen to pass (the lease's seal pressed, a plane's shadow), and the lease's
        // bubble stands over no pen's sign (round twenty-two's m-said-first: it covered Hazel's).
        const beat = await page.evaluate(() => {
          const chat = document.querySelector('.mv .chat')?.getBoundingClientRect()
          const over = [...document.querySelectorAll<HTMLElement>('button[data-action="name"]')].filter((b) => {
            const r = b.getBoundingClientRect()
            return b.offsetParent !== null && chat && r.right > chat.left && r.left < chat.right && r.bottom > chat.top && r.top < chat.bottom
          }).map((b) => b.textContent)
          return { press: document.querySelector('.mv .stamping .press') !== null, shadow: document.querySelector('.mv .shadow') !== null, over }
        })
        if (await page.evaluate(() => window.__move!.chat().at(-1) === 'lease')) {
          check(beat.press && beat.shadow, `the beat after the lease line moves: the seal pressed on its print (${beat.press}), a plane's shadow (${beat.shadow})`)
          check(beat.over.length === 0, `the lease's bubble covers no pen's sign (${JSON.stringify(beat.over)})`)
        }
        await step(page, FB_VIEW.chatBeforeCardSeconds)
      }
      if ((await card.count()) === 0) return
      chatAtCard.push(await page.evaluate(() => `${window.__move!.chat().at(-1) ?? '-'} > ${document.querySelector('.mv .card p')?.textContent?.slice(0, 24)}`))
      await read(page, `the move: ${where}`)
      if (cards++ < 3) await shot(page, `m-card-${cards}`)
      await signsClear(page, `the move: ${where}, a card up`)
      await card.click()
    }
  }
  await readCards('the news')
  check((await page.locator('.mv .chat').innerText()).length > 0, 'the cards read, the assistant speaks in the chat')
  await shot(page, 'm-clock')
  await signsClear(page, 'the closure year')
  {
    // Stranger Y (whole-y, 110): the year's bar says who asks and what winning it is; each button says what it does
    // before the click; a pen clicked answers that it is still the player's.
    const top = await page.locator('.mv .top').innerText()
    const earned = await page.evaluate(() => window.__move!.state())
    check([MOVE_WORDS.closureFrom, MOVE_WORDS.closureSays, MOVE_WORDS.closureGoal, MOVE_WORDS.lobbyDoes].every((w) => top.includes(w)) && /The zoo (earns|costs) \$[\d.]+M a month\./.test(top), `the closure year's bar says its goal and what each button does: ${JSON.stringify(top.replace(/\s+/g, ' '))}`)
    // The page's pen may have been renamed by the clicks above (Rex), so its kind is what is checked.
    const pen = run.park.pens[0]!
    await step(page, 1)
    const board = await page.evaluate((id) => window.__move!.signs().find((b) => b.pen === id) ?? null, pen.id)
    const sign = board ? { x: board.left + board.width / 2, y: board.top + board.height / 2 } : null
    const at = sign ?? (await page.evaluate((c) => window.__move!.screenAt(c), cellOf(xOf(pen.corner) + (sideOf(pen.species) >> 1), yOf(pen.corner) + (sideOf(pen.species) >> 1))))
    if (at) await page.mouse.click(at.x, at.y)
    await step(page, 0.1)
    const said = await page.locator('.mv .pensaid').allInnerTexts()
    check(at !== null && said.length === 1 && said[0]!.includes(`, the ${pen.species}, is still yours`), `a pen clicked in the closure year answers (${JSON.stringify(said)}, month ${earned.month})`)
    await shot(page, 'm-pen-answers')
    await signsClear(page, 'a pen answers')
    // Stranger Z: a month that turns by itself is seen coming: the button fills over the month.
    const fill = await page.evaluate(() => { const f = document.querySelector<HTMLElement>('.mv button[data-act="month"] .monthfill'); return f ? getComputedStyle(f).animationDuration : null })
    check(fill === `${MOVE_CLOCK.secondsAMonth}s`, `Next month fills as the month passes by itself (${fill})`)
  }
  for (let i = 0; i < 12 && (await page.locator('button[data-act="move"]').count()) === 0; i++) {
    await page.locator('button[data-act="month"]').click()
    await readCards(`month ${i + 1}`)
    await signsClear(page, `the closure year, month ${i + 1}`)
  }
  check(chatAtCard.at(-1)?.startsWith('lease > See... now that you') === true, `the lease is said in the chat before the resorts card opens (${chatAtCard.join('; ')})`)
  check((await page.locator('button[data-act="move"]').count()) === 1, `the island named, the move is the player's (month ${await page.evaluate(() => window.__move!.state().month)})`)
  {
    // Stranger Z: the landing's price was first seen after the move's click; it stands under the button before it.
    const cash = await page.evaluate(() => window.__move!.state().park.cashM)
    const priced = landingOf(SEED, cash)
    const under = await page.locator('.mv .side .act:has(button[data-act="move"]) .does').innerText()
    check(under === MOVE_WORDS.moveDoes(priced.priceM, priced.leftM), `the move's button says the landing's price before the click (${JSON.stringify(under)})`)
  }
  await shot(page, 'm-located')
  await signsClear(page, 'the island named')
  await page.locator('button[data-act="move"]').click()
  const moved = await page.evaluate(() => window.__move!.state().moved!)
  const landing = zooAtTheMove(run.park, moved.month, false)
  const last = await page.locator('.mv .card').innerText()
  const sum = `$${landing.cashM.toFixed(1)}M`
  const landed = landingOf(SEED, landing.cashM)
  const sumRows = [MOVE_WORDS.sum.carried(landing.cashM), MOVE_WORDS.sum.landing(landed.priceM), MOVE_WORDS.sum.left(landed.leftM)]
  check(last.includes(MOVE_WORDS.endMoved(run.park.pens.length, moved.month)) && sumRows.every((r) => last.includes(r)) && last.split('$').length === 4, `the last card says the sum the zoo carries (core's zooAtTheMove, ${sum}), what the landing costs and what is left: ${JSON.stringify(last.replace(/\s+/g, ' '))}`)
  await read(page, 'the move: the last card')
  // Round twenty-three: at 960x540 the button ran past the card's foot, inside its scroll.
  const box = await page.evaluate(() => {
    const c = document.querySelector('.mv .card')!.getBoundingClientRect(), g = document.querySelector('.mv .card .go')!.getBoundingClientRect()
    return { fits: c.top >= 0 && c.bottom <= innerHeight && g.bottom <= c.bottom, card: [Math.round(c.top), Math.round(c.bottom)], go: Math.round(g.bottom), h: innerHeight }
  })
  check(box.fits, `the last card and its button stand inside the window (${JSON.stringify(box)})`)
  // Its three rows come in one after another on the page's own clock (CSS); the frame is the sum done.
  await page.waitForTimeout(2200)
  await shot(page, 'm-last')
  // The island draws on the page's own frames. (The waits poll on a timer: a wait polled on frames never saw the island.)
  await page.evaluate(() => void (window.requestAnimationFrame = (window as unknown as { __frames: typeof requestAnimationFrame }).__frames))
  const clicked = Date.now()
  await page.locator('button[data-act="island"]').click()
  await page.waitForFunction(() => window.__island !== undefined, undefined, { timeout: 300_000, polling: 200 })
  log(`  the island came ${((Date.now() - clicked) / 1000).toFixed(1)} s after the click`)
  const at = await page.evaluate(() => ({
    same: (window as unknown as { __sameDocument?: boolean }).__sameDocument === true,
    gone: document.querySelector('.mv') === null && document.querySelector('.overlay') === null && window.__move === undefined,
    crates: window.__island!.state().crates.map((c) => ({ name: c.name, species: c.species, coat: c.coat ?? null })),
    // The coordinator, 2026-12-19: the island's stand-in frame is gone (island two); the landing's zone is the rules' own.
    landing: window.__island!.state().landing,
    cashM: window.__island!.state().cashM,
  }))
  check(Math.abs(at.cashM - landed.leftM) < 1e-6, `the island opens with what the last card said was left ($${at.cashM.toFixed(1)}M)`)
  check(at.same && at.gone, 'its button opens the island on the same page, no reload, the move and the zoo taken off')
  check(JSON.stringify(at.crates) === JSON.stringify(mv.pens) && at.crates.length === landing.crates.length, `the crates are the zoo's animals as the page named and painted them (${at.crates.map((c) => `${c.name}${c.coat ? ` ${c.coat}` : ''}`).join(', ')})`)
  await page.evaluate(() => window.__island!.seconds(0.1))
  await read(page, 'the island: the landing')
  await shot(page, 'i-landing')
  const clickZone = async (zone: number): Promise<void> => {
    const p = await page.evaluate((z) => window.__island!.zoneAt(z), zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
  }
  let opened = 0
  for (let i = 0; i < 30; i++) {
    const crate = await page.$('.il .crates button:not(.gone)')
    if (!crate) break
    await crate.click()
    await clickZone(at.landing)
    opened++
  }
  check(opened === at.crates.length, `every crate opened as a pen in the landing zone by clicks (${opened})`)
  await page.evaluate(() => window.__island!.seconds(0.1))
  await shot(page, 'i-pens')
  let council: { month: number; how: string } | undefined
  for (let q = 0; q < 5 * 4 && !council; q++) {
    await page.evaluate((s) => window.__island!.seconds(s), ISLAND_LOOK.monthSeconds / 4)
    await read(page, `the island: month ${await page.evaluate(() => window.__island!.state().month)}`)
    council = await page.evaluate(() => window.__island!.state().letters.decided.find((d) => d.id === 'council'))
  }
  check(council?.how === 'first' && council.month <= 4, `the island council's letter met by its date (month ${council?.month}, ${council?.how})`)
  await shot(page, 'i-council')
  // Round twenty-two: the island the save holds opens on a reload (IslandStart.island), as it stood.
  const held = (): Promise<string> => page.evaluate(() => { const i = window.__island!.state(); return JSON.stringify({ month: i.month, cashM: i.cashM, zones: i.zones, crates: i.crates }) })
  const before = await held()
  const month = await page.evaluate(() => window.__island!.state().month)
  await page.reload()
  await page.waitForFunction(() => window.__island !== undefined || window.__move !== undefined || document.querySelector('.card.first') !== null, undefined, { timeout: 120_000, polling: 200 })
  const offered = (await page.locator('.card.first').count()) ? await page.locator('.card.first').innerText() : ''
  check(offered.includes(MOVE_WORDS.whereIsland(month)), `the Continue card names the island: ${JSON.stringify(offered.replace(/\s+/g, ' '))}`)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForFunction(() => window.__island !== undefined || window.__move !== undefined, undefined, { timeout: 120_000, polling: 200 })
  check(await page.evaluate(() => window.__move === undefined), 'a reload on the island opens the island, not the move again')
  check((await held()) === before, `a reload on the island opens the island as it stood (month ${month}, its zones, cash and crates)`)
  await shot(page, 'i-reloaded')
  await afterTheBell(page)
  writeFileSync(join(out, 'frames.json'), JSON.stringify(frames, null, 1))
  log('all checks passed')
}

/**
 * Round twenty-four (step 4; round twenty-three checked only the lease's moment): at every beat of the closure year, no
 * caption, button, bar or chat line of the move's stands over a pen's sign (its name's button on the zoo behind); and a
 * pen's answer stands by that pen's own sign.
 */
async function signsClear(page: Page, where: string): Promise<void> {
  const seen = await page.evaluate(() => {
    const meets = (a: { left: number; top: number; right: number; bottom: number }, b: DOMRect) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom
    const huds = [...document.querySelectorAll('.mv .top .bar, .mv .top .clock, .mv .top .cash, .mv .top .act button, .mv .top .does, .mv .top .paid, .mv .chat .say')].map((e) => e.getBoundingClientRect())
    const signs = window.__move!.signs().map((b) => ({ pen: b.pen, left: b.left, top: b.top, right: b.left + b.width, bottom: b.top + b.height }))
    const over = signs.filter((b) => huds.some((h) => meets(b, h))).map((b) => b.pen)
    const said = document.querySelector<HTMLElement>('.mv .pensaid')
    const own = said ? signs.find((b) => String(b.pen) === said.dataset.pen) : undefined
    let by: number | null = null
    if (said && own) {
      const r = said.getBoundingClientRect()
      by = Math.round(Math.hypot(Math.max(0, r.left - own.right, own.left - r.right), Math.max(0, r.top - own.bottom, own.top - r.bottom)))
    }
    return { over, said: said !== null, by, signs: signs.length }
  })
  check(seen.signs > 0 && seen.over.length === 0, `${where}: no caption, button or chat line stands over a pen's sign (${seen.signs} signs; pens covered: ${JSON.stringify(seen.over)})`)
  if (seen.said) check(seen.by !== null && seen.by <= FB_VIEW.movePenSaidGapPixels + 2, `${where}: the pen's answer stands by its own sign (${seen.by} px from it)`)
}

/**
 * Round twenty-four (step 1): the island day past the bell, behind the switch, by clicks. The rules' follower plays on
 * from the island the page holds (core's planMonth on the page's own island), each click through the screen's click
 * path and the cutting click by its button where it has one, the months by the page's clock, until the island's cut
 * (IslandStart.onCut) puts the night over the island on the page. A reload in the night offers the night and opens it.
 * The night is ended as the test door's N ends one (endNight, a man lost at a station); its card's button opens the
 * morning's card, which says it is the morning after and who fell; its button opens the island on its morning, and a
 * reload then offers the morning.
 */
async function afterTheBell(page: Page): Promise<void> {
  const island = (): Promise<Island> => page.evaluate(() => window.__island!.state())
  const nightUp = (): Promise<boolean> => page.evaluate(() => window.__dino?.ready === true)
  let clicks = 0
  let byButton: string | null = null
  // What the island was saying before the last click: the cut may leave that line up for the moment the island is still
  // on the page, and must set none of its own (R185).
  let lineBefore: string | null = null
  // The island is taken off the page at its cut, some seconds before the night is ready: a cut at a month's roll left
  // this loop reading an island that was gone (candidate 75's gate). Gone means cut: stop and wait for the night.
  // Each read is one call, so the island cannot go between asking whether it is there and reading it.
  const islandNow = (): Promise<Island | null> => page.evaluate(() => window.__island?.state() ?? null)
  for (let months = 0; months < PLAYER_RULES.monthsMost && !(await nightUp()); months++) {
    const now = await islandNow()
    if (now === null || now.cut) break
    for (const a of planMonth('follower', now)) {
      const at = await islandNow()
      if (at === null) break
      const r = islandClick(at, a)
      if (!r.ok) continue
      lineBefore = await page.evaluate(() => window.__island?.line() ?? null)
      if (r.island.cut && a.do === 'stake' && (await page.locator('.il .build [data-ice="stake"]').count()) > 0) {
        await page.locator('.il .build [data-ice="stake"]').first().click()
        byButton = 'stake'
      } else await page.evaluate((c) => window.__island!.act(c as never), a)
      clicks++
      if (r.island.cut) break
    }
    const after = await islandNow()
    if (after === null || after.cut) break
    const inMonth = await page.evaluate(() => window.__island?.inMonth() ?? null)
    if (inMonth === null) break
    await step(page, ISLAND_LOOK.monthSeconds - inMonth + 0.05)
  }
  // R185: the island's day is cut, not closed. The screen passes to the night with no card and no line, as the zoo's
  // breach does (ISLAND_CUT.card, its undo, puts round twenty-four's card back: then its button opens the night).
  if (ISLAND_CUT.card) {
    const nightCard = page.locator('.night-card button[data-act="night"]')
    await nightCard.waitFor({ timeout: 120_000 })
    const cardSaid = (await page.locator('.night-card').innerText()).replace(/\s+/g, ' ')
    check([NIGHT_CARD.title, NIGHT_CARD.falls].every((w) => cardSaid.includes(w)) && (cardSaid.includes(NIGHT_CARD.part) || cardSaid.includes(NIGHT_CARD.bell)), `the cut says the island's day is over before the night: ${JSON.stringify(cardSaid)}`)
    await shot(page, 'i-night-card')
    await nightCard.click()
  } else {
    const between = await page.evaluate(() => ({ card: document.querySelector('.night-card') !== null, said: window.__island?.line() ?? null }))
    check(!between.card && (between.said === null || between.said === lineBefore), `the island's cut passes to the night with no card and no line of its own (R185): ${JSON.stringify({ ...between, before: lineBefore })}`)
  }
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 300_000, polling: 200 })
  const text = await page.evaluate((k) => window.localStorage.getItem(k), ISLAND_KEY)
  const saved = text === null ? null : decodeIsland(text)
  const cut = saved?.ok ? saved.island : null
  check(cut?.cut != null && (await page.evaluate(() => window.__island === undefined && window.__dino!.state().game.act === 'breach')),
    `the island's cut by a click (${clicks} clicks through the screen${byButton ? `, the last by its ${byButton} button` : ''}; cut ${JSON.stringify(cut?.cut)}) opens the night over it, no reload`)
  await page.evaluate(() => window.__dino!.step(2))
  await shot(page, 'n-night')
  // A reload in the night offers the night and opens it again, saved as the page went.
  const continueTo = async (what: () => boolean): Promise<string> => {
    await page.reload()
    await page.waitForFunction(() => document.querySelector('.card.first') !== null, undefined, { timeout: 120_000, polling: 200 })
    const offered = await page.locator('.card.first').innerText()
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.waitForFunction(what, undefined, { timeout: 300_000, polling: 200 })
    return offered.replace(/\s+/g, ' ')
  }
  // Hand play, round twenty-four: the card in the night said "Saved 41 minutes ago", the zoo's save at the move. The
  // zoo's save is set an hour back: the card says when the island or the night was saved.
  await page.evaluate((key) => {
    const file = JSON.parse(window.localStorage.getItem(key)!) as { savedAt: number }
    window.localStorage.setItem(key, JSON.stringify({ ...file, savedAt: file.savedAt - 3_600_000 }))
  }, ZOO_KEY)
  const said = await continueTo(() => window.__dino?.ready === true)
  check(said.includes(MOVE_WORDS.whereNight) && said.includes('Saved just now'), `the Continue card in the night says it is the night, saved as the night went: ${JSON.stringify(said)}`)
  check(await page.evaluate(() => window.__dino!.state().game.act === 'breach' && window.__island === undefined), 'a reload in the night opens the night again, not the island')
  // The night's end, as the test door's N ends it; its card's button is the morning's.
  await page.evaluate(() => window.__islandNight!.end())
  await page.waitForFunction(() => window.__dino?.state().game.act === 'ending', undefined, { timeout: 60_000, polling: 200 })
  await step(page, 0.1)
  const ending = await page.evaluate(() => document.body.innerText)
  const { night: block } = islandCutNight(cut!)
  // Look round thirty, step 6 (Addendum 30 (4): the card named men at places the player never stood): the night's card
  // names only a man whose fall the player saw, and no place; where each stood is the morning's to say (R137). Until
  // candidate 73 this asked the card for each man's place, which that step took off it.
  const fell = ending.split('\n').filter((l) => / died| lost /.test(l))
  check(!/Shelter\b/.test(ending) && !fell.some((l) => / died at the | was lost at the /.test(l)), `the night's card names no place a man fell (the morning says where): ${JSON.stringify(fell)}`)
  await shot(page, 'n-ending')
  await page.getByRole('button', { name: TO_THE_MORNING }).click()
  await page.waitForFunction(() => document.querySelector('.morning-card') !== null && window.__island !== undefined, undefined, { timeout: 300_000, polling: 200 })
  const card = await page.locator('.morning-card').innerText()
  const morning = await island()
  check(morning.morning !== null && morning.cut !== null && card.includes(MORNING_CARD.title) && card.includes(MORNING_CARD.ended(morning.cut.by)) && card.includes(MORNING_CARD.fallen(morning.morning.fallen)),
    `the morning opens on its card, the morning after, what ended the day (R185) and who fell: ${JSON.stringify(card.replace(/\s+/g, ' '))} (the night placed ${block.placed.length} of the island's animals)`)
  await step(page, 0.5)
  await shot(page, 'i-morning-card')
  await page.getByRole('button', { name: MORNING_CARD.go }).click()
  check(await page.evaluate(() => document.querySelector('.morning-card') === null), "the card's button opens the island on its morning")
  await step(page, 0.5)
  await shot(page, 'i-morning')
  const back = await continueTo(() => window.__island !== undefined)
  check(back.includes(MOVE_WORDS.whereMorning(morning.month)) && (await page.evaluate(() => window.__dino === undefined && window.__island!.state().morning !== null)),
    `a reload on the morning offers the morning and opens the island on it: ${JSON.stringify(back)}`)
  await sixRoundsSave(page)
}

/**
 * Round twenty-four (step 3; 07 step 10's last sentence): a save the six rounds made in round 5 (their own key) opens
 * in the island day at the lease, with the zoo it holds; the test page leaves the six rounds' save where it was.
 */
async function sixRoundsSave(page: Page): Promise<void> {
  const five = playFollower(SEED, (f) => f.park.round === 4 && f.beat.kind === 'build' && f.steps.at(-1)?.kind === 'act')
  const lease = islandAtTheLease({ seed: SEED, steps: five.steps })
  if (!lease.ok) return check(false, `the follower's round 5 save opens at the lease (${lease.why})`)
  const text = encodeFbRun({ seed: SEED, steps: five.steps }, Date.now())
  await page.evaluate((t) => { window.localStorage.clear(); window.localStorage.setItem('dinopark.builder', t) }, text)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('.card.first') !== null, undefined, { timeout: 120_000, polling: 200 })
  const offered = (await page.locator('.card.first').innerText()).replace(/\s+/g, ' ')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForFunction(() => window.__island !== undefined, undefined, { timeout: 300_000, polling: 200 })
  const at = await page.evaluate(() => { const i = window.__island!.state(); return { month: i.month, crates: i.crates.map((c) => c.name), cashM: i.cashM } })
  const kept = await page.evaluate(() => window.localStorage.getItem('dinopark.builder'))
  await step(page, 0.5)
  const said = await page.evaluate(() => window.__island!.line())
  const same = at.month === 0 && JSON.stringify(at.crates) === JSON.stringify(lease.island.crates.map((c) => c.name)) && Math.abs(at.cashM - lease.island.cashM) < 1e-6
  check(offered.includes(MOVE_WORDS.whereIsland(0)) && same && kept === text && said === ISLAND_LINES.landing,
    `a six rounds' save in round 5 opens on the island at the lease with its zoo (${at.crates.length} crates, $${at.cashM.toFixed(1)}M; offered ${JSON.stringify(offered)}; the landing says ${JSON.stringify(said?.slice(0, 40))}), and the test page leaves that save`)
  await shot(page, 'i-from-six-rounds')
}

await driveBuild(3600, async (page, url) => {
  if (!FROM_CUT && !ISLAND) await clickWhereDrawn(page, url)
  if (CLICK_ONLY) return
  const fetched: string[] = []
  page.on('request', (r) => fetched.push(r.url()))
  page.on('pageerror', (e) => log(`  page error: ${e.message}`))
  await page.addInitScript(() => {
    // The page's own frames stand still: the hooks move the clock. Part 5 gives the island its frames back.
    ;(window as unknown as { __frames: typeof requestAnimationFrame }).__frames = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = () => 0
  })
  const run = ISLAND ? playFollower(SEED, atTheMove) : runFor(SEED)
  if (FROM_CUT) {
    await page.goto(url(`index.html?headless=1`))
    await page.evaluate((text) => { window.localStorage.clear(); window.localStorage.setItem('dinopark.builder', text) }, encodeFbRun({ seed: SEED, steps: run.steps }, Date.now()))
  } else {
    await page.goto(url(`index.html?seed=${SEED}${ISLAND ? '&day=island' : ''}`))
    await page.evaluate(() => window.localStorage.clear())
    await page.reload()
    await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0, polling: 200 })
    const meta = await page.evaluate(() => `${document.title}\n${document.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''}`)
    check(spoilersIn(meta).length === 0, `the page's title and description give nothing away: ${JSON.stringify(meta)}`)

    log('1. The opening')
    await step(page, 0)
    const letter = await read(page, 'the first letter')
    check(letter.includes(LETTER.founders.from) && letter.includes(LETTER.founders.says) && letter.includes(String(ROUNDS[0]!.guests)), 'a new run opens on the founders\' letter and their number')
    await shot(page, '01-letter')
    await press(page, 'close')
    check((await phase(page)) === 'build', 'its button opens the build')
    const tiles = await page.locator('button[data-action="hold"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-id') ?? ''))
    check(tiles.length > 0 && tiles.every((t) => t.startsWith('pen.')), `the palette shows animals only (${tiles.join(', ')})`)
    const opening = await read(page, 'the first build')
    check(opening.includes(OWNER_LINES.clone), "the advisor says the owner's cloning line")
    await shot(page, '02-build')
    // A part in hand: the ground it fits on is lit, and the owner's line has gone.
    const first = tiles.includes('pen.triceratops.wire') ? 'pen.triceratops.wire' : tiles[0]!
    await page.locator(`button[data-action="hold"][data-id="${first}"]`).click()
    await step(page, 1)
    await page.mouse.move(480, 300)
    await step(page, 0.2)
    const held = await read(page, 'a part in hand')
    check(!held.includes(OWNER_LINES.clone), "the owner's line leaves when a part is taken in hand")
    await shot(page, '03-held')
    await page.keyboard.press('Escape')
    await step(page, 0)

    // A pan key moves the view by the same small amount however slow the frame, and a tap moves it too
    // (stranger G at three frames a second: held, the view was thrown to the sea; tapped, it did not move).
    // The cell nearest the window's middle.
    const probe = await page.evaluate(({ w, h }) => {
      let best = 0, gap = Infinity
      for (let c = 0; c < w * h; c++) {
        const at = window.__fb!.screenAt(c)
        const d = at ? Math.hypot(at.x - innerWidth / 2, at.y - innerHeight / 2) : Infinity
        if (d < gap) { gap = d; best = c }
      }
      return best
    }, { w: W, h: H })
    const where = (): Promise<{ x: number; y: number } | null> => page.evaluate((c) => window.__fb!.screenAt(c), probe)
    const moved = async (how: () => Promise<void>): Promise<number> => {
      const a = await where()
      await how()
      const b = await where()
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : -1
    }
    const slow = await moved(async () => { await page.keyboard.down('KeyD'); await step(page, 3); await page.keyboard.up('KeyD') })
    const quick = await moved(async () => { await page.keyboard.down('KeyA'); await step(page, 1 / 30); await page.keyboard.up('KeyA') })
    const tap = await moved(async () => { await page.keyboard.press('ArrowLeft'); await step(page, 1 / 30) })
    const width = page.viewportSize()?.width ?? 960
    check(slow > 0 && slow < width / 4, `a pan key held through a 3 s frame moves the view ${Math.round(slow)} px, under a quarter of the window`)
    check(quick > 0 && tap > 0, `a held key at 30 frames a second (${Math.round(quick)} px) and a tap of an arrow (${Math.round(tap)} px) move it`)
    await moved(async () => { await page.keyboard.down('KeyA'); await step(page, 3); await page.keyboard.up('KeyA'); await step(page, 0) })

    log('3. The test door stays shut')
    await page.keyboard.press('b')
    await page.keyboard.press('Shift+B')
    await step(page, 0)
    check((await phase(page)) === 'build' && (await page.evaluate(() => window.__dino === undefined)), 'B and Shift+B do nothing in the builder')
    check(await page.evaluate(() => document.getElementById('test-door-note') === null), 'no test door line')

    log(`2. Seed to ${ISLAND ? `${ROUNDS[run.park.round - 1]!.name}'s verdict` : ROUNDS[CUT_AFTER_ROUND]!.name} by clicks`)
    const staked = run.park.plots.length
    if (ISLAND) check(atTheMove(run), `the follower reaches the move on seed ${SEED} (${run.steps.length} steps)`)
    else check(run.beat.kind === 'end', `the follower reaches the cut on seed ${SEED} (${run.steps.length} steps, ${staked} part(s) of the Ice Age staked)`)
    const steps: readonly Step[] = run.steps.slice(1)
    for (const [i, s] of steps.entries()) {
      const round = await page.evaluate(() => window.__fb!.park().round)
      const label = `r${round}`
      if (s.kind === 'act') {
        const a = s.action
        if (a.type === 'pen' || a.type === 'building') {
          log(`  clicked ${await placeByClick(page, a)}`)
          last = { corner: a.corner, side: a.type === 'pen' ? sideOf(a.species) : 2 }
        }
        else if (a.type === 'certify') log(`  clicked ${await certifyByClick(page, a.id)}`)
        else if (a.type === 'stake') {
          if (!saidIceAge) {
            // 04 8.1: the project's sentence is the advisor's until its first part is staked.
            saidIceAge = true
            const says = await page.evaluate(() => document.querySelector('.dp-advisor')?.textContent ?? '')
            check((await read(page, `${label}: the project opens`)).includes(ICE_AGE_LETTER), `${label}: the Ice Age project opens with its sentence (the advisor says ${JSON.stringify(says)})`)
            await shot(page, `${label}-ice-age`)
          }
          log(`  clicked ${await stakeByClick(page, a)}`)
          // The part the animals waited for is the cut at its click: the night has begun, and the rest is its.
          if (await page.evaluate(() => window.__dino !== undefined)) break
        }
        else {
          // A click the screen has no button for yet (a sale, a fence): as the rules take it.
          check(await page.evaluate((x) => window.__fb!.act(x as never), a as never), `${a.type} taken`)
          // The page draws on its own frames: one now, so the palette shows what the money can buy after it.
          await step(page, 0)
        }
        if (a.type === 'pen' && FB_SPECIES[a.species].large && !underwhelmed) {
          // R118 (5): the owner's "Underwhelmed?" a beat after the first large predator arrives.
          underwhelmed = true
          await step(page, FB_VIEW.ownerBeatSeconds + 0.2)
          const said = await page.evaluate(() => document.querySelector('.dp-advisor')?.textContent ?? '')
          check((await read(page, `${label}: the first large predator`)).includes(OWNER_LINES.underwhelmed), `${label}: a beat after the ${a.species} arrives the advisor says the owner's "Underwhelmed?" (it says ${JSON.stringify(said)})`)
          await shot(page, `${label}-underwhelmed`)
        }
        if (round === 0 && a.type === 'pen' && !renamed) {
          // R111: one click on a gate sign's name, and the keys type over it.
          renamed = true
          const pen = await page.evaluate(() => window.__fb!.park().pens.at(-1)!.id)
          const sign = page.locator(`button[data-action="name"][data-pen="${pen}"]:visible`)
          check((await sign.count()) === 1, 'the new pen\'s sign has its name to click')
          await sign.click()
          await step(page, 0)
          await page.keyboard.type('Rex')
          await page.keyboard.press('Enter')
          await step(page, 0)
          const named = await page.evaluate((id) => window.__fb!.park().pens.find((p) => p.id === id)?.name, pen)
          check(named?.toUpperCase() === 'REX', `one click on the sign's name and typing renamed the pen (${named})`)
          // R150: the card opened and the name given are told to the core (its attention count), and drawn nowhere.
          const seen = await page.evaluate((id) => window.__fb!.park().attention[id], pen)
          check((seen?.looked ?? 0) >= 1 && (seen?.named ?? 0) >= 1, `the card opened and the name given count in the pen's attention (${JSON.stringify(seen)})`)
          await press(page, 'x')
        }
        if (steps[i + 1]?.kind !== 'act') {
          await read(page, `${label}: built`)
          await shot(page, `${label}-built`)
          if (last) await near(page, `${label}-built`, last.corner, last.side)
        }
      } else if (s.kind === 'day') {
        await runDay(page, label, s.answers)
        // The page's money is the run's after every day: a drift shows here, not three clicks on as a dead tile.
        const want = flowReplay({ seed: SEED, steps: run.steps.slice(0, i + 2) }).park.cashM
        const got = await page.evaluate(() => window.__fb!.park().cashM)
        check(Math.abs(got - want) < 1e-6, `${label}: after the day the page's money is the run's (${got.toFixed(2)} and ${want.toFixed(2)})`)
      }
      else {
        const p = await phase(page)
        // A verdict is the round just decided; the park has already moved to the next, unless it is a bridge.
        // A bridge and a near miss (A DAY LATE) keep the round: the park has not moved on.
        const late = p === 'verdict' && (await page.locator('.fb-letter .stamp.late').count()) > 0
        // Stranger R: the IPO's number met before its bell is stamped that day (fbFlow's Verdict.early); its round goes on.
        const early = p === 'verdict' && !late && round === CUT_AFTER_ROUND && (await page.locator('.fb-letter strong').first().innerText()) === LETTER[ROUNDS[round]!.partyId].from && (await page.evaluate(() => window.__fb!.park().day < window.__fb!.park().deadline))
        const bridge = (p === 'verdict' && (await page.locator('.fb-letter .stamp.bridge').count()) > 0) || late || early
        const of = p === 'verdict' && !bridge ? `r${round - 1}` : label
        const text = await read(page, `${of}: the ${p}`)
        if (p === 'verdict') {
          // Stranger G (frames 024, 025): the next party's strip was up before this party's verdict.
          const party = ROUNDS[bridge ? round : round - 1]!.partyId
          const next = ROUNDS[round]!.partyId
          check(text.includes(LETTER[party].from) && (bridge || !text.includes(LETTER[next].from)), `${of}: the verdict is ${LETTER[party].from}'s, and nothing of the next party shows yet`)
          if (late) check(text.includes(STAMP.late) && text.includes(`Tomorrow ${nearMissNeeds(ROUNDS[round]!.guests)}`), `${of}: a near miss is a card (${STAMP.late}) that says what meets it tomorrow`)
          else if (early) check(text.includes(STAMP.met), `${of}: the underwriters' number met before the bell is stamped ${STAMP.met} that day, as the earlier parties' are`)
          else if (bridge) check(text.includes(STAMP.bridge), `${of}: a bridge is a card with its days (${STAMP.bridge})`)
          // The new date is on the card, in the stamp (not under it).
          const due = `${BY_DAY} ${await page.evaluate(() => window.__fb!.park().deadline)}`
          if (bridge && !early) check(text.includes(due), `${of}: the card's stamp gives the new date (${due})`)
          // Stranger I (126, 298): A DAY LATE covered the ask's number.
          const clear = await page.evaluate(() => {
            const a = document.querySelector('.fb-letter .stamp')?.getBoundingClientRect(), b = document.querySelector('.fb-letter .guests')?.getBoundingClientRect()
            if (!a || !b) return null
            const range = document.createRange()
            range.selectNodeContents(document.querySelector('.fb-letter .guests')!)
            const t = range.getBoundingClientRect()
            return a.left >= t.right - 1 || a.bottom <= t.top + 1 || a.top >= t.bottom - 1
          })
          check(clear === true, `${of}: the stamp stands clear of the guests line`)
        }
        // Round twelve's frames: the day's line stood over the next party's letter, as if it were theirs.
        if (p === 'letter') check(!/Day \d+:/.test(text), `${of}: the letter opens without the last day's line`)
        // Round twenty-three: the note is left off where the park cannot do what it asks (letterNote: no tower can be made).
        const note = p === 'letter' ? letterNote(await page.evaluate(() => window.__fb!.park()), ROUNDS[round]!.partyId) : null
        if (p === 'letter' && LETTER_NOTE[ROUNDS[round]!.partyId] && note === null) check((await page.locator('.fb-letter .note').count()) === 0, `${of}: the letter asks no tower of a park that cannot make one`)
        if (p === 'letter' && note !== null) {
          // Round twenty: the investors' tower note is printed on the letter, inside its sheet and clear of its number
          // (it was a slip under the card, beside its button, and read as a sticker).
          const inside = await page.evaluate(() => {
            const sheet = document.querySelector('.fb-letter')?.getBoundingClientRect(), n = document.querySelector('.fb-letter .note')?.getBoundingClientRect()
            const g = document.querySelector('.fb-letter .guests')?.getBoundingClientRect()
            return sheet && n && g ? n.left >= sheet.left && n.right <= sheet.right && n.bottom <= sheet.bottom && n.top >= g.bottom - 1 : null
          })
          check(inside === true, `${of}: the letter's note is printed on the sheet, under its number`)
          check(text.includes(note), `${of}: the letter carries its note`)
        }
        await shot(page, `${of}-${late ? 'late' : early ? 'early-met' : p}`)
        if (p === 'verdict') {
          // The day's line goes after its seconds, by the same clock the page's frames run (round twelve: the
          // hooks' step drew the screen at no time at all, and the page's own frames at the time since it loaded).
          await step(page, FB_VIEW.dayEndSeconds)
          check(!/Day \d+:/.test(await read(page, `${of}: the verdict, a while on`)), `${of}: the day's line goes after ${FB_VIEW.dayEndSeconds} s`)
        }
        await press(page, p === 'verdict' ? 'verdict' : 'close')
        if (p === 'letter') {
          // Every palette tile takes its own click (core round ten: Rook's name button lay over the tyrannosaur's tile).
          await step(page, 0)
          const taken = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fb-pal button')].filter((b) => b.offsetParent !== null).map((b) => {
            const r = b.getBoundingClientRect()
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
            return hit && b.contains(hit) ? '' : `${b.dataset.id ?? b.textContent} under ${hit?.className ?? 'nothing'} ${hit?.getAttribute('aria-label') ?? ''}`.trim()
          }).filter(Boolean))
          check(taken.length === 0, `${label}: every palette tile takes its own click${taken.length ? ` (${taken.join('; ')})` : ''}`)
        }
        if (p === 'letter' && round === SECTIONS.s7.round) {
          // The licence: the Ministry's letter carries the Act's sections, s.7 in the owner's words (dated in regulation.ts).
          check(text.includes(REGULATION.sentence), "r3: the Ministry's letter carries s.7 as the owner's sentence, word for word")
          await step(page, 0.2)
          const licensed = await page.locator('button[data-action="hold"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-id') ?? ''))
          check(['building.control', 'building.station', 'building.shelter'].every((id) => licensed.includes(id)), `r3: the palette offers the Act's buildings (${licensed.filter((t) => t.startsWith('building.')).join(', ')})`)
          await shot(page, 'r3-build')
          // A station in hand shows what the stations would cover (s.7's 500 m, along the walks).
          await page.locator('button[data-action="hold"][data-id="building.station"]').click()
          await step(page, FB_VIEW.glideSeconds + 0.2)
          await read(page, 'r3: a station in hand')
          await shot(page, 'r3-station-held')
          await page.keyboard.press('Escape')
          await step(page, 0)
        }
        if (p === 'letter' && round === FB_SPECIES.tyrannosaurus.round) {
          // The headline: the tyrannosaur on sale behind the electric fence s.9 asks for (04 6). Its own round, not
          // the towers' (STAR_ROUND.scenes moved to Series B with R148, and this check with it).
          await step(page, 0.2)
          const tiles = await page.locator('button[data-action="hold"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-id') ?? ''))
          check(tiles.includes('pen.tyrannosaurus.electric'), `r4: the palette offers the tyrannosaur behind the electric fence (${tiles.filter((t) => t.includes('tyrannosaurus')).join(', ')})`)
          await shot(page, 'r4-build')
        }
        if (p === 'letter' && round === 2) {
          // Series B: the owner's line on the first hunters (R118 (5)), and the hand's red line from what it
          // holds to the view it would spoil (04 3.8), found by moving a keeper yard along the pens' fronts.
          // The eye is named first when its lack stands (the words lane's item 3), the owner's line a beat after.
          await step(page, 0.2)
          const opens = await read(page, 'r2: the build opens')
          const eyeFirst = !opens.includes(OWNER_LINES.expect)
          if (eyeFirst) check(opens.includes(LACK_FIRST.eye('\u0000').split('\u0000')[1]!), `r2: the build opens on the eye's first line or the owner's (${opens.slice(0, 120)})`)
          if (eyeFirst) await step(page, FB_VIEW.introBeatSeconds)
          check((await read(page, 'r2: the owner after the eye')).includes(OWNER_LINES.expect), "r2: the advisor says the owner's line on the first hunters")
          await shot(page, 'r2-hunters')
          // A small hunter's pen held where works stand within two cells of its spot: the spots the core's hand
          // gives a red line, found in Node on the same park (playFollower to this build), tried until one is in view.
          await page.locator('button[data-action="hold"][data-id="pen.dilophosaurus.wire"]').click()
          await step(page, FB_VIEW.glideSeconds + 0.2)
          const atB = playFollower(SEED, (f) => f.park.round === 2 && f.beat.kind === 'build').park
          const spots = TURNS.flatMap((t) => Array.from({ length: W * H }, (_, c) => ({ c, t })))
            .filter(({ c, t }) => { const h = hand(atB, { type: 'pen', species: 'dilophosaurus', fence: 'wire' }, c, t); return h.ok && h.spoiledBy.length > 0 })
          let red = false
          let tried = 0
          for (const { c, t } of spots) {
            const middle = cellOf(xOf(c) + 1, yOf(c) + 1)
            const at = await page.evaluate((x) => window.__fb!.screenAt(x), middle)
            if (!at || at.x < 220 || at.y < 70) continue
            tried++
            for (let i = 0; i < 4 && (await page.evaluate(() => window.__fb!.hand().turn)) !== t; i++) {
              await page.keyboard.press('r')
              await step(page, 0)
            }
            await page.mouse.move(at.x, at.y)
            await ghostShown(page)
            if ((await page.evaluate(() => window.__fb!.hand().spoils)) > 0) { red = true; break }
            if (tried >= 12) break
          }
          check(red, `r2: a pen held where works stand by its spot draws the red line to them (${spots.length} such spots, ${tried} tried in view)`)
          await shot(page, 'r2-red-line')
          await page.keyboard.press('Escape')
          await step(page, 0)
        }
        if (p === 'letter' && round === CUT_AFTER_ROUND) {
          // Stranger R (f146): a ghost whose path no station reaches says the park's net change and a shut, not
          // "-994" (the park's whole count). Spots found in Node on the same park, tried until one is in view.
          await step(page, 0.2)
          const atR = playFollower(SEED, (f) => f.park.round === round && f.beat.kind === 'build').park
          const shutting = TURNS.flatMap((t) => Array.from({ length: W * H }, (_, c) => ({ c, t }))).flatMap(({ c, t }) => {
            const pr = preview(atR, { type: 'pen', species: 'gallimimus', fence: 'wire', corner: c, turn: t })
            return pr.ok && shownGain(atR, pr).shuts ? [{ c, t, want: shownGain(atR, pr) }] : []
          })
          if (shutting.length > 0) {
            await page.locator('button[data-action="hold"][data-id="pen.gallimimus.wire"]').click()
            await step(page, FB_VIEW.glideSeconds + 0.2)
            let seen: { guests: number; shuts: string | null } | null = null
            let want: { guests: number; shuts: string | null } | null = null
            // Only the spots on screen clear of the panels are tried (the seed with no number had none in the first 40).
            const box = (at: { x: number; y: number } | null): boolean => at !== null && at.x >= 260 && at.y >= 80 && at.x <= (page.viewportSize()?.width ?? 960) - 260 && at.y <= (page.viewportSize()?.height ?? 700) - 90
            const middles = shutting.map((s) => cellOf(xOf(s.c) + 1, yOf(s.c) + 1))
            let ats = await page.evaluate((cells) => cells.map((x) => window.__fb!.screenAt(x)), middles)
            // Round twenty-one: none in view (the default seed's 63 spots), the view is panned by its keys to the nearest.
            if (!ats.some(box)) {
              const w = page.viewportSize()?.width ?? 960, h = page.viewportSize()?.height ?? 700
              const gap = (at: { x: number; y: number } | null): number => (at ? Math.hypot(at.x - w / 2, at.y - h / 2) : Infinity)
              const target = middles[ats.reduce((best, at, i) => (gap(at) < gap(ats[best] ?? null) ? i : best), 0)]!
              log(`  r${round}: none of the ${shutting.length} spots that would shut the park is in view; panning to the nearest`)
              await panTo(page, target, box)
              ats = await page.evaluate((cells) => cells.map((x) => window.__fb!.screenAt(x)), middles)
            }
            const inView = shutting.map((s, i) => ({ ...s, at: ats[i] })).filter((s) => box(s.at ?? null))
            for (const s of inView.slice(0, 40)) {
              const at = s.at!
              for (let i = 0; i < 4 && (await page.evaluate(() => window.__fb!.hand().turn)) !== s.t; i++) { await page.keyboard.press('r'); await step(page, 0) }
              await page.mouse.move(at.x, at.y)
              const h = await ghostShown(page)
              if (h.corner !== s.c) continue
              seen = h.gain
              want = s.want
              break
            }
            if (inView.length === 0) log(`  r${round}: none of the ${shutting.length} spots that would shut the park is in view; the shut ghost is not checked`)
            else check(seen !== null && seen.shuts === want!.shuts && seen.guests === want!.guests, `r${round}: a ghost that would shut the park shows the net change and the shut (${JSON.stringify(seen)}, want ${JSON.stringify(want)}, ${inView.length} of ${shutting.length} in view)`)
            if (seen) await shot(page, `r${round}-shut-ghost`)
            await page.keyboard.press('Escape')
            await step(page, 0)
          } else log(`  r${round}: no pen on seed ${SEED} would shut the park; the shut ghost is not checked`)
        }
        if (p === 'letter' && round === 1) {
          // The lab's lanes to the pens already standing are drawn being laid (stranger G: "a track I did not build").
          await step(page, 0.5)
          check((await read(page, 'r1: the lanes laid')).includes(LANES_LAID([]).slice(0, 28)), 'r1: the advisor names the lanes as they are laid')
          await shot(page, 'r1-lanes')
          await step(page, 3)
        }
      }
    }
    if (ISLAND) return await islandDay(page, run)
    if (CUT_AFTER_ROUND >= FB_SPECIES.tyrannosaurus.round) check(underwhelmed, `the headline's tyrannosaur was placed by clicks on seed ${SEED} and the owner's line followed it`)
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
    check(await page.evaluate(() => window.__dino!.state().game.act === 'breach'), staked > 0 ? `the Ice Age's part staked by the last click is the cut to the night (${run.park.attack?.by})` : `${ROUNDS[CUT_AFTER_ROUND]!.name}'s verdict, put away, is the cut to the night`)
    await page.evaluate(() => window.__dino!.step(0.2))
    writeFileSync(join(out, 'r1-cut.png'), await page.screenshot())
    frames.push({ file: 'r1-cut.png', words: 0, text: '' })
    log(`  saved ${join(out, 'r1-cut.png')}`)

    // The sounds page's entry is named 'soundpage' in vite.config.ts: the game's own cue table is a chunk called sounds, which the builder fetches now that it makes sound.
    check(!fetched.some((u) => /testDoor|test-door|soundpage|sounds\.html/.test(u)), `the door's code and the sounds page were never fetched (${fetched.length} requests)`)
  }

  log('4. Past the cut by the test door: the morning after, to the bell')
  pastTheCut = true
  // The morning the page should open on: the run the page saved at its cut (with its pen renamed by a click,
  // when parts 1 to 3 played), its night as the door's N ends it, in Node.
  const savedText = await page.evaluate(() => window.localStorage.getItem('dinopark.builder'))
  const saved = savedText === null ? null : decodeFbRun(savedText)
  if (!saved?.ok) throw new Error('the page kept no builder run at its cut')
  const atCut = flowReplay(saved.run)
  // A rename also marks the pen as named by the player (core, round five): that mark is part of the name.
  // R150: so does the attention a card opened or a name given counts (the page's clicks open cards the Node run does not).
  const unnamed = (p: FbPark): FbPark => ({ ...p, attention: {}, pens: p.pens.map(({ named: _named, ...pen }) => ({ ...pen, name: '' })) })
  const typed = (_k: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)
  check(atCut.beat.kind === 'end' && JSON.stringify(unnamed(atCut.park), typed) === JSON.stringify(unnamed(run.park), typed), 'the run the page kept at its cut is the run played in Node, names and attention aside')
  const night = nightOf(atCut.park, SEED as Seed).act
  const ended = endNight(night, atCut.park)
  const morning = flowMorning(atCut, nightReportOf(atCut.park, night.level, ended.card))
  if (!morning) throw new Error('no morning after the cut in Node')
  // The page keeps the builder's run at the cut; the door's address opens it with N armed in the night.
  await page.goto(url(`index.html?attack=key&seed=${SEED}`))
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
  check(await page.evaluate(() => window.__dino!.state().game.act === 'breach'), 'Continue on the run saved at the cut opens its night again, from the cut')
  await page.evaluate(() => window.__dino!.step(0.2))
  await page.keyboard.press('KeyN')
  await page.evaluate(() => window.__dino!.step(0.2))
  check(await page.evaluate(() => window.__dino!.state().game.act === 'ending'), 'N behind the door ends the night: the ending card')
  const button = page.locator('.card[data-card="ending"] button.primary')
  check((await button.innerText()) === TO_THE_MORNING, `the ending card's one button reads "${TO_THE_MORNING}"`)
  // Round fifteen: nothing is sold before the bell; the card says how the night ended and names its dead.
  const endingText = await page.locator('.card[data-card="ending"]').innerText()
  check(!/\$|%|sold|save|survived/i.test(endingText) && endingText.split('\n').filter((l) => l.trim()).length <= 4 + ended.card.fates.filter((f) => f.fate === 'died' || f.fate === 'culled').length, `the card before the morning is short and sells nothing: ${JSON.stringify(endingText.split('\n').filter((l) => l.trim()))}`)
  await shot(page, 'r5-ending')
  const helpUnder = await page.evaluate(() => document.querySelector<HTMLElement>('.help')?.textContent ?? '')
  check(helpUnder === READ_THEN_MORNING, `the line under it names the same button: ${JSON.stringify(helpUnder)}`)
  await button.click()
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0, polling: 200 })
  check((await phase(page)) === 'build' && (await page.evaluate(() => window.__dino === undefined)), 'its button opens the builder, the night taken off the page')
  const plain = (o: unknown): unknown => JSON.parse(JSON.stringify(o, (_k, v: unknown) => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)))
  const morningPark = async (): Promise<unknown> => page.evaluate(() => JSON.parse(JSON.stringify(window.__fb!.park(), (_k, v: unknown) => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v))))
  check(JSON.stringify(await morningPark()) === JSON.stringify(plain(morning.park)), `the morning is the same park the night left, as Node makes it: day ${morning.park.day + 1}, ${morning.park.broken.length} pens broken, ${morning.park.fallen.map((f) => f.name).join(', ')} lost, the bell on day ${morning.park.deadline}`)
  await step(page, 0.5)
  const dawn = await page.evaluate(() => document.body.innerText)
  check(dawn.includes(MORNING_LINE), "the advisor's one line on the first morning frame")
  check(dawn.includes(LETTER.underwriters.from) && dawn.includes(String(ROUNDS[CUT_AFTER_ROUND]!.guests)), "the strip still carries the underwriters' ask")
  const signs = await page.evaluate(() => window.__fb!.park().pens.filter((p) => window.__fb!.park().broken.includes(p.id)).length)
  check(signs > 0, `${signs} pen(s) broken: their signs hang the broken board (fbScene.test.ts)`)
  const station = morning.park.buildings.find((b) => b.kind === 'station' && morning.park.fallen.some((f) => f.building === b.id))
  check(station !== undefined, `a name at a station: ${morning.park.fallen.filter((f) => f.building === station?.id).map((f) => f.name).join(', ')}`)
  await shot(page, 'r5-morning')
  if (station) await near(page, 'r5-morning-station', station.corner, 2)
  const brokenPen = morning.park.pens.find((p) => morning.park.broken.includes(p.id))
  if (brokenPen) await near(page, 'r5-morning-broken', brokenPen.corner, sideOf(brokenPen.species))
  // A reload on the morning opens the morning (the night's report is in the builder's saved run).
  await page.reload()
  await page.waitForSelector('.card.first', { timeout: 0 })
  const offer = await page.evaluate(() => document.querySelector<HTMLElement>('.card.first')?.innerText ?? '')
  check(/The morning after\./.test(offer), `a reload offers the morning: ${JSON.stringify(offer.split('\n').slice(1, 2).join(''))}`)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0, polling: 200 })
  check(JSON.stringify(await morningPark()) === JSON.stringify(plain(morning.park)), 'and Continue opens it as it was')
  await step(page, 0)
  // One pen mended by clicks: the advisor's click (a keeper yard for a broken pen none reaches, R128 (3)), then the day.
  const click = advice(morning.park).click
  const before = morning.park.broken.length
  if (click && (click.type === 'pen' || click.type === 'building')) log(`  clicked ${await placeByClick(page, click)}`)
  await runDay(page, 'r5-morning')
  const after = await page.evaluate(() => window.__fb!.park().broken.length)
  check(after < before, `the day mended ${before - after} broken pen(s) (${before} to ${after})`)
  // To the bell: a near miss (A DAY LATE) or a bridge is a card, and the days go on after it.
  for (let d = 0; d < 20; d++) {
    const p = await phase(page)
    if (p === 'verdict') {
      if ((await page.locator('.fb-letter .stamp.late, .fb-letter .stamp.bridge').count()) === 0) break
      log(`  the IPO's ${(await page.locator('.fb-letter .stamp').innerText()).split('\n')[0]} card, put away`)
      await press(page, 'verdict')
    } else if (p === 'build') await runDay(page, `r5-day${d}`)
    else await step(page, 0.5)
  }
  check((await phase(page)) === 'verdict', `the bell rings: the IPO's verdict on day ${await page.evaluate(() => window.__fb!.park().day)}`)
  await shot(page, 'r5-bell')
  await press(page, 'verdict')
  const lastCard = await page.evaluate(() => document.body.innerText)
  check((await phase(page)) === 'last' && lastCard.includes(LAST_CARD.title), `then one last card: ${JSON.stringify(LAST_CARD.title)}`)
  await shot(page, 'r5-last')
  await press(page, 'close')
  const open = await page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>('.fb-strip')
    return { shown: strip !== null && !strip.hidden, text: strip?.innerText ?? '', run: document.querySelector('button[data-action="run"]') !== null, tiles: document.querySelectorAll('button[data-action="hold"]:not([disabled])').length }
  })
  // R138 (1) and (2): behind it the park stays open with its days: the strip carries the Ice Age (or, landed, the park's
  // best day), not a party's ask, and the day button stays (stranger L: "no day button, no income, no guest count and no goal").
  const stripOpen = open.shown && (open.text.includes(OPEN_STRIP.title) || open.text.includes(OPEN_STRIP.landedTitle)) && !open.text.includes(LETTER.underwriters.from)
  check((await phase(page)) === 'build' && stripOpen && open.run, `behind it the park stays open: the Ice Age's strip, a day to run, ${open.tiles} part(s) in the palette`)
  await shot(page, 'r5-open')
  const dayBefore = await page.evaluate(() => window.__fb!.park().day)
  await runDay(page, 'r5-open-day')
  const openDay = await page.evaluate(() => ({ day: window.__fb!.park().day, over: window.__fb!.park().over }))
  check(openDay.day === dayBefore + 1 && openDay.over && ['build', 'landed'].includes(await phase(page)), `an open day runs: day ${openDay.day}, no verdict after it`)
  await shot(page, 'r5-open-day')
  writeFileSync(join(out, 'frames.json'), JSON.stringify(frames, null, 1))
  log('all checks passed')
})
