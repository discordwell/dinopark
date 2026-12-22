// Usage: node tools/sound/hush-scene.ts <out dir>
// The same minute of night as it is said today and under `&look=horror` (hush.ts), for tools/sound/render.ts `timeline`:
//   0 to 14 s   nothing near; a dead lamp stands 9 m to your right
//   14 to 26 s  a raptor awake to you, coming round from 18 m to 7 m on your left, its pack chittering as the view says it
//   26 s        its growl, two seconds, and then the bite
// Writes spoken.json and hushed.json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SoundCue } from '../../src/contract/view.ts'
import type { HeardAnimal, SoundScene } from '../../src/game/sound/scene.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'

const out = process.argv[2]
if (!out) throw new Error('usage: node tools/sound/hush-scene.ts <out dir>')
mkdirSync(out, { recursive: true })
const listener = { x: 0, y: 1.7, z: 0, yaw: 0 }
const at = (t: number) => {
  const k = Math.min(1, Math.max(0, (t - 14) / 12))
  const far = 18 - 11 * k
  const turn = Math.PI * (0.25 + 0.35 * k)
  return { x: -Math.sin(turn) * far, z: -Math.cos(turn) * far }
}
const scene = (t: number): SoundScene => {
  const raptor: HeardAnimal = { at: at(t), kind: 'velociraptor', hunts: true, key: 'actor:1', voice: 0.4, stirred: 'found' }
  return { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: t < 14 ? [] : [raptor], hunterMetres: t < 14 ? 80 : Math.hypot(at(t).x, at(t).z), visitorCenter: null, posts: [{ x: 9, z: -3 }] }
}
const cue = (t: number, sound: SoundCue['sound'], more: Partial<SoundCue> = {}): { t: number; cue: SoundCue } => ({ t, cue: { sound, at: { ...at(t), y: 0 }, volume: 1, ...more } as SoundCue })
const seconds = 32
const base: Timeline = {
  seconds,
  slices: Array.from({ length: seconds * 2 }, (_, i) => ({ t: i / 2, scene: scene(i / 2), listener })),
  cues: [cue(15, 'pack.chitter'), cue(17.4, 'pack.chitter'), cue(19, 'animal.hiss'), cue(21, 'pack.chitter'), cue(23.5, 'pack.chitter'), cue(26, 'animal.growl', { lead: 2 }), cue(28, 'player.hurt', { at: null })],
}
writeFileSync(join(out, 'spoken.json'), JSON.stringify(base))
writeFileSync(join(out, 'hushed.json'), JSON.stringify({ ...base, hushed: true }))
