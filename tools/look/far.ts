// Usage: node tools/look/far.ts [out dir, default .audit/r18/far] [--parks compact,sprawling,exposed] [--metres 15,25,40] [--turn 90]
// Look round eighteen, step 2 (feel: "a raptor hit at 18 m in the dark is almost invisible"; R135 (1): a round must pass
// the body, so a player has to see where the body is, up and down): one raptor stalking at you, `metres` straight
// ahead, on each reference park from two stands: `lit` (you in a lamp's light, litAt) and `dark` (you and every place
// it is put out of any). A stand is the nearest to where the map is taken with a clear line 42 m ahead (no collider,
// nothing standing taller than 0.3 m within half a metre of it), the sight held level on its middle.
// Each state is drawn on the built page with no time passing (`?headless=1`, window.__dino.step(0), as actors'
// body-frames.ts), so nothing moves between the frames: `still`, and `flash`, the same frame on the shot's first
// instant (the rifle's cooldown full: its fire clip at 0), and `unlit`, that instant without the flash's light
// (window.__fpNoFlash: the shot as it was drawn before round eighteen); each as it is (`<name>-<still|flash>.png`), with the
// animals at no size (`-ground.png`, the ground behind) and with every animal flat magenta (`-mask.png`). Also `empty`,
// the stand with nothing ahead. 1280 x 800. far-contrast.ts reads them. Run it on a worker (on-worker.sh).
// Look round thirty-one, step 3: `--turn` degrees, the player turned that far right after the stand is found, so the
// raptor stalks from out of the frame (RED_WASH: today's red edge), the `still` frames alone.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ActorAttention } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { AMMO, PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { cellOfWorld, tickOf } from '../../src/core/ids.ts'
import { litAt } from '../../src/core/breach/sight.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { SET } from '../../src/core/view/opening.ts'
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
const turn = (Number(flag('--turn') ?? '0') * Math.PI) / 180
await mkdir(out, { recursive: true })
const IGNORING: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
const CLEAR = 42
/** The raptor's middle, metres up, where the sight is held. */
const MIDDLE = 0.8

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
  const served = join(root, 'dist', 'look-far')
  await mkdir(served, { recursive: true })
  for (const park of parks)
    for (const light of ['lit', 'dark'] as const) {
      const base = armedNight(park, 10, { alone: true, target: { kind: 'velociraptor', metres: 10 } })
      const stand = standOf(base, light)
      if (!stand) {
        console.log(`${park} ${light}: no stand with a clear ${CLEAR} m`)
        continue
      }
      // 0: the stand with nothing ahead.
      for (const metres of [0, ...distances]) {
        const raptor = base.breach.actors[0]!
        const at = { x: stand.at.x - Math.sin(stand.yaw) * metres, z: stand.at.z - Math.cos(stand.yaw) * metres }
        const pitch = metres === 0 ? 0 : Math.atan2(MIDDLE - PLAYER.eyeHeight, metres)
        // `unlit`: the shot's instant as it was before round eighteen, without the flash's light (window.__fpNoFlash).
        for (const shot of turn === 0 ? (['still', 'unlit', 'flash'] as const) : (['still'] as const)) {
          const act: BreachAct = {
            ...base,
            breach: {
              ...base.breach,
              player: { ...base.breach.player, at: stand.at, yaw: stand.yaw - turn, pitch, cooldown: shot !== 'still' ? Math.round(AMMO.fireSeconds * TICK_HZ) : 0 },
              actors: metres === 0 ? [] : [{ ...raptor, at, facing: stand.yaw + Math.PI, mode: 'stalk', timer: 0 }],
              // Turned (round thirty-one), it comes for you: hostile by its sight, its eyes marked, so today's red edge shows.
              attention: metres === 0 ? [] : [turn === 0 ? IGNORING : { ...IGNORING, state: 'hostile', seconds: 10, by: 'sight' }],
              // Past the door's map beat (the map up in both hands, the rifle put away, SET.mapRaisedSeconds).
              tick: tickOf(base.breach.tick + (SET.mapRaisedSeconds + 1) * TICK_HZ),
            },
          }
          const name = `${park}-${light}-${metres === 0 ? 'empty' : `${metres}m`}-${shot}${turn === 0 ? '' : `-turned`}`
          await writeFile(join(served, `${name}.json`), JSON.stringify(act))
          await page.goto(url(`index.html?headless=1&seed=1&state=look-far/${name}.json`))
          await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
          await page.evaluate((unlit) => void ((globalThis as { __fpNoFlash?: boolean }).__fpNoFlash = unlit), shot === 'unlit')
          // The mask last: it leaves the animals magenta until the page is loaded again.
          for (const bare of [null, 'animals', 'mask'] as const) {
            if (metres === 0 && bare !== null) continue
            await page.evaluate((b) => {
              ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
              window.__dino!.step(0)
            }, bare)
            await page.screenshot({ path: join(out, `${name}${bare === null ? '' : bare === 'animals' ? '-ground' : '-mask'}.png`) })
          }
        }
        console.log(`${park}-${light}-${metres}m: stand ${stand.at.x.toFixed(1)},${stand.at.z.toFixed(1)} yaw ${stand.yaw.toFixed(2)}`)
      }
    }
})
