// Usage: node tools/actors/rise-frames.ts <out dir> <state files...> [--fps 24] [--script stand:2.5,back:4,stand:1] [--strafe 0]
// Round seven, step 2 (05 rule 4: "Stay in a raptor's sight a moment and it rises, shadows you and hisses; back off and it
// settles"): opens the built game at each state (tools/actors/eyes-stage.ts's `still` states: a pack feeding, facing you),
// plays the script (stand: hold still; back: walk backward; on: walk forward; fire: one shot where you look, then
// stand; each for its seconds, with `--strafe` held as
// a side step through all of it, so a watcher has something to follow), and writes every frame at `fps` with a line per
// frame: the time, the player's distance to the pack's nearest member, and each member's attention (state and sight clock)
// and drawn clip. The frames are <name>-<frame>.png; rise.txt holds the lines.
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const fps = Number(flag('--fps') ?? 24)
/** Half the frame's width in degrees at the tool's 16:9 window (NIGHT_PRINT.fovDegrees is the height's). */
const HALF_FRAME = (Math.atan(Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) * (16 / 9)) * 180) / Math.PI
const strafe = Number(flag('--strafe') ?? 0)
const script = (flag('--script') ?? 'stand:2.5,back:4,stand:1').split(',').map((s) => {
  const [what, seconds] = s.split(':')
  return { what: what as 'stand' | 'back' | 'on' | 'fire', seconds: Number(seconds) }
})
const values = new Set([flag('--fps'), flag('--script'), flag('--strafe')])
const [outDir, ...files] = args.filter((a, i) => !a.startsWith('--') && !(values.has(a) && args[i - 1]?.startsWith('--')))
if (!outDir || files.length === 0) throw new Error('usage: node tools/actors/rise-frames.ts <out dir> <state files...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const log = join(out, 'rise.txt')

await driveBuild(8 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'rise-states')
  await mkdir(served, { recursive: true })
  for (const file of files) {
    const name = basename(file, '.json')
    const staged = JSON.parse(await readFile(join(root, file), 'utf8')) as Extract<GameState, { act: 'breach' }>
    // Round sixteen: a state may name its pack (`_pack`, tools/actors/wound-stage.ts).
    const named = (staged as { _pack?: number })._pack
    const pack = named ?? staged.breach.actors.find((a) => a.mode !== 'dead' && a.pack !== null && Math.hypot(a.at.x - staged.breach.player.at.x, a.at.z - staged.breach.player.at.z) < 60)?.pack
    await writeFile(join(served, `${name}.json`), JSON.stringify(staged))
    await page.goto(url(`index.html?headless=1&seed=1&state=rise-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // Round eleven: a staged man's scene (save-stage.ts) comes with the rules' event as the view would hand it in its first frame.
    const save = await readFile(join(root, file.replace(/\.json$/, '.save.json')), 'utf8').catch(() => null)
    await page.evaluate((s) => void ((globalThis as { __fpGuardSave?: unknown }).__fpGuardSave = s === null ? undefined : JSON.parse(s)), save)
    await page.evaluate(() => [0, 1, 2].forEach(() => window.__dino!.step(0)))
    let frame = 0
    let t = 0
    for (const { what, seconds } of script) {
      const moveZ = what === 'back' ? -1 : what === 'on' ? 1 : 0
      for (let i = 0; i < Math.round(seconds * fps); i++) {
        const line = await page.evaluate(
          ([moveX, moveZ, dt, pack, fire, half]) => {
            const d = window.__dino!
            d.act({ hold: { moveX, moveZ, fire } })
            d.step(dt)
            const g = d.state().game
            if (g.act !== 'breach') return 'not a breach'
            const b = g.breach
            const v = d.view()
            const clips = new Map(v.screen === 'firstPerson' ? v.view.entities.map((e) => [e.key, e.clip]) : [])
            const members = b.actors.filter((a) => a.pack === pack)
            const gazed = (globalThis as { __fpGazed?: string[] }).__fpGazed ?? []
            const near = Math.min(...members.filter((a) => a.mode !== 'dead').map((a) => Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z)))
            return `${near.toFixed(1)} m | ${members
              .map((a) => {
                const att = b.attention[a.id]
                // Round sixteen: the second fight's phase (Actor.turned) and a wound, when the night has them.
                const turned = (a as { turned?: { phase: string } }).turned?.phase
                // Round eighteen: where it stands in the frame (degrees right of the look, `out` past the frame's half width)
                // and whether its eyes were drawn this frame (`eyes`, the view's __fpGazed).
                const cam = v.screen === 'firstPerson' ? v.view.camera : null
                const off = cam ? (((Math.atan2(a.at.x - cam.at.x, a.at.z - cam.at.z) - cam.yaw - Math.PI) * 180) / Math.PI + 900) % 360 - 180 : NaN
                const inFrame = Math.abs(off) <= half ? `${off.toFixed(0)}deg` : 'out'
                const eyes = gazed.includes(`actor:${a.id}`) ? ' eyes' : ''
                return `${a.id} ${a.mode}${turned ? `/${turned}` : ''}${a.damaged ? ' hurt' : ''} ${att?.state ?? '-'} ${(att?.noticed ?? 0).toFixed(2)} ${clips.get(`actor:${a.id}`) ?? '-'} ${Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z).toFixed(1)}m ${inFrame}${eyes}`
              })
              .join(' | ')}`
          },
          [strafe, moveZ, 1 / fps, pack ?? -1, what === 'fire' && i === 0, HALF_FRAME] as const,
        )
        t += 1 / fps
        const label = String(frame++).padStart(3, '0')
        await page.screenshot({ path: join(out, `${name}-${label}.png`), timeout: 300_000 })
        await appendFile(log, `${name} ${label} ${t.toFixed(2)} s ${what}: ${line}\n`)
      }
    }
    console.log(`${name}: ${frame} frames`)
  }
})
