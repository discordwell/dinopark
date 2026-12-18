// Usage: node tools/first-half-check.ts [outDir]
// R31 to R34 and R37 on the built page, one browser, with real clicks where a person clicks:
//   1. A new run opens on the park with the visitor center and the lab standing and one instruction.
//   2. The seed round: the demo's animal and pen, then its viewing point, by palette and map clicks;
//      Present the demo; the demo day card. No first-person screen.
//   3. Series A by the proof player's commands, but its seat by clicks (R39): a second command
//      center beside the headline's pen by its tile, then a click on it to move in; the advisor
//      answers with a line at once and the glow moves. R37: a click on a station opens its card, the
//      face and name of the member who works there; a pen names its animal and number on hover, and a
//      click opens its card; the top bar's button has not moved since the round began.
//   4. The console: days run by their buttons, and nothing on the way names a member but a small
//      breakout's lines (R37).
//   6. The test door stays shut on the plain address (round ten): B and Shift+B in the builder and
//      at the console do nothing, the door's code is never fetched, and no page text names it.
// Every visible text on the way, and the page's title and description, are held against the
// spoiler list (src/core/view/spoilers.ts) and the roster: a member's name only on their station's card
// and in a small breakout's line (the elements marked data-named, with that one name). Saves screenshots to outDir (default shots/first-half).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import type { BuilderCommand } from '../src/contract/builder.ts'
import type { GameState } from '../src/contract/game.ts'
import { ROSTER, STATION_STAFF } from '../src/core/data/risk.ts'
import { cellX, cellY } from '../src/core/ids.ts'
import { seatSteps } from '../src/core/scripted/builderBot.ts'
import { spoilersIn } from '../src/core/view/spoilers.ts'
import { penNumber } from '../src/core/view/builderView.ts'
import { SPECIES } from '../src/core/data/species.ts'
import { driveBuild, root } from './drive.ts'
import { aim, button, pickTool, state, step, view } from './proof/input.ts'
import { idsOf, seedSteps } from './proof/plan.ts'
import { proofPlayer } from './proof/player.ts'

const out = process.argv[2] ?? join(root, 'shots', 'first-half')
mkdirSync(out, { recursive: true })
const log = (line: string): void => console.log(line)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  log(`  ok: ${what}`)
}
const NAMED = new RegExp(`\\b(${ROSTER.join('|')})\\b`, 'g')

/** What a person can read on the page now: the panels, the advisor, the cards, the signs. */
const visibleText = (page: Page): Promise<string> => page.evaluate(() => document.body.innerText)
const seen = new Set<string>()
async function read(page: Page, where: string): Promise<string> {
  const text = await visibleText(page)
  // R37: the lines a name may show in, each with the one name it may carry.
  const named = new Map(
    await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-named]')].flatMap((el) => el.innerText.split('\n').map((l) => [l.trim(), el.dataset.named ?? ''] as [string, string])),
    ),
  )
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (seen.has(line)) continue
    seen.add(line)
    const leaks = spoilersIn(line)
    const names = line.match(NAMED) ?? []
    const stray = names.filter((n) => n !== named.get(line))
    if (leaks.length > 0 || stray.length > 0) throw new Error(`FAILED: ${where}: ${JSON.stringify(line)} gives away ${leaks.join(', ') || stray.join(', ')}`)
  }
  return text
}
const advice = async (page: Page): Promise<string> => {
  const v = await view(page)
  return v.screen === 'builder' || v.screen === 'console' ? v.view.advice.text : ''
}
/** Draws `n` frames: on ?headless=1 a step draws one. */
const frames = async (page: Page, n: number): Promise<void> => {
  for (let i = 0; i < n; i++) await step(page, 0)
}
const shot = async (page: Page, name: string): Promise<void> => {
  await frames(page, 2)
  writeFileSync(join(out, `${name}.png`), await page.screenshot())
  log(`  saved ${join(out, `${name}.png`)}`)
}

