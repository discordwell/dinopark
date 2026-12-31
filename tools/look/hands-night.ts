// His hands by night in the built game, each hold a picture or some, as a player sees them: 320 x 180 pictures of the night's, three wide each.
//   node tools/look/hands-night.ts <out dir> [--only hip,aim,...] [--sheet out.png] [--columns 4]        DRIVE_NO_BUILD=1 serves the dist/ that is there; run it several times side by side with an `--only` each.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Chamber } from '../../src/contract/ownHands.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { withNoScreen } from '../../src/core/breach/ownHands.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const out = resolve(args[0] ?? 'shots/hands-night')
mkdirSync(out, { recursive: true })

const step = (state: GameState): GameState => { const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT }); if (!next.ok) throw new Error('the night refused an input'); return next.state }
let state: GameState = nightAtTheDoor('compact', undefined, { way: 'map', night: 'one' }).act
while (state.act === 'breach' && state.breach.opening !== null) state = step(state)
for (let i = 0; i < 2 * TICK_HZ; i++) state = step(state)
if (state.act !== 'breach') throw new Error('left the breach')
const night: BreachAct = state, b = night.breach, by = night.level.loose!.find((r) => r.what === 'rounds')!.at, HERE: Vec2 = { x: by.x + 0.6, z: by.z + 5 }
const gun = (live: number): object => ({ rounds: live, hands: { ...b.hands!, loose: 6, chambers: Array.from({ length: 6 }, (_, i): Chamber => (i < live ? 'live' : 'spent')) } })
const RIFLE = { rounds: 7, mapNight: { ...b.mapNight!, gun: 'rifle' as const, holstered: { gun: 'pistol' as const, rounds: 6 } } }
/** Him there in that night with nothing about that could mind him: it is his hands that are looked at. */
const stands = (at: Vec2, yaw: number, pitch: number, more: object = {}): object => ({ ...night, breach: { ...b, ...gun(6), ...(b.map === null ? {} : { map: { ...b.map, heldOnce: true as const } }), actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: a.at.x + 500, z: a.at.z } })), player: { ...b.player, at, yaw, pitch }, ...more } })
/** A night whose levers stand out in the park, not in its halls: him before the first of them. */
const levers = ((): object => {
  let s: GameState = withNoScreen(withWay(nightAtTheDoor('compact').act, 'map'))
  while (s.act === 'breach' && s.breach.opening !== null) s = step(s)
  if (s.act !== 'breach') throw new Error('left the breach')
  const n = s, relay = n.level.relays.find((r) => r.zone === undefined && !n.breach.relaysOn[r.id])!, f = relay.facing ?? 0, at: Vec2 = { x: relay.box.x + 1.2 * Math.sin(f) + 0.1 * Math.cos(f), z: relay.box.z + 1.2 * Math.cos(f) - 0.1 * Math.sin(f) }
  return { ...n, breach: { ...n.breach, armed: true, actors: n.breach.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: a.at.x + 500, z: a.at.z } })), player: { ...n.breach.player, at, yaw: f, pitch: -0.12 } } }
})

/** What he does: keys held from a second on, seconds after the start; a key pressed; and when a picture is taken. */
interface Scene { /** The page needs its own time for it, seconds. */ readonly waits?: number; readonly state: object; readonly keys?: readonly (readonly [number, object])[]; readonly at: readonly number[] }
const SCENES: Readonly<Record<string, Scene>> = {
  hip: { state: stands(HERE, 0, -0.08), at: [0.8] },
  walk: { state: stands({ x: HERE.x, z: HERE.z + 3 }, 0, -0.05), keys: [[0.5, { hold: { moveZ: 1 } }]], at: [1.2] },
  crouch: { state: stands(HERE, 0, -0.08), keys: [[0.3, { hold: { crouch: true } }]], at: [1.4] },
  aim: { state: stands(HERE, 0, -0.03), keys: [[0.3, { hold: { aim: true } }]], at: [1.3] },
  loads: { state: stands(HERE, 0, -0.1, gun(2)), keys: [[0.4, { hold: { open: true } }]], at: [1.0, 1.75, 2.55, 2.95, 3.25] },
  rifle: { state: stands(HERE, 0, -0.08, RIFLE), at: [0.8] },
  rifleAim: { state: stands(HERE, 0, -0.03, RIFLE), keys: [[0.3, { hold: { aim: true } }]], at: [1.3] },
  magazine: { state: stands(HERE, 0, -0.1, RIFLE), keys: [[0.4, { hold: { open: true } }]], at: [0.85, 1.6] },
  // The print is made beside the page and laid on the sheet bit by bit, in the page's own time.
  map: { waits: 16, state: stands(HERE, 0, -0.1), keys: [[0.4, { hold: { map: true } }]], at: [6] },
  bar: { state: levers(), keys: [[0.9, { hold: { use: true } }]], at: [0.8, 1.5, 2.6] },
  lamp: { state: stands(HERE, 0, -0.08, { hands: { ...b.hands!, lamp: { on: true, at: b.tick - 200, told: true } } }), at: [0.8] },
  binds: { state: stands(HERE, 0.4, -0.12, { hurt: { at: b.tick - 900, by: 'fall' }, hands: { ...b.hands!, roll: true } }), keys: [[0.5, { hold: { use: true } }]], at: [0.45, 1.3, 2.2, 3.4] },
}
const only = opt('only', Object.keys(SCENES).join()).split(',')
for (const n of only) if (!(n in SCENES)) throw new Error(`no scene called ${n}: ${Object.keys(SCENES).join(' ')}`)
const taken: string[] = []
await driveBuild(3000, async (page, url) => {
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  for (const name of only) {
    const { state: from, keys = [], at, waits = 0 } = SCENES[name]!, file = `hands-${name}-${process.pid}.json`
    writeFileSync(join(root, 'dist', 'look-states', file), JSON.stringify(from))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    const run = (seconds: number): Promise<void> => page.evaluate((s) => { for (let t = 0; t < s - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, seconds)
    const all = [...keys.map(([t, what]) => ({ t, what })), ...at.map((t) => ({ t, what: null }))].sort((p, q) => p.t - q.t)
    let now = 0
    for (const { t, what } of all) {
      await run(t - now)
      if (what === null) for (let k = 0; k < 2 * waits; k++) { await page.waitForTimeout(500); await run(0.1) }
      now = t
      if (what !== null) { await page.evaluate((w) => window.__dino!.act(w as never), what); continue }
      const shot = join(out, `${name}-${String(Math.round(t * 100)).padStart(3, '0')}.png`)
      await page.screenshot({ path: shot, timeout: 300_000 })
      taken.push(shot)
    }
    console.log(`${name}: done`)
  }
})
const sheet = opt('sheet', '')
if (sheet !== '') spawnSync('montage', [...taken, '-tile', `${opt('columns', '4')}x`, '-geometry', '640x360+3+3', '-background', '#333', sheet], { stdio: 'inherit' })
