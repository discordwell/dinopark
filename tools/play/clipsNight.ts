// One night played by the scripted driver and looked at by clipsOf.ts, for clips.ts: a park of one-night.ts (`compact`, `own:2`), an island's night leg by leg (`3>16`), or a night a playtester left (`kept=FILE`), gone on with from where he stood.
import { existsSync, readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { cutJourney, layingOf, layLeg, nextLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { clipper, type Clip, type Clips, type Sight } from './clipsOf.ts'
import { startOf } from './one-night.ts'

export interface NightClips { readonly what: string; readonly minutes: number; readonly near: number; readonly clips: readonly Clip[] }

/** The night's first tick, and the island it goes on over. */
function begun(what: string): { readonly act: BreachAct; readonly isle: Isle | null } {
  const journey = /^(\d+)>(\d+)$/.exec(what)
  if (journey !== null) {
    const [seed, days] = [Number(journey[1]), Number(journey[2])], file = `${process.env.ISLES}/${seed}-${days}.v8`
    const isle = process.env.ISLES && existsSync(file) ? (deserialize(readFileSync(file)) as Isle) : playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle, cut = cutJourney(isle)!
    return { isle, act: { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! } }
  }
  if (what.startsWith('kept=')) {
    // As bin/keep-save.sh keeps a playtester's browser: SAVE{...}END.
    const text = readFileSync(what.slice(5), 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(all['dinopark.game']!) as { stands: { isle: string; night?: string } }
    if (stands.night === undefined) throw new Error('no night in it')
    const { isle } = openIsle(stands.isle)!.run
    return { isle, act: openNight(stands.night, layLeg(isle, journeyIn(stands.night, isle)!))! }
  }
  const [place, seed] = what.split(':')
  return { isle: null, act: startOf(place!, seed === undefined ? undefined : Number(seed))!.act }
}

export function clipsOfNight(what: string, minutes: number, see?: (s: Sight) => void): NightClips {
  const clips: Clips = new Map(), start = begun(what)
  let { act } = start, mind: DriverMind = FRESH_DRIVER, t = 0, looks = clipper(act, clips, see)
  const legOf = (a: BreachAct): string => (a.journey === undefined ? what : `${what.replace(/^kept=.*\/|\.txt$/g, '')} ${a.journey.leg.kind === 'area' ? a.journey.leg.area : 'road'}`)
  for (; t < minutes * 60 * TICK_HZ; t++) {
    const s = nextDriverStep(act, 0.7, mind, start.isle !== null)
    mind = s.mind
    const next = advanceBreach(act, s.input)
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
    looks.looks(act, next.events, legOf(act))
    if (start.isle !== null && legOver(act)) {
      looks.dispose()
      act = nextLeg(start.isle, act)
      mind = FRESH_DRIVER
      looks = clipper(act, clips, see)
    }
  }
  looks.dispose()
  return { what, minutes: t / TICK_HZ / 60, near: 0, clips: [...clips.values()] }
}
