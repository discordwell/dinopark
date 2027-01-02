/**
 * A walk through the night directed by the game's own rules and its own reading of keys and mouse, and written down as a take of tools/film/film.ts, which plays it on the built page and films it with its sound. The page must end
 * where the rules here did, or the film is of something else, and it says so. (comes-film.ts, last-minute.ts.)
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct, EndingAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { Spot, Vec2 } from '../../src/core/geom/vec2.ts'
import { yourEye } from '../../src/core/ground/sight.ts'
import { breachInput, createInput, crouchKeyOf } from '../../src/game/tech/input.ts'
import { driveBuild, root } from '../drive.ts'

/** The page's ticks from the click that begins it to the first of the hand's; the first tick that is filmed; mouse pixels a radian. */
const LEAD = 5, FIRST = 9, PX = 1 / 0.0025
const CODES: Readonly<Record<string, string>> = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD' }
const TOWARD: Readonly<Record<number, readonly string[]>> = { 0: ['w'], 1: ['w', 'a'], 2: ['a'], 3: ['s', 'a'], 4: ['s'], [-1]: ['w', 'd'], [-2]: ['d'], [-3]: ['s', 'd'], [-4]: ['s'] }
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)), away = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
export const plain = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)
const where = (a: BreachAct): string => `night ${a.breach.tick} at ${a.breach.player.at.x.toFixed(2)},${a.breach.player.at.z.toFixed(2)} facing ${a.breach.player.yaw.toFixed(3)}`
const WHERE = "() => { const b = window.__dino.state().game.breach; return b === undefined ? 'over' : 'night ' + b.tick + ' at ' + b.player.at.x.toFixed(2) + ',' + b.player.at.z.toFixed(2) + ' facing ' + b.player.yaw.toFixed(3) }"

/** Where he looks, and where his feet go; `goes` null: they stand. */
export interface Aim { readonly looks: Spot; readonly goes: Vec2 | null }
export interface Walk { readonly start: BreachAct; readonly beats: readonly object[]; readonly ticks: number; readonly ends: string; readonly over?: EndingAct }

/** `aim`: what he does at each tick; null: that is the end. `each`: after every tick, its number on the page. `after`: so many ticks more once the night is over. */
export function directed(from: BreachAct, aim: (act: BreachAct, i: number) => Aim | null, each: (act: BreachAct, tick: number, i: number) => void = () => {}, after = 0): Walk {
  const start = JSON.parse(JSON.stringify(from, plain)) as BreachAct, input = createInput(), beats: object[] = [{ b: 'at', path: [[640, 360]] }, { b: 'run', looks: [[0, 0], [0, 0], [0, 0]] }, { b: 'down' }, { b: 'run', looks: [[0, 0], [0, 0]] }, { b: 'up' }, { b: 'run', looks: [[0, 0], [0, 0], [0, 0]] }]
  let act = start, held: readonly string[] = [], looks: [number, number][] = [], ticks = FIRST, over: EndingAct | undefined, [vy, vp, ry, rp] = [0, 0, 0, 0]
  const flush = (): void => { if (looks.length > 0) beats.push({ b: 'run', looks }); looks = [] }
  const step = (): boolean => {
    const r = advanceBreach(act, breachInput(act.breach, input.take(crouchKeyOf(act.breach))))
    if (r.ok && r.state.act === 'ending') { over = r.state; return false }
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on to something else')
    act = r.state
    return true
  }
  for (let i = 0; i < LEAD; i++) step()
  for (let i = 0; i < 180 * 30; i++) {
    const { player } = act.breach, { at } = player, me = yourEye(act.level, player), to = aim(act, i)
    if (to === null) break
    const yaw = away(at, to.looks), pitch = Math.atan2(to.looks.y - me.y, Math.hypot(to.looks.x - at.x, to.looks.z - at.z)), want = to.goes === null ? [] : TOWARD[Math.round(wrap(away(at, to.goes) - player.yaw) / (Math.PI / 4))]!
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
    const goes = step()
    ticks++
    if (!goes) break
    each(act, ticks, i)
  }
  for (const k of held) { flush(); beats.push({ b: 'ku', k }) }
  if (over !== undefined) { for (let i = 0; i < after; i++) looks.push([0, 0]); ticks += after }
  flush()
  beats.push({ b: 'js', js: WHERE })
  return { start, beats, ticks, ends: over === undefined ? where(act) : 'over', ...(over === undefined ? {} : { over }) }
}

/** A tool or ffmpeg, its words kept. */
const run = (cmd: string, args: readonly string[], env: Readonly<Record<string, string>> = {}): Promise<string> => new Promise((done, no) => {
  const c = spawn(cmd, args, { cwd: root, env: { ...process.env, ...env } })
  let said = ''
  for (const o of [c.stdout, c.stderr]) o.on('data', (b: Buffer) => { said += b.toString() })
  c.on('close', (e) => (e === 0 ? done(said) : no(new Error(`${cmd} ${args[0]} ended with ${e}: ${said.slice(-800)}`))))
})
/** Into `out`: film-`name`.mp4. `parts`: so many pages film it side by side. */
export async function shot({ start, beats, ticks, ends }: Walk, out: string, name: string, parts = 3): Promise<void> {
  await driveBuild(3600, async (_, url) => {
    const served = join(root, 'dist', 'look-states'), GL = { FILM_GL: 'swiftshader', FILM_CODEC: 'libx264', FILM_SCALE: '1' }, address = url(`index.html?seed=1&state=look-states/film-${name}.json`)
    mkdirSync(served, { recursive: true })
    writeFileSync(join(served, `film-${name}.json`), JSON.stringify(start))
    const cuts = Array.from({ length: parts + 1 }, (_k, i) => Math.round(FIRST + ((ticks - FIRST) * i) / parts)), file = (s: string): string => join(out, `${name}-${s}`)
    const said = await Promise.all(cuts.slice(1).map((to, i) => {
      const take = file(`take-${i}`)
      mkdirSync(take, { recursive: true })
      writeFileSync(join(take, 'take.jsonl'), beats.map((b) => JSON.stringify(b)).join('\n') + '\n')
      return run('node', ['tools/film/film.ts', 'shoot', address, take, `${cuts[i]}-${to}`, '-', file(`${i}.mp4`)], GL)
    }))
    const take = file('take-0'), tape = await run('node', ['tools/film/film.ts', 'tape', address, take, file('tape.json')], GL)
    console.log(tape.includes(ends) ? 'the page ends where the rules did' : `NOT THE SAME WALK: the rules end ${ends}; the page said ${tape.slice(-400)}`)
    console.log(said.map((s) => s.trim().split('\n').at(-1)).join('\n'))
    await run('node', ['tools/film/sound.ts', file('tape.json'), out, `${FIRST}-${ticks}`])
    writeFileSync(file('parts.txt'), cuts.slice(1).map((_k, i) => `file '${file(`${i}.mp4`)}'`).join('\n'))
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', file('parts.txt'), '-i', join(out, `${FIRST}-${ticks}.wav`), '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', join(out, `film-${name}.mp4`)])
  })
}
