// Usage: node tools/look/comes-film.ts OUT --night=6/20/0.0.0.0.0.0 --name=large [--player=squares] [--keep=DIR] [--parts=3] [--states=310,315] [--dry]
// The animal that comes along its fence (R381), filmed as a player has it: he comes up the road at a walk, looks over to the fence, goes by with it beside him, and looks back once. The walk is directed here by the game's own rules and its
// own reading of keys and mouse, and written down as a take of tools/film/film.ts, which plays it on the built page and films it; the page must end where the rules here did, or the film is of something else, and it says so. Nobody hunts on
// that road. Into OUT: film-NAME.mp4, with the game's sound, and film-NAME.txt, a line for each half second: where he is, where it is and what it does, how fast it went and how fast it turned. `--dry`: that alone. `--states`: the night as it stands at those ticks, into dist/look-states/film-NAME-TICK.json, to
// look at one picture of the film on the page.
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { yourEye } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { metresOf, offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { inGateFrame } from '../../src/core/journey/shutGates.ts'
import { breachInput, createInput, crouchKeyOf } from '../../src/game/tech/input.ts'
import { driveBuild, root } from '../drive.ts'
import { roadOf } from './comesRoad.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'comes-film'), name = flags.get('name') ?? 'one'
/** Metres before the gate, along it, where he begins and where the film ends; the page's ticks from the click that begins it to the first of the hand's; mouse pixels a radian. */
const FROM = 57, TO = -31, LEAD = 5, PX = 1 / 0.0025
const CODES: Readonly<Record<string, string>> = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD' }
const TOWARD: Readonly<Record<number, readonly string[]>> = { 0: ['w'], 1: ['w', 'a'], 2: ['a'], 3: ['s', 'a'], 4: ['s'], [-1]: ['w', 'd'], [-2]: ['d'], [-3]: ['s', 'd'], [-4]: ['s'] }
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)), away = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const plain = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)

const road = roadOf(flags.get('night')!, { player: flags.get('player'), keep: flags.get('keep'), before: FROM, hunters: 'gone' }), { gate } = road, line = road.act.level.road!.lines[gate.arm]!, tall = assetSpec(SPECIES[gate.dear!.species].asset).size[1]
const start = JSON.parse(JSON.stringify(road.act, plain)) as BreachAct, x = (p: Vec2): number => inGateFrame(gate, p).x * gate.from

const input = createInput(), beats: object[] = [{ b: 'at', path: [[640, 360]] }, { b: 'run', looks: [[0, 0], [0, 0], [0, 0]] }, { b: 'down' }, { b: 'run', looks: [[0, 0], [0, 0]] }, { b: 'up' }, { b: 'run', looks: [[0, 0], [0, 0], [0, 0]] }]
const where = (a: BreachAct): string => `night ${a.breach.tick} at ${a.breach.player.at.x.toFixed(2)},${a.breach.player.at.z.toFixed(2)} facing ${a.breach.player.yaw.toFixed(3)}`
const WHERE = "() => { const b = window.__dino.state().game.breach; return 'night ' + b.tick + ' at ' + b.player.at.x.toFixed(2) + ',' + b.player.at.z.toFixed(2) + ' facing ' + b.player.yaw.toFixed(3) }"
let act = start, held: readonly string[] = [], looks: [number, number][] = [], ticks = 9
const flush = (): void => { if (looks.length > 0) beats.push({ b: 'run', looks }); looks = [] }
const step = (): void => {
  const r = advanceBreach(act, breachInput(act.breach, input.take(crouchKeyOf(act.breach))))
  if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on to something else')
  act = r.state
}
for (let i = 0; i < LEAD; i++) step()
const log: string[] = [], stills = (flags.get('states') ?? '').split(',').map(Number)
let [vy, vp, ry, rp] = [0, 0, 0, 0], was = act.breach.dears?.[0], [went, turned, most] = [0, 0, 0]
for (let i = 0; i < 40 * 30; i++) {
  const { player } = act.breach, { at } = player, me = yourEye(act.level, player), d = act.breach.dears?.[0], far = x(at)
  if (far < TO) break
  // Along the road, but over to the fence as he comes up to it, at the animal while it is beside him in the open, and back once.
  const s = offLine(line, at).along, ahead = pointAlong(line, Math.min(metresOf(line), s + 14)).at, open = d !== undefined && Math.abs(x(d.at)) > 12
  const looksAt = open && ((far < 47 && far > 40) || (far < 34 && far > 11) || (far < -19 && far > -27)) ? d.at : undefined, to = looksAt ?? ahead
  const yaw = away(at, to), pitch = Math.atan2(groundAt(act.level, to) + (looksAt === undefined ? 1.3 : tall * 0.5) - me.y, Math.hypot(to.x - at.x, to.z - at.z))
  const next = pointAlong(line, Math.min(metresOf(line), s + 4)).at, want = TOWARD[Math.round(wrap(away(at, next) - player.yaw) / (Math.PI / 4))]!
  for (const k of held) if (!want.includes(k)) { flush(); beats.push({ b: 'ku', k }); input.release(CODES[k]!) }
  for (const k of want) if (!held.includes(k)) { flush(); beats.push({ b: 'kd', k }); input.press(CODES[k]!, false) }
  held = want
  // A critically damped spring to where he would look, no faster than an easy turn of the head; mouse pixels, whole ones, what is left over carried on.
  const w = 3.2, dt = 1 / 30, cap = (110 * Math.PI) / 180
  vy = Math.max(-cap, Math.min(cap, vy + (w * w * wrap(yaw - player.yaw) - 2 * w * vy) * dt))
  vp = Math.max(-cap, Math.min(cap, vp + (w * w * (pitch - player.pitch) - 2 * w * vp) * dt))
  ry += -vy * dt * PX; rp += -vp * dt * PX
  const [dx, dy] = [Math.round(ry), Math.round(rp)]
  ry -= dx; rp -= dy
  looks.push([dx, dy])
  if (dx !== 0 || dy !== 0) input.look(dx, dy)
  step()
  ticks++
  if (stills.includes(ticks)) { mkdirSync(join(root, 'dist', 'look-states'), { recursive: true }); writeFileSync(join(root, 'dist', 'look-states', `film-${name}-${ticks}.json`), JSON.stringify(act, plain)) }
  const now = act.breach.dears?.[0]
  if (now !== undefined && was !== undefined) { went += Math.hypot(now.at.x - was.at.x, now.at.z - was.at.z); const t = Math.abs(wrap(now.facing - was.facing)); turned += t; most = Math.max(most, t * 30) }
  was = now
  if (i % 15 === 14) {
    const g = now === undefined ? undefined : inGateFrame(gate, now.at), him = now === undefined ? 0 : Math.abs(wrap(Math.atan2(at.x - now.at.x, at.z - now.at.z) - now.facing))
    log.push(`${(i / 30).toFixed(1)} s [${ticks}]: he ${far.toFixed(1)} m before the gate, ${looksAt === undefined ? 'looks along the road' : 'looks at it'}; ${g === undefined ? 'nobody' : `it ${now!.does} at ${(g.x * gate.from).toFixed(1)}, ${g.z.toFixed(1)}, ${(went * 2).toFixed(1)} m/s, turned ${((turned * 180) / Math.PI).toFixed(0)} deg, at most ${((most * 180) / Math.PI).toFixed(0)} a second, ${((him * 180) / Math.PI).toFixed(0)} deg off him`}`)
    ;[went, turned, most] = [0, 0, 0]
  }
}
for (const k of held) { flush(); beats.push({ b: 'ku', k }) }
flush()
beats.push({ b: 'js', js: WHERE })
mkdirSync(out, { recursive: true })
writeFileSync(join(out, `film-${name}.txt`), [`${road.name}: ${gate.area}, ${gate.dear!.name}, ${gate.dear!.species}; ticks 9 to ${ticks}, ${((ticks - 9) / 30).toFixed(1)} s`, ...log, `ends: ${where(act)}`].join('\n') + '\n')
console.log(readFileSync(join(out, `film-${name}.txt`), 'utf8'))
if (flags.has('dry')) process.exit(0)

