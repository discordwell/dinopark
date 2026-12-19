/**
 * Drives the builder on a page (window.__fb, src/game/app/fbGame.ts) through a run made in Node by
 * the same flow (src/core/testing/fbPlay.ts): each click as the rules take it, each letter and
 * verdict put away, each day run with the clock stepped and each siren answered as the run says.
 */
import type { Page } from 'playwright'
import type { Action } from '../src/core/frontback/actions.ts'
import { cellOf, sideOf, xOf, yOf } from '../src/core/frontback/park.ts'
import { partId } from '../src/core/frontback/view.ts'
import type { FbRun, Step } from '../src/core/view/fbFlow.ts'
import { cornerAt } from '../src/core/view/fbView.ts'
import { FB_VIEW } from '../src/core/data/fbLook.ts'
import { ICE_AGE } from '../src/core/data/frontBack.ts'

/** Seconds the page's clock moves per step while a day runs. */
const DAY_STEP = 0.25

export async function feedStep(page: Page, step: Step): Promise<void> {
  if (step.kind === 'act') {
    const ok = await page.evaluate((a) => window.__fb!.act(a), step.action as never)
    if (!ok) throw new Error(`the page refused ${JSON.stringify(step.action)}`)
  } else if (step.kind === 'read') await page.evaluate(() => window.__fb!.read())
  else if (step.kind === 'night') throw new Error('a night is played, or ended by the test door, not fed to the builder')
  else {
    await page.evaluate(
      ({ answers, dt }) => {
        const fb = window.__fb!
        fb.runDay()
        for (let i = 0; i < 10_000 && (fb.phase() === 'day' || fb.phase() === 'closing'); i++) {
          const pen = fb.waiting()
          if (pen !== null) fb.answer(answers.find(([p]) => p === pen)?.[2] ?? 'stun')
          else fb.step(dt)
        }
      },
      { answers: step.answers as [number, number, 'stun' | 'lethal'][], dt: DAY_STEP },
    )
  }
}

/** Feeds every step of `run` past the first `from`. */
export async function feedRun(page: Page, run: FbRun, from = 0): Promise<void> {
  for (const step of run.steps.slice(from)) await feedStep(page, step)
}

const placed = (page: Page): Promise<number> => page.evaluate(() => window.__fb!.park().pens.length + window.__fb!.park().buildings.length)

/** The cell to point at so the hand's square lands on `corner`. */
function middleFor(corner: number, side: number): number {
  const half = side >> 1
  const cell = cellOf(xOf(corner) + half, yOf(corner) + half)
  if (cornerAt(cell, side) !== corner) throw new Error(`no pointer cell puts a ${side}-square at corner ${corner}`)
  return cell
}

/** A placement as a person makes it: its palette tile, R until the hand faces its way, a click on the map. */
export async function placeByClick(page: Page, action: Extract<Action, { type: 'pen' | 'building' }>): Promise<string> {
  const part = action.type === 'pen' ? { type: 'pen' as const, species: action.species, fence: action.fence } : { type: 'building' as const, kind: action.kind }
  const side = action.type === 'pen' ? sideOf(action.species) : 2
  const before = await placed(page)
  await page.locator(`button[data-action="hold"][data-id="${partId(part)}"]`).click()
  // A part in hand whose good spot is off the view glides the view there; a person waits for it, and so does this.
  await page.evaluate((s) => window.__fb!.step(s), FB_VIEW.glideSeconds + 0.2)
  // R turns the hand a quarter at a time, from wherever it was last left.
  for (let i = 0; i < 4 && (await page.evaluate(() => window.__fb!.hand().turn)) !== action.turn; i++) {
    await page.keyboard.press('r')
    await page.evaluate(() => window.__fb!.step(0))
  }
  const cell = middleFor(action.corner, side)
  const at = await inView(page, cell)
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x as number, y as number)?.tagName ?? '', [at.x, at.y])
  if (hit !== 'CANVAS') throw new Error(`a panel (${hit}) covers the map at cell (${xOf(cell)}, ${yOf(cell)})`)
  await page.mouse.move(at.x, at.y)
  const hand = await ghostShown(page)
  if (hand.corner !== action.corner) throw new Error(`the hand is at ${hand.corner}, not ${action.corner}`)
  await page.mouse.click(at.x, at.y)
  await page.evaluate(() => window.__fb!.step(0))
  // A building stays in hand, with no ghost over the one just built while the pointer rests on it (round
  // seventeen: "BUILDING HERE" stood over the station just placed).
  const after = await page.evaluate(() => window.__fb!.hand())
  if (action.type === 'building' && after.corner !== null) throw new Error(`a ghost (${after.refusal ?? 'fits'}) stands over the ${action.kind} just built`)
  // Stranger R: the control room and the shelter leave the hand once built; a pointer moved off shows no ghost.
  if (action.type === 'building' && (action.kind === 'control' || action.kind === 'shelter')) {
    await page.mouse.move(at.x + 90, at.y + 60)
    await page.evaluate(() => window.__fb!.step(0))
    const off = await page.evaluate(() => window.__fb!.hand())
    if (off.corner !== null) throw new Error(`the ${action.kind} stays in hand after it is built (a ghost at ${off.corner})`)
  }
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__fb!.step(0))
  if ((await placed(page)) !== before + 1) throw new Error(`clicking ${action.type} at (${xOf(action.corner)}, ${yOf(action.corner)}) placed nothing (${JSON.stringify(hand)})`)
  return `${action.type === 'pen' ? action.species : action.kind} at (${xOf(action.corner)}, ${yOf(action.corner)}) turned ${action.turn}`
}


