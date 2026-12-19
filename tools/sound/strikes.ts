// Sound nine, step 3 (stranger R: "No sound at all came before any of the seven catches."): every strike staged by the
// scripted players, and what was heard of its striker before it. A strike is a catch in the opening (the scripted opener
// slowed to a third, `dawdle`, or slowed and turning to face the raptor for 1.5 s in every 4, `glance`, as
// tools/night-strikes.ts plays it) or a hit that lands at night (a hurt, a man's scene, a death; the scripted players).
// For each: the seconds its striker had been heard coming (the scene's `coming`, scene.ts, without a break up to the
// strike), the seconds since its tell (the `tell` event, animal.near) and since its crouch's tell (animal.tell), and how
// far off it was as it began to come.
//
//   node tools/sound/strikes.ts [--parks compact,sprawling,exposed] [--seeds 1-3] [--who firstTimer|skilled]
import type { GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { sceneOf, type HeardAnimal } from '../../src/game/sound/scene.ts'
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

export interface Strike {
  readonly where: string
  readonly kind: 'catch' | 'hurt' | 'man' | 'death'
  readonly t: number
  /** Seconds heard coming without a break up to the strike; 0: not heard coming. */
  readonly coming: number
  /** Metres off as it began to come. */
  readonly fromMetres: number | null
  /** Seconds since its tell (animal.near) or its crouch's tell (animal.tell), within the last 10 s; null: none. */
  readonly tell: number | null
  readonly crouch: number | null
}

/** Each animal's run of `coming` (from when, and how far off then), its last tell and crouch, by key, kept per tick. */
function createEar() {
  const coming = new Map<string, { since: number; metres: number }>()
  const tells = new Map<string, number>()
  const crouches = new Map<string, number>()
  /** Each run of `coming` that ended, its seconds (one that ended in a strike too). */
  const runs: number[] = []
  return {
    runs,
    hear(s: GameState, t: number): void {
      if (s.act !== 'breach') return
      const scene = sceneOf(s, null)
      const animals: readonly HeardAnimal[] = scene.kind === 'night' || scene.kind === 'room' ? scene.animals : []
      const p = s.breach.player.at
      const now = new Set<string>()
      for (const a of animals) {
        if (!a.key) continue
        if (a.crouching && !crouches.has(`${a.key}:on`)) crouches.set(a.key, t)
        if (a.crouching) crouches.set(`${a.key}:on`, t)
        else crouches.delete(`${a.key}:on`)
        if (a.coming === undefined) continue
        now.add(a.key)
        if (!coming.has(a.key)) coming.set(a.key, { since: t, metres: Math.hypot(a.at.x - p.x, a.at.z - p.z) })
      }
      for (const [k, run] of [...coming]) {
        if (now.has(k)) continue
        runs.push(t - run.since)
        coming.delete(k)
      }
    },
    told(key: string, t: number): void {
      tells.set(key, t)
    },
    strike(where: string, kind: Strike['kind'], key: string, t: number): Strike {
      const run = coming.get(key)
      const since = (m: Map<string, number>): number | null => {
        const at = m.get(key)
        return at !== undefined && t - at <= 10 ? Math.round((t - at) * 100) / 100 : null
      }
      return { where, kind, t: Math.round(t * 10) / 10, coming: run ? Math.round((t - run.since) * 100) / 100 : 0, fromMetres: run ? Math.round(run.metres * 10) / 10 : null, tell: since(tells), crouch: since(crouches) }
    },
  }
}

export function openingStrikes(park: ReferenceParkName, seed: number, style: 'dawdle' | 'glance'): Strike[] {
  let s: GameState = doorNight(park, seed)
  const ear = createEar()
  const out: Strike[] = []
  for (let tick = 0; tick < 4 * 60 * TICK_HZ && s.act === 'breach' && s.breach.opening !== null; tick++) {
    const b = s.breach
    const o = b.opening!
    let input = nextOpeningInput(s)
    input = { ...input, moveZ: input.moveZ * 0.35, moveX: input.moveX * 0.35 }
    const r = o.raptor
    if (style === 'glance' && r !== null && tick % (4 * TICK_HZ) < 1.5 * TICK_HZ) {
      const want = Math.atan2(-(r.at.x - b.player.at.x), -(r.at.z - b.player.at.z))
      input = { ...input, moveZ: 0, moveX: 0, yawDelta: Math.atan2(Math.sin(want - b.player.yaw), Math.cos(want - b.player.yaw)) }
    }
    const next = advanceGame(s, { act: 'breach', input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    const t = tick / TICK_HZ
    // The ear hears the frame before the catch: the catch's own tick starts the scene again at the grab.
    if (next.state.act === 'breach' && next.state.breach.opening !== null && next.state.breach.opening.deaths > o.deaths) out.push(ear.strike(`${park}/${seed}/opening-${style}`, 'catch', 'opening:raptor', t))
    else ear.hear(next.state, t)
    s = next.state
  }
  return out
}

export function nightStrikes(park: ReferenceParkName, seed: number, player: NightPlayer): { strikes: Strike[]; runs: number[]; seconds: number } {
  const ear = createEar()
  const out: Strike[] = []
  const keyOf = (by: number | 'headline'): string => (by === 'headline' ? 'headline' : `actor:${by}`)
  let seconds = 0
  playNight(doorNight(park, seed), player, (k) => {
    const t = k.tick / TICK_HZ
    if (k.before.breach.opening !== null) return
    for (const e of k.events) {
      if (e.kind === 'tell') ear.told(keyOf(e.by as number | 'headline'), t)
      if (e.kind === 'hurt') out.push(ear.strike(`${park}/${seed}/${player}`, 'hurt', keyOf(e.by as number | 'headline'), t))
      if (e.kind === 'hit' && e.hit.by !== undefined) out.push(ear.strike(`${park}/${seed}/${player}`, e.hit.takenBy === 'player' ? 'death' : 'man', keyOf(e.hit.by as number | 'headline'), t))
    }
    ear.hear(k.after, t)
    seconds = t
  })
  return { strikes: out, runs: ear.runs, seconds }
}

/** The table: each strike, then how many were heard coming and for how long. */
export function summary(strikes: readonly Strike[]): string {
  const heard = strikes.filter((s) => s.coming > 0)
  const leads = heard.map((s) => s.coming).sort((a, b) => a - b)
  const mid = leads.length ? leads[Math.floor(leads.length / 2)]! : 0
  return `${strikes.length} strikes, ${heard.length} heard coming; lead seconds min ${leads[0] ?? '-'}, median ${mid}, max ${leads.at(-1) ?? '-'}; with a tell in the 10 s before: ${strikes.filter((s) => s.tell !== null).length}; with a crouch's tell: ${strikes.filter((s) => s.crouch !== null).length}`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const all: Strike[] = []
  const runs: number[] = []
  let nightSeconds = 0
  for (const park of parks) {
    for (let seed = s0; seed <= (s1 ?? s0); seed++) {
      for (const style of ['dawdle', 'glance'] as const) all.push(...openingStrikes(park, seed, style))
      const n = nightStrikes(park, seed, who)
      all.push(...n.strikes)
      runs.push(...n.runs)
      nightSeconds += n.seconds
    }
  }
  for (const s of all) console.log(JSON.stringify(s))
  const heard = runs.reduce((a, b) => a + b, 0)
  console.log(`night: heard coming ${runs.length} times, ${Math.round(heard)} s of ${Math.round(nightSeconds)} s of night (${Math.round((100 * heard) / Math.max(1, nightSeconds))}%); runs over 3 s: ${runs.filter((r) => r > 3).length}, longest ${Math.round(Math.max(0, ...runs) * 10) / 10} s`)
  console.log(`opening: ${summary(all.filter((s) => s.kind === 'catch'))}`)
  console.log(`night: ${summary(all.filter((s) => s.kind !== 'catch'))}`)
}
