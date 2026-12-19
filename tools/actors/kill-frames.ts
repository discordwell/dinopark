// Usage: node tools/actors/kill-frames.ts <state> [--fps 15] [--seconds 4] [--out dir] [--fire-after n] [--sheet name]
// Lane/actors round seventeen, step 1 (stranger W, night 612: "I fired at the screaming raptor in front of me and it went
// white and dropped dead, and at the same instant the third portrait got a red X; I never saw a guard run in or fall"): plays
// a saved breach state on the built page at a frame rate, as scene-frames.ts does, and `--fire-after n` draws after a man's
// save lands fires one round where the eye looks (a round meets an animal where it stood the quarter second before, R135 (2),
// so it meets the striker the scene has just taken). Each frame is photographed (960x540) and its clock, the rules' hits and
// animals down printed, with the man's drawn root (the scene's, read from the page's entity hook) when the page reports it.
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
if (!stateArg) throw new Error('usage: node tools/actors/kill-frames.ts <state> [--fps 15] [--seconds 4] [--fire-after n]')
const stateFile = existsSync(stateArg) ? stateArg : join(root, '.audit', 'look-states', stateArg)
const fps = Number(flag('--fps') ?? 15)
const seconds = Number(flag('--seconds') ?? 4)
const out = join(root, flag('--out') ?? join('.audit', 'kill'))
const fireAfter = flag('--fire-after') === null ? null : Number(flag('--fire-after'))
const sheet = flag('--sheet')

await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'kill.json'), await readFile(stateFile, 'utf8'))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/kill.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.evaluate(() => window.__dino!.step(0))
  const names: string[] = []
  let seen = (await page.evaluate(() => { const g = window.__dino!.state().game; return g.act === 'breach' ? g.breach.hits.length : 0 }))
  let savedAt: number | null = null
  for (let n = 0; n * (1 / fps) <= seconds + 1e-9; n++) {
    if (savedAt !== null && fireAfter !== null && n === savedAt + fireAfter) await page.evaluate(() => window.__dino!.act({ hold: { fire: true } }))
    if (n > 0) await page.evaluate((s) => window.__dino!.step(s), 1 / fps)
    const now = await page.evaluate((from) => {
      const g = window.__dino!.state().game
      if (g.act !== 'breach') return null
      const b = g.breach
      const hits = b.hits.slice(from).map((h) => `${h.takenBy === 'player' ? 'YOU' : `member ${h.takenBy}`}${h.died ? ' died' : ' lived'} by ${String(h.by)}`)
      const dead = b.actors.filter((a) => a.mode === 'dead').map((a) => a.id)
      return { clock: b.tick / 30, hits, count: b.hits.length, member: b.hits.slice(from).some((h) => h.takenBy !== 'player'), rounds: b.rounds, dead }
    }, seen)
    if (!now) break
    if (now.member && savedAt === null) savedAt = n
    seen = now.count
    const name = `${String(n).padStart(3, '0')}.png`
    await page.screenshot({ path: join(out, name) })
    names.push(name)
    console.log(`${name}  t ${now.clock.toFixed(2)} s  rounds ${now.rounds}  dead ${now.dead.join(',')}${now.hits.length ? `  HIT ${now.hits.join('; ')}` : ''}`)
  }
  if (sheet) {
    execFileSync('montage', [...names.map((f) => join(out, f)), '-tile', '8x', '-geometry', '240x135+2+2', '-label', '%f', join(out, sheet)])
    console.log(`sheet ${join(out, sheet)}`)
  }
})
