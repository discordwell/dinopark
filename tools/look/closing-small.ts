// Usage: node tools/look/closing-small.ts OUT --save=KEPT
// The small ones of 2026-12-27 (D333, D334, D336, D337, D339, D341) on the built page, in a kept game's zoo of the closing year: two prices in one tile; a keepers' yard in the hand and the ground
// it would feed; the coaster's hand over land that is not his; a question that waits; one that left, its sign, and the sign hung up again; the news cards' button, card after card.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import type { Saved } from '../../src/core/keep/old.ts'
import { isDearToHim } from '../../src/core/frontback/left.ts'
import { N, W } from '../../src/core/frontback/park.ts'
import { openZoo } from '../../src/core/keep/zooKeep.ts'
import { encodeGame } from '../../src/game/app/gameSave.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild, root } from '../drive.ts'

type Win = Window & { __run?: RunHooks }
const args = process.argv.slice(2), file = args.find((a) => a.startsWith('--save='))?.slice(7), out = args.find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'closing-small')
if (!file) throw new Error('which kept game? --save=')
mkdirSync(out, { recursive: true })
const text = readFileSync(file, 'utf8'), store = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(store['dinopark.game']!) as Saved
if (stands.at !== 'zoo' || !stands.zoo) throw new Error('the kept game is no zoo')
const zoo = stands.zoo, park = openZoo(zoo)!.run.park, dear = park.pens.find((p) => isDearToHim(park, p))
console.log(`the zoo: month ${openZoo(zoo)!.run.move?.month}; dear to him: ${dear?.name}`)