/** Places a pen, a view or a building, or moves into a command center, as a person does: its palette tile (or none), then a click on its cell. */
async function placeByClick(page: Page, command: BuilderCommand): Promise<void> {
  const before = await state(page)
  const picked = await pickTool(page, command)
  if (!picked || (command.kind !== 'placePen' && command.kind !== 'placeView' && command.kind !== 'placeBuilding' && command.kind !== 'occupy')) throw new Error(`no palette tile for ${command.kind}`)
  const cell = command.kind === 'placeView' ? command.cell : command.corner
  // The look tool shows no ghost on open ground: aim with the station tool, whose ghost is the cell, then put it down.
  if (command.kind === 'occupy') await pickTool(page, { kind: 'placeStation', cell })
  const at = await aim(page, cell)
  if (command.kind === 'occupy') {
    await pickTool(page, command)
    await page.mouse.move(at.x, at.y)
    await step(page, 0)
  }
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x as number, y as number)?.tagName ?? '', [at.x, at.y])
  if (hit !== 'CANVAS') throw new Error(`a panel (${hit}) covers the map at (${cellX(cell)}, ${cellY(cell)})`)
  await page.mouse.click(at.x, at.y)
  await step(page, 0)
  await step(page, 0)
  await page.keyboard.press('Escape')
  if (JSON.stringify(await state(page)) === JSON.stringify(before)) throw new Error(`clicking ${command.kind} at (${cellX(cell)}, ${cellY(cell)}) changed nothing`)
  log(`  clicked ${command.kind} at (${cellX(cell)}, ${cellY(cell)})`)
}

/** R37, by clicks: the look tool over the first station says a click shows who works there; the click opens its card. */
async function stationCard(page: Page): Promise<void> {
  const now = await state(page)
  const station = now.act === 'build' ? now.park.stations[0] : undefined
  if (station === undefined) throw new Error('no station to open')
  await pickTool(page, { kind: 'placeStation', cell: station })
  const at = await aim(page, station)
  await page.keyboard.press('Escape')
  await page.mouse.move(at.x, at.y)
  await step(page, 0)
  await step(page, 0)
  const tip = await page.evaluate(() => document.querySelector<HTMLElement>('.dp-tip')?.innerText ?? '')
  check(/who works here/.test(tip), `the station says a click shows who works there (${JSON.stringify(tip)})`)
  await page.mouse.click(at.x, at.y)
  await step(page, 0)
  await step(page, 0)
  const card = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('.dp-staff')
    return el && el.offsetParent !== null ? { name: el.dataset.named ?? '', text: el.innerText, prints: el.querySelectorAll('svg').length } : null
  })
  const who = ROSTER[STATION_STAFF.firstMember]
  check(card !== null && card.name === who && card.text.includes(who ?? '-') && card.prints >= 2, `a click on the first station opens its card: ${who}, the frame and the face`)
  await read(page, 'the station card')
  await shot(page, 'station-card')
  await page.mouse.click(at.x, at.y)
  await step(page, 0)
  await step(page, 0)
  check((await page.evaluate(() => document.querySelector<HTMLElement>('.dp-staff')?.offsetParent ?? null)) === null, 'a second click closes it')
}

/** The second first-timer: a pen showed no name on hover or click. By hand: the headline's pen names its animal and number on hover, and a click opens its card. */
async function penCard(page: Page): Promise<void> {
  const now = await state(page)
  const pen = now.act === 'build' ? now.park.pens[now.park.pens.length - 1] : undefined
  if (!pen) throw new Error('no pen to open')
  const name = `${SPECIES[pen.species].name} ${String(penNumber(pen.id)).padStart(2, '0')}`
  await pickTool(page, { kind: 'placeStation', cell: pen.corner })
  const at = await aim(page, pen.corner)
  await page.keyboard.press('Escape')
  await page.mouse.move(at.x, at.y)
  await frames(page, 2)
  const tip = await page.evaluate(() => document.querySelector<HTMLElement>('.dp-tip')?.innerText ?? '')
  check(tip.includes(name), `the pen says its animal and number on hover (${JSON.stringify(tip)})`)
  await page.mouse.click(at.x, at.y)
  await frames(page, 2)
  const card = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('.dp-pen')
    return el && el.offsetParent !== null ? { text: el.innerText, prints: el.querySelectorAll('svg').length } : null
  })
  check(card !== null && card.text.includes(name) && card.prints === 1, `a click on the pen opens its card with its picture: ${JSON.stringify(card?.text)}`)
  await shot(page, 'pen-card')
  await page.mouse.click(at.x, at.y)
  await frames(page, 2)
  check((await page.evaluate(() => document.querySelector<HTMLElement>('.dp-pen')?.offsetParent ?? null)) === null, 'a second click closes it')
}

