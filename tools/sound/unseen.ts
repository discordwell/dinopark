// Round six, step 2 ("nothing dies unheard-of"): every animal sound and every death the night plays, counted on
// the scripted players' nights, by whether the player could have seen where it came from. Plays the reference
// parks (or `fb:<player>:<rounds>:<seed>` parks) with the night's scripted players, takes the cues the view
// really starts (breachView(...).sounds) and the scene's own animal sounds (a pack feeding, a raptor's tell), and
// for each says how far it was, whether it stood in view (within FODDER.viewDegrees of your look, in your sight's
// reach, nothing between) as it sounded or in the 3 s before, and how loud the engine places it (dB under near).
//
//   node tools/sound/unseen.ts [ref | compact | sprawling | exposed | fb:...]... [--players skilled,firstTimer]
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { FODDER } from '../../src/core/data/animals.ts'
import { EYES } from '../../src/core/data/look.ts'
import { FEED } from '../../src/core/data/sound.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { litAt, sightMetres } from '../../src/core/breach/sight.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { hearCue } from '../../src/game/sound/engine.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const players = (args.includes('--players') ? args[args.indexOf('--players') + 1]! : 'skilled,firstTimer').split(',') as BreachProfile[]
const specs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--players').flatMap((s) => (s === 'ref' || args.length === 0 ? ['compact', 'sprawling', 'exposed'] : [s]))
const EYES_SHOWN: number = EYES.showMetres
const NIGHT_TICKS_MAX = 40 * 60 * TICK_HZ
/** Seen this long before it sounds counts as seen. */
const SEEN_SECONDS = 3

/**
 * Where it is stands in your view now: within FODDER.viewDegrees of your look, nothing between, and near enough to be
 * drawn (an animal's eyes show within EYES_SHOWN m, 05 rule 4; a body in the dark no farther than its sight of you).
 */
function inView(act: BreachAct, at: Vec2): boolean {
  const p = act.breach.player
  const gap = distance(at, p.at)
  if (gap <= 1.5) return true
  if (gap > Math.max(EYES_SHOWN, sightMetres(p, litAt(act.level, p.at)))) return false
  const bearing = Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z))
  const off = Math.abs(Math.atan2(Math.sin(bearing - p.yaw), Math.cos(bearing - p.yaw)))
  return off <= (FODDER.viewDegrees * Math.PI) / 180 && lineOfSight(levelColliders(act.level), p.at, at)
}

interface Heard {
  readonly key: string
  readonly metres: number
  readonly seen: boolean
  readonly db: number
}

const ANIMAL = (s: SoundCue['sound']): boolean => s.startsWith('animal.') || s === 'pack.chitter' || s === 'big.call' || s.startsWith('member.')

function play(spec: string, profile: BreachProfile): Heard[] {
  let state: GameState = cutAt(buildReferencePark(spec as ReferenceParkName)).act
  let mind: BotMind = FRESH_MIND
  const heard: Heard[] = []
  /** The tick each actor last stood in view. */
  const lastSeen = new Map<number, number>()
  let feeding = new Set<string>()
  let crouched = new Set<string>()
  for (let tick = 0; state.act === 'breach' && tick < NIGHT_TICKS_MAX; tick++) {
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    if (next.state.act !== 'breach') break
    const act = next.state
    const b = act.breach
    for (const a of b.actors) if (a.mode !== 'dead' && inView(act, a.at)) lastSeen.set(a.id, tick)
    const ear = { x: b.player.at.x, y: 1.7, z: b.player.at.z, yaw: b.player.yaw }
    const near = (at: Vec2): number | undefined => b.actors.reduce<{ id: number; d: number } | null>((best, a) => (distance(a.at, at) < (best?.d ?? 3) ? { id: a.id, d: distance(a.at, at) } : best), null)?.id
    const seenAt = (at: Vec2): boolean => {
      if (inView(act, at)) return true
      const id = near(at)
      return id !== undefined && tick - (lastSeen.get(id) ?? -Infinity) <= SEEN_SECONDS * TICK_HZ
    }
    const record = (key: string, cue: SoundCue): void => {
      const at = cue.at ? { x: cue.at.x, z: cue.at.z } : null
      const h = hearCue(cue, ear)
      heard.push({ key, metres: at ? distance(at, b.player.at) : 0, seen: at ? seenAt(at) : true, db: 20 * Math.log10(Math.max(h.gain, 1e-6) / Math.max(cue.volume, 1e-6)) })
    }
    const events = next.events
    for (const cue of breachView(act, events).sounds) {
      if (!ANIMAL(cue.sound)) continue
      const down = cue.sound === 'animal.die' ? events.find((e) => e.kind === 'actorDown') : undefined
      const roar = cue.sound === 'animal.roar' ? events.find((e) => e.kind === 'windup' || e.kind === 'strikeStart') : undefined
      record(down && down.kind === 'actorDown' ? `animal.die:${down.by ?? '?'}` : roar ? `animal.roar:${roar.kind}` : cue.sound, cue)
    }
    // The scene's own: a pack beginning to feed (heard as long as it eats), a raptor crouching (its tell).
    const scene = sceneOf(act, null)
    if (scene.kind === 'night') {
      // As the engine hears them (feeding.ts): the FEED.voices nearest eaters within FEED.metres.
      const eaters = (scene.feeding ?? []).filter((f) => distance(f.at, b.player.at) <= FEED.metres).sort((x, y) => distance(x.at, b.player.at) - distance(y.at, b.player.at)).slice(0, FEED.voices)
      const nowFeeding = new Set(eaters.map((f) => f.key))
      for (const f of eaters) if (!feeding.has(f.key)) record('animal.feed', { sound: 'animal.feed', at: { x: f.at.x, y: 0, z: f.at.z }, volume: 1 })
      feeding = nowFeeding
      const nowCrouched = new Set(scene.animals.filter((a) => a.crouching && a.key).map((a) => a.key!))
      for (const a of scene.animals) if (a.crouching && a.key && !crouched.has(a.key)) record('animal.tell', { sound: 'animal.hiss', at: { x: a.at.x, y: 0, z: a.at.z }, volume: 2 })
      crouched = nowCrouched
    }
    state = next.state
  }
  return heard
}

const all: Heard[] = []
for (const spec of specs) for (const profile of players) all.push(...play(spec, profile))
const keys = [...new Set(all.map((h) => h.key))].sort()
const median = (xs: number[]): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN)
console.log(`nights: ${specs.join(', ')} x ${players.join(', ')}`)
console.log(`${'sound'.padEnd(22)}${'heard'.padEnd(7)}${'unseen'.padEnd(8)}${'median m'.padEnd(10)}${'unseen m'.padEnd(10)}${'unseen within 12 dB'.padEnd(21)}unseen dB under near (median)`)
for (const k of keys) {
  const h = all.filter((x) => x.key === k)
  const unseen = h.filter((x) => !x.seen)
  console.log(`${k.padEnd(22)}${String(h.length).padEnd(7)}${String(unseen.length).padEnd(8)}${median(h.map((x) => x.metres)).toFixed(0).padEnd(10)}${median(unseen.map((x) => x.metres)).toFixed(0).padEnd(10)}${String(unseen.filter((x) => x.db > -12).length).padEnd(21)}${median(unseen.map((x) => x.db)).toFixed(1)}`)
}
