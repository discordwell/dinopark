// Usage: node tools/actors/bred-frames.ts <out dir> [--area landing] [--seed 5] [--days 16] velociraptor:9 triceratops:6 ...
// Animals of their own met on the real page at night (R307): the night on the island `?areas=1&bred=1` opens, a while out of
// the door, the player stood so many metres from one loose animal of each kind named, with a clear line to it, looking at it.
// Writes <kind>-<metres>.png, a second after it is stood there, and says what stands in it.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { zoneNamed } from '../../src/core/testing/isleWith.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { wellBred } from '../../src/core/testing/wellBred.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { createNightPlay } from '../play/nightPlay.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const [out = 'shots', ...asked] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const seed = Number(flag('--seed', '5'))
const { isle, id } = zoneNamed(wellBred(playIsle(seed, landingZoo(seed), 'sensible', Number(flag('--days', '16'))).isle), flag('--area', 'landing'))
const cut = cutArea(isle, id)
if (!cut) throw new Error('no night there')
const play = createNightPlay({ start: withOneNight(atTheDoor(cut.act), { built: cut.park }), park: 'bred', seed, out: null })
play.act([], 14 * TICK_HZ)
const act = play.state as BreachAct, b = act.breach, colliders = levelColliders(act.level)
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

await mkdir(resolve(out), { recursive: true })
await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const ask of asked) {
    const [kind, far] = ask.split(':') as [string, string], metres = Number(far)
    const stand = b.actors.filter((a) => a.kind === kind && a.mode !== 'dead').flatMap((a) => Array.from({ length: 36 }, (_, i) => {
      const turn = (2 * Math.PI * i) / 36, at = { x: a.at.x + Math.sin(turn) * metres, z: a.at.z + Math.cos(turn) * metres }, dir = { x: (a.at.x - at.x) / metres, z: (a.at.z - at.z) / metres }
      const shut = raycast(colliders, at, { x: 1, z: 0 }, 0.5) ?? raycast(colliders, at, { x: -1, z: 0 }, 0.5) ?? raycast(colliders, at, dir, metres - 1, (c) => c.blocksSight)
      return shut ? null : { a, at }
    })).find((s) => s !== null)
    if (!stand) { console.log(`${ask}: none stands clear`); continue }
    const staged: BreachAct = { ...act, breach: { ...b, map: b.map === null ? null : { ...b.map, raisedSeconds: 0 }, player: { ...b.player, at: stand.at, yaw: yawToward(stand.at, stand.a.at), pitch: 0 } } }
    const near = breachView(staged, []).entities.filter((e) => e.asset.startsWith('animal.') && Math.hypot(e.at.x - stand.at.x, e.at.z - stand.at.z) < 26)
    console.log(`${ask}: ${near.map((e) => `${e.key} ${e.asset} ${Math.hypot(e.at.x - stand.at.x, e.at.z - stand.at.z).toFixed(0)} m, ${e.traits ? [...e.traits.markings, ...e.traits.crowns].map((t) => `${t.what} ${t.n}`).join(' ') : 'plain'}`).join('; ')}`)
    await writeFile(join(served, 'bred.json'), JSON.stringify(staged))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/bred.json'))
    await page.waitForFunction(() => (window as unknown as { __dino?: { ready: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < 12; i++) await page.evaluate(() => (window as unknown as { __dino: { step(s: number): void } }).__dino.step(1 / 12))
    await page.screenshot({ path: join(resolve(out), `${kind}-${far}.png`) })
  }
})
