// Round five: what the builder of 04 would play, from a scripted player's run in Node, paced as a person
// plays (FB_RECORD below), through the same functions the page uses (src/core/view/sounds.ts fbSoundsFor,
// src/game/sound/dayScene.ts fbSceneOf), and on into the night cut from its park (the core's nightOf, the
// night's own cues and scene as record.ts hears them). Writes a timeline tools/sound/render.ts renders.
//
//   node tools/sound/fb-record.ts <player> [seed] [window] [out.json]
//   player: follower | optimiser | careful
//   window: cut     the minute before the night and ten seconds of it (the default)
//           all     the whole first half to the cut, and ten seconds of night
//           ten     ten minutes of the first half from its first letter
//           morning round six: the night's last seconds, its ending card, "To the morning" and the morning
//                   after played on through its first day's end (the follower; the night reported as contained,
//                   nobody lost), with the seams marked (`seams`: the card, the morning, the first day)
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import type { ScreenView, SoundCue } from '../../src/contract/view.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { PLAYER, newMemo, stakeClick, type PlayerName } from '../../src/core/frontback/players.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { playStyleOf } from '../../src/core/scripted/personas.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { followerMove, playFollower } from '../../src/core/testing/fbPlay.ts'
import { ICE_AGE } from '../../src/core/data/frontBack.ts'
import { flowAct, flowAnswer, flowMorning, flowRead, flowRunDay, flowStart, flowTick, parkOnScreen, type Flow } from '../../src/core/view/fbFlow.ts'
import { nightReportOf } from '../../src/core/frontback/night.ts'
import { DAY_VOICES, FB_SOUND } from '../../src/core/data/sound.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { fbSoundsFor, soundsFor } from '../../src/core/view/sounds.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { fbSceneOf, WHOLE_SITE } from '../../src/game/sound/dayScene.ts'
import type { Listener } from '../../src/game/sound/engine.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'

const [player = 'follower', seedArg = '1', window = 'cut', outArg] = process.argv.slice(2)
const SEED = Number(seedArg)
const out = resolve(outArg ?? `.audit/s5/play/${window}-${player}-${SEED}.json`)
/** Seconds a person takes, as the strangers took them: over a click on the map, over a card; the clock's step through a day. */
const FB_RECORD = { actSeconds: 5, readSeconds: 6, answerSeconds: 3, dayStep: 0.1, slice: 0.1, nightSeconds: 10, beforeSeconds: 60, cardSeconds: 8, morningSeconds: 420 }

type Frame = { t: number; scene: Timeline['slices'][number]['scene']; listener: Listener | null; cues: SoundCue[] }
const frames: Frame[] = []
let clock = 0
let f = flowStart(SEED)
const memo = newMemo()
const P = player as PlayerName
const sceneNow = (x: Flow) => {
  const b = x.beat
  return fbSceneOf({ park: parkOnScreen(x), dayShare: b.kind === 'day' ? b.t : b.kind === 'closing' ? 1 : null, card: b.kind === 'letter' || b.kind === 'verdict' || b.kind === 'last', morning: x.steps.at(-1)?.kind === 'night', framed: WHOLE_SITE })
}
frames.push({ t: 0, scene: sceneNow(f), listener: null, cues: [] })
for (let moves = 0; moves < 100_000 && f.beat.kind !== 'end'; moves++) {
  const b = f.beat
  let next: Flow | null
  let seconds: number
  if (b.kind === 'day' && !b.waiting) [next, seconds] = [flowTick(f, FB_RECORD.dayStep), FB_RECORD.dayStep]
  else if (b.kind === 'closing') [next, seconds] = [flowTick(f, FB_RECORD.dayStep), FB_RECORD.dayStep]
  else if (b.kind === 'day') [next, seconds] = [flowAnswer(f, b.waiting!.answers[0]!), FB_RECORD.answerSeconds]
  else if (b.kind === 'build') {
    const click = P === 'follower' ? null : PLAYER[P](f.park, memo)
    next = P === 'follower' ? followerMove(f) : ((click && flowAct(f, click)) ?? flowRunDay(f))
    seconds = next && next.beat.kind === 'day' ? 1 : FB_RECORD.actSeconds
  } else [next, seconds] = [flowRead(f), FB_RECORD.readSeconds]
  if (!next) break
  clock += seconds
  const cues = fbSoundsFor(f, next)
  f = next
  if (cues.length || clock - frames.at(-1)!.t >= FB_RECORD.slice || f.beat.kind === 'end') frames.push({ t: clock, scene: sceneNow(f), listener: null, cues })
  if (window === 'ten' && clock > 600) break
}
const cutAt = clock
console.log(`${player} on seed ${SEED}: ${f.beat.kind === 'end' ? `the cut at ${cutAt.toFixed(0)} s (${f.park.attack?.by}, day ${f.park.day + 1}, round ${f.park.round})` : `stopped at ${cutAt.toFixed(0)} s in ${f.beat.kind}`}`)

