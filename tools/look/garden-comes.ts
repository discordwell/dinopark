// Usage: node tools/look/garden-comes.ts OUT [--save=KEPT] [--seed=1]
// R420: what he made for its own sake, from the closing year to the wall on the island, on the built page. The zoo is a kept game's (tools/play/brought.ts says what that is) or a scripted
// player's in its closing year. Pictures: the list of what goes with him and the gardener's word; the picture taken as he shuts the gate; the Garden on the island with a kind in hand that
// came along, and some of it set out; the town's post on its morning; the hotel's card and the wall. It says how large the picture is beside the save.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { keepZoo, openZoo, type ZooKept } from '../../src/core/keep/zooKeep.ts'
import type { Saved } from '../../src/core/keep/old.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { HEART, areaSpec } from '../../src/core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import type { SceneryKind } from '../../src/core/data/scenery.ts'
import { encodeGame } from '../../src/game/app/gameSave.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild, root } from '../drive.ts'

type Win = Window & { __run?: RunHooks; __areas?: AreasHooks }
const args = process.argv.slice(2), opt = (k: string): string | undefined => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3)
const out = args.find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'garden-comes'), seed = Number(opt('seed') ?? 1)
mkdirSync(out, { recursive: true })

function zooKept(): ZooKept {
  const file = opt('save')
  if (file) {
    const text = readFileSync(file, 'utf8'), store = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>
    const { stands } = JSON.parse(store['dinopark.game']!) as Saved
    if (stands.at !== 'zoo' || !stands.zoo) throw new Error('the kept game is no zoo')
    return stands.zoo
  }
  return keepZoo({ run: playRunning(seed, 'careful', { leaves: false }).run, entries: null })
}
const zoo = zooKept(), months = openZoo(zoo)!.run.move?.month
console.log(`the zoo: month ${months}`)

