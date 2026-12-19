// Usage: node tools/look/station-far.ts [out dir, default .audit/r18/station-far] [--parks compact,sprawling,exposed] [--metres 20,40,100,250]
// Look round eighteen, step 4 (art/night-far b7b9e3ef placed: the station drawn out to 320 m, its lit walls past the
// fog; the shelter's lit shell): each reference park's station nearest where the map is taken, and the shelter, seen
// from `metres` off on the line from it toward the map's place, eye level, looking at it, on the built page with no time
// passing (`?headless=1`, window.__dino.step(0), as far.ts), alone and armed. A stand off the park is skipped.
// Writes <park>-<station|shelter>-<metres>m.png at 1280 x 800. Run it on a worker (on-worker.sh).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { cellOfWorld, tickOf } from '../../src/core/ids.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { SET } from '../../src/core/view/opening.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from '../feel/night.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const out = join(root, args[0] && !args[0].startsWith('--') ? args[0] : '.audit/r18/station-far')
const parks = (flag('--parks') ?? 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const distances = (flag('--metres') ?? '20,40,100,250').split(',').map(Number)
await mkdir(out, { recursive: true })
/** Metres up the building the eye looks at. */
const LOOK_AT = 2

await driveBuild(60 * 60, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const served = join(root, 'dist', 'look-station-far')
  await mkdir(served, { recursive: true })
  for (const park of parks) {
    const base = armedNight(park, 10, { alone: true, target: { kind: 'velociraptor', metres: 10 } })
    const from = base.breach.player.at
    const entities = breachView(base, []).entities
    const near = (asset: string) =>
      entities.filter((e) => e.asset === asset).sort((p, q) => Math.hypot(p.at.x - from.x, p.at.z - from.z) - Math.hypot(q.at.x - from.x, q.at.z - from.z))[0]
    for (const [name, building] of [['station', near('station.security')], ['shelter', near('building.strongpoint')]] as const) {
      if (!building) {
        console.log(`${park}: no ${name}`)
        continue
      }
      const d0 = Math.hypot(from.x - building.at.x, from.z - building.at.z) || 1
      const [ux, uz] = [(from.x - building.at.x) / d0, (from.z - building.at.z) / d0]
      for (const metres of distances) {
        const at = { x: building.at.x + ux * metres, z: building.at.z + uz * metres }
        if (cellOfWorld(at, base.level.cellWorldMetres) === null) {
          console.log(`${park} ${name} ${metres} m: off the park`)
          continue
        }
        // Facing the building: yaw 0 looks down -z (far.ts's convention).
        const yaw = Math.atan2(ux, uz)
        const pitch = Math.atan2(LOOK_AT - PLAYER.eyeHeight, metres)
        const act: BreachAct = {
          ...base,
          breach: {
            ...base.breach,
            tick: tickOf(base.breach.tick + (SET.mapRaisedSeconds + 1) * TICK_HZ),
            player: { ...base.breach.player, at, yaw, pitch },
            actors: [],
            attention: [],
          },
        }
        const file = `${park}-${name}-${metres}m`
        await writeFile(join(served, `${file}.json`), JSON.stringify(act))
        await page.goto(url(`index.html?headless=1&seed=1&state=look-station-far/${file}.json`))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
        await page.evaluate(() => window.__dino!.step(0))
        await page.screenshot({ path: join(out, `${file}.png`) })
        console.log(`${file}: ${building.asset} at ${building.at.x.toFixed(1)},${building.at.z.toFixed(1)}, stand ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
      }
    }
  }
})
