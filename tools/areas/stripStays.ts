/** The next step to the design he breeds toward stands over its box for twelve seconds, its names to be pressed. Does a name stay that he is on his way to as the time runs out (2027-01-02)?
 *    node tools/areas/stripStays.ts GAME [--games=boat-in/games] [--dist=dist] [--times=4]        GAME: D357 */
import { resolve } from 'node:path'
import { keptGame } from './keptGames.ts'
import { openGame } from './twoRules/harness.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, left = keptGame(flag('games', 'boat-in/games'), args[0]!)
for (let n = 0; n < Number(flag('times', '4')); n++) {
  const { page, step, close } = await openGame({ dist: resolve(flag('dist', 'dist')), where: left.where, seed: 1, age: 1, game: left, noCard: true, light: true, threw: (says) => console.log(`threw: ${says}`) })
  const name = (): Promise<{ says: string; x: number; y: number } | null> => page.evaluate(() => { const b = document.querySelector<HTMLElement>('.wantstrip .say button'), r = b?.getBoundingClientRect(); return b && r && r.width > 0 ? { says: b.textContent!, x: r.left + r.width / 2, y: r.top + r.height / 2 } : null })
  await page.mouse.move(300 + n * 60, 200)
  await step(0.2)
  let at = await name()
  const from = performance.now()
  if (!at) { console.log('no name stands there'); await close(); continue }
  // Till just before its time is up, by the page's own clock; then there in some fifty small steps, a second's way.
  while (performance.now() - from < 10_300 - n * 250) { await page.waitForTimeout(100); await step(0.05); at = (await name()) ?? at }
  const x0 = 300 + n * 60, t0 = performance.now(), had = (await name()) !== null
  for (let k = 1; k <= 50; k++) { await page.mouse.move(x0 + ((at.x - x0) * k) / 50, 200 + ((at.y - 200) * k) / 50); await step(0.03); await page.waitForTimeout(40) }
  const under = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('button')?.textContent ?? '', [at.x, at.y])
  console.log(`${args[0]}, from ${x0}: "${at.says}" ${had ? 'stood there as he set out' : 'was gone before he set out'}, ${Math.round(performance.now() - t0)} ms on the way; under the hand: ${under === at.says ? 'it' : `"${under}"`}`)
  await close()
}
