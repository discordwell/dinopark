// Usage: node tools/night-wakings.ts [--places compact,sprawling,exposed,thin,rich,fenced] [--who firstTimer,skilled] [--seeds 1-10] [--fight wound]
// The coordinator's 04:47Z (stranger B, lane/proofpb nights-b n2-005 to n2-012, n2-042, n3-104: "waking into a pack already
// killing my guards"): every waking after a lost night on the scripted players' nights, and whether a hunter (a pack's,
// a large hunter or the big one, alive) stood within `NEAR_METRES` of the player in the first `FIRST_SECONDS` after the
// waking ends (WAKE.holdSeconds + WAKE.darkSeconds + WAKE.redSeconds), and in the player's view then. One JSON line a waking, the count at the end.
import type { BreachState } from '../src/contract/breach.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { WAKE } from '../src/core/data/breach.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { SPECIES } from '../src/core/data/species.ts'
import { distance } from '../src/core/geom/vec2.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { withFight } from '../src/core/breach/animals/pack.ts'
import { doorNight } from './night-lead.ts'
import { playNight } from './night-measure.ts'

const NEAR_METRES = 18
const FIRST_SECONDS = 5

export interface Waking {
  readonly place: string
  readonly who: string
  readonly seed: number
  /** Seconds into the night the waking ended. */
  readonly t: number
  /** The nearest live hunter in the first FIRST_SECONDS, metres; null: none on the site. */
  readonly nearest: number | null
  readonly near: boolean
  /** A hunter within NEAR_METRES stood in the player's frame (NIGHT_PRINT's field) at some tick of those seconds. */
  readonly inView: boolean
  /** A hunter within NEAR_METRES was awake to the player (warning or hostile) or coming at them in those seconds: a fight, not a pack feeding. */
  readonly minding: boolean
}

const hunts = (kind: string): boolean => {
  const role = (SPECIES as Record<string, { breach: { role: { kind: string; attack?: string } } }>)[kind]?.breach.role
  return role !== undefined && (role.kind === 'fodder' || (role.kind === 'large' && role.attack === 'hunt'))
}

const COMING = ['stalk', 'crouch', 'leap', 'alert', 'charge', 'swing']

function hunters(b: BreachState): { at: { x: number; z: number }; minding: boolean }[] {
  const actors = b.actors.filter((a) => a.mode !== 'dead' && (a.pack !== null || hunts(a.kind))).map((a) => ({ at: a.at, minding: COMING.includes(a.mode) || (b.attention[a.id]?.state ?? 'ignoring') !== 'ignoring' }))
  return [...actors, ...(b.headline.phase === 'contain' ? [] : [{ at: b.headline.at, minding: b.headline.phase === 'striking' }])]
}

function inFrame(b: BreachState, at: { x: number; z: number }): boolean {
  const p = b.player
  const toward = Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z))
  const off = Math.abs(Math.atan2(Math.sin(toward - p.yaw), Math.cos(toward - p.yaw)))
  return off <= ((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180
}

export function nightWakings(place: ReferenceParkName, who: BreachProfile, seed: number, wound = false): Waking[] {
  const out: Waking[] = []
  const wake = Math.round((WAKE.holdSeconds + WAKE.darkSeconds + WAKE.redSeconds) * TICK_HZ)
  let watching: { from: number; nearest: number | null; inView: boolean; minding: boolean } | null = null
  playNight(wound ? withFight(doorNight(place, seed), 'wound') : doorNight(place, seed), who, (k) => {
    if (k.after.act !== 'breach') return
    const b = k.after.breach
    const tick = b.tick as number
    if (b.wokeAt !== undefined && tick === (b.wokeAt as number) + wake + 1) watching = { from: tick, nearest: null, inView: false, minding: false }
    if (watching === null) return
    for (const h of hunters(b)) {
      const d = distance(h.at, b.player.at)
      watching.nearest = watching.nearest === null ? d : Math.min(watching.nearest, d)
      if (d <= NEAR_METRES && inFrame(b, h.at)) watching.inView = true
      if (d <= NEAR_METRES && h.minding) watching.minding = true
    }
    if (tick - watching.from >= FIRST_SECONDS * TICK_HZ) {
      const nearest = watching.nearest === null ? null : Math.round(watching.nearest * 10) / 10
      out.push({ place, who, seed, t: Math.round(tick / TICK_HZ), nearest, near: nearest !== null && nearest <= NEAR_METRES, inView: watching.inView, minding: watching.minding })
      watching = null
    }
  })
  return out
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const flag = (name: string, or: string): string => {
    const i = args.indexOf(name)
    return i >= 0 ? (args[i + 1] ?? or) : or
  }
  const places = flag('--places', 'compact,sprawling,exposed,thin,rich,fenced').split(',') as ReferenceParkName[]
  const whos = flag('--who', 'firstTimer,skilled').split(',') as BreachProfile[]
  const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]
  const all: Waking[] = []
  for (const who of whos) for (const place of places) for (let seed = s0; seed <= (s1 ?? s0); seed++) {
    for (const w of nightWakings(place, who, seed, flag('--fight', 'today') === 'wound')) {
      all.push(w)
      console.log(JSON.stringify(w))
    }
  }
  console.log(`wakings ${all.length}  a hunter within ${NEAR_METRES} m in the first ${FIRST_SECONDS} s ${all.filter((w) => w.near).length}  in view ${all.filter((w) => w.inView).length}  awake to you or coming ${all.filter((w) => w.minding).length}`)
}
