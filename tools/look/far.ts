// Usage: node tools/look/far.ts [out dir, default .audit/r18/far] [--parks compact,sprawling,exposed] [--metres 15,25,40]
// Look round eighteen, step 2 (feel: "a raptor hit at 18 m in the dark is almost invisible"; R135 (1): a round must pass
// the body, so a player has to see where the body is, up and down): one raptor feeding and paying you no mind, `metres`
// straight ahead, on each reference park from two stands: `lit` (you in a lamp's light, litAt) and `dark` (you and
// every place it is put out of any). A stand is the nearest to where the map is taken with a clear line 42 m ahead
// (no collider, nothing standing taller than 0.3 m within half a metre of it), the sight held level on the line.
// The built page with its clock paused (Playwright's) and moved on by hand a sixtieth of a second at a time, as feel's
// tracer.ts: `still`, the frame before any shot, then `flash`, the frame after a press with the sight 0.6 m over its
// back (a miss, so it stands), and `after`, a quarter second later; and `empty`, the stand's still with nothing ahead. 1280
// x 800. Run it on a worker (on-worker.sh).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ActorAttention } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { cellOfWorld } from '../../src/core/ids.ts'
import { litAt } from '../../src/core/breach/sight.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from '../feel/night.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const out = join(root, args[0] && !args[0].startsWith('--') ? args[0] : '.audit/r18/far')
const parks = (flag('--parks') ?? 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const distances = (flag('--metres') ?? '15,25,40').split(',').map(Number)
await mkdir(out, { recursive: true })
const IGNORING: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
const FRAME_MS = 1000 / 60
const CLEAR = 42
const OVER_BACK = 2.1

type Stand = { at: { x: number; z: number }; yaw: number }

/** The nearest stand to the map's place with a clear line ahead, lit or dark as asked. */
function standOf(act: BreachAct, light: 'lit' | 'dark'): Stand | null {
  const { level, park } = act
  const colliders = levelColliders(level)
  const standing = breachScenery(level, park).entities.flatMap((e) => {
    const [w, h, l] = assetSpec(e.asset).size
    if (e.asset.startsWith('ground.') || h * e.scale <= 0.3) return []
    return [{ x: e.at.x, z: e.at.z, reach: (e.length ?? Math.max(w, l) * e.scale) / 2 }]
  })
  const near = (p: { x: number; z: number }, q: { x: number; z: number }) => {
    const [dx, dz] = [q.x - p.x, q.z - p.z]
    const length2 = dx * dx + dz * dz
    return standing.some((s) => {
      const t = Math.max(0, Math.min(1, ((s.x - p.x) * dx + (s.z - p.z) * dz) / length2))
      return Math.hypot(p.x + t * dx - s.x, p.z + t * dz - s.z) < s.reach + 0.5
    })
  }
  const start = act.breach.player.at
  const found: (Stand & { d: number })[] = []
  for (let r = 0; r <= 160; r += 4)
    for (let k = 0; k < Math.max(1, Math.round((2 * Math.PI * r) / 4)); k++) {
      const a = (2 * Math.PI * k) / Math.max(1, Math.round((2 * Math.PI * r) / 4))
      const at = { x: start.x + r * Math.cos(a), z: start.z + r * Math.sin(a) }
      if (cellOfWorld(at, level.cellWorldMetres) === null) continue
      if (raycast(colliders, at, { x: 1, z: 0 }, 0.6) !== null || raycast(colliders, at, { x: -1, z: 0 }, 0.6) !== null) continue
      if ((light === 'lit') !== litAt(level, at)) continue
      for (let j = 0; j < 16; j++) {
        const yaw = (2 * Math.PI * j) / 16
        const dir = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
        const far = { x: at.x + dir.x * CLEAR, z: at.z + dir.z * CLEAR }
        if (cellOfWorld(far, level.cellWorldMetres) === null) continue
        if (raycast(colliders, at, dir, CLEAR) !== null || near(at, far)) continue
        if (light === 'dark' && distances.some((m) => litAt(level, { x: at.x + dir.x * m, z: at.z + dir.z * m }))) continue
        found.push({ at, yaw, d: r })
        break
      }
      if (found.length > 0) return found[0]!
    }
  return null
}

await driveBuild(60 * 60, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.clock.install()
  for (const park of parks)
    for (const light of ['lit', 'dark'] as const) {
      const base = armedNight(park, 10, { alone: true, target: { kind: 'velociraptor', metres: 10 } })
      const stand = standOf(base, light)
      if (!stand) {
        console.log(`${park} ${light}: no stand with a clear ${CLEAR} m`)
        continue
      }
      // 0: the stand with nothing ahead, the ground the raptor's frames are measured against (far-contrast.ts).
      for (const metres of [0, ...distances]) {
        const raptor = base.breach.actors[0]!
        const at = { x: stand.at.x - Math.sin(stand.yaw) * metres, z: stand.at.z - Math.cos(stand.yaw) * metres }
        const act: BreachAct = {
          ...base,
          breach: {
            ...base.breach,
            player: { ...base.breach.player, at: stand.at, yaw: stand.yaw, pitch: 0 },
            actors: metres === 0 ? [] : [{ ...raptor, at, facing: stand.yaw + Math.PI / 2, mode: 'feeding', timer: 1e6 }],
            attention: metres === 0 ? [] : [IGNORING],
          },
        }
        await writeFile(join(root, 'dist', 'look-far.json'), JSON.stringify(act))
        await page.goto(url('index.html?state=look-far.json'))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
        await page.waitForFunction(() => window.__dino?.state().screen === 'firstPerson', undefined, { timeout: 0, polling: 200 })
        await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100)
        const box = await page.locator('canvas').first().boundingBox()
        if (!box) throw new Error('no canvas')
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
        await page.clock.runFor(3000)
        // The sight level on the line, then over its back for the shot.
        const turn = async (height: number) =>
          page.evaluate(({ height, eye, metres }) => {
            const g = window.__dino!.state().game
            if (g.act !== 'breach') throw new Error('not the breach')
            const p = g.breach.player
            const r = g.breach.actors[0]
            const yaw = r ? Math.atan2(-(r.at.x - p.at.x), -(r.at.z - p.at.z)) : p.yaw
            const d = r ? Math.hypot(r.at.x - p.at.x, r.at.z - p.at.z) : 0
            const pitch = Math.atan2(height - eye, d || metres)
            window.__dino!.act({ hold: { yawDelta: Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)), pitchDelta: pitch - p.pitch } })
            return { d, mode: r?.mode ?? 'none' }
          }, { height, eye: PLAYER.eyeHeight, metres })
        const level = await turn(PLAYER.eyeHeight)
        await page.clock.runFor(4 * FRAME_MS)
        await page.evaluate(() => void window.__dino!.act({ hold: { yawDelta: 0, pitchDelta: 0 } }))
        await page.clock.runFor(30 * FRAME_MS)
        const name = metres === 0 ? `${park}-${light}-empty` : `${park}-${light}-${metres}m`
        await page.screenshot({ path: join(out, `${name}-still.png`) })
        if (metres === 0) continue
        await turn(OVER_BACK)
        await page.clock.runFor(4 * FRAME_MS)
        await page.evaluate(() => void window.__dino!.act({ hold: { yawDelta: 0, pitchDelta: 0 } }))
        await page.mouse.down()
        await page.clock.runFor(FRAME_MS)
        await page.screenshot({ path: join(out, `${name}-flash.jpg`), type: 'jpeg', quality: 88 })
        await page.mouse.up()
        await page.clock.runFor(15 * FRAME_MS)
        await page.screenshot({ path: join(out, `${name}-after.jpg`), type: 'jpeg', quality: 88 })
        console.log(`${name}: stand ${stand.at.x.toFixed(1)},${stand.at.z.toFixed(1)} yaw ${stand.yaw.toFixed(2)}, raptor ${level.d.toFixed(1)} m ${level.mode}`)
      }
    }
})
