// Sound twelve, step 1: the second fight heard in a recorded night, not on the proof page. A scripted player plays
// `?park=<park>&attack=door&fight=wound` (doorNight, withFight) through the real rules; each tick's view gives the cues the
// screen starts and the scene the engine hears (as src/game/app/hooks.ts), and windows round the rules' pack events are
// rendered through the game's own engine (tools/sound/renderer.ts). For each event it prints, beside the rules' event, the
// sound the engine started for it: how long after the event, how far off and to which side against where the animal
// stood, and for the held ones (a follower's chuckles, a wounded hunter's limp) when they stopped against when its state did.
//
//   node tools/sound/pack-heard.ts [park sprawling] [seed 1] [player firstTimer] [--each 2]
//   (--each: how many of each event to show; the first ones of the night)
import type { GameEvent, GameState } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { PACK_FOLLOW, PACK_HEARD, PACK_RISE } from '../../src/core/data/sound.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { withFight } from '../../src/core/breach/animals/pack.ts'
import { forward, right } from '../../src/core/geom/vec2.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import type { Listener } from '../../src/game/sound/engine.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { holdOf, type Holder } from '../../src/game/sound/order.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { playNight } from '../night-measure.ts'
import { doorNight } from '../night-lead.ts'
import { withRenderer } from './renderer.ts'

const args = process.argv.slice(2)
const flagAt = args.indexOf('--each')
const each = flagAt >= 0 ? Number(args[flagAt + 1]) : 2
const [park = 'sprawling', seedArg = '1', player = 'firstTimer'] = args.filter((a, i) => !a.startsWith('--') && (flagAt < 0 || i !== flagAt + 1))
const FRAME = 1 / TICK_HZ
const start = withFight(doorNight(park as ReferenceParkName, Number(seedArg)), 'wound')

type PackKind = 'packWounded' | 'packRuns' | 'packFollows' | 'packRises' | 'packCries' | 'packComes'
/** What each event should start, and how long after it by design (the drawn beat). */
const EXPECT: Record<PackKind, { readonly sound: string; readonly after: number }> = {
  packWounded: { sound: 'pack.wound', after: PACK_HEARD.woundCryAfter },
  packRuns: { sound: 'pack.flee', after: 0 },
  packFollows: { sound: 'pack.follow', after: 0 },
  packRises: { sound: 'pack.rise', after: 0 },
  packCries: { sound: 'pack.cry', after: PACK_HEARD.cryAfter },
  // The hunt's from then: its call as it turns hostile.
  packComes: { sound: 'animal.call', after: 0 },
}
const isPack = (e: GameEvent): e is Extract<GameEvent, { kind: PackKind }> => e.kind in EXPECT

// Pass one: the night's pack events and each pack hunter's phase over time, without views.
type Seen = { t: number; e: Extract<GameEvent, { kind: PackKind }> }
const seen: Seen[] = []
/** Per actor: the phase (or 'damaged', 'dead') at each change. */
const states = new Map<number, { t: number; phase: string; damaged: boolean; at: { x: number; z: number } }[]>()
const { final, ticks } = playNight(start, player as BreachProfile, ({ tick, after, events }) => {
  const t = (tick + 1) * FRAME
  for (const e of events) if (isPack(e)) seen.push({ t, e })
  if (after.act !== 'breach') return
  for (const a of after.breach.actors) {
    if (a.pack === null) continue
    const phase = a.mode === 'dead' ? 'dead' : (a.turned?.phase ?? '-')
    const list = states.get(a.id) ?? []
    const last = list.at(-1)
    if (!last || last.phase !== phase || last.damaged !== (a.damaged === true)) list.push({ t, phase, damaged: a.damaged === true, at: a.at })
    states.set(a.id, list)
  }
})
const tally = new Map<string, number>()
for (const { e } of seen) tally.set(e.kind, (tally.get(e.kind) ?? 0) + 1)
console.log(`${park} seed ${seedArg}, ${player}, the second fight: ${(ticks / TICK_HZ / 60).toFixed(1)} min, ended ${final.act === 'ending' ? final.card.ending : final.act}; ${[...tally].map(([k, n]) => `${k} ${n}`).join(', ')}`)

// The events shown: the first `each` of each kind; a window from 1 s before to 10 s after (a follower's chuckles need time).
const shown = (Object.keys(EXPECT) as PackKind[]).flatMap((k) => seen.filter((s) => s.e.kind === k).slice(0, each))
const windows: { from: number; to: number }[] = []
for (const s of shown.toSorted((a, b) => a.t - b.t)) {
  const w = { from: Math.max(0, s.t - 1), to: s.t + 10 }
  const last = windows.at(-1)
  if (last && w.from <= last.to) last.to = Math.max(last.to, w.to)
  else windows.push(w)
}

