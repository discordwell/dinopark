// Usage: node tools/scripted-ends.ts [persona] [seeds,comma] [profiles,comma]
// Round sixteen: whether scripted.test's R27 nights (the thrill-seeker's whole run, seeds 20261217, 13, 59, both
// profiles) end, and if not where the night stands: the breach's last log lines and the player's state.
import { runOnFrom, runToBreach, type RunOptions } from '../src/core/scripted/run.ts'
import type { Persona } from '../src/core/scripted/personas.ts'
import { seedOf } from '../src/core/ids.ts'

const persona = (process.argv[2] ?? 'thrillSeeker') as Persona
const seeds = (process.argv[3] ?? '20261217,13,59').split(',').map(Number)
const profiles = (process.argv[4] ?? 'skilled,firstTimer').split(',') as NonNullable<RunOptions['profile']>[]
for (const seed of seeds) {
  const options: RunOptions = { seed: seedOf(seed), persona, maxInputs: 400_000 }
  const half = runToBreach(options)
  for (const profile of profiles) {
    const r = runOnFrom(half, { ...options, profile })
    const s = r.final
    const b = s.act === 'breach' ? s.breach : null
    console.log(JSON.stringify({ seed, profile, ended: r.ended, breachTicks: r.ticks.breach, shots: r.counts.shot ?? 0, reloaded: r.counts.reloaded ?? 0, hurt: r.counts.hurt ?? 0 }))
    if (!r.ended && b) {
      console.log('  last:', r.log.slice(-6).join(' | '))
      console.log('  player', JSON.stringify({ at: b.player.at, inside: b.player.inside, rounds: b.rounds, relaysOn: b.relaysOn, phase: b.phase, hurt: b.hurt ?? null }))
      const near = b.actors.filter((a) => a.mode !== 'dead').map((a) => ({ id: a.id, kind: a.kind, mode: a.mode, d: Math.round(Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z)) })).sort((x, y) => x.d - y.d).slice(0, 5)
      console.log('  nearest', JSON.stringify(near))
    }
  }
}
