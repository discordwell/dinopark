// Sound eight, step 3 (stranger N, night-local-6: the chitter "about once a second" from start to finish; round seven's
// count: the hiss thousands of times a night): the night's hisses and chitters counted on whole nights, without ears.
// Each of the three test parks is played from the cut to its end by the scripted first-timer, the skilled player, and a
// `reader`: the first-timer standing still 15 s of every 25 (what the strangers did, the night running while they read
// a screenshot). Each tick's view is read for the cues it starts (breachView, the cues the engine is handed) and its
// sound scene (sceneOf), and each hiss and chitter is put through the engine's own gates in its order: the hiss through
// the two voices that hold the air at once (engine.ts admitHiss) and one animal's rest (rests.ts); the chitter through
// its rest by nearness. Counted as sent and as heard, with the chitters' gaps and how near each was.
//
//   node tools/sound/night-count.ts [compact|sprawling|exposed]... [firstTimer|skilled|reader]... [before]
//   (before: no rests, the gates as they were)
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { MIX, VOICES } from '../../src/core/data/sound.ts'
import { NIGHT_MEASURE } from '../../src/core/data/measure.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { admitHiss } from '../../src/game/sound/engine.ts'
import { createChitterRest, createHissRest, keyAt } from '../../src/game/sound/rests.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const PLAYERS = ['firstTimer', 'skilled', 'reader'] as const
type Player = (typeof PLAYERS)[number]
const args = process.argv.slice(2)
const before = args.includes('before')
const parks = REFERENCE_PARK_NAMES.filter((n) => args.includes(n) || !args.some((a) => (REFERENCE_PARK_NAMES as readonly string[]).includes(a)))
const players = PLAYERS.filter((p) => args.includes(p) || !args.some((a) => (PLAYERS as readonly string[]).includes(a)))
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '-')
const median = (xs: readonly number[]): number => (xs.length ? xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN)
/** The reader plays 10 s, then stands 15 s, over and over. */
const READ = { play: 10, stand: 15 } as const
const TICKS_MAX = NIGHT_MEASURE.nightMinutesMax * 60 * TICK_HZ

for (const park of parks) {
  for (const player of players) {
    const act = cutAt(buildReferencePark(park)).act
    if (act.act !== 'breach') throw new Error(`${park}: no night`)
    let state: GameState = act
    let mind: BotMind = FRESH_MIND
    const profile = player === 'skilled' ? 'skilled' : 'firstTimer'
    let [sent, heard] = [0, 0]
    let sounding: { metres: number; until: number }[] = []
    const hissRest = before ? null : createHissRest()
    const chitterRest = before ? null : createChitterRest()
    const chitters: { t: number; why: string; metres: number }[] = []
    let chittersSent = 0
    const perAnimal = new Map<string, number>()
    const keyed = new Set<string>()
    let tick = 0
    for (; state.act === 'breach' && tick < TICKS_MAX; tick++) {
      const now = tick / TICK_HZ
      const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      const standing = player === 'reader' && now % (READ.play + READ.stand) >= READ.play
      const next = advanceGame(state, { act: 'breach', input: standing ? IDLE_INPUT : step.input })
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      state = next.state
      if (state.act !== 'breach') break
      const after: BreachAct = state
      const scene = sceneOf(after, null)
      // The events' cues, and the view's keyed moments (a warned pack's repeated hiss, the opening's raptor), each once,
      // as the shell plays them (src/game/fp/opening/sounds.ts).
      const view = breachView(after, next.events)
      const fresh = [...view.moments, ...(view.opening?.moments ?? [])].filter((m) => !keyed.has(m.key))
      for (const m of fresh) keyed.add(m.key)
      const cues: readonly SoundCue[] = [...view.sounds, ...fresh.map((m) => m.cue)]
      const p = after.breach.player.at
      for (const cue of cues) {
        if (!cue.at) continue
        const metres = Math.hypot(cue.at.x - p.x, cue.at.z - p.z)
        if (cue.sound === 'animal.hiss') {
          sent++
          if (!admitHiss(sounding, metres, now)) continue
          if (hissRest && !hissRest.admits(scene, cue.at, now)) continue
          sounding = [...sounding.filter((h) => h.until > now), { metres, until: now + VOICES.hiss.seconds + MIX.hissVoices.restSeconds }]
          heard++
          const key = keyAt(scene, cue.at) ?? '?'
          perAnimal.set(key, (perAnimal.get(key) ?? 0) + 1)
        }
        if (cue.sound === 'pack.chitter') {
          chittersSent++
          if (chitterRest && !chitterRest.admits(keyAt(scene, cue.at), metres, now)) continue
          const why = (next.events as readonly GameEvent[]).find((e) => e.kind === 'packAlerted' || e.kind === 'leap')?.kind ?? 'view'
          chitters.push({ t: now, why, metres })
        }
      }
    }
    const minutes = tick / TICK_HZ / 60
    const by = (why: string) => chitters.filter((c) => c.why === why).length
    const most = [...perAnimal.values()].reduce((a, b) => Math.max(a, b), 0)
    const band = (lo: number, hi: number) => {
      const xs = chitters.filter((c, i) => i > 0 && c.metres >= lo && c.metres < hi).map((c) => c.t - chitters[chitters.indexOf(c) - 1]!.t).filter((g) => g < 5)
      return `${f(median(xs))} s (${xs.length})`
    }
    console.log(
      `${before ? 'before' : 'after '} ${park.padEnd(9)} ${player.padEnd(10)} ${f(minutes)} min | hiss sent ${sent} (${f(sent / minutes)}/min), heard ${heard} (${f(heard / minutes)}/min), most from one animal ${most} | ` +
        `chitter sent ${chittersSent}, heard ${chitters.length} (the view's moments ${by('view')}, packAlerted ${by('packAlerted')}, leap ${by('leap')}); gap within 5 s by how near: under 6 m ${band(0, 6)}, 6-14 m ${band(6, 14)}, 14 m on ${band(14, 999)}`,
    )
  }
}
