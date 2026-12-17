// Usage: pnpm play:node [persona] [seed]
// Plays a whole run in Node from the seed to the ending card with the scripted player (unit
// `scripted`), and prints its log and tick counts. persona: careful | thrillSeeker | twistAware.
import { seedOf } from '../src/core/ids.ts'
import type { Persona } from '../src/core/scripted/personas.ts'
import { runToEnd } from '../src/core/scripted/run.ts'

const personas: readonly Persona[] = ['careful', 'thrillSeeker', 'twistAware']
const persona = (process.argv[2] ?? 'thrillSeeker') as Persona
if (!personas.includes(persona)) throw new Error(`persona must be one of ${personas.join(', ')}, got ${persona}`)
const seed = seedOf(Number(process.argv[3] ?? 20261217))

const started = performance.now()
const run = runToEnd({ seed, persona, maxInputs: 400_000 })
for (const line of run.log) console.log(line)
console.log(
  `${persona} seed ${seed}: ${run.ended ? `ended in ${run.final.act}` : `stopped in ${run.final.act}`}, ` +
    `${run.inputs} inputs, ${run.refusals} refused, ${run.ticks.operations} operations ticks, ${run.ticks.breach} breach ticks, ` +
    `${Math.round(performance.now() - started)} ms`,
)
if (!run.ended) process.exitCode = 1
