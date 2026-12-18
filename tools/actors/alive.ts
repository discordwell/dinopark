// Usage:
//   node tools/actors/alive.ts find <out dir> [--parks compact,sprawling,exposed] [--players screen,firstTimer] [--max 2]
//   node tools/actors/alive.ts frames <out dir> <state files or dirs...> [--seconds 10] [--fps 8] [--shots]
// "Nothing alive stands like a statue" (lane/actors round four, step 1), measured on the print.
// `find` plays the reference parks' nights with the scripted players (rules only) and keeps, per night, up to
// --max states of each kind: `pack` a fodder animal (raptor, dilophosaurus, compy) standing (feeding, resting,
// alert) 5 to 14 m from the player, `warn` one warning you (standing or shadowing) as far, `large` a large
// one standing 12 to 30 m off, and `far` a large one doing anything else 15 to 28 m off; the state is kept with the
// player turned to face it, named <park>-<player>-<second>-<kind>-<actor>.json.
// `frames` opens the built game at each state, lets the clock run --seconds in steps of 1/fps with the player
// still, and draws each step twice: without the eyes, and with the animals drawn at no size
// (window.__fpBare, src/game/fp/actors.ts). The print pixels that differ are the animals' bodies. A step
// counts as `changed` when that mask differs from the step before's in at least CHANGED print pixels, and
// `marked` when in at least MARKED of the body's pixels (a movement a player reads, not a breath). Only
// steps in which no animal within 30 m moved or changed mode in the rules, and the player neither moved nor
// was hit, count (standing steps): the
// share of those that changed is how much the drawing alone keeps the animal alive. Writes <out>/alive.json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

// The measure's own thresholds (a tool's, not the game's).
/** Print pixels by which the body's mask must differ from the step before to count as a change. */
const CHANGED = 3
/** A change a player reads as movement: this share of the body's print pixels differs from the step before. */
const MARKED = 0.05
/** A body of fewer print pixels than this is not in the frame to be read (as tools/actors/seen-frames.ts). */
const SEEN = 12
const PACK = new Set(['velociraptor', 'dilophosaurus', 'compy'])
const STANDING = new Set(['feeding', 'rest', 'alert'])
const KINDS = { pack: { from: 5, to: 14 }, warn: { from: 5, to: 14 }, large: { from: 12, to: 30 }, far: { from: 15, to: 28 } } as const
const NIGHT_SECONDS_MAX = 30 * 60

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const plain = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const [mode, outArg, ...given] = plain
if ((mode !== 'find' && mode !== 'frames') || !outArg) throw new Error('usage: node tools/actors/alive.ts find|frames <out dir> ...')
const out = join(root, outArg)

