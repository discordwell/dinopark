// Round eleven: the nights the scripted-player tools play, by name: a reference park (`compact`,
// `sprawling`, `exposed`, `all`), a persona's park played to its breach (`careful:1-5`), or a park of the
// new builder played through some rounds (`fb:follower:6:1-60`).
import type { BreachAct } from '../src/contract/game.ts'
import { seedOf } from '../src/core/ids.ts'
import { runToBreach } from '../src/core/scripted/run.ts'
import type { Persona } from '../src/core/scripted/personas.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { parkAtRound } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
import { buildReferencePark } from './test-door/parks.ts'

export function starts(spec: string): { readonly name: string; readonly start: () => BreachAct }[] {
  if (spec === 'all') return REFERENCE_PARK_NAMES.flatMap(starts)
  const range = (from: string, to: string): number[] => Array.from({ length: Number(to) - Number(from) + 1 }, (_, i) => Number(from) + i)
  const fb = /^fb:([a-zA-Z]+):(\d+):(\d+)-(\d+)$/.exec(spec)
  if (fb) {
    const [, player, rounds, from, to] = fb as unknown as [string, PlayerName, string, string, string]
    return range(from, to).map((seed) => ({ name: `fb:${player}:${rounds}:${seed}`, start: () => nightOf(parkAtRound(seed, player, Number(rounds)), seedOf(seed)).act as BreachAct }))
  }
  const persona = /^([a-zA-Z]+):(\d+)-(\d+)$/.exec(spec)
  if (persona) {
    const [, who, from, to] = persona as unknown as [string, Persona, string, string]
    return range(from, to).map((seed) => ({
      name: `${who}:${seed}`,
      start: () => {
        const run = runToBreach({ seed: seedOf(seed), persona: who, maxInputs: 2_000_000 })
        if (run.final.act !== 'breach') throw new Error(`${who} seed ${seed} never reached the breach`)
        return run.final
      },
    }))
  }
  return [{ name: spec, start: () => cutAt(buildReferencePark(spec as ReferenceParkName)).act }]
}

