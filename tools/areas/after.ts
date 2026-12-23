// The big one on the real page from the evening it comes to the morning after: the break on the control screen, the night
// by a scripted player's hands, its ending card, and the island that goes on. On a machine with a build:
//   node tools/areas/after.ts <outDir> 'seed=2&days=12' [firstTimer|skilled]
// The night is worked out here by the rules, tick by tick, and the same inputs are given to the page, which draws only
// what is photographed: the page must stand at the same ending, or the run says so.
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { DinoHooks } from '../../src/contract/hooks.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { createSession } from '../../src/game/app/session.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'

const [out = 'shots', query = 'seed=2&days=12', who = 'skilled'] = process.argv.slice(2) as [string?, string?, ('skilled' | 'firstTimer')?]
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Page = Window & { __areas?: AreasHooks; __dino?: DinoHooks; __blind?: boolean }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  // Frames that nobody looks at are not drawn: the calls that draw do nothing while the page is blind.
  await page.addInitScript(() => {
    const w = window as unknown as Page
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
      const was = WebGL2RenderingContext.prototype[k] as (...a: unknown[]) => void
      ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[k] = function (this: WebGL2RenderingContext, ...a: unknown[]) { if (!w.__blind) was.apply(this, a) }
    }
  })
  page.setDefaultTimeout(900_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 }); console.log(`${out}/${name}.jpg`) }
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&big=1&${query}`)
  await page.waitForFunction(() => '__areas' in window)
  // To the evening, in steps of the page's own clock.
  const came = await page.evaluate(() => {
    const w = window as unknown as Page
    w.__blind = true
    for (let i = 0; i < 4000 && w.__areas && !w.__areas.control(); i++) w.__areas.step(0.1)
    w.__blind = false
    return w.__areas ? { day: w.__areas.isle().day, tick: w.__areas.run().tick, areas: w.__areas.isle().areas.length, cash: w.__areas.isle().cashM } : null
  })
  console.log('the evening', JSON.stringify(came))
  for (let i = 0; i < 40 && await page.evaluate(() => !(window as unknown as Page).__dino); i++) {
    await page.evaluate(() => { const w = window as unknown as Page; for (let k = 0; k < 10 && !w.__dino; k++) w.__areas?.step(0.1) })
    if (i % 3 === 0) await shot(`break-${String(i).padStart(2, '0')}`)
  }
  // The one night is laid in a worker (src/game/app/cutNight.ts): some seconds, the picture failing meanwhile.
  await page.waitForFunction(() => (window as unknown as Page).__dino?.ready === true)
  const door = await page.evaluate(() => (window as unknown as Page).__dino!.state().game) as BreachAct
  const session = createSession(door)
  // Everything held is said each tick, for what is not said stays held; and a map that is up comes down by its key.
  const inputs: { readonly hold: FirstPersonInput; readonly m: boolean }[] = []
  let mind = FRESH_MIND
  while (session.game.act === 'breach' && inputs.length < 60 * 60 * 30) {
    const s = nextBreachStep(session.game as BreachAct, NIGHT_PLAYERS[who], 'escape', who, mind)
    mind = s.mind
    const now = session.game
    const hold = { aim: false, open: false, ...s.input, map: s.input.map === true }
    const m = !hold.map && now.act === 'breach' && (now.breach.map?.raisedSeconds ?? 0) > 0
    inputs.push({ hold, m })
    session.act({ hold })
    if (m) {
      session.input.press('KeyM', false)
      session.input.release('KeyM')
    }
    session.tick()
  }
  console.log(`the night: ${(inputs.length / 1800).toFixed(1)} minutes, then ${session.game.act}`)
  for (let i = 0; i < inputs.length; i += 1800) {
    const act = await page.evaluate((part) => {
      const w = window as unknown as Page
      w.__blind = true
      for (const { hold, m } of part) {
        w.__dino!.act({ hold })
        if (m) for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyM' }))
        w.__dino!.step(1 / 30)
      }
      w.__blind = false
      w.__dino!.step(0)
      return w.__dino!.state().game.act
    }, inputs.slice(i, i + 1800))
    if (i % 5400 === 0) await shot(`night-${String(i / 1800).padStart(2, '0')}`)
    if (act !== 'breach') { console.log(`the page: ${act} by minute ${(i + 1800) / 1800}`); break }
  }
  if (await page.evaluate(() => (window as unknown as Page).__dino!.state().game.act) === 'breach') throw new Error('the page and the rules played two nights')
  for (let i = 0; i < 3; i++) { await page.evaluate(() => { for (let k = 0; k < 40; k++) (window as unknown as Page).__dino?.step(0.1) }); await shot(`ending-${i}`) }
  console.log((await page.evaluate(() => document.body.innerText)).slice(0, 900))
  await page.locator('button', { hasText: /island|morning|zoo|back/i }).first().click({ timeout: 20_000 })
  await page.waitForFunction(() => (window as unknown as Page).__areas !== undefined)
  for (const [n, seconds] of [['morning-0', 0.5], ['morning-1', 4], ['morning-2', 20]] as const) {
    await page.evaluate((s) => { for (let k = 0; k < s * 10; k++) (window as unknown as Page).__areas!.step(0.1) }, seconds)
    await shot(n)
  }
  const isle = await page.evaluate(() => { const i = (window as unknown as Page).__areas!.isle(); return { day: i.day, cash: i.cashM, guests: i.guests, big: i.big, pens: i.areas.map((a) => a.site.pens.length), crates: i.crates.length } })
  console.log('the morning', JSON.stringify(isle))
  console.log((await page.evaluate(() => document.body.innerText)).slice(0, 700))
} finally {
  await browser.close()
  server.kill()
}