// The night from the cut, as the page plays it: its own cues and scene (record.ts), from the frame it begins.
if (f.beat.kind === 'end' && window !== 'ten') {
  let state: GameState = nightOf(f.park, SEED as Seed).act
  const opening = createOpeningSounds()
  const plan = playStyleOf('careful')
  let mind = FRESH_MIND
  const listenerOf = (view: ScreenView): Listener | null => (view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null)
  let t = cutAt
  // The night's first frame is the one the page draws as it goes on (hooks.step(0)): no tick yet.
  {
    const view = viewOf(state, IDLE_UI, [])
    frames.push({ t, scene: sceneOf(state, view), listener: listenerOf(view), cues: [...(view.screen !== 'card' ? view.view.sounds : []), ...opening(view)] })
  }
  while (t < cutAt + FB_RECORD.nightSeconds && state.act === 'breach') {
    const step = nextBreachStep(state, plan.skill, plan.atStrongpoint, 'firstTimer', mind)
    mind = step.mind
    const result = advanceGame(state, { act: 'breach', input: step.input })
    if (!result.ok) throw new Error(`refused: ${JSON.stringify(result)}`)
    state = result.state
    t += 1 / TICK_HZ
    const view = viewOf(state, IDLE_UI, result.events)
    const cues = [...(view.screen !== 'card' ? view.view.sounds : soundsFor(result.events)), ...opening(view)]
    if (cues.length || t - frames.at(-1)!.t >= FB_RECORD.slice) frames.push({ t, scene: sceneOf(state, view), listener: listenerOf(view), cues })
  }
}

