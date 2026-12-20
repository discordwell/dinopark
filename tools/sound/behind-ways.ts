// Sound fifteen, step 3 (R181 (4); the research: "How to show 'behind' on stereo speakers. The sources give front and back
// only through HRTF"): each way of telling a sound behind you on two plain speakers (BEHIND.way: dull, pinna, echo), and
// headphones' head-related placement beside them, measured. Renders the rules' growl 9 m straight behind and its mirror 9 m
// straight ahead, and 45 degrees behind-left against ahead-left, through the game's engine, and prints for each way how far
// apart each pair is in colour and in shape (the night table's own distances, NIGHT_PROOF.confuse: under both limits a
// person could take one for the other) and how much quieter the one behind is through a laptop. A sound straight behind
// and straight ahead reach two speakers with the same level and timing in both; what is left to tell them apart is colour.
//
//   node tools/sound/behind-ways.ts
import { NIGHT_PROOF } from '../../src/core/data/sound.ts'
import { bandDistance, readingOf, shapeDistance } from './table.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const f = (x: number, d = 1): string => x.toFixed(d)
const C = NIGHT_PROOF.confuse
const WAYS = [
  ['speakers, dull', { ears: 'speakers', behind: 'dull' }],
  ['speakers, pinna', { ears: 'speakers', behind: 'pinna' }],
  ['speakers, echo', { ears: 'speakers', behind: 'echo' }],
  ['headphones (HRTF)', { ears: 'headphones' }],
] as const
const PAIRS = [
  ['straight', 'animal.growl:velociraptor@9m-behind', 'animal.growl:velociraptor@9m-ahead'],
  ['45 degrees left', 'animal.growl:velociraptor@9m-behind-left', 'animal.growl:velociraptor@9m-ahead-left'],
] as const
await withRenderer(async (render) => {
  for (const [name, spec] of WAYS) {
    for (const [pair, behindId, aheadId] of PAIRS) {
      const b = readingOf((await render({ night: behindId, sampleRate: RATE, seed: 1, ...spec })).floats, RATE)
      const a = readingOf((await render({ night: aheadId, sampleRate: RATE, seed: 1, ...spec })).floats, RATE)
      const band = bandDistance(a, b)
      const shape = shapeDistance(a, b)
      console.log(
        `${name.padEnd(18)} ${pair.padEnd(16)} behind against ahead: colour ${f(band)} dB, shape ${f(shape)} dB${band < C.bandDb && shape < C.shapeDb ? ' CONFUSABLE' : ''}; colour centre ${Math.round(b.centreHz)} against ${Math.round(a.centreHz)} Hz; behind through a laptop ${f(b.laptop - a.laptop)} dB, loudest ${f(b.max - a.max)} dB`,
      )
    }
  }
})