/** A tool or ffmpeg, its words kept. */
const run = (cmd: string, args: readonly string[], env: Readonly<Record<string, string>> = {}): Promise<string> => new Promise((done, no) => {
  const c = spawn(cmd, args, { cwd: root, env: { ...process.env, ...env } })
  let said = ''
  for (const o of [c.stdout, c.stderr]) o.on('data', (b: Buffer) => { said += b.toString() })
  c.on('close', (e) => (e === 0 ? done(said) : no(new Error(`${cmd} ${args[0]} ended with ${e}: ${said.slice(-800)}`))))
})
await driveBuild(3600, async (_, url) => {
  const served = join(root, 'dist', 'look-states'), parts = Number(flags.get('parts') ?? 3), GL = { FILM_GL: 'swiftshader', FILM_CODEC: 'libx264', FILM_SCALE: '1' }, address = url(`index.html?seed=1&state=look-states/film-${name}.json`)
  mkdirSync(served, { recursive: true })
  writeFileSync(join(served, `film-${name}.json`), JSON.stringify(start))
  const cuts = Array.from({ length: parts + 1 }, (_k, i) => Math.round(9 + ((ticks - 9) * i) / parts)), file = (s: string): string => join(out, `${name}-${s}`)
  const said = await Promise.all(cuts.slice(1).map((to, i) => {
    const take = file(`take-${i}`)
    mkdirSync(take, { recursive: true })
    writeFileSync(join(take, 'take.jsonl'), beats.map((b) => JSON.stringify(b)).join('\n') + '\n')
    return run('node', ['tools/film/film.ts', 'shoot', address, take, `${cuts[i]}-${to}`, '-', file(`${i}.mp4`)], GL)
  }))
  const take = file('take-0'), tape = await run('node', ['tools/film/film.ts', 'tape', address, take, file('tape.json')], GL)
  console.log(tape.includes(where(act)) ? 'the page ends where the rules did' : `NOT THE SAME WALK: the rules end ${where(act)}; the page said ${tape.slice(-400)}`)
  console.log(said.map((s) => s.trim().split('\n').at(-1)).join('\n'))
  await run('node', ['tools/film/sound.ts', file('tape.json'), out, `9-${ticks}`])
  writeFileSync(file('parts.txt'), cuts.slice(1).map((_k, i) => `file '${file(`${i}.mp4`)}'`).join('\n'))
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', file('parts.txt'), '-i', join(out, `9-${ticks}.wav`), '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', join(out, `film-${name}.mp4`)])
})
process.exit()
