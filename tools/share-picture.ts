// The picture shown when the game's address is shared (index.html's og:image): a scripted player's zoo on a busy day, with the game's name on it.
// Nothing of what comes after the zoo is in it, nor in the file's name.
// Usage: node tools/share-picture.ts OUT_DIR
//   OUT_DIR  gets one picture for each of a few places in the zoo, to choose from; the chosen one goes to public/dinopark.jpg
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { name } from '../src/assets/looks/brochure/ui/title.ts'
import { keepZoo, zooOf } from '../src/core/keep/zooKeep.ts'
import { playRunning } from '../src/core/running/play.ts'
import { encodeGame } from '../src/game/app/gameSave.ts'
import type { RunHooks } from '../src/game/running/runGame.ts'
import { driveBuild } from './drive.ts'

type Win = Window & { __run?: RunHooks }
const [out = '.'] = process.argv.slice(2)
/** Where the wheel is turned over the zoo as it is first seen, and how often. */
const VIEWS = [[540, 60, 2], [500, 110, 2], [600, 30, 2], [540, 60, 3], [480, 110, 3], [560, 160, 3]] as const
const WIDE = 1200, HIGH = 630
const SEED = 5
const zoo = playRunning(SEED, 'careful', { leaves: false, days: 14 })
const save = encodeGame({ at: 'zoo', zoo: keepZoo(zooOf({ seed: SEED, endsAt: 3, entries: zoo.entries, tick: zoo.run.tick })) }, Date.now())

mkdirSync(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: WIDE, height: HIGH })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((s) => { localStorage.setItem('dinopark.game', s); sessionStorage.setItem('dinopark.next', 'open') }, save)
  await page.goto(url('index.html'))
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  // The middle of a day, when the paths are full.
  await page.evaluate(() => { for (let i = 0; i < 380; i++) (window as Win).__run!.step(0.1) })
  await page.addStyleTag({ content: `body>*:not(canvas):not(#share){visibility:hidden!important}body>*:not(#share) *{visibility:hidden!important}canvas{visibility:visible!important}#share{position:fixed;z-index:99;left:50%;top:14px;width:430px;translate:-50% 0;filter:drop-shadow(0 8px 0 rgb(3 38 51/.25))}#share svg{display:block;width:100%;height:auto}` })
  await page.evaluate((svg) => document.body.append(Object.assign(document.createElement('div'), { id: 'share', innerHTML: svg })), name)
  const on = (): Promise<void> => page.evaluate(() => { for (let k = 0; k < 15; k++) (window as Win).__run!.step(0.1) })
  for (const [i, [x, y, times]] of VIEWS.entries()) {
    await page.mouse.move(x, y)
    for (let k = 0; k < times; k++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(400); await on() }
    writeFileSync(join(out, `share-${i}.jpg`), await page.screenshot({ type: 'jpeg', quality: 82 }))
    for (let k = 0; k < times; k++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(400); await on() }
  }
})
