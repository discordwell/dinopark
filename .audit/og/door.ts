// node .audit/og/door.ts OUT [part...]: the test page's addresses on the built page, as a person opens them
import { mkdirSync } from 'node:fs'
import { stakeCorners } from '../../src/core/frontback/iceAge.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { referencePark } from '../../src/core/testing/referenceParks.ts'
import { encodeGame } from '../../src/game/app/gameSave.ts'
import { driveBuild } from '../../tools/drive.ts'
const [out = 'shots/door', ...parts] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const wanted = (p: string): boolean => parts.length === 0 || parts.includes(p)
const check = (ok: unknown, what: string): void => { if (!ok) throw new Error(`FAILED: ${what}`); console.log(`  ok: ${what}`) }
type W = Window & { __run?: any; __dino?: any; __areas?: any }
await driveBuild(2400, async (page, url) => {
  page.setDefaultTimeout(400_000)
  await page.setViewportSize({ width: 1280, height: 800 })
  const shot = (name: string) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 85, timeout: 300_000 })
  const zooUp = () => page.waitForFunction(() => (window as W).__run !== undefined && (window as W).__dino === undefined)
  const nightUp = () => page.waitForFunction(() => (window as W).__dino?.ready === true && (window as W).__run === undefined)
  const throughNight = async (name: string, first: string): Promise<void> => {
    await nightUp()
    const n = await page.evaluate(() => { const g = (window as W).__dino.state().game; return { act: g.act, rooms: g.level?.rooms?.length, land: !!g.level?.land, hands: !!g.breach?.hands, beat: g.breach?.opening?.beat ?? null } })
    check(n.act === 'breach' && n.rooms > 0 && n.land && n.hands, `${name}: the one night, ${JSON.stringify(n)}`)
    check(first === 'door' ? n.beat === 'map' : n.beat !== 'map', `${name}: from ${first}`)
    await page.waitForTimeout(2500)
    await shot(`${name}-night`)
    await page.keyboard.press('KeyN')
    await page.waitForFunction(() => (window as W).__dino?.state().game.act === 'ending')
    await page.waitForTimeout(1500)
    await shot(`${name}-card`)
  }
  const toMorning = async (name: string): Promise<void> => {
    await page.locator('button', { hasText: 'morning' }).first().click()
    await zooUp()
    await page.waitForTimeout(4000)
    const m = await page.evaluate(() => { const r = (window as W).__run.run(); return { ending: r.park.attack?.ending, broken: r.park.broken.length, fallen: r.park.fallen.length, day: r.park.day, past: r.past.length, cut: r.cut, tick: r.tick } })
    check(m.ending === 'escape' && m.broken > 0 && m.fallen > 0 && !m.cut, `${name}: its morning ${JSON.stringify(m)}`)
    await shot(`${name}-morning`)
    const after = await page.evaluate(() => { const w = window as W; for (let i = 0; i < 60; i++) w.__run.step(0.1); return w.__run.run().tick })
    check(after > m.tick, `${name}: and the clock goes on, ${m.tick} to ${after}`)
  }
  if (wanted('B')) {
    await page.goto(url('index.html?park=compact')); await zooUp(); await page.waitForTimeout(4000)
    await shot('B-day')
    await page.evaluate(() => { for (let i = 0; i < 80; i++) (window as W).__run.step(0.1) })
    await page.keyboard.press('Shift+KeyB')
    await throughNight('B', 'door'); await toMorning('B')
    // And once more from there: B is armed again.
    await page.keyboard.press('KeyB'); await nightUp(); check(true, 'B: armed again on the morning')
  }
  if (wanted('stake')) {
    const { park } = referencePark('compact'), corner = stakeCorners({ ...park, attack: null })[0]!
    await page.goto(url('index.html?park=compact')); await zooUp(); await page.waitForTimeout(1500)
    const days = await page.evaluate((c) => { const w = window as W; for (let i = 0; i < 1500; i++) w.__run.step(0.1); const past = w.__run.run().past.length; w.__run.enter({ kind: 'act', action: { type: 'stake', corner: c } }); return past }, corner)
    await throughNight('stake', 'the cut'); await toMorning('stake')
    check((await page.evaluate(() => (window as W).__run.run().past.length)) >= days && days > 0, `stake: the ${days} days before it are kept`)
  }
  if (wanted('morning')) {
    await page.goto(url('index.html?park=exposed&morning=1')); await zooUp(); await page.waitForTimeout(4000); await shot('exposed-morning')
    check(await page.evaluate(() => { const r = (window as W).__run.run(); return r.park.over && r.park.broken.length > 0 && !r.cut }), 'the morning of exposed, open after its bell')
  }
  if (wanted('island')) {
    await page.goto(url('index.html?islandcut=thin&attack=door&way=map&fight=wound')); await throughNight('thin', 'door')
    await page.locator('.card button, button.primary').first().click(); await nightUp(); check(true, 'thin: its card opens the page again')
  }
  if (wanted('own')) {
    await page.goto(url('index.html?areas=1&seed=5&days=16&cut=stables')); await nightUp(); await page.waitForTimeout(2000); await shot('stables-night'); check(true, 'the night on an area')
  }
  if (wanted('move')) {
    await page.goto(url('index.html?day=run&seed=3&at=move')); await page.locator('.mv .card .sum').waitFor(); await page.waitForTimeout(3500); await shot('move')
    check(await page.evaluate(() => document.querySelectorAll('.mv .card .photo img').length === 1 && (document.querySelector('.mv') as HTMLElement).style.background.includes('data:image')), 'the last card, a photograph on it and one behind it')
    check((await page.evaluate(() => (window as W).__run)) === undefined, 'the zoo is off the page')
    await page.locator('.mv .card .go').click(); await page.waitForFunction(() => '__areas' in window); await page.waitForTimeout(4000); await shot('move-island'); check(true, 'and the island after it')
    const zoo = playRunning(5, 'careful', { leaves: true })
    await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(url('blank'))
    await page.evaluate((t) => localStorage.setItem('dinopark.game', t), encodeGame({ at: 'zoo', log: { seed: 5, endsAt: 3, entries: zoo.entries, tick: zoo.run.tick } }, Date.now()))
    await page.goto(url('index.html')); await page.locator('.card.first button.primary').click()
    await page.locator('.mv .card .sum').waitFor(); await page.waitForTimeout(3500); await shot('move-reloaded'); check(true, 'the card again after a reload')
  }
})