if (mode === 'find') {
  mkdirSync(out, { recursive: true })
  const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
  const players = (flag('--players')?.split(',') ?? ['screen', 'firstTimer']) as BreachProfile[]
  const max = Number(flag('--max') ?? 2)
  for (const park of parks) {
    const { act } = cutAt(buildReferencePark(park))
    for (const profile of players) {
      let state: GameState = act
      let mind: BotMind = FRESH_MIND
      const kept = { pack: 0, warn: 0, large: 0, far: 0 }
      const used = new Set<number>()
      for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ && Object.values(kept).some((k) => k < max); tick++) {
        const b = state.breach
        if (tick % TICK_HZ === 0 && b.opening === null && b.player.inside === null) {
          const p = b.player.at
          for (const a of b.actors) {
            const warning = b.attention[a.id]?.state === 'warning'
            if (used.has(a.id) || a.busy || a.mode === 'dead') continue
            // A large one met anywhere 15 to 28 m off, whatever it does (round four, step 4: tools/actors/edge.ts).
            const kind = !PACK.has(a.kind) ? (STANDING.has(a.mode) ? 'large' : 'far') : !(STANDING.has(a.mode) || (warning && a.mode === 'stalk')) ? null : warning ? 'warn' : 'pack'
            if (kind === null) continue
            const m = Math.hypot(a.at.x - p.x, a.at.z - p.z)
            if (kept[kind] >= max || m < KINDS[kind].from || m > KINDS[kind].to) continue
            used.add(a.id)
            kept[kind]++
            const yaw = Math.atan2(-(a.at.x - p.x), -(a.at.z - p.z))
            const turned: BreachAct = { ...state, breach: { ...b, player: { ...b.player, yaw, pitch: 0 } } }
            const name = `${park}-${profile}-${String(tick / TICK_HZ).padStart(4, '0')}-${kind}-${a.id}`
            writeFileSync(join(out, `${name}.json`), JSON.stringify(turned))
            console.log(`${name}: ${a.kind} ${a.mode} at ${m.toFixed(1)} m`)
          }
        }
        const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
        mind = step.mind
        const next = advanceGame(state, { act: 'breach', input: step.input })
        if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
        state = next.state
      }
    }
  }
} else {
  const fps = Number(flag('--fps') ?? 8)
  const seconds = Number(flag('--seconds') ?? 10)
  const shots = args.includes('--shots')
  await mkdir(out, { recursive: true })
  const files: string[] = []
  for (const g of given) {
    if (g.endsWith('.json')) files.push(join(root, g))
    else for (const f of (await readdir(join(root, g))).filter((f) => f.endsWith('.json')).sort()) files.push(join(root, g, f))
  }
  const results: { name: string; steps: number; standing: number; changed: number; marked: number; share: number; markedShare: number; meanMoved: number; bodyMedian: number; bodies: number[]; shares: number[] }[] = []
  await driveBuild(6 * 3600, async (page, url) => {
    const served = join(root, 'dist', 'alive-states')
    await mkdir(served, { recursive: true })
    for (const file of files) {
      const name = basename(file, '.json')
      await writeFile(join(served, `${name}.json`), await readFile(file))
      await page.goto(url(`index.html?headless=1&seed=1&state=alive-states/${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      const frameDir = join(out, name)
      if (shots) await mkdir(frameDir, { recursive: true })
      let before: string | null = null
      let rules: string | null = null
      let steps = 0, standing = 0, changed = 0, marked = 0
      const bodies: number[] = []
      const shares: number[] = []
      for (let n = 0; n * (1 / fps) <= seconds + 1e-9; n++) {
        const now = await page.evaluate((s) => {
          window.__dino!.step(s)
          const g = window.__dino!.state().game
          if (g.act !== 'breach') return null
          const b = g.breach
          const p = b.player.at
          // What the rules say of every animal within 30 m (where it stands and what it does, to the centimetre),
          // and of the eye (where you stand and look, and the hits that turn the view to a member).
          const eye = `${p.x.toFixed(2)},${p.z.toFixed(2)},${b.player.yaw.toFixed(3)},${b.hits.length}`
          return `${eye} ${b.actors.filter((a) => Math.hypot(a.at.x - p.x, a.at.z - p.z) < 30).map((a) => `${a.id}:${a.mode}:${a.at.x.toFixed(2)},${a.at.z.toFixed(2)}`).join(' ')}`
        }, n === 0 ? 0 : 1 / fps)
        if (now === null) break
        const png: string[] = []
        for (const bare of ['eyes', 'animals'] as const) {
          await page.evaluate((b) => {
            ;(globalThis as { __fpBare?: string }).__fpBare = b
            window.__dino!.step(0)
          }, bare)
          const shot = await page.screenshot({ ...(shots && bare === 'eyes' ? { path: join(frameDir, `${String(n).padStart(3, '0')}.png`) } : {}) })
          png.push(`data:image/png;base64,${shot.toString('base64')}`)
        }
        await page.evaluate(() => {
          ;(globalThis as { __fpBare?: string }).__fpBare = undefined
        })
        // The body's mask on the print (one print pixel is 3 x 3 of the 960 x 540 shot), and how many of its pixels differ from the step before's.
        const drawn: { mask: string; body: number; moved: number } = await page.evaluate(async ([a, b, prev]) => {
          const pixels = async (data: string) => {
            const image = new Image()
            image.src = data
            await image.decode()
            const canvas = new OffscreenCanvas(image.width, image.height)
            const ctx = canvas.getContext('2d')!
            ctx.drawImage(image, 0, 0)
            return { w: image.width, h: image.height, d: ctx.getImageData(0, 0, image.width, image.height).data }
          }
          const [pa, pb] = [await pixels(a!), await pixels(b!)]
          const W = Math.floor(pa.w / 3), H = Math.floor(pa.h / 3)
          let bits = ''
          let body = 0, moved = 0
          for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
              const i = ((y * 3 + 1) * pa.w + x * 3 + 1) * 4
              const on = Math.abs(pa.d[i]! - pb.d[i]!) + Math.abs(pa.d[i + 1]! - pb.d[i + 1]!) + Math.abs(pa.d[i + 2]! - pb.d[i + 2]!) > 24
              bits += on ? '1' : '0'
              if (on) body++
              if (prev && (prev[bits.length - 1] === '1') !== on) moved++
            }
          return { mask: bits, body, moved }
        }, [png[0]!, png[1]!, before] as const)
        const { mask, body, moved } = drawn
        if (before !== null) {
          steps++
          if (now === rules) {
            standing++
            if (moved >= CHANGED) changed++
            if (body >= SEEN && moved >= MARKED * body) marked++
            shares.push(body ? moved / body : 0)
          }
        }
        bodies.push(body)
        before = mask
        rules = now
      }
      bodies.sort((x, y) => x - y)
      const mean = shares.reduce((x, y) => x + y, 0) / Math.max(1, shares.length)
      const r = { name, steps, standing, changed, marked, share: standing ? changed / standing : 0, markedShare: standing ? marked / standing : 0, meanMoved: mean, bodyMedian: bodies[Math.floor(bodies.length / 2)] ?? 0, bodies, shares }
      results.push(r)
      console.log(`${name}: ${steps} steps, ${standing} standing; outline changed by ${CHANGED}+ print pixels in ${changed} (${Math.round(100 * r.share)}%), by ${100 * MARKED}%+ of the body in ${marked} (${Math.round(100 * r.markedShare)}%); mean change ${(100 * mean).toFixed(1)}% of the body; body median ${r.bodyMedian} print pixels`)
    }
  })
  writeFileSync(join(out, 'alive.json'), JSON.stringify(results, null, 1))
  const all = results.filter((r) => r.standing > 0 && r.bodyMedian > 0)
  const sum = (f: (r: (typeof all)[number]) => number) => all.reduce((s, r) => s + f(r), 0)
  const pct = (n: number) => Math.round((100 * n) / Math.max(1, sum((r) => r.standing)))
  console.log(`all: ${all.length} states, standing steps ${sum((r) => r.standing)}, changed by ${CHANGED}+ px ${sum((r) => r.changed)} (${pct(sum((r) => r.changed))}%), by ${100 * MARKED}%+ of the body ${sum((r) => r.marked)} (${pct(sum((r) => r.marked))}%)`)
}
