/**
 * The quiet walking of a night across the island (R374): every stretch of over a minute in which the one who hides hears nothing but rain and himself, sees no
 * animal, comes to nothing and finds nothing. ways.ts plays him; every tick is heard through the game's own sound engine with no sound made, as quiet.ts does.
 *
 *   node tools/play/silent.ts <seed> [days=16] [minutes=120] [--way=sneak] [--names]
 *
 * One row of JSON a night: `rain`, stretches with nothing at all; `animals`, stretches without an animal heard or seen, with nothing come to and nothing found,
 * whatever else is heard (a bough, a far fire, his own voice); `plain`, the same where an animal counts as heard only at four times the least a sound is heard
 * at all: what a person takes in over the rain (it finds the stretches a playtester wrote down, far-6, where the first two find almost none). Each: seconds, seconds into the leg, the leg, where he was, how far he went, and what is on him.
 * `--names` counts what is heard and what happens, by name. ISLES: a folder the islands are kept in.
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import { inTheLight } from '../../src/core/breach/wayLamps.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear, yourEye } from '../../src/core/ground/sight.ts'
import { feetOf } from '../../src/core/ground/world.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { createEngine, type Listener } from '../../src/game/sound/engine.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { installNullAudio, NullContext } from '../sound/nullAudio.ts'
import { HEARING } from './nightPlay.ts'
import { STAND } from './stand.ts'
import { playNight } from './ways.ts'

installNullAudio()

/** Heard, and nothing met by it: the rain and wind, his own feet, breath, coat and hands. */
const OWN = /^(step|breath|rain|wind|weather|drip|hands|gun|rifle|revolver|kit|heart|you|map|paper|room\.hum|ambient|thunder|aid|rounds)/
/** What of the rules' events is only himself going on. */
const NOTHING = new Set(['footstep', 'stooped', 'hands', 'binds', 'bumped', 'winded', 'mapOpened', 'mapShut'])
/** Nearer than this he has come to a thing, metres, each once a leg; a large animal stands out against the sky so far off. */
const COMES = 9, LARGE = 45, SECONDS = 60, PLAIN = 4 * HEARING.leastGain

interface Stretch { readonly seconds: number; readonly at: number; readonly leg: string; readonly where: string; readonly metres: number; readonly from: readonly [number, number]; readonly to: readonly [number, number]; readonly nearest: number }

/** What stands to be come to in a leg: huts, houses, hatches and gates, jeeps, the dead, the tall marks. */
function places({ level }: BreachAct): { readonly at: Vec2; readonly r: number }[] {
  const out = level.stations.map((s) => ({ at: cellCentreWorld(s.cell, level.cellWorldMetres), r: 4 }))
  for (const h of (level.houses?.houses ?? []) as readonly { at: Vec2; size?: Vec2 }[]) if (h.at !== undefined) out.push({ at: h.at, r: 10 })
  for (const room of level.rooms ?? []) for (const h of room.pens) out.push({ at: h.gate.inside, r: 0 }, { at: h.gate.at, r: 0 })
  for (const d of level.lie ?? []) out.push({ at: d.at, r: -4 })
  for (const m of ((level.road as unknown as { marks?: readonly { at: Vec2 }[] })?.marks ?? [])) out.push({ at: m.at, r: 4 })
  return out
}

