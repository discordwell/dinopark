// Sound twelve, step 5: the move heard in its own page (the test page's `?move=1&seed=<seed>`, the builder's wiring of
// createMoveSound on main), not the sounds page. Opens the page in a browser with its sound on, plays it by its buttons
// as a person would (each card read, the lobbyists paid, months passed until the island is named, then the move, then
// the last card's button to the island), and prints after each click what the page did (the card at the front, the
// month, the lines said) beside the sounds it started (window.__heard, as tools/proof/hand.ts op=heard reads it), so
// each name can be checked against moveSoundsFor's promise (src/game/sound/moveSound.ts).
//
//   node tools/sound/move-heard.ts [seed 1]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { root } from './renderer.ts'

const seed = Number(process.argv[2] ?? 1)
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const address = server.httpServer?.address()
if (!address || typeof address === 'string') throw new Error('the server has no port')
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Heard = { t: number; key: string; pan: number; gain: number }
type Move = { state(): { month: number; said: readonly string[]; paid: unknown; moved: unknown } }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(120_000)
  await page.addInitScript(() => void ((window as unknown as { __heard: unknown[] }).__heard = []))
  page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
  await page.goto(`http://127.0.0.1:${address.port}/?move=1&seed=${seed}`)
  await page.waitForFunction(() => (window as unknown as { __move?: unknown }).__move !== undefined, undefined, { polling: 200 })
  const start = Date.now()
  const at = () => ((Date.now() - start) / 1000).toFixed(1).padStart(5)
  const where = () => page.evaluate(() => {
    const m = (window as unknown as { __move: Move }).__move.state()
    const card = document.querySelector<HTMLElement>('.mv .card p')?.innerText.replace(/\s+/g, ' ').slice(0, 60) ?? null
    return { month: m.month, said: m.said.length, paid: m.paid !== null, moved: m.moved !== null, card }
  })
  const heard = () => page.evaluate(() => (window as unknown as { __heard: Heard[] }).__heard.splice(0).map((h) => h.key))
  const click = async (what: string) => {
    const before = await where()
    await page.locator(`button[data-act="${what}"]`).first().click()
    await page.waitForTimeout(1200)
    const after = await where()
    console.log(`${at()} s  ${what.padEnd(6)} month ${before.month}->${after.month} said ${before.said}->${after.said}${after.paid !== before.paid ? ' PAID' : ''}${after.moved !== before.moved ? ' MOVED' : ''}  card now ${JSON.stringify(after.card)}\n          heard: ${(await heard()).join(', ') || 'nothing'}`)
  }
  await page.waitForTimeout(1500)
  console.log(`${at()} s  opened  card ${JSON.stringify((await where()).card)}\n          heard: ${(await heard()).join(', ') || 'nothing'}`)
  const count = (what: string) => page.locator(`button[data-act="${what}"]`).count()
  const readAll = async () => {
    for (let i = 0; i < 20 && (await count('read')) > 0; i++) await click('read')
  }
  await readAll()
  if ((await count('lobby')) > 0) {
    await click('lobby')
    await readAll()
  }
  for (let i = 0; i < 14 && (await count('move')) === 0 && (await count('month')) > 0; i++) {
    await click('month')
    await readAll()
  }
  if ((await count('move')) > 0) await click('move')
  await readAll()
  if ((await count('island')) > 0) await click('island')
  await page.waitForTimeout(2500)
  console.log(`${at()} s  after the island's button\n          heard: ${(await heard()).join(', ') || 'nothing'}`)
} finally {
  await browser.close()
  await server.close()
}
