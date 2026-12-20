// Usage: node tools/actors/scene-frames.ts <state> [--fps 8] [--seconds 6] [--out dir] [--hold E|W] [--sheet name] [--turn deg] [--at x,z,yawDeg] [--css 'rules']
// The staged scenes on the built page at a laptop's frame rate (lane/actors round three): opens the built
// game at a saved breach state (a file under .audit/look-states, or a path), lets the game clock run in
// steps of 1/fps seconds, one draw per step as a browser at that frame rate draws, and photographs every
// draw (960x540) into --out (default .audit/scene). With --hold a key is held down the whole time (E: a
// relay's hold, if you stand at one). It prints each frame's clock and the rules' member hits, deaths and
// animals down as they land, and with --sheet writes every frame in a contact sheet (ImageMagick montage).
// --turn deg turns the player by that many degrees (positive to the left) before the first frame, as a
// stranger turns at a hiss. --at stands the player at world x, z looking along yaw (degrees), to look at a place.
// --turn-at s:deg[,s:deg] (round twenty) turns the player by deg (positive to the left) over half a second from s seconds
// in, with the mouse (a held yawDelta), as a player looking away turns round.
// --css adds style rules to the page (round eight: a proposal for the HUD drawn on real frames, for the lane that owns it).
// A state carrying `_coats` (entity key to coat name; tools/actors/coat-stage.ts) has those animals painted.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!stateArg) throw new Error('usage: node tools/actors/scene-frames.ts <state> [--fps 8] [--seconds 6]')
const stateFile = existsSync(stateArg) ? stateArg : join(root, '.audit', 'look-states', stateArg)
const fps = Number(flag('--fps') ?? 8)
const seconds = Number(flag('--seconds') ?? 6)
const out = join(root, flag('--out') ?? join('.audit', 'scene'))
const hold = flag('--hold')
const sheet = flag('--sheet')
const turn = Number(flag('--turn') ?? 0)
const standAt = flag('--at')?.split(',').map(Number)
const css = flag('--css')
const turnsAt = (flag('--turn-at') ?? '').split(',').filter((x) => x !== '').map((x) => x.split(':').map(Number) as [number, number])

await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  const state = JSON.parse(await readFile(stateFile, 'utf8')) as { breach?: { player: { yaw: number; at: { x: number; z: number } } } }
  if (state.breach && standAt) state.breach.player = { ...state.breach.player, at: { x: standAt[0]!, z: standAt[1]! }, yaw: ((standAt[2] ?? 0) * Math.PI) / 180 }
  if (state.breach) state.breach.player.yaw += (turn * Math.PI) / 180
  await writeFile(join(served, 'scene.json'), JSON.stringify(state))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/scene.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  // Round fourteen: a staged state's painted coats by entity key (tools/actors/coat-stage.ts), for the actors to dress.
  const coats = (state as { _coats?: Record<string, string> })._coats
  if (coats) await page.evaluate((c) => void ((globalThis as { __fpCoats?: Record<string, string> }).__fpCoats = c), coats)
  await page.evaluate(() => window.__dino!.step(0))
  if (css) await page.addStyleTag({ content: css })
  // The canvas takes the keys once it has been clicked into; a press on the HUD's edge fires nothing.
  if (hold) await page.keyboard.down(`Key${hold}`)
  const names: string[] = []
  let seen = 0
  for (let n = 0; n * (1 / fps) <= seconds + 1e-9; n++) {
    if (turnsAt.length > 0) {
      const t = n / fps
      const turning = turnsAt.find(([at]) => t >= at - 1e-9 && t < at + 0.5 - 1e-9)
      const yawDelta = turning ? (turning[1] * Math.PI) / 180 / 15 : 0
      await page.evaluate((y) => window.__dino!.act({ hold: { yawDelta: y } }), yawDelta)
    }
    if (n > 0) await page.evaluate((s) => window.__dino!.step(s), 1 / fps)
    const now = await page.evaluate((from) => {
      const g = window.__dino!.state().game
      if (g.act !== 'breach') return null
      const b = g.breach
      const hits = b.hits.slice(from).map((h) => `${h.takenBy === 'player' ? 'YOU' : `member ${h.takenBy}`}${h.died ? ' died' : ' lived'} by ${String(h.by)}`)
      return { clock: b.tick / 30, hits, count: b.hits.length, yaw: (b.player.yaw * 180) / Math.PI, alive: b.withYou.length }
    }, seen)
    if (!now) break
    seen = now.count
    const name = `${String(n).padStart(3, '0')}.png`
    await page.screenshot({ path: join(out, name) })
    names.push(name)
    console.log(`${name}  t ${now.clock.toFixed(2)} s  yaw ${now.yaw.toFixed(0)}  with you ${now.alive}${now.hits.length ? `  HIT ${now.hits.join('; ')}` : ''}`)
  }
  if (hold) await page.keyboard.up(`Key${hold}`)
  if (sheet) {
    execFileSync('montage', [...names.map((f) => join(out, f)), '-tile', '8x', '-geometry', '240x135+2+2', '-label', '%f', join(out, sheet)])
    console.log(`sheet ${join(out, sheet)}`)
  }
})
