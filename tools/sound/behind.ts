// Sound twelve, step 2: is behind told from ahead? Renders the night page's one follower 16 m straight ahead and 16 m
// straight behind (src/soundpage/night.ts `pack.follow@16m:*`) and prints, for each, its loudest moment through a laptop
// and its colour's centre, and between them the table's two distances (colour, shape: NIGHT_PROOF.confuse). Then the
// wounded raptor's run going away behind you (`animal.limp:velociraptor:run`, longer than its row): each step's level by
// how far off it is, so a fade reads as a fade and a cut as a cut.
//
//   node tools/sound/behind.ts
import { NIGHT_PROOF, LIMP_GAIT, PACK_FOLLOW, PLACE } from '../../src/core/data/sound.ts'
import { meter } from './meter.ts'
import { SAVE } from '../../src/core/data/breach.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import type { SoundScene } from '../../src/game/sound/scene.ts'
import { EAR } from '../../src/soundpage/scenes.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { bandDistance, readingOf, shapeDistance } from './table.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const f = (x: number, d = 1) => x.toFixed(d)
const m = NIGHT_PROOF.followers[0]![2]
await withRenderer(async (render) => {
  const ahead = readingOf((await render({ night: `pack.follow@${m}m:ahead`, sampleRate: RATE, seed: 1 })).floats, RATE)
  const behind = readingOf((await render({ night: `pack.follow@${m}m:behind`, sampleRate: RATE, seed: 1 })).floats, RATE)
  // Sound thirteen (the brief: "the feet behind are louder than the chuckle they follow"): the behind row's chuckle and its
  // feet apart, each its loudest moment through a laptop: from the chuckle's start to its feet, and from its feet on.
  {
    const { floats, rendered } = await render({ night: `pack.follow@${m}m:behind`, sampleRate: RATE, seed: 1 })
    const part = (from: number, seconds: number) => meter(floats.map((ch) => ch.slice(Math.round(from * RATE), Math.round((from + seconds) * RATE))), RATE).small.maxMomentary
    const pairs = rendered.played.filter((p) => p.key === 'pack.follow:feet').map((feet) => [rendered.played.filter((p) => p.key === 'pack.follow' && p.t < feet.t).at(-1)!, feet] as const)
    for (const [chuckle, feet] of pairs) {
      const c = part(chuckle.t, feet.t - chuckle.t)
      const ft = part(feet.t, 0.6)
      console.log(`behind, apart (${f(chuckle.t, 2)} s): the chuckle laptop ${f(c)}, its feet laptop ${f(ft)}: the feet ${f(ft - c)} dB against the chuckle`)
    }
  }
  for (const [name, r] of [['ahead', ahead], ['behind', behind]] as const) console.log(`one follower ${m} m ${name.padEnd(6)}: laptop ${f(r.laptop)}, loudest ${f(r.max)} LUFS, colour centre ${Math.round(r.centreHz)} Hz`)
  const C = NIGHT_PROOF.confuse
  const band = bandDistance(ahead, behind)
  const shape = shapeDistance(ahead, behind)
  console.log(`ahead against behind: colour ${f(band)} + shape ${f(shape)}${band < C.bandDb && shape < C.shapeDb ? '  CONFUSABLE' : ` (told apart: colour >= ${C.bandDb} or shape >= ${C.shapeDb})`}`)

  // The run, from 3 m behind you a little to the right, until it is well past hearing.
  const pace = SPECIES.velociraptor.breach.speedWorld * SAVE.damagedPace
  const L = NIGHT_PROOF.limp
  const seconds = (LIMP_GAIT.metres.small + 4 - L.fromMetres) / pace
  const slices = Array.from({ length: Math.ceil(seconds / L.sliceSeconds) }, (_, i) => {
    const t = i * L.sliceSeconds
    const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [{ at: { x: L.sideMetres, z: L.fromMetres + pace * t }, kind: 'velociraptor', hunts: true, key: 'actor:0', voice: 0.5, limping: true }], hunterMetres: Infinity, visitorCenter: null, solo: 'feeding' }
    return { t, scene, listener: EAR }
  })
  const run: Timeline = { seconds: seconds + 1, slices, cues: [] }
  const { rendered } = await render({ timeline: run, sampleRate: RATE, seed: 1 })
  const steps = rendered.played.filter((p) => p.key.startsWith('animal.limp'))
  console.log(`\na wounded raptor running away at ${f(pace, 2)} m/s: ${steps.length} steps; level of each (dB re a step within ${PLACE.nearMetres} m) by metres:`)
  console.log(steps.map((p) => `${f(p.metres ?? 0)} m ${f(20 * Math.log10((p.gain ?? 1e-9) / LIMP_GAIT.volume.small), 1)}`).join(', '))
})