/**
 * Frames drawn until the picture on screen shows the ghost where the pointer puts it, as a person waits to
 * see it there before the click (a click builds what the picture shows: fbGame's pick).
 */
export async function ghostShown(page: Page): Promise<ReturnType<NonNullable<Window['__fb']>['hand']>> {
  for (let i = 0; i < 400; i++) {
    await page.evaluate(() => window.__fb!.step(0))
    const hand = await page.evaluate(() => window.__fb!.hand())
    if (hand.corner === null || hand.drawn === hand.corner) return hand
    await page.waitForTimeout(25)
  }
  throw new Error('the ghost never reached the picture on screen')
}

/** Where `cell` is on the page; while it is off the view, the wheel out over the middle, and while it is under a panel, the arrow keys toward it, as a person would look for it. */
async function inView(page: Page, cell: number): Promise<{ x: number; y: number }> {
  let last = 'off the page'
  for (let tries = 0; tries < 40; tries++) {
    const at = await page.evaluate((c) => window.__fb!.screenAt(c), cell)
    const size = page.viewportSize() ?? { width: 960, height: 540 }
    if (at && at.x > 0 && at.y > 0 && at.x < size.width && at.y < size.height) {
      const hit = await page.evaluate(([x, y]) => {
        const el = document.elementFromPoint(x as number, y as number)
        return el ? `${el.tagName}${el.className ? `.${String(el.className).split(' ').join('.')}` : ''}` : ''
      }, [at.x, at.y])
      if (hit === 'CANVAS') return at
      last = `under ${hit} at (${Math.round(at.x)}, ${Math.round(at.y)})`
      // Under a panel: a person pans the view toward it, with the arrow keys, until it comes out.
      const keys = [at.x < size.width / 2 ? 'ArrowLeft' : 'ArrowRight', at.y < size.height / 2 ? 'ArrowUp' : 'ArrowDown']
      for (const key of keys) await page.keyboard.down(key)
      await page.evaluate(() => window.__fb!.step(0.12))
      for (const key of keys) await page.keyboard.up(key)
      await page.evaluate(() => window.__fb!.step(0))
      continue
    } else last = at ? `off the page at (${Math.round(at.x)}, ${Math.round(at.y)})` : 'off the page'
    if (tries < 8) {
      await page.mouse.move(size.width / 2, size.height / 2)
      await page.mouse.wheel(0, 240)
      await page.evaluate(() => window.__fb!.step(0.6))
      continue
    }
    // Still off the view at the widest zoom (a corner of the IPO's parcel on a small window): a person pans
    // toward it, one way after another, until it comes in.
    const ways = [['ArrowRight'], ['ArrowUp'], ['ArrowRight', 'ArrowUp'], ['ArrowLeft'], ['ArrowDown'], ['ArrowLeft', 'ArrowDown']]
    const keys = ways[(tries - 8) % ways.length]!
    for (const key of keys) await page.keyboard.down(key)
    await page.evaluate(() => window.__fb!.step(0.5))
    for (const key of keys) await page.keyboard.up(key)
    await page.evaluate(() => window.__fb!.step(0))
  }
  throw new Error(`cell (${xOf(cell)}, ${yOf(cell)}) stays off the view: ${last}`)
}

