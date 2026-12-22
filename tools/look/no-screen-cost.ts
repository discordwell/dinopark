// Usage: node tools/look/no-screen-cost.ts [--parks compact,sprawling,exposed] [--rounds 5] [--frames 40]
// lane/no-screen: what a frame of the night with no screen costs against today's map night, on the same park at the same place: draw calls and
// triangles (window.__fpCost), and milliseconds a drawn frame, the two in turn `--rounds` times and the median taken, so that a busy
// machine moves both alike. Drawn in software here: the ratio is what to read, not the milliseconds.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const [rounds, frames] = [Number(opt('--rounds', '5')), Number(opt('--frames', '40'))]

/** The guard post left and a few steps walked, then stood still. */
function out(park: string, screen: 'none' | undefined): BreachAct {
  let state: GameState = nightAtTheDoor(park, undefined, { way: 'map', ...(screen === undefined ? {} : { screen }) }).act
  let after = 0
  while (state.act === 'breach' && after < 4 * TICK_HZ) {
    if (state.breach.opening === null) after++
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, use: state.breach.opening !== null && after === 0 && (state.breach.tick as number) % 20 < 3 } })
    if (!next.ok) throw new Error('the opening refused an input')
    state = next.state
  }
  if (state.act !== 'breach') throw new Error('left the breach')
  return state
}

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
type Hold = Partial<FirstPersonInput>
const holds: Record<string, Hold> = { standing: {}, aiming: { aim: true }, 'cylinder out': { open: true } }

await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const park of opt('--parks', 'compact,sprawling,exposed').split(',')) {
    await writeFile(join(served, 'nc-today.json'), JSON.stringify(out(park, undefined)))
    await writeFile(join(served, 'nc-none.json'), JSON.stringify(out(park, 'none')))
    const rows: Record<string, { ms: number[]; cost: string }> = {}
    for (let r = 0; r < rounds; r++) {
      for (const which of ['today', 'none']) {
        await page.goto(url(`index.html?headless=1&seed=1&state=look-states/nc-${which}.json`))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
        await page.evaluate(() => window.__dino!.step(1))
        for (const [name, hold] of Object.entries(which === 'today' ? { standing: {} } : holds)) {
          await page.evaluate((given) => window.__dino!.act({ hold: { use: false, aim: false, open: false, ...given } }), hold)
          await page.evaluate(() => { for (let i = 0; i < 12; i++) window.__dino!.step(0.1) })
          const got = await page.evaluate((n) => {
            const from = performance.now()
            for (let i = 0; i < n; i++) window.__dino!.step(1 / 30)
            const ms = (performance.now() - from) / n
            const cost = (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.()
            return { ms, cost: `${cost?.calls} calls, ${cost?.triangles} triangles` }
          }, frames)
          const row = (rows[`${which}, ${name}`] ??= { ms: [], cost: got.cost })
          row.ms.push(got.ms)
          row.cost = got.cost
        }
      }
    }
    for (const [name, row] of Object.entries(rows)) console.log(`${park.padEnd(10)} ${name.padEnd(22)} ${median(row.ms).toFixed(1)} ms a step (${row.ms.map((x) => x.toFixed(0)).join(' ')})  ${row.cost}`)
  }
})
