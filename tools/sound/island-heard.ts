// Sound thirteen, step 5: the move and the island's first minutes as a player hears them, arriving the way one does: the
// test page's `?day=island&seed=<seed>` (src/game/app/islandDay.ts) with the zoo's run saved at the move (the follower's,
// core's playFollower to atTheMove, under fbSaving's ZOO_KEY), so the page opens on the saved run's Continue, a click,
// and the move's first card (its brass band) is heard after a click as it is for a player who played the zoo. Then, by
// clicks: every card of the move, the months to the island's name, the move, the island's button; on the island every
// crate opened onto the landing, a zone of land bought (two clicks, R163), one setting switched, and ten minutes run on by
// the island's own clock. After each, what the page did beside the sounds it started
// (window.__heard, as the hand's op=heard reads it).
//
//   node tools/sound/island-heard.ts [seed 1]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { playFollower } from '../../src/core/testing/fbPlay.ts'
import { atTheMove } from '../../src/core/view/fbFlow.ts'
import { encodeFbRun, ZOO_KEY } from '../../src/game/app/fbSaving.ts'
import { ISLAND_MAP } from '../../src/core/data/island.ts'
import { ISLAND_LOOK } from '../../src/core/data/islandLook.ts'
import { root } from './renderer.ts'

const seed = Number(process.argv[2] ?? 1)
const run = playFollower(seed, atTheMove)
const saved = encodeFbRun({ seed, steps: run.steps }, Date.now())
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const address = server.httpServer?.address()
if (!address || typeof address === 'string') throw new Error('the server has no port')
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Heard = { key: string }
type Win = Window & { __heard: Heard[]; __move?: { state(): { month: number; said: readonly string[]; moved: unknown } }; __island?: { state(): { month: number; cashM: number; zones: readonly { land: string }[]; landing: number; letters: { decided: readonly { id: string; month: number; how: string }[] } }; seconds(s: number): void; zoneAt(z: number): { x: number; y: number }; selected(): number | null; zoomed(): number | null; line(): string | null } }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(300_000)
  await page.addInitScript(([key, text]) => {
    ;(window as unknown as Win).__heard = []
    if (!window.sessionStorage.getItem('saved')) {
      window.localStorage.clear()
      window.localStorage.setItem(key!, text!)
      window.sessionStorage.setItem('saved', '1')
    }
  }, [ZOO_KEY, saved])
  page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
  const start = Date.now()
  const at = () => ((Date.now() - start) / 1000).toFixed(1).padStart(6)
  const heard = () => page.evaluate(() => (window as unknown as Win).__heard.splice(0).map((h) => h.key))
  const say = async (what: string, did: string) => console.log(`${at()} s  ${what.padEnd(22)} ${did}\n          heard: ${(await heard()).join(', ') || 'NOTHING'}`)
  await page.goto(`http://127.0.0.1:${address.port}/?day=island&seed=${seed}`)
  await page.waitForFunction(() => (window as unknown as Win).__move !== undefined || document.querySelector('.card.first') !== null, undefined, { polling: 200 })
  await say('opened', `the saved run's card: ${(await page.locator('.card.first').count()) > 0}`)
  if (await page.locator('.card.first').count()) {
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.waitForFunction(() => (window as unknown as Win).__move !== undefined, undefined, { polling: 200 })
    await page.waitForTimeout(1500)
    await say('Continue', `the move's first card: ${JSON.stringify((await page.evaluate(() => document.querySelector<HTMLElement>('.mv .card p')?.innerText ?? '')).replace(/\s+/g, ' ').slice(0, 60))}`)
  }
  const count = (what: string) => page.locator(`button[data-act="${what}"]`).count()
  const click = async (what: string) => {
    const before = await page.evaluate(() => (window as unknown as Win).__move?.state().month ?? null)
    // A card's button that does not take the click within 10 s (it stood under another) is said, not waited on.
    const took = await page.locator(`button[data-act="${what}"]`).first().click({ timeout: 10_000 }).then(() => true, () => false)
    if (!took) console.log(`          (the ${what} button did not take a click within 10 s)`)
    await page.waitForTimeout(1200)
    const card = (await page.evaluate(() => document.querySelector<HTMLElement>('.mv .card p')?.innerText ?? '')).replace(/\s+/g, ' ').slice(0, 60)
    const month = await page.evaluate(() => (window as unknown as Win).__move?.state().month ?? null)
    await say(`move: ${what}`, `month ${before}->${month}, card now ${JSON.stringify(card)}`)
  }
  // Sound fourteen: the move by whatever button it shows next (on a loaded machine a card can come a second late), read
  // first, then the move, then a month, until the island's button stands.
  let lobbied = false
  for (let i = 0; i < 60 && (await count('island')) === 0; i++) {
    const next: string | null = (await count('read')) > 0 ? 'read' : !lobbied && (await count('lobby')) > 0 ? 'lobby' : (await count('move')) > 0 ? 'move' : (await count('month')) > 0 ? 'month' : null
    lobbied ||= next === 'lobby'
    if (next) await click(next)
    else await page.waitForTimeout(1000)
  }
  await page.locator('button[data-act="island"]').click()
  await page.waitForFunction(() => (window as unknown as Win).__island !== undefined, undefined, { polling: 200 })
  await page.waitForTimeout(2000)
  await say('island: its button', 'the island on screen')
  const isle = () => page.evaluate(() => {
    const s = (window as unknown as Win).__island!.state()
    return { month: s.month, cashM: Math.round(s.cashM * 10) / 10, ours: s.zones.filter((z) => z.land === 'ours').length, landing: s.landing, letters: s.letters.decided.map((d) => `${d.id} ${d.how} (month ${d.month})`) }
  })
  const clickZone = async (zone: number) => {
    const p = await page.evaluate((z) => (window as unknown as Win).__island!.zoneAt(z), zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
    await page.waitForTimeout(1200)
  }
  const first = await isle()
  for (let i = 0; i < 30; i++) {
    const crate = await page.$('.il .crates button:not(.gone)')
    if (!crate) break
    const name = (await crate.innerText()).trim()
    await crate.click()
    await page.waitForTimeout(1200)
    await say(`crate: ${name}`, 'held')
    await clickZone(first.landing)
    await say('  onto the landing', `month ${(await isle()).month}`)
  }
  // A zone of land: the first wild one whose first click selects it with a price, then the second buys (R163).
  const zones = await page.evaluate(() => (window as unknown as Win).__island!.state().zones.map((z, i) => [i, z.land] as const))
  // The wild zones beside ours, nearest the landing first (land is bought beside land you have: 07 rule 2).
  const W = ISLAND_MAP.w
  const ours = zones.filter(([, land]) => land === 'ours').map(([i]) => i)
  const beside = (i: number) => ours.some((o) => Math.abs((o % W) - (i % W)) + Math.abs(Math.floor(o / W) - Math.floor(i / W)) === 1)
  for (const [i] of zones.filter(([i, land]) => land === 'wild' && beside(i)).slice(0, 6)) {
    const before = await isle()
    await clickZone(i)
    await say(`land: zone ${i}, first click`, `selected ${await page.evaluate(() => (window as unknown as Win).__island!.selected())}`)
    await clickZone(i)
    const after = await isle()
    await say(`land: zone ${i}, second click`, `ours ${before.ours}->${after.ours}, cash ${before.cashM}->${after.cashM}`)
    if (after.ours > before.ours) break
  }
  // One setting switched, on the landing.
  // The landing selected (a second click on a selected zone lets it go), and a switch that is not already the zone's
  // setting: a lit one takes no click (islandScreen's `if (!s.lit)`).
  for (let i = 0; i < 2 && (await page.evaluate(() => (window as unknown as Win).__island!.selected())) !== first.landing; i++) await clickZone(first.landing)
  await heard()
  // A locator, not a handle: the island draws its panel again each frame, so a handle goes stale before the click.
  const set = page.locator('.il [data-set]:not(.lit)').first()
  if (await set.count()) {
    const name = await set.getAttribute('data-set')
    await set.click({ timeout: 10_000 })
    await page.waitForTimeout(800)
    await say(`setting: ${name}`, `line ${JSON.stringify(await page.evaluate(() => (window as unknown as Win).__island!.line()))}`)
  } else await say('setting', 'no setting button on screen')
  // Sound fourteen: the island as it is for a while by the wall's clock, close on the landing and then zoomed out by the
  // wheel, with what its bed started (op=heard's bed.* keys).
  const wall = async (what: string, seconds: number) => {
    for (let t = 0; t < seconds; t += 10) {
      await page.waitForTimeout(10_000)
      console.log(`${at()} s  ${what.padEnd(22)} heard: ${(await heard()).join(', ') || 'NOTHING'}`)
    }
  }
  const wheelOut = async () => {
    const c = await page.evaluate(() => ({ x: innerWidth / 2, y: innerHeight / 2 }))
    await page.mouse.move(c.x, c.y)
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 600)
    await page.waitForTimeout(1500)
    console.log(`${at()} s  zoomed out             zoomed ${await page.evaluate(() => (window as unknown as Win).__island!.zoomed())}`)
  }
  await wall('close on the landing', 30)
  await wheelOut()
  await wall('the whole island', 30)
  // Ten minutes of the island's own clock (ten months at ISLAND_LOOK.monthSeconds), a quarter month at a time.
  const run = async (months: number) => {
    for (let q = 0; q < months * 4; q++) {
      const before = await isle()
      await page.evaluate((s) => (window as unknown as Win).__island!.seconds(s), ISLAND_LOOK.monthSeconds / 4)
      await page.waitForTimeout(400)
      const after = await isle()
      const letters = after.letters.slice(before.letters.length)
      if (after.month !== before.month || letters.length) await say(`clock: month ${after.month}`, `cash ${after.cashM}${letters.length ? `, letters ${letters.join('; ')}` : ''}`)
      else await heard().then((h) => h.length && console.log(`          (within the month) heard: ${h.join(', ')}`))
    }
  }
  await run(10)
  // Sound fourteen: with the money the months brought, a dozen gallimimus let loose on the zone bought and a station built
  // there (the animal bar and the build bar, as a person does), the view close on it a while, then four months more.
  const bought = (await page.evaluate(() => (window as unknown as Win).__island!.state().zones.map((z, i) => [i, z.land] as const))).filter(([i, land]) => land === 'ours' && i !== first.landing).map(([i]) => i)[0]
  if (bought !== undefined) {
    for (let i = 0; i < 2 && (await page.evaluate(() => (window as unknown as Win).__island!.selected())) !== bought; i++) await clickZone(bought)
    await heard()
    const lot = page.locator('.il [data-lot="gallimimus"]').first()
    if (await lot.count()) {
      await lot.click({ timeout: 10_000 })
      await page.waitForTimeout(400)
      await clickZone(bought)
      await say(`gallimimus onto zone ${bought}`, `herd ${await page.evaluate((z) => JSON.stringify(((window as unknown as Win).__island!.state().zones[z] as unknown as { herd: unknown }).herd), bought)}`)
    } else await say('the animal bar', 'no gallimimus lot on screen')
    for (let i = 0; i < 2 && (await page.evaluate(() => (window as unknown as Win).__island!.selected())) !== bought; i++) await clickZone(bought)
    await heard()
    const station = page.locator('.il [data-piece="station"]').first()
    if (await station.count()) {
      await station.click({ timeout: 10_000 })
      await page.waitForTimeout(1200)
      await say(`station on zone ${bought}`, `stations ${await page.evaluate((z) => JSON.stringify(((window as unknown as Win).__island!.state().zones[z] as unknown as { buildings: { stations: number } }).buildings.stations), bought)}`)
    } else await say('the build bar', 'no station on screen')
    await wall(`close on zone ${bought}`, 30)
    await run(4)
  }
} finally {
  await browser.close()
  await server.close()
}