// Pass two: the same night again (the rules and the player are deterministic), viewed and recorded inside the windows.
type Frame = { t: number; scene: Timeline['slices'][number]['scene']; listener: Listener | null; cues: SoundCue[]; game: GameState }
const frames: Frame[] = []
const inside = (t: number): boolean => windows.some((w) => t >= w.from && t <= w.to)
playNight(start, player as BreachProfile, ({ tick, after, events }) => {
  const t = (tick + 1) * FRAME
  if (!inside(t) || after.act !== 'breach') return
  const view = viewOf(after, IDLE_UI, events)
  if (view.screen !== 'firstPerson') return
  frames.push({ t, scene: sceneOf(after, view), listener: { ...view.view.camera.at, yaw: view.view.camera.yaw }, cues: [...view.view.sounds], game: after })
})

const bearing = (l: Listener, p: { x: number; z: number }) => {
  const dx = p.x - l.x
  const dz = p.z - l.z
  const metres = Math.hypot(dx, dz)
  const side = right(l.yaw)
  const front = forward(l.yaw)
  return { metres, pan: (dx * side.x + dz * side.z) / metres, ahead: (dx * front.x + dz * front.z) / metres }
}
const f1 = (x: number) => x.toFixed(1)
const f2 = (x: number) => x.toFixed(2)
const sideOf = (pan: number, ahead: number) => `${pan < -0.3 ? 'left' : pan > 0.3 ? 'right' : 'centre'} ${ahead < 0 ? 'behind' : 'ahead'}`

