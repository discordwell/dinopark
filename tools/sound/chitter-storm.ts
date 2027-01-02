// Sound nine (stranger S, notes/play/breach-s: "Pack chitter "ahead" 30 times in 4 s with no animal anywhere (compact 307
// to 315)"): the most chitters the rules' events start in any 4 s of a night (packAlerted, leap), and the leaps that
// came from out of your frame, by the scripted players on the test parks.
//
//   node tools/sound/chitter-storm.ts [--parks compact,sprawling,exposed] [--seeds 1-3] [--who firstTimer|skilled]
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { doorNight } from '../night-lead.ts'
import { playNight, type NightPlayer } from '../night-measure.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-3').split('-').map(Number) as [number, number]
const who = flag('--who', 'firstTimer') as NightPlayer

export function chittersOf(park: ReferenceParkName, seed: number, player: NightPlayer) {
  const times: number[] = []
  const leaps = new Map<number, number>()
  playNight(doorNight(park, seed), player, (k) => {
    for (const e of k.events) {
      if (e.kind !== 'packAlerted' && e.kind !== 'leap') continue
      times.push(k.tick / TICK_HZ)
      if (e.kind === 'leap') leaps.set(e.actor as number, (leaps.get(e.actor as number) ?? 0) + 1)
    }
  })
  let most = 0
  let at = 0
  for (let i = 0, j = 0; i < times.length; i++) {
    while (times[i]! - times[j]! > 4) j++
    if (i - j + 1 > most) [most, at] = [i - j + 1, times[j]!]
  }
  return { park, seed, who: player, chitters: times.length, most4s: most, at: Math.round(at), mostLeapsOneActor: Math.max(0, ...leaps.values()) }
}

if (import.meta.url === `file://${process.argv[1]}`) for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(chittersOf(park, seed, who)))
