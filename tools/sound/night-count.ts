// Sound eight, step 3 (stranger N: the chitter "about once a second" from start to finish; round seven's count: the
// hiss thousands of times a night): the night's hisses and chitters counted on whole nights, without ears. Each of the
// three test parks is played to its end by the scripted first-timer and the skilled player, and each tick's view is
// read for the cues it starts (breachView, the cues the engine is handed) and its sound scene (sceneOf). The hisses are
// counted as sent, and as heard: through the engine's own gates in order, the one animal's rest (hissRest.ts) and the
// two voices that hold the air at once (engine.ts admitHiss). The chitters are counted by what raised them, with how far
// the pack was, and the gaps between them.
//
//   node tools/sound/night-count.ts [compact|sprawling|exposed]... [firstTimer|skilled]... [rest=<seconds>]   (rest=0: no rest, as before)
import type { GameEvent } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import { MIX, VOICES } from '../../src/core/data/sound.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { admitHiss } from '../../src/game/sound/engine.ts'
import { createHissRest } from '../../src/game/sound/hissRest.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { NIGHT_PLAYERS_MEASURED, playNight, type NightPlayer } from '../night-measure.ts'

const args = process.argv.slice(2)
const parks = REFERENCE_PARK_NAMES.filter((n) => args.length === 0 || args.includes(n) || !args.some((a) => (REFERENCE_PARK_NAMES as readonly string[]).includes(a)))
const players = NIGHT_PLAYERS_MEASURED.filter((p) => args.includes(p) || !args.some((a) => (NIGHT_PLAYERS_MEASURED as readonly string[]).includes(a)))
const restArg = args.find((a) => a.startsWith('rest='))
const restSeconds = restArg ? Number(restArg.slice(5)) : undefined
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '-')
const median = (xs: readonly number[]): number => (xs.length ? xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN)

for (const park of parks) {
  for (const player of players as NightPlayer[]) {
    const act = cutAt(buildReferencePark(park)).act
    if (act.act !== 'breach') throw new Error(`${park}: no night`)
    let sent = 0
    let rested = 0
    let heard = 0
    let sounding: { metres: number; until: number }[] = []
    const rest = createHissRest(restSeconds)
    const chitters: { t: number; why: string; metres: number }[] = []
    const perAnimal = new Map<string, number>()
    const { ticks } = playNight(act, player, ({ tick, after, events }) => {
      if (after.act !== 'breach') return
      const now = tick / TICK_HZ
      const scene = sceneOf(after, null)
      const cues: readonly SoundCue[] = breachView(after, events).sounds
      const p = after.breach.player.at
      for (const cue of cues) {
        if (cue.sound === 'animal.hiss' && cue.at) {
          sent++
          if (!rest.admits(scene, cue.at, now)) continue
          rested++
          const key = rest.keyOf(scene, cue.at) ?? '?'
          perAnimal.set(key, (perAnimal.get(key) ?? 0) + 1)
          const metres = Math.hypot(cue.at.x - p.x, cue.at.z - p.z)
          if (!admitHiss(sounding, metres, now)) continue
          sounding = [...sounding.filter((h) => h.until > now), { metres, until: now + VOICES.hiss.seconds + MIX.hissVoices.restSeconds }]
          heard++
        }
        if (cue.sound === 'pack.chitter' && cue.at) {
          const why = (events as readonly GameEvent[]).find((e) => e.kind === 'packAlerted' || e.kind === 'leap')?.kind ?? 'scene'
          chitters.push({ t: now, why, metres: Math.hypot(cue.at.x - p.x, cue.at.z - p.z) })
        }
      }
    })
    const minutes = ticks / TICK_HZ / 60
    const gaps = chitters.slice(1).map((c, i) => c.t - chitters[i]!.t)
    const by = (why: string) => chitters.filter((c) => c.why === why).length
    const most = [...perAnimal.values()].reduce((a, b) => Math.max(a, b), 0)
    console.log(
      `${park.padEnd(9)} ${player.padEnd(10)} ${f(minutes)} min | hiss sent ${sent} (${f(sent / minutes)}/min), past one animal's rest ${rested}, heard ${heard} (${f(heard / minutes)}/min); most from one animal ${most} | ` +
        `chitter ${chitters.length} (${f(chitters.length / minutes)}/min: packAlerted ${by('packAlerted')}, leap ${by('leap')}, scene ${by('scene')}), gap median ${f(median(gaps))} s, pack median ${f(median(chitters.map((c) => c.metres)))} m`,
    )
  }
}