await withRenderer(async (render) => {
  for (const w of windows) {
    const fs = frames.filter((f) => f.t >= w.from && f.t <= w.to)
    if (!fs.length) continue
    const t0 = fs[0]!.t
    const timeline: Timeline = {
      seconds: fs.at(-1)!.t - t0 + 0.5,
      slices: fs.map((f) => ({ t: f.t - t0, scene: f.scene, listener: f.listener })),
      cues: fs.flatMap((f) => f.cues.map((cue) => ({ t: f.t - t0, cue }))),
    }
    const { rendered } = await render({ timeline, sampleRate: 22050, seed: 1 })
    const played = rendered.played.map((p) => ({ ...p, t: p.t + t0 }))
    console.log(`\nwindow ${f1(w.from)} to ${f1(w.to)} s of the night`)
    for (const s of shown.filter((x) => x.t >= w.from && x.t <= w.to)) {
      const want = EXPECT[s.e.kind]
      const frame = fs.find((f) => f.t >= s.t)!
      const actor = 'actor' in s.e ? s.e.actor : null
      const where = bearing(frame.listener!, s.e.at)
      // The one started nearest the event's time and, among those, nearest where the animal stood (two packs can turn at once).
      const miss = (x: (typeof played)[number]) => Math.abs(x.t - s.t - want.after) + Math.abs((x.metres ?? 0) - where.metres) / 100 + Math.abs((x.pan ?? 0) - where.pan) / 10
      const p = played.filter((x) => x.key === want.sound).sort((a, b) => miss(a) - miss(b))[0]
      const late = p ? p.t - s.t - want.after : NaN
      const ok = p !== undefined && Math.abs(late) <= FRAME + 1e-6
      console.log(
        `  ${f2(s.t)} rules ${s.e.kind}${'why' in s.e ? ` (${s.e.why})` : ''}${actor !== null ? ` actor ${actor}` : 'pack' in s.e ? ` pack ${s.e.pack}` : ''} at ${f1(where.metres)} m ${sideOf(where.pan, where.ahead)} (pan ${f2(where.pan)})` +
          `\n         heard ${p ? `${want.sound} at ${f2(p.t)}: ${want.after ? `${want.after} s by design, then ` : ''}${f2(late)} s ${ok ? 'within a frame' : 'NOT within a frame'}, ${f1(p.metres ?? 0)} m pan ${f2(p.pan ?? 0)} ${sideOf(p.pan ?? 0, p.ahead ?? 1)}` : `NOTHING (${want.sound})`}`,
      )
    }
    // The held ones: each follower's chuckles and each wounded hunter's limp, against its phase.
    const whos = new Set(played.filter((p) => p.who).map((p) => p.who!))
    for (const who of whos) {
      const id = Number(who.replace('actor:', ''))
      const list = (states.get(id) ?? []).filter((x) => x.t <= w.to + 5)
      const chuck = played.filter((p) => p.who === who && p.key === 'pack.follow').map((p) => p.t)
      const limp = played.filter((p) => p.who === who && p.key.startsWith('animal.limp'))
      const phases = list.map((x) => `${f2(x.t)} ${x.phase}${x.damaged ? '+hurt' : ''}`).join(', ')
      if (chuck.length) {
        const keep = list.filter((x) => x.phase === 'keep')
        const spans = keep.map((k) => {
          const end = list.find((x) => x.t > k.t && x.phase !== 'keep')?.t ?? Infinity
          return [k.t, end] as const
        })
        const outside = chuck.filter((c) => !spans.some(([a, b]) => c >= a - FRAME && c < b))
        console.log(`  ${who} chuckles at ${chuck.map(f2).join(' ')}; phases ${phases}; ${outside.length ? `${outside.length} OUTSIDE 'keep': ${outside.map(f2).join(' ')}` : "every one inside 'keep'"}`)
      }
      if (limp.length) {
        const lastStep = limp.at(-1)!
        const hurt = list.find((x) => x.damaged)
        const stop = list.find((x) => hurt && x.t > hurt.t && (x.phase === 'dead' || !x.damaged))
        console.log(`  ${who} limp: ${limp.length} steps ${f2(limp[0]!.t)} to ${f2(lastStep.t)} s, the last at ${f1(lastStep.metres ?? 0)} m, loud ${(20 * Math.log10(lastStep.gain ?? 1e-9)).toFixed(1)} dB; phases ${phases}${stop ? `; its state ended ${f2(stop.t)} (${stop.phase})` : ''}`)
      }
    }
    // Coming in ('in'): the hunt's rules have it, so what is heard is the hunt's (its call, its chitter, the coming sound).
    for (const [id, list] of states) {
      for (const x of list.filter((y) => y.phase === 'in' && y.t >= w.from && y.t <= w.to)) {
        const near = played.filter((p) => p.t >= x.t - FRAME && p.t <= x.t + 2 && !p.key.startsWith('step.') && !p.key.startsWith('animal.limp'))
        console.log(`  ${f2(x.t)} rules: actor ${id} comes in ('in'); heard within 2 s: ${near.map((p) => `${f2(p.t)} ${p.key}${p.metres !== undefined ? ` ${f1(p.metres)} m` : ''}`).join(', ') || 'nothing'}`)
      }
    }
    for (const c of played.filter((p) => p.key === 'pack.cry')) console.log(`  pack.cry ${f2(c.t)}; heard from 1 s before to 3 s after: ${played.filter((p) => p.t >= c.t - 1 && p.t <= c.t + 3 && !p.key.startsWith('step.') && !p.key.startsWith('animal.limp') && p.key !== 'pack.cry').map((p) => `${f2(p.t)} ${p.key}${p.metres !== undefined ? ` ${f1(p.metres)} m` : ''}`).join(', ') || 'nothing'}`)
    // Sound thirteen (NIGHT_ORDER): a follower's chuckle or feet sharing the air with a sound the followers give way to.
    // One planned after that sound began is not heard (the followers' gain is down, follow.ts waits it out); one already
    // sounding is cut as it begins.
    for (const h of played) {
      const hold = holdOf(h.key.split(':')[0] as Holder, h.t)
      if (hold === null || !hold.gives.includes('followers')) continue
      const shared = played.filter((c) => (c.key === 'pack.follow' || c.key === 'pack.follow:feet') && c.t > hold.from - PACK_FOLLOW.apartSeconds && c.t < hold.to)
      if (shared.length) console.log(`  ${h.key} ${f2(h.t)} holds ${f2(hold.from)} to ${f2(hold.to)}: ${shared.map((c) => `${c.key} ${f2(c.t)} (${c.t >= h.t ? 'planned, not heard' : 'cut as it begins'})`).join(', ')}`)
    }
    const rises = played.filter((p) => p.key === 'pack.rise')
    for (const r of rises) console.log(`  pack.rise ${f2(r.t)} to ${f2(r.t + PACK_RISE.seconds)} s; hisses after it: ${played.filter((p) => p.key.startsWith('animal.hiss') && p.t >= r.t && p.t <= r.t + 2).map((p) => `${f2(p.t)} ${p.key}`).join(', ') || 'none'}`)
  }
})