/** A part of the Ice Age project staked as a person does it: its tile, then a click where its square goes. */
export async function stakeByClick(page: Page, action: Extract<Action, { type: 'stake' }>): Promise<string> {
  const before = await page.evaluate(() => window.__fb!.park().plots.length)
  // The part's side: the next in the project's order (the tile says no number; nothing counts down).
  const side = ICE_AGE.parts[before]!
  await page.locator('button[data-action="stake"]').click()
  await page.evaluate((s) => window.__fb!.step(s), FB_VIEW.glideSeconds + 0.2)
  const cell = middleFor(action.corner, side)
  const at = await inView(page, cell)
  await page.mouse.move(at.x, at.y)
  const hand = await ghostShown(page)
  if (hand.corner !== action.corner) throw new Error(`the stake's hand is at ${hand.corner}, not ${action.corner}`)
  await page.mouse.click(at.x, at.y)
  // The cut takes the builder off the page (window.__fb with it).
  await page.evaluate(() => window.__fb?.step(0))
  const after = await page.evaluate(() => (window.__fb ? window.__fb.park().plots.length : -1))
  const cut = await page.evaluate(() => window.__fb?.phase() === 'end' || window.__dino !== undefined)
  if (after !== before + 1 && !cut) throw new Error(`clicking the Ice Age's part at (${xOf(action.corner)}, ${yOf(action.corner)}) staked nothing`)
  return `the Ice Age's part at (${xOf(action.corner)}, ${yOf(action.corner)})${cut ? ': the cut' : ''}`
}

/** An armoury certified as a person does it: a click on the station opens its card, and its Armoury button. */
export async function certifyByClick(page: Page, id: number): Promise<string> {
  const station = await page.evaluate((i) => window.__fb!.park().buildings.find((b) => b.id === i) ?? null, id)
  if (!station) throw new Error(`no building ${id} to certify`)
  const at = await inView(page, cellOf(xOf(station.corner) + 1, yOf(station.corner) + 1))
  await page.mouse.click(at.x, at.y)
  await page.evaluate(() => window.__fb!.step(0))
  const button = page.locator(`button[data-action="certify"][data-id="${id}"]`)
  if ((await button.count()) !== 1) throw new Error(`the station's card (building ${id}) has no Armoury button`)
  const label = (await button.innerText()).trim()
  // Two presses, as Move and Sell take (stranger R): the first turns it to Armoury?, the second certifies.
  await button.click()
  await page.evaluate(() => window.__fb!.step(0))
  const once = await page.evaluate((i) => window.__fb!.park().buildings.find((b) => b.id === i)!, id)
  if (once.armoury && !station.armoury) throw new Error(`one press of ${label} on building ${id} certified it; it takes two`)
  await button.click()
  await page.evaluate(() => window.__fb!.step(0))
  const after = await page.evaluate((i) => window.__fb!.park().buildings.find((b) => b.id === i)!, id)
  if (!after.armoury) throw new Error(`clicking ${label} on building ${id} certified nothing`)
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__fb!.step(0))
  return `${label} on the station at (${xOf(station.corner)}, ${yOf(station.corner)}): ${after.weapons} weapons`
}

/** A pen's animal painted the first coat its card offers, by clicks: the pen, then a swatch (R150). Says which. */
export async function paintByClick(page: Page, id: number): Promise<string> {
  const pen = await page.evaluate((i) => window.__fb!.park().pens.find((p) => p.id === i) ?? null, id)
  if (!pen) throw new Error(`no pen ${id} to paint`)
  const side = sideOf(pen.species)
  const at = await inView(page, cellOf(xOf(pen.corner) + (side >> 1), yOf(pen.corner) + (side >> 1)))
  await page.mouse.click(at.x, at.y)
  await page.evaluate(() => window.__fb!.step(0))
  const swatch = page.locator(`button[data-action="paint"][data-id="${id}"]:not([disabled])`).first()
  if ((await swatch.count()) !== 1) throw new Error(`pen ${id}'s card offers no coat`)
  const coat = await swatch.getAttribute('data-coat')
  await swatch.click()
  await page.evaluate(() => window.__fb!.step(0))
  const after = await page.evaluate((i) => window.__fb!.park().pens.find((p) => p.id === i)!.coat ?? null, id)
  if (after !== coat) throw new Error(`clicking the ${coat} swatch painted pen ${id} ${after}`)
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__fb!.step(0))
  return `${pen.name} painted ${coat}`
}
