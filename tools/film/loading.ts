// The loading of the revolver filmed in the built game by night, as a player sees it: R held from the first second on.
//
//   node tools/film/loading.ts <out dir> [--from empty|two|one|rifle] [--loose 6] [--seconds 8.4] [--let 3.2] [--fire 3.2] [--pitch -0.1]
//
// loading.mp4 is the film; sheet.png sixteen of its frames, evenly from the press of R on, 320 wide each. `--let`: R let go of so many seconds after the press; `--fire`: a shot wanted then.
// It writes a take and has tools/film/film.ts shoot it (FILM_GL=swiftshader on a machine without a GPU). DRIVE_NO_BUILD=1 films the dist/ that is there.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Chamber } from '../../src/contract/ownHands.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const out = resolve(args[0] ?? '.audit/loading-film')
mkdirSync(out, { recursive: true })
// The film tool's own encoder is a Mac's.
if (process.platform !== 'darwin') process.env.FILM_CODEC ??= 'libx264'
/** `rifle`: that in his hands, five in its magazine, and R looks at it. */
const rifle = opt('from', 'empty') === 'rifle', live = { empty: 0, one: 1, two: 2 }[opt('from', 'empty')] ?? 0
const ticks = (seconds: string): number => Math.round(Number(seconds) * TICK_HZ)
/** Ticks before R goes down: the night has come up by then. */
const BEFORE = 45, all = ticks(opt('seconds', '8.4'))

const step = (state: GameState): GameState => { const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT }); if (!next.ok) throw new Error('the night refused an input'); return next.state }
let state: GameState = nightAtTheDoor('compact', undefined, { way: 'map', night: 'one' }).act
while (state.act === 'breach' && state.breach.opening !== null) state = step(state)
for (let i = 0; i < 2 * TICK_HZ; i++) state = step(state)
if (state.act !== 'breach') throw new Error('left the breach')
const b = state.breach, by = state.level.loose!.find((r) => r.what === 'rounds')!.at
const act: BreachAct = { ...state, breach: {
  ...b, rounds: rifle ? 5 : live, ...(rifle ? { mapNight: { ...b.mapNight!, gun: 'rifle' as const, holstered: { gun: 'pistol' as const, rounds: live } } } : {}), player: { ...b.player, at: { x: by.x + 0.6, z: by.z + 5 }, yaw: 0, pitch: Number(opt('pitch', '-0.1')) },
  // He has had the map up before: nothing tells him of its key.
  ...(b.map === null ? {} : { map: { ...b.map, heldOnce: true as const } }),
  // Nothing comes: it is his hands that are filmed.
  actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: a.at.x + 500, z: a.at.z } })),
  hands: { ...b.hands!, loose: Number(opt('loose', '6')), chambers: Array.from({ length: 6 }, (_, i): Chamber => (i < live ? 'live' : 'spent')) },
} }

const hold = (what: object): string => JSON.stringify({ b: 'js', js: `() => { window.__dino.act(${JSON.stringify(what)}) }` })
const run = (n: number): string => JSON.stringify({ b: 'run', looks: Array.from({ length: n }, () => [0, 0]) })
/** What is done, and at which tick after the press. */
const does: (readonly [number, object])[] = [[0, { hold: { open: true } }]]
if (args.includes('--let')) does.push([ticks(opt('let', '0')), { hold: { open: false } }])
if (args.includes('--fire')) does.push([ticks(opt('fire', '0')), { fire: true }])
// The page plays once its picture is clicked, as for a player; that click fires nothing.
const take = [JSON.stringify({ b: 'at', path: [[900, 160]] }), JSON.stringify({ b: 'down' }), run(2), JSON.stringify({ b: 'up' }), run(BEFORE - 3)]
does.forEach(([at, what], i) => take.push(hold(what), run((does[i + 1]?.[0] ?? all) - at)))
writeFileSync(join(out, 'take.jsonl'), take.join('\n') + '\n')

const sh = (command: string, ...of: string[]): void => { const { status } = spawnSync(command, of, { stdio: 'inherit', cwd: root }); if (status !== 0) throw new Error(`${command} ${of[0]} ended with ${status}`) }
await driveBuild(3600, async (_page, url) => {
  const served = join(root, 'dist', 'look-states')
  mkdirSync(served, { recursive: true })
  writeFileSync(join(served, 'loading.json'), JSON.stringify(act))
  const film = join(out, 'loading.mp4')
  // The page is served from this process: the film tool has to run beside it.
  const { spawn } = await import('node:child_process')
  const code = await new Promise((done) => spawn('node', ['tools/film/film.ts', 'shoot', url('index.html?seed=1&state=look-states/loading.json'), out, `${BEFORE}-${BEFORE + all}`, '-', film], { stdio: 'inherit', cwd: root }).on('close', done))
  if (code !== 0) throw new Error(`the film ended with ${code}`)
  sh('ffmpeg', '-y', '-loglevel', 'error', '-i', film, '-vf', `select='not(mod(n,${Math.floor(all / 16)}))',scale=320:180:flags=area,tile=4x4:padding=2`, '-frames:v', '1', join(out, 'sheet.png'))
  console.log(`${film} and sheet.png beside it`)
})
