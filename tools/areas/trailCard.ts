/** What the card of a riding trail says where plane seats are wanting (2027-01-02: its row among the money said it, and its card did not).
 *    node tools/areas/trailCard.ts GAME OUT.jpg [--games=boat-in/day-again/games] [--dist=dist] [--size=1280x800]        GAME: a kept one with a trail, C701; its planes are taken a size smaller till the trail loses by it */
import { resolve } from 'node:path'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { createLosesSeek } from '../../src/game/areas/losesSays.ts'
import { keptGame } from './keptGames.ts'
import { openGame, type Asked, type Hooked } from './twoRules/harness.ts'
import { over, spot } from './twoRules/prices.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, [name, out] = args.filter((a) => !a.startsWith('--')) as [string, string]
const left = openIsle(keptGame(flag('games', 'boat-in/day-again/games'), name).text)
if (!left) throw new Error(`${name} does not open`)
const { run } = left, { id, ride } = run.isle.areas.find((a) => a.ride)!, [width, height] = flag('size', '1280x800').split('x').map(Number) as [number, number]
const whyOf = (isle: Isle): string => createLosesSeek(() => 0).of(isle, { area: id, kind: 'loop', id: 0 })?.says ?? ''
let isle = run.isle
while (whyOf(isle) === '' && isle.planes > 0) isle = { ...isle, planes: isle.planes - 1 }
console.log(`${name}, planes ${isle.planes} of ${run.isle.planes}; by the rules: "${whyOf(isle)}"`)
const { page, step, close } = await openGame({ dist: resolve(flag('dist', 'dist')), where: 'isles', seed: 1, age: 1, game: { text: encodeIsle({ ...left, run: { ...run, isle } }, 1) }, size: { width, height }, threw: (says) => console.log(`threw: ${says}`) })
const asked: Asked = { page, seed: 1, only: '', every: true, row() {}, step }
for (const c of ride!.slice(4)) {
  await over(asked, id, c, 170)
  const p = await spot(asked, id, c)
  await page.mouse.click(p.x, p.y)
  await step(1)
  const says = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[class*=card]')].filter((e) => e.offsetParent && /trail/i.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' '))[0])
  if (says === undefined) continue
  console.log(`its card: "${says}"`)
  await page.evaluate(() => { (window as Hooked).__blind = false })
  await step(0.1)
  await page.screenshot({ path: out, type: 'jpeg', quality: 84, timeout: 300_000 })
  break
}
await close()