// Round six: the night's card and the morning after, through its first day's end, as builderSound.ts plays it.
const seams: { name: string; second: number }[] = []
let morningEnd = 0
if (window === 'morning' && f.beat.kind === 'end') {
  // A cut at the bell leaves no days to the morning: the follower stakes the project's parts as the core's
  // players do once it opens, so the night cuts the project and the morning has its days to the bell (fbFlow.test.ts).
  if (f.park.attack?.by !== 'part') {
    f = playFollower(SEED, (g) => g.beat.kind === 'build' && g.park.project)
    for (let i = 0; i < ICE_AGE.parts.length && f.beat.kind === 'build'; i++) f = flowAct(f, stakeClick(f.park)!)!
  }
  let t = cutAt + FB_RECORD.nightSeconds
  // The night's ending card: its sting, then the card held, the night's bed fading under it (scene.ts: the ending card).
  frames.push({ t, scene: { kind: 'quiet', card: true }, listener: null, cues: [{ sound: 'sting.ending', at: null, volume: 1 }] })
  seams.push({ name: 'card', second: t })
  t += FB_RECORD.cardSeconds
  const night = nightOf(f.park, SEED as Seed)
  if (night.act.act !== 'breach') throw new Error('no night')
  const { level, park } = night.act
  const report = nightReportOf(f.park, level, {
    ending: 'contain', valuationM: 0, sold: false, sharePercent: 0, hits: [], reloads: 0, breachSeconds: 0, causedShare: 1,
    fates: park.detail.map((m) => ({ member: m.id, name: m.name, fate: 'survived' as const })),
  })
  let m = flowMorning(f, report)
  if (!m) throw new Error('no morning')
  seams.push({ name: 'morning', second: t })
  frames.push({ t, scene: sceneNow(m), listener: null, cues: [] })
  let advisorAt = -Infinity
  let dayEnded = false
  const start = t
  for (let moves = 0; moves < 100_000 && t - start < FB_RECORD.morningSeconds && !(dayEnded && t - morningEnd > 10); moves++) {
    const b: Flow["beat"] = m.beat
    let next: Flow | null
    let seconds: number
    if ((b.kind === 'day' && !b.waiting) || b.kind === 'closing') [next, seconds] = [flowTick(m, FB_RECORD.dayStep), FB_RECORD.dayStep]
    else if (b.kind === 'day') [next, seconds] = [flowAnswer(m, b.waiting!.answers[0]!), FB_RECORD.answerSeconds]
    else if (b.kind === 'build') {
      // The follower builds what the advisor asks; with nothing asked, it runs the day.
      next = followerMove(m) ?? flowRunDay(m)
      seconds = next.beat.kind === 'day' ? 1 : FB_RECORD.actSeconds
    } else [next, seconds] = [flowRead(m), FB_RECORD.readSeconds]
    if (!next) break
    t += seconds
    const cues = fbSoundsFor(m, next)
    if (next.beat.kind === 'day' && b.kind !== 'day' && !seams.some((x) => x.name === 'first day')) seams.push({ name: 'first day', second: t })
    if (b.kind === 'day' && next.beat.kind !== 'day' && !dayEnded) [dayEnded, morningEnd] = [true, t]
    // The advisor, as builderSound.ts has him: a new line of the flow's, a moment later, never over himself.
    const acted = next.steps.length > m.steps.length && next.steps.slice(m.steps.length).some((s) => s.kind === 'act')
    if (next.said && next.said !== m.said && !acted && t - advisorAt >= FB_SOUND.advisorSeconds) {
      advisorAt = t
      frames.push({ t: t + DAY_VOICES.advisor.delaySeconds, scene: sceneNow(next), listener: null, cues: [{ sound: 'advisor.say', at: null, volume: 1 }] })
    }
    m = next
    if (cues.length || t - frames.at(-1)!.t >= FB_RECORD.slice) frames.push({ t, scene: sceneNow(m), listener: null, cues })
  }
  frames.sort((x, y) => x.t - y.t)
  morningEnd = dayEnded ? morningEnd + 10 : t
}

const start = window === 'cut' ? Math.max(0, cutAt - FB_RECORD.beforeSeconds) : window === 'morning' ? cutAt + FB_RECORD.nightSeconds - 5 : 0
const end = window === 'ten' ? Math.min(cutAt, 600) : window === 'morning' ? morningEnd : cutAt + FB_RECORD.nightSeconds
const inside = frames.filter((x) => x.t >= start && x.t <= end)
// The scene in force at the window's start: the last one before it.
const opener = [...frames].reverse().find((x) => x.t < start)
const timeline: Timeline = {
  seconds: end - start,
  slices: [...(opener ? [{ t: 0, scene: opener.scene, listener: opener.listener }] : []), ...inside.map((x) => ({ t: x.t - start, scene: x.scene, listener: x.listener }))],
  cues: inside.flatMap((x) => x.cues.map((cue) => ({ t: x.t - start, cue }))),
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify({ ...timeline, cutSecond: cutAt - start, seams: seams.map((x) => ({ ...x, second: x.second - start })) }))
const tally = new Map<string, number>()
for (const { cue } of timeline.cues) tally.set(cue.sound, (tally.get(cue.sound) ?? 0) + 1)
console.log(`${out}: ${timeline.seconds.toFixed(0)} s, the cut at ${(cutAt - start).toFixed(2)} s, ${timeline.slices.length} slices, ${timeline.cues.length} cues`)
console.log([...tally].map(([k, n]) => `${k} ${n}`).join(', '))
