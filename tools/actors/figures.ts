// Usage: node tools/actors/figures.ts [--parks compact,sprawling,exposed] [--players screen,firstTimer] [--lose] [--rules]
// Every figure of a person the night draws, and whether the rules put it there (lane/actors round six, step 1;
// stranger J: "a standing teal figure ... gone 2.5 s later", "I could not tell whether these were people, the
// game or a fault"). Plays each reference park's night (cut to the attack) with the scripted players and reads
// the first-person view each tick as the screen draws it (the witness's eye, fp/witness.ts), and for every
// person.* entity (a member of the detail, a keeper by a carcass) asks:
//   standing  drawn upright: a clip other than its death, or its death not yet past the knees (the scene's
//             fall share, fp/witness.ts fallShare, for the member of the scene)
//   framed    its feet, middle or head on the print, inside the night's far plane (figures.ts onPrint)
// It prints, per night, every stretch a figure stood (who, why the rules drew him, where, how long, how far,
// how long in frame) and these faults, each a figure the rules did not put there:
//   gone      a figure drawn in one tick and not in the next, where the next tick's eye has him on the print
//   alive     a member's body drawn while the rules have him alive and with you (a night begun again)
//   stray     a member standing with no hit of his in its window (R108: one is seen only taking a hit)
// --lose: after the scripted player's first death it no longer fires or throws a flare until a night is lost
// (R129 (2)), and the night begun again is read for a minute more.
import type { GameState } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { createFigures, onPrint } from '../../src/game/fp/figures.ts'
import { fallShare, witnessed } from '../../src/game/fp/witness.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['screen', 'firstTimer']) as BreachProfile[]
const lose = args.includes('--lose')
/** --rules reads the view model's entities as they are; by default they pass through the screen's own figure keeping (figures.ts createFigures). */
const screen = !args.includes('--rules')

// The measure's own thresholds (a tool's, not the game's).
/** The kit's death clip of a person (staff.ts lengths.death) and the share of it before the knees give (its `drop` starts at 0.16). */
const DEATH_CLIP = 1.14
const UPRIGHT_SHARE = 0.25
const NIGHT_SECONDS_MAX = 40 * 60

/** The share of his death a figure is drawn at, as fp/actors.ts poses it; null when not in a death clip. */
function deathShare(e: EntityView, view: FirstPersonView): number | null {
  if (e.clip !== 'death') return null
  if (view.intercept?.member === e.key) return fallShare(view.intercept.seconds)
  return Math.min(1, e.clipTime / DEATH_CLIP)
}

interface Stretch { key: string; why: string; from: number; to: number; metres: number; framedTicks: number; at: string }

function play(start: GameState, profile: BreachProfile, name: string): void {
  let state = start
  let mind: BotMind = FRESH_MIND
  let events: readonly import('../../src/contract/game.ts').GameEvent[] = []
  let last = new Map<string, EntityView>()
  const standing = new Map<string, Stretch>()
  const stretches: Stretch[] = []
  const faults: string[] = []
  let lostAt: number | null = null
  let diedAt: number | null = null
  const figures = createFigures()
  for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
    const b = state.breach
    const t = b.tick / TICK_HZ
    if (b.opening === null) {
      const view = witnessed(breachView(state, events))
      // As the screen keeps them (fpScreen.ts, figures.ts); the prone cut it lays the dead in changes no place or clip.
      const drawn = screen ? figures.sync(view.entities, view) : view.entities
      const now = new Map<string, EntityView>()
      for (const e of drawn) {
        if (!e.asset.startsWith('person.') || e.key.startsWith('opening:')) continue
        const inFrame = onPrint(view, e)
        now.set(e.key, e)
        const member = e.key.startsWith('member:') ? Number(e.key.slice(7)) : null
        if (member !== null && e.clip === 'death' && b.withYou.some((m) => m === member)) faults.push(`alive ${t.toFixed(1)} s ${e.key} drawn dead while with you`)
        const share = deathShare(e, view)
        const up = share === null || share < UPRIGHT_SHARE
        const metres = Math.hypot(e.at.x - b.player.at.x, e.at.z - b.player.at.z)
        if (up) {
          let s = standing.get(e.key)
          if (!s) {
            const scene = view.intercept?.member === e.key ? 'his scene (R123)' : null
            const lived = member !== null && b.hits.some((h) => h.takenBy === member && !h.died && b.tick - h.tick <= 2 * TICK_HZ) ? 'a hit he lived (r84)' : null
            const why = scene ?? lived ?? (member !== null ? 'none' : e.asset)
            if (why === 'none') faults.push(`stray ${t.toFixed(1)} s ${e.key} standing with no hit of his`)
            s = { key: e.key, why, from: t, to: t, metres, framedTicks: 0, at: `${e.at.x.toFixed(0)},${e.at.z.toFixed(0)}` }
            standing.set(e.key, s)
            stretches.push(s)
          }
          s.to = t
          if (inFrame) s.framedTicks++
        } else standing.delete(e.key)
      }
      // Gone while you look: drawn in the last tick, not in this one, where this tick's eye would still have him on the print.
      for (const [key, e] of last) {
        if (now.has(key) || !onPrint(view, e)) continue
        faults.push(`gone ${t.toFixed(1)} s ${key} would be on the print and is not drawn`)
      }
      for (const key of standing.keys()) if (!now.has(key)) standing.delete(key)
      last = now
    }
    if (lostAt !== null && t > lostAt + 60) break
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const input = lose && diedAt !== null && lostAt === null ? { ...step.input, fire: false, flare: false } : step.input
    const next = advanceGame(state, { act: 'breach', input })
    if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
    events = next.events
    for (const e of next.events) {
      if (e.kind !== 'reloaded') continue
      diedAt ??= t
      if ((e as { nightLost?: boolean }).nightLost) lostAt = t
    }
    state = next.state
  }
  const end = state.act === 'breach' ? state.breach.tick / TICK_HZ : NaN
  console.log(`${name} ${profile}: ${end.toFixed(0)} s, ${stretches.length} figures stood${lostAt !== null ? `, night lost at ${lostAt.toFixed(0)} s` : ''}`)
  const why = new Map<string, number>()
  for (const s of stretches) why.set(s.why, (why.get(s.why) ?? 0) + 1)
  console.log(`  why: ${[...why].map(([k, n]) => `${k} ${n}`).join(', ')}`)
  for (const s of stretches) console.log(`  ${s.from.toFixed(1)}-${s.to.toFixed(1)} s ${s.key} (${s.why}) at ${s.at}, ${s.metres.toFixed(1)} m, in frame ${(s.framedTicks / TICK_HZ).toFixed(1)} s`)
  const kinds = new Map<string, number>()
  for (const f of faults) kinds.set(f.split(' ')[0]!, (kinds.get(f.split(' ')[0]!) ?? 0) + 1)
  console.log(`  faults: ${faults.length === 0 ? 'none' : [...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}`)
  for (const f of faults.slice(0, 12)) console.log(`    ${f}`)
}

for (const name of parks) {
  const { act } = cutAt(buildReferencePark(name))
  for (const profile of players) play(act, profile, name)
}