/** Where the top bar's main button stands on the page. */
const advanceAt = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const r = document.querySelector<HTMLElement>('button[data-action="advance"]')?.getBoundingClientRect()
    return r ? `${Math.round(r.x)},${Math.round(r.y)}` : ''
  })

await driveBuild(3000, async (page, url) => {
  // ?headless=1: the clock and the drawing move only by step, so each hover is drawn before it is read.
  await page.goto(url('index.html?headless=1&seed=1'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await step(page, 0)

  log('1. The first screen')
  const head = await page.evaluate(() => `${document.title} ${document.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''}`)
  check(spoilersIn(head).length === 0, `the title and description give nothing away: ${JSON.stringify(head)}`)
  let s: GameState = await state(page)
  check(s.act === 'seed' && s.park.visitorCenter !== null && s.park.lab !== null, 'the run opens on the seed round with the visitor center and the lab placed')
  check((await view(page)).screen === 'builder', 'the screen is the builder')
  const first = await advice(page)
  log(`  the instruction: ${JSON.stringify(first)}`)
  check(first.length > 0, 'one instruction')
  await read(page, 'the first screen')
  await shot(page, 'first-screen')

  log('2. The seed round by clicks')
  for (const make of seedSteps()) {
    s = await state(page)
    if (s.act !== 'seed') throw new Error(`left the seed early: ${s.act}`)
    await placeByClick(page, make(idsOf(s.park)))
    check((await view(page)).screen === 'builder', 'still the builder, never first person')
    log(`  the instruction: ${JSON.stringify(await advice(page))}`)
    await read(page, 'the seed round')
  }
  await shot(page, 'seed-end')
  // At 960 px the top bar runs under the Numbers panel's head, which covers the button's right half
  // (found by this check); a person clicks the half they can see.
  await page.locator('button[data-action="advance"]').click({ position: { x: 12, y: 12 } })
  await step(page, 0)
  s = await state(page)
  check(s.act === 'demoDay', 'Present the demo goes straight to demo day: no walk')
  await read(page, 'the demo day card')
  await shot(page, 'demo-day')
  await page.keyboard.press('Enter')
  await step(page, 0)
  s = await state(page)
  check(s.act === 'build', 'Enter on the card starts Series A')
  await frames(page, 2)
  // The second first-timer: the bar's button moved under the pointer when a number first showed.
  const goAt = await advanceAt(page)
  // Every line the advisor says from here, in order (round five: the seat's line comes once, the first time).
  await page.evaluate(() => {
    const said: string[] = ((window as unknown as { __said: string[] }).__said = [])
    new MutationObserver(() => {
      const line = document.querySelector<HTMLElement>('.dp-advisor')?.innerText ?? ''
      if (line && said[said.length - 1] !== line) said.push(line)
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
  })

  log('3. Series A by commands, its seat by clicks')
  const player = proofPlayer()
  let seated = false
  for (let moves = 0; s.act === 'build'; moves++) {
    if (moves > 400) throw new Error('Series A did not open')
    const move = player.next(s)
    const input = move.act && 'act' in move.act && move.act.act === 'build' && move.act.input.kind === 'command' ? move.act.input.command : null
    if (input?.kind === 'openPark' && !seated && s.act === 'build') {
      await frames(page, 2)
      check((await advanceAt(page)) === goAt, `the bar's button stays where it was as the numbers move (${goAt})`)
      // R39, by clicks: a second command center where no pen is seen, moved into; then back into the
      // first, beside the headline, which the advisor calls risky.
      const first = s.park.bunker
      for (let i = 0; i < 2; i++) {
        const now = await state(page)
        if (now.act !== 'build') break
        const [seat] = seatSteps(now, 'far')
        if (!seat) break
        await placeByClick(page, seat)
      }
      let after = await state(page)
      check(after.act === 'build' && after.park.otherCenters.length === 1 && after.park.otherCenters[0] === first, 'a second command center stands, moved into, and the first is kept')
      if (first === null || after.act !== 'build') throw new Error('no first command center')
      await shot(page, 'seat-far')
      await placeByClick(page, { kind: 'occupy', corner: first })
      after = await state(page)
      const v = await view(page)
      const centers = v.screen === 'builder' ? v.view.commandCenters : []
      check(after.act === 'build' && after.park.bunker === first && centers.length === 2 && centers.filter((c) => c.occupied).length === 1 && centers.find((c) => c.occupied)?.corner === first, 'a click on the first moves back in, and the glow goes with it')
      await frames(page, 2)
      const said = await page.evaluate(() => document.querySelector<HTMLElement>('.dp-advisor')?.innerText ?? document.body.innerText)
      log(`  the advisor: ${JSON.stringify(said)}`)
      const lines = await page.evaluate(() => (window as unknown as { __said: string[] }).__said)
      const risky = lines.filter((l) => /Risky, boss/.test(l)).length
      check(risky === 1, `the advisor answers a near seat with a line once, the first time (${risky} times in ${lines.length} lines)`)
      await read(page, 'the seat')
      await shot(page, 'seat')
      await stationCard(page)
      await penCard(page)
      seated = true
      continue
    }
    if (move.act) {
      const result = await page.evaluate((i) => window.__dino!.act(i), move.act)
      if (result && !result.ok) throw new Error(`refused: ${JSON.stringify(result.refusal)}`)
    }
    if (move.step !== undefined) await page.evaluate((t) => window.__dino!.step(t), move.step)
    s = await state(page)
  }
  check(s.act === 'operations', 'the park opens')

  log('4. The console: the days by their buttons')
  // On ?headless=1 the console draws its panels on the next step.
  await step(page, 0)
  for (let i = 0; s.act === 'operations' && i < 400; i++) {
    if (s.ops.alarms.some((a) => a.state.phase === 'loose')) {
      // R37: the team is named by its station's member, face beside the name.
      const send = await page.evaluate(() => {
        const b = document.querySelector<HTMLElement>('button[data-action="dispatch"]')
        return b ? { name: b.dataset.named ?? '', prints: b.querySelectorAll('svg').length, text: b.innerText } : null
      })
      check(send !== null && ROSTER.includes(send.name) && send.prints === 1 && send.text.includes(send.name), `the siren's first team is named with a face (${JSON.stringify(send?.text)})`)
      await button(page, 'Send ')
      await step(page, 1 / 30)
    } else if (s.ops.phase.phase === 'betweenDays') {
      if (s.ops.day >= 2) {
        // Round ten: the test door's key, unarmed, does nothing at the console.
        await page.keyboard.press('KeyB')
        await page.keyboard.press('Shift+KeyB')
        await step(page, 1 / 30)
        s = await state(page)
        check(s.act === 'operations' && (await view(page)).screen === 'console', 'B and Shift+B do nothing at the console without the test door')
        break
      }
      await button(page, 'Start day')
      await step(page, 1 / 30)
    } else await step(page, 1)
    await read(page, 'the console')
    check((await view(page)).screen === 'console', 'still the console, never first person')
    s = await state(page)
  }
  await shot(page, 'console')
  log(`  ${seen.size} distinct visible lines read, none gives the second half away, a name only on a station's card or a small breakout's line`)

  log('5. The first screen again on a desktop-sized window')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(url('index.html?headless=1&seed=1'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await step(page, 0)
  await read(page, 'the first screen at 1440x900')
  await shot(page, 'first-screen-1440')

  log('6. The test door stays shut on the plain address')
  const fetched: string[] = []
  page.on('request', (r) => fetched.push(r.url()))
  await page.goto(url('index.html'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await frames(page, 2)
  for (const key of ['KeyB', 'Shift+KeyB', 'KeyB']) {
    await page.keyboard.press(key)
    await frames(page, 2)
  }
  s = await state(page)
  check(s.act === 'seed' && (await view(page)).screen === 'builder', `B and Shift+B in the builder of a plain page do nothing (the act is ${s.act})`)
  check(!fetched.some((u) => /testDoor|\/test\/|reference/i.test(u)), `a plain page fetches nothing of the test door (${fetched.filter((u) => /testDoor|test\//.test(u)).join(', ') || 'none'})`)
  const text = await page.evaluate(() => `${document.title} ${document.body.innerText} ${document.body.innerHTML}`)
  check(!/park=|attack=|test door|\/test\//i.test(text), 'no page text or markup names the test door or its addresses')
  await shot(page, 'plain-after-b')
})