export function silences(seed: number, days: number, minutes: number, way: 'sneak' | 'driver'): object {
  const ctx = new NullContext(), engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, seed), moments = createOpeningSounds()
  const open = new Map<string, number>([['animal.feed', 0], ['animal.coming', 0], ['animal.growl:held', 0], ['animal.stun', 0]])
  const names: Record<string, number> = {}, count = (n: string): void => void (names[n] = (names[n] ?? 0) + 1)
  const runs = { rain: { since: 0, metres: 0, from: { x: 0, z: 0 }, near: Infinity }, animals: { since: 0, metres: 0, from: { x: 0, z: 0 }, near: Infinity }, plain: { since: 0, metres: 0, from: { x: 0, z: 0 }, near: Infinity } }, out: { rain: Stretch[]; animals: Stretch[]; plain: Stretch[] } = { rain: [], animals: [], plain: [] }
  let level: BreachAct['level'] | null = null, began = 0, near: { at: Vec2; r: number }[] = [], last: Vec2 | null = null, state = '', lastAct: BreachAct | null = null, ticks = 0
  const legOf = (a: BreachAct): string => (a.journey!.leg.kind === 'area' ? `${a.journey!.leg.area}` : 'road')
  const whereOf = ({ breach: b }: BreachAct): string => (b.player.underground !== null ? (b.rooms?.move === undefined ? 'below' : 'ladder') : b.player.jeep !== undefined ? 'jeep' : b.player.inside !== null ? 'hut' : 'open')
  const ends = (which: 'rain' | 'animals' | 'plain', tick: number): void => {
    const r = runs[which], seconds = (tick - r.since) / TICK_HZ
    if (seconds > SECONDS && lastAct !== null) out[which].push({ seconds: Math.round(seconds), at: Math.round((r.since - began) / TICK_HZ), leg: legOf(lastAct), where: whereOf(lastAct), metres: Math.round(r.metres), from: [Math.round(r.from.x), Math.round(r.from.z)], to: [Math.round(last!.x), Math.round(last!.z)], nearest: Math.round(r.near) })
    runs[which] = { since: tick, metres: 0, from: last ?? { x: 0, z: 0 }, near: Infinity }
  }
  const row = playNight(seed, days, way, minutes, () => {}, undefined, undefined, undefined, (act, events, tick) => {
    ticks = tick
    const t = tick / TICK_HZ, b = act.breach, p = b.player.at
    ctx.currentTime = t
    let animal = false, plain = false, other = false, met = false
    if (act.level !== level) { ends('rain', tick); ends('animals', tick); ends('plain', tick); level = act.level; began = tick; near = places(act); last = null }
    const now = `${b.player.underground !== null}${b.player.inside !== null}${b.player.jeep !== undefined}${b.player.up?.on}`
    if (now !== state) { state = now; met = true }
    for (const e of events as readonly { kind: string }[]) if (!NOTHING.has(e.kind)) { count(`e:${e.kind}`); if (['roundsTaken', 'tried', 'mended', 'shot', 'hurt', 'reloaded', 'lidOpens', 'jobDone', 'hit', 'guardSaves'].includes(e.kind)) met = true }
    if (b.player.underground === null) near = near.filter((x) => { if (distance(x.at, p) > COMES + x.r) return true; met = true; return false })
    const view = viewOf(act, IDLE_UI, events), listener: Listener | null = view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null, scene = sceneOf(act, view)
    const hear = (key: string, gain: number): void => {
      if (key.endsWith(':stop')) { const base = key.slice(0, -5); for (const n of base === 'animal.coming' ? [base, 'animal.growl:held'] : [base]) if (open.has(n)) open.set(n, Math.max(0, open.get(n)! - 1)); return }
      if (open.has(key)) open.set(key, open.get(key)! + 1)
      if (gain < HEARING.leastGain) return
      count(key)
      // An animal by whatever name its sound has: the far calls after the last sensor, what goes over a tunnel, the feet that keep his pace in one.
      if (/^(animal|pack|big|over|far|felt)\.|^way\.(paces|scurry)/.test(key)) { animal = true; if (gain >= PLAIN) plain = true }
      else if (!OWN.test(key)) other = true
    }
    for (const h of engine.update(scene, listener, t)) hear(h.key, h.gain)
    for (const cue of [...(view.screen !== 'card' ? view.view.sounds : []), ...moments(view)] as readonly SoundCue[]) { const h = engine.cue(cue, scene, listener, t); if (h) hear(cue.sound, h.gain) }
    if ([...open.values()].some((n) => n > 0)) animal = true
    if (!plain && tick % 6 === 0 && b.player.underground === null) {
      const eye = yourEye(act.level, b.player)
      for (const a of b.actors) {
        const d = distance(a.at, p)
        if (a.mode === 'dead') continue
        for (const r of Object.values(runs)) r.near = Math.min(r.near, d)
        const large = a.pack === null
        if (d > (large ? LARGE : STAND.litMetres)) continue
        const off = Math.atan2(-(a.at.x - p.x), -(a.at.z - p.z)) - b.player.yaw
        if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > STAND.frame) continue
        const top = { ...a.at, y: feetOf(act.level, a as never) + (large ? 2.2 : 1.1) }
        if (clear(act.level, eye, top) && (large || d <= STAND.darkMetres || inTheLight(act.level, act.park, b, top, b.tick))) { animal = plain = true; count('seen'); break }
      }
    }
    if (last !== null) for (const r of Object.values(runs)) r.metres += Math.min(3, distance(p, last))
    last = p; lastAct = act
    if (animal || met) ends('animals', tick)
    if (plain || met) ends('plain', tick)
    if (animal || met || other) ends('rain', tick)
  })
  ends('rain', ticks); ends('animals', ticks); ends('plain', ticks)

  return { seed, way, ended: (row as { ended: unknown }).ended, minutes: (row as { minutes?: number }).minutes, ...out, ...(process.argv.includes('--names') ? { names: Object.fromEntries(Object.entries(names).sort((a, b) => b[1] - a[1])) } : {}) }
}

if (process.argv[1]?.endsWith('play/silent.ts')) {
  const [, , seed = '1', days = '16', minutes = '120'] = process.argv.filter((x) => !x.startsWith('--'))
  console.log(JSON.stringify(silences(Number(seed), Number(days), Number(minutes), process.argv.includes('--way=driver') ? 'driver' : 'sneak')))
}
