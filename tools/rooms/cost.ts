// What the night of rooms costs the picture: draw calls and triangles (window.__fpCost) at places above and below, beside the same
// places on the map's night without rooms, on a built dist/. Counts, not frames a second: they do not move with the machine's
// load. home/rooms, 2026-12-22.   node tools/rooms/cost.ts [PLACE]     (after pnpm build and node tools/rooms/states.ts PLACE)
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { fromCheckpoint } from '../../src/core/scripted/roomBot.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { driveBuild, root } from '../drive.ts'

const place = process.argv[2] ?? 'compact'
const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
const plain = fromCheckpoint(nightAtTheDoor(place, undefined, { way: 'map' }).act).act
const names = ['gate-0.0', 'at-0.2', 'pen-0.2', 'at-0.3', 'at-1.0', 'gate-1.1', 'at-2.1', 'tunnel-0.2', 'room-0', 'machine-0', 'lid-0.3']
await driveBuild(3600, async (page, url) => {
  const cost = async (file: string): Promise<string> => {
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file}`))
    await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { const d = (window as unknown as { __dino: { step(s: number): void } }).__dino; for (let i = 0; i < 4; i++) d.step(1 / 30) })
    return page.evaluate(() => { const c = (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.(); return c === undefined ? 'no count' : `${c.calls} draws, ${c.triangles} triangles` })
  }
  for (const n of names) {
    const act = JSON.parse(await readFile(join(served, `rooms-${place}-${n}.json`), 'utf8')) as BreachAct
    const rooms = await cost(`rooms-${place}-${n}.json`)
    let without = '-'
    if (act.breach.player.underground === null) {
      const file = `rooms-plain-${n}.json`
      await writeFile(join(served, file), JSON.stringify({ ...plain, breach: { ...plain.breach, tick: act.breach.tick, player: act.breach.player } }))
      without = await cost(file)
    }
    console.log(`${n.padEnd(12)} rooms ${rooms}   without ${without}`)
  }
})
