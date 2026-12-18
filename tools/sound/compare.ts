// Two renders side by side, as each sounds and through a laptop's speakers: for each sound that
// carries meaning, its loudest moment before and after, and whether a laptop still plays it.
//
//   node tools/sound/compare.ts <before dir> <after dir> [--markdown]
//
// A sound holds on a laptop when its loudest moment through the small speaker is within
// MOST_LOST LU of its loudest moment as it is. Reads the <name>.meter.json files render.ts writes.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Meter } from './meter.ts'

/** The most a sound that carries meaning may lose through a laptop's speakers, LU. */
export const MOST_LOST = 6

const KINDS = ['compy', 'gallimimus', 'velociraptor', 'dilophosaurus', 'stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus']
/** The sounds that carry meaning (the brief's list): the night's floor and wind, the hiss, each animal's call, footfall, hurt and death, the horn, the day's tune and crowd. */
export const MEANING: readonly string[] = [
  'part.night', 'part.night_floor', 'part.night_wind', 'part.night_insects', 'part.night_calls',
  'part.day', 'part.day_tune', 'part.day_crowd', 'part.day_birds', 'part.day_breeze', 'part.day_calls', 'part.day_events', 'part.day_shore',
  'animal.hiss_velociraptor', 'animal.hiss_right-30m', 'relay.on_at-8m', 'player.die', 'door.open', 'door.barred', 'station.save', 'sting.strike',
  'step.walk_paving', 'step.sprint_paving', 'step.walk_grass', 'animal.charge_triceratops',
  ...['animal.call', 'animal.step', 'animal.hurt', 'animal.die'].flatMap((cue) => KINDS.map((k) => `${cue}_${k}`)),
]

const [beforeDir, afterDir] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const markdown = process.argv.includes('--markdown')
if (!beforeDir || !afterDir) throw new Error('usage: node tools/sound/compare.ts <before dir> <after dir> [--markdown]')

const read = (dir: string, name: string): Meter | null => {
  const file = join(dir, `${name}.meter.json`)
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Meter) : null
}
const f = (x: number | undefined): string => (x === undefined ? '' : Number.isFinite(x) ? x.toFixed(1) : '-inf')

let failing = 0
if (markdown) console.log('| sound | before | before, laptop | after | after, laptop | lost |\n|---|---|---|---|---|---|')
for (const name of MEANING) {
  const [b, a] = [read(beforeDir, name), read(afterDir, name)]
  if (!b && !a) continue
  const lost = a ? a.maxMomentary - a.small.maxMomentary : NaN
  const holds = lost <= MOST_LOST
  if (!holds) failing++
  const cells = [f(b?.maxMomentary), f(b?.small.maxMomentary), f(a?.maxMomentary), f(a?.small.maxMomentary), `${f(lost)}${holds ? '' : ' !'}`]
  console.log(markdown ? `| ${name} | ${cells.join(' | ')} |` : `${name.padEnd(30)} ${cells.map((c) => c.padStart(7)).join(' ')}`)
}
console.log(`${failing} of the sounds that carry meaning lose more than ${MOST_LOST} LU through a laptop's speakers`)
process.exitCode = failing ? 1 : 0