let n = 0
await driveBuild(2400, async (page: Page, url) => {
  await page.setViewportSize({ width: 1120, height: 700 })
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${String(++n).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 80, timeout: 300_000 }); console.log(name) }
  const zooOn = (seconds: number): Promise<void> => page.evaluate((s) => { for (let i = 0; i < s * 10; i++) (window as Win).__run?.step(0.1) }, seconds)
  const isleOn = (seconds: number): Promise<void> => page.evaluate((s) => { for (let i = 0; i < s * 10; i++) (window as Win).__areas?.step(0.1) }, seconds)
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((t) => localStorage.setItem('dinopark.game', t), encodeGame({ at: 'zoo', zoo }, Date.now()))
  await page.goto(url('index.html?bar=0'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  await zooOn(3)
  await shot('zoo')
  const list = page.getByRole('button', { name: 'List', exact: true }).first()
  if (await list.count()) { await list.evaluate((b) => (b as HTMLButtonElement).click()); await zooOn(0.3); await shot('list'); await page.keyboard.press('Escape'); await zooOn(0.2) }

  const left = await page.evaluate(() => (window as Win).__run!.leftBehind())
  if (!left) throw new Error('no picture')
  writeFileSync(join(out, 'left.jpg'), Buffer.from(left.url.slice(left.url.indexOf(',') + 1), 'base64'))
  console.log(`the picture: ${left.url.length} letters, under it "${left.says}"`)
  await shot('zoo-again')

  await page.evaluate(() => { const r = (window as Win).__run!; r.enter({ tick: r.run().tick, kind: 'move' }) })
  if (await page.evaluate(() => (window as Win).__run?.run().stage) === 'closing') throw new Error('he may not leave yet')
  await page.locator('.mv .card').waitFor()
  await shot('last-card')
  // What has happened while he waited, a card each, and then the sum.
  for (let i = 0; i < 8 && !(await page.evaluate(() => (window as Win).__areas !== undefined)); i++) {
    if (await page.locator('.mv .card .sum').count()) await shot('sum')
    if (await page.locator('.mv .card .go').count()) await page.locator('.mv .card .go').click()
    await page.waitForTimeout(3000)
  }
  await page.waitForFunction(() => (window as Win).__areas !== undefined)
  // What he sees first (R421): as the page opens, once the view has come down, and a minute on with nothing done.
  await shot('isle-first')
  await isleOn(4)
  await shot('isle-landing')
  const kept = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).map(([k, v]) => [k, v.length])))
  console.log('in the browser as he lands, letters:', JSON.stringify(kept))
  console.log('came along:', JSON.stringify(await page.evaluate(() => (window as Win).__areas!.isle().brought)))

  // An animal set down, so that there is a Garden; then what came of the most of it in hand.
  const placed = await page.evaluate(() => { const a = (window as Win).__areas!, c = a.isle().crates[0]!; for (const turn of ['south', 'east', 'west', 'north'] as const) for (let corner = 0; corner < 600; corner++) if (a.act({ do: 'uncrate', area: 'landing', crate: c.key, corner, turn })) return c.name; return null })
  console.log(`set down: ${placed}`)
  await isleOn(2)
  const press = async (sel: string): Promise<void> => { await page.locator(sel).first().evaluate((b) => (b as HTMLElement).click()); await isleOn(0.3) }
  await press('[data-a="tab"][data-v="garden"]')
  await shot('garden')
  const kinds = [...new Set(await page.evaluate(() => (window as Win).__areas!.isle().brought!.map((b) => b.kind)))]
  for (const kind of (['trees', 'topiary', 'fountain'] as SceneryKind[]).filter((k) => kinds.includes(k)).slice(0, 2)) {
    await press(`[data-action="shelf"][data-id="${kind}"], [data-id="${kind}"]`)
    // Where the hand has free ground, near the middle of the window.
    for (const [x, y] of [[700, 420], [640, 520], [780, 330], [560, 400], [820, 520]] as const) {
      await page.mouse.move(x, y)
      await isleOn(0.2)
      const before = await page.evaluate(() => (window as Win).__areas!.isle().areas[0]!.site.decor?.length ?? 0)
      if (kind === 'trees') { await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(x + i * 14, y + i * 7); await isleOn(0.1) } await shot(`hand-${kind}`); await page.mouse.up() } else { await shot(`hand-${kind}`); await page.mouse.down(); await page.mouse.up() }
      await isleOn(0.3)
      if (await page.evaluate(() => (window as Win).__areas!.isle().areas[0]!.site.decor?.length ?? 0) > before) break
    }
    await shot(`set-${kind}`)
  }
  await page.keyboard.press('Escape')

  // On to the town's morning.
  const pending = (): Promise<boolean> => page.evaluate(() => localStorage.getItem('dinopark.left.1') !== null)
  console.log(`the town's picture lies by: ${await pending()}`)
  for (let day = 0; day < 14 && (await pending()); day++) {
    await page.evaluate(() => { const a = (window as Win).__areas!, day = a.isle().day; while (a.isle().day === day) { if (a.run().escape) a.answer(); a.skip(50) } })
    // Everything else that comes with the post is put away; the town's own is what the look is for.
    for (let i = 0; i < 40 && (await pending()); i++) { await isleOn(1); if ((await pending()) && (await page.locator('.run-post button').count())) await page.locator('.run-post button').last().evaluate((b) => (b as HTMLElement).click()) }
  }
  const day = await page.evaluate(() => (window as Win).__areas!.isle().day)
  console.log(`it came on day ${day + 1}: ${!(await pending())}`)
  await isleOn(0.6)
  await shot('post')
  const wall = await page.evaluate(() => JSON.parse(localStorage.getItem('dinopark.wall.1') ?? '[]').length as number)
  console.log(`on the wall: ${wall}`)
  if (await page.locator('.run-post button').count()) await page.locator('.run-post button').last().evaluate((b) => (b as HTMLElement).click())
  await isleOn(1)
  // The hotel he comes in by, and through its card to the wall.
  const hotel = HEART.landing.pieces.find((p) => p.what === 'hotel')!, at = { x: (hotel.x + hotel.w / 2) * M, z: (hotel.y + hotel.d / 2) * M }
  await page.evaluate((v) => { const a = (window as Win).__areas!; a.enter('landing'); a.look({ ...v, half: 120 }); a.step(0) }, { x: at.x + areaSpec('landing').x, z: at.z + areaSpec('landing').z })
  await isleOn(0.5)
  const on = await page.evaluate((v) => (window as Win).__areas!.pageOf(v.x, v.z), { x: at.x + areaSpec('landing').x, z: at.z + areaSpec('landing').z })
  await page.mouse.move(on.x, on.y)
  await isleOn(0.2)
  await page.mouse.click(on.x, on.y)
  await isleOn(0.5)
  await shot('hotel')
  await press('[data-a="wall"]')
  await shot('wall')
}).catch((e: unknown) => { console.error(e); process.exitCode = 1 })
console.log(`pictures in ${out}`)