let n = 0
await driveBuild(2400, async (page: Page, url) => {
  await page.setViewportSize({ width: 1120, height: 700 })
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${String(++n).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 80, timeout: 300_000 }); console.log(`picture ${name}`) }
  const on = (seconds: number): Promise<void> => page.evaluate((s) => { for (let i = 0; i < s * 10; i++) (window as Win).__run?.step(0.1) }, seconds)
  const press = async (sel: string): Promise<boolean> => { const b = page.locator(sel).first(); if (!(await b.count())) { console.log(`no ${sel}`); return false } await b.evaluate((e) => (e as HTMLElement).click()); await on(0.3); return true }
  const words = (sel: string): Promise<string[]> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean), sel)
  const at = (cell: number): Promise<{ x: number; y: number } | null> => page.evaluate((c) => (window as Win).__run!.screenAt(c), cell)
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((t) => localStorage.setItem('dinopark.game', t), encodeGame({ at: 'zoo', zoo }, Date.now()))
  await page.goto(url('index.html?bar=0'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  await on(3)

  // D336: the button of each news card, where it stands.
  for (let i = 0; i < 12; i++) {
    const card = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.run-post .run-card button.go, .run-post .run-card button'); const r = b?.getBoundingClientRect(); return r && r.width ? { says: b!.innerText, x: Math.round(r.x), y: Math.round(r.y) } : null })
    if (!card) break
    console.log('news card, its button:', JSON.stringify(card))
    if (i < 2) await shot(`news-${i + 1}`)
    await press('.run-post .run-card button')
    await on(0.6)
  }

  // D334: two prices in one tile, and whether anything of them stands out of it.
  await press('[data-tab="animals"]')
  const halves = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pr.half')].map((e) => { const t = e.closest('.dp-tile')!.getBoundingClientRect(), r = [...e.children].map((c) => c.getBoundingClientRect()); return { says: e.innerText.replace(/\s+/g, ' '), over: Math.round(Math.max(...r.map((c) => c.right)) - t.right), below: Math.round(Math.max(...r.map((c) => c.bottom)) - t.bottom) } }))
  console.log('two prices, pixels past the tile (below nought is inside):', JSON.stringify(halves))
  await shot('tiles')

  // D337: a yard in the hand.
  const ids = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-action="hold"]')].map((b) => b.dataset.id))
  console.log('tiles:', ids.join(' '))
  if (await press('[data-action="hold"][data-id="building.yard"]')) {
    const said = new Set<string>()
    for (let c = 0; c < N && said.size < 4; c += 3) {
      const p = await at(c)
      if (!p || p.x < 260 || p.x > 860 || p.y < 150 || p.y > 600) continue
      await page.mouse.move(p.x, p.y)
      await on(0.2)
      const says = (await words('.fb-hand, .fb-name, .fb-card')).join(' | '), key = says.replace(/[A-Z][a-z]+|\d+/g, '')
      if (!says || said.has(key)) continue
      said.add(key)
      console.log(`a yard at ${c % W},${Math.floor(c / W)}: ${says.slice(0, 300)}`)
      await shot(`yard-${said.size}`)
    }
    await page.keyboard.press('Escape')
    await on(0.3)
  }

  // D333: the coaster's hand over land that is not his.
  await press('[data-tab="rides"]')
  if (await press('[data-action="shelf"][data-id^="coaster"]')) {
    let down = false
    for (let c = 0; c < N && !down; c += 2) {
      const p = await at(c)
      if (!p || p.x < 260 || p.x > 860 || p.y < 150 || p.y > 600) continue
      await page.mouse.move(p.x, p.y)
      await on(0.1)
      await page.mouse.click(p.x, p.y)
      await on(0.2)
      down = (await page.locator('[data-action="co-down"]').count()) > 0 && (await page.locator('[data-action="co-home"]').count()) > 0
      if (down) console.log(`a station at ${c % W},${Math.floor(c / W)}`)
    }
    await shot('coaster-begun')
    for (const [x, y] of [[23, 10], [24, 12], [24, 8], [27, 10]] as const) {
      const p = await at(y * W + x)
      if (!p) continue
      await page.mouse.move(p.x, p.y)
      await on(0.3)
      console.log(`the coaster's hand over ${x},${y}: ${(await words('.fb-hand, .fb-name, .fb-card')).join(' | ').slice(0, 300)}`)
    }
    await shot('coaster-not-ours')
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await on(0.2) }
  }

  // D341: one that he made something of goes to live elsewhere.
  if (dear) {
    await page.evaluate((id) => (window as Win).__run!.act({ type: 'sell', id }), dear.id)
    await on(2)
    await shot('van')
    await on(40)
    const mid = await at(dear.corner + W + 1)
    if (mid) {
      await page.mouse.move(mid.x, mid.y)
      await page.mouse.click(mid.x, mid.y)
      await on(0.4)
      console.log('its place:', (await words('.run-place')).join(' | '))
      await shot('place')
      await press('.run-place [data-action="sign"]')
      await on(0.4)
      console.log('its place, the sign up:', (await words('.run-place')).join(' | '))
      await shot('place-signed')
      await press('.run-place [data-action="x"]')
    }
  }

  // D339: months go by, and nobody answers.
  for (let i = 0; i < 400; i++) {
    const s = await page.evaluate(() => { const r = (window as Win).__run!; r.skip(400); r.step(0.1); const run = r.run(); return { waits: run.waiting?.length ?? 0, offer: run.offer?.kind ?? null, month: run.move?.month ?? null, stage: run.stage, tick: run.tick } })
    if (i % 40 === 0) console.log(JSON.stringify(s))
    if (s.waits || s.stage !== 'closing') { console.log(JSON.stringify(s)); break }
    await page.evaluate(async () => { const r = (window as Win).__run!; if (r.control()) await r.answer() })
    for (let k = 0; k < 6 && (await page.locator('.run-post .run-card button').count()); k++) { await press('.run-post .run-card button'); await on(0.5) }
  }
  await on(1)
  console.log('waits:', (await words('button.waits')).join(' | '))
  await shot('waits')
  if (await press('button.waits')) { await on(0.5); await shot('waits-asked') }
}).catch((e: unknown) => { console.error(e); process.exitCode = 1 })
console.log(`pictures in ${out}`)
