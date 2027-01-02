// Usage: node tools/pack-fight.ts [--fights today,wound] [--who firstTimer,slow,skilled,finisher,holder] [--parks compact,sprawling,exposed] [--seeds 1-10] [--check]
// lane/pack, 2026-12-19: the two fights side by side (notes/design/round-6/pack.md). One JSON row a night, played from the door
// by a scripted player: hurts, men lost, deaths, rounds fired and the lowest the rifle held, kills and wounds, minutes, whether
// the night ended, and under the second fight how often the followers rose and came in and what brought them.
// `--check` (07 section 19, step 3): every rise happened on easy prey (the rifle empty or the player hurt), and every hit a
// turned pair landed came after its rise's warning (R81: 3 s) and a second in the frame (R139; under R182 (1), its growl
// the seconds it asks before), and (R167 (2)) the night
// ended before the cap; exits 1 on any that did not.
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { BreachState, Fight } from '../src/contract/breach.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { ANIMAL_UNSEEN, STRIKE_WARNING, TRUCE } from '../src/core/data/animals.ts'
import { seenTurning, withFight } from '../src/core/breach/animals/pack.ts'
import { rackAt } from '../src/core/breach/power.ts'
import type { GameState } from '../src/contract/game.ts'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'
import { rowsOf, type Played } from './pack-played.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const fights = flag('--fights', 'today,wound').split(',') as ('today' | Fight)[]
const whos = flag('--who', 'firstTimer,slow,skilled').split(',') as BreachProfile[]
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]
const check = args.includes('--check')

export function packNight(park: ReferenceParkName, seed: number, who: BreachProfile, fight: 'today' | Fight, states?: GameState[]) {
  const door = doorNight(park, seed)
  const start = fight === 'today' ? door : withFight(door, fight)
  let hurts = 0
  let men = 0
  let deaths = 0
  let fired = 0
  let hits = 0
  let emptyTicks = 0
  // Each night lost: what killed (a turned pair coming in, a mate avenging, or today's hunt), the rifle, the racks left
  // with rounds on them, and how long the rifle had stood empty ('stranded': empty, and no rack left anywhere).
  // R169 (1): `with`, the pairs walking with the player then (turned and not given up), and `seen`, how many of those it
  // could have seen turn (seenTurning at the shot: the pair the round met always).
  const lost: { t: number; by: string; rounds: number; racksLeft: number; emptyFor: number; stranded: boolean; with: number; seen: number }[] = []
  // Each pack's last turning: whether the player could have seen it.
  const turnSeen = new Map<number, boolean>()
  // The most pairs that walked with the player at once, and of those how many it could have seen turn.
  let mostWith = 0
  let mostSeen = 0
  let witnessTurns = 0
  let witnessSeen = 0
  let emptySince: number | null = null
  let dry = 0
  let lowest = Infinity
  let kills = 0
  // R162: kills in the leap, and kills of one already wounded (a second round); the mates that cried and came; what they landed.
  let leapKills = 0
  let finishKills = 0
  let cries = 0
  // Seconds from the kill to its mate's cry (R162 (1): it first comes round into the frame and stands there a second).
  const cryAfter: number[] = []
  const killedAt = new Map<number, number>()
  let avengerLanded = 0
  const comes: Record<string, number> = { avenge: 0, empty: 0, hurt: 0 }
  let wounds = 0
  let runs = 0
  const rises: Record<string, number> = { empty: 0, hurt: 0 }
  let cameIn = 0
  // R167 (1): pairs that gave the player up at a station's door.
  let givesUp = 0
  let landedByTurned = 0
  const bad: string[] = []
  // Each animal's last rise (tick) and whether the rifle was empty or the player hurt then; each animal's run of ticks in the frame.
  const rose = new Map<number, number>()
  const { final, ticks } = playNight(start, who, (t) => {
    if (t.before.act !== 'breach') return
    const b = t.before.breach
    states?.push(t.after)
    if (b.opening === null) lowest = Math.min(lowest, b.rounds)
    // A tick counts once the night goes on past it, as pack-played.ts counts from row to row (a page never sees the night's last tick end).
    if (b.opening === null && b.armed && b.rounds === 0 && t.after.act === 'breach') emptyTicks++
    emptySince = b.armed && b.rounds === 0 ? (emptySince ?? (b.tick as number)) : null
    const sec = (b.tick as number) / TICK_HZ
    for (const e of t.events) {
      if (e.kind === 'shot') fired++
      if (e.kind === 'shot' && e.hit !== null) hits++
      if (e.kind === 'dryFire') dry++
      if (e.kind === 'actorDown' && e.by !== 'member') {
        const a = b.actors[e.actor]
        if (a !== undefined && a.pack !== null) {
          kills++
          killedAt.set(a.pack as number, b.tick as number)
          if (a.mode === 'leap') leapKills++
          else if (a.damaged === true) finishKills++
        }
      }
      if (e.kind === 'hurt') hurts++
      if (e.kind === 'hit') (e.hit.takenBy === 'player' ? deaths++ : men++)
      if (e.kind === 'hit' && e.hit.takenBy === 'player') {
        const a = e.by === 'headline' ? undefined : b.actors[e.by]
        const by = e.by === 'headline' ? 'headline' : a?.turned?.avenges !== undefined ? 'avenger' : a?.turned !== undefined ? 'follower' : (a?.kind ?? '?')
        const racksLeft = t.before.level.stations.reduce((n, st) => n + rackAt(t.before.level, b, st.cell), 0)
        const emptyFor = emptySince === null ? 0 : Math.round(((b.tick as number) - emptySince) / TICK_HZ)
        const w = walkingWith(b)
        lost.push({ t: Math.round(sec), by, rounds: b.rounds, racksLeft, emptyFor, stranded: b.rounds === 0 && racksLeft === 0, with: w.length, seen: w.filter((k) => turnSeen.get(k) === true).length })
      }
      if ((e.kind === 'hurt' || e.kind === 'hit') && e.by !== 'headline') {
        const by = e.kind === 'hurt' ? e.by : e.hit.by
        const a = by === undefined || by === 'headline' ? undefined : b.actors[by]
        if (a?.turned !== undefined) {
          landedByTurned++
          if (a.turned.avenges !== undefined) avengerLanded++
          const at = rose.get(a.id)
          const warned = at !== undefined && ((b.tick as number) - at) / TICK_HZ >= TRUCE.warnBeforeAttackSeconds - 1 / TICK_HZ
          // R182 (1): under the growl's rule its growl came the seconds it asks before (in your view or not); else R139's second in the frame.
          const framed = ANIMAL_UNSEEN.walksIntoView
            ? a.framed !== undefined && a.framed.seconds >= STRIKE_WARNING.framedSeconds - 1e-9
            : a.toldAt !== undefined && ((b.tick as number) - (a.toldAt as number)) / TICK_HZ >= (a.toldSeen === true ? ANIMAL_UNSEEN.growlSeenSeconds : ANIMAL_UNSEEN.growlUnseenSeconds) - 1 / TICK_HZ
          if (!warned || !framed) bad.push(`${park} ${seed} ${who} t=${sec.toFixed(1)}: actor ${a.id} landed (rose ${at === undefined ? 'never' : ((at as number) / TICK_HZ).toFixed(1)}, framed ${a.framed?.seconds ?? 0}, growled ${a.toldAt === undefined ? 'never' : ((a.toldAt as number) / TICK_HZ).toFixed(1)})`)
        }
      }
    }
    if (t.after.act !== 'breach') return
    const after = t.after.breach
    for (const e of t.events) {
      if (e.kind === 'packWounded') wounds++
      if (e.kind === 'packRuns') {
        runs++
        const seen = e.why !== 'saw' || b.actors.some((a) => a.pack === e.pack && a.mode !== 'dead' && seenTurning(t.before.level, b.player, a.at))
        if (e.why === 'saw') {
          witnessTurns++
          if (seen) witnessSeen++
        }
        turnSeen.set(e.pack as number, seen)
      }
      if (e.kind === 'packComes') comes[e.why] = (comes[e.why] ?? 0) + 1
      if (e.kind === 'packGivesUp') givesUp++
      if (e.kind === 'packCries') {
        cries++
        const k = killedAt.get(e.pack as number)
        if (k !== undefined) cryAfter.push(Math.round(((after.tick as number) - k) / TICK_HZ * 10) / 10)
        for (const a of after.actors) if (a.pack === e.pack && a.turned?.phase === 'rise') rose.set(a.id, after.tick as number)
      }
      if (e.kind === 'packRises') {
        rises[e.why] = (rises[e.why] ?? 0) + 1
        const easy = (after.armed && after.rounds === 0) || after.hurt !== undefined || after.hits.some((h) => (after.tick as number) - (h.tick as number) <= TICK_HZ)
        if (!easy) bad.push(`${park} ${seed} ${who} t=${sec.toFixed(1)}: pack ${e.pack} rose on prey not easy (rounds ${after.rounds})`)
        for (const a of after.actors) if (a.pack === e.pack && a.turned?.phase === 'rise') rose.set(a.id, after.tick as number)
      }
    }
    for (const a of after.actors) if (a.turned?.phase === 'in' && a.turned.avenges === undefined && b.actors[a.id]?.turned?.phase === 'rise') cameIn++
    const w = walkingWith(after)
    if (w.length > mostWith) {
      mostWith = w.length
      mostSeen = w.filter((k) => turnSeen.get(k) === true).length
    }
  })
  const ended = final.act === 'ending' ? final.card.ending : 'none'
  // R167 (2): a night that does not end is the instrument's failure.
  if (ended === 'none') bad.push(`${park} ${seed} ${who}: the night did not end (${Math.round(ticks / TICK_HZ / 60)} minutes)`)
  return {
    fight, park, seed, who,
    hurts, men, deaths, fired, hits, emptySeconds: Math.round(emptyTicks / TICK_HZ), dry, lowest: lowest === Infinity ? null : lowest, kills, leapKills, finishKills, wounds, runs, rises, cameIn, comes, givesUp, cries, cryAfter, landedByTurned, avengerLanded, mostWith, mostSeen, witnessTurns, witnessSeen,
    minutes: Math.round(ticks / TICK_HZ / 6) / 10,
    ended,
    lostNights: final.act === 'breach' ? (final.breach.lostNights?.length ?? 0) : null,
    lost,
    bad,
  }
}

/** R169 (1): the pairs walking with the player (turned: running, keeping, crying, rising or coming in; not given up), by pack. */
function walkingWith(b: BreachState): number[] {
  const packs = new Set<number>()
  for (const a of b.actors) {
    const phase = a.turned?.phase
    if (a.pack !== null && a.mode !== 'dead' && phase !== undefined && phase !== 'quit' && phase !== 'gone') packs.add(a.pack as number)
  }
  return [...packs]
}

/** A night as tools/pack-played.ts reads it (a row a tick) beside this file's own counts of it. */
export function botPlayed(park: ReferenceParkName, seed: number, who: BreachProfile, fight: 'today' | Fight): { played: Played; fought: ReturnType<typeof packNight>; states: GameState[] } {
  const start = doorNight(park, seed)
  const states: GameState[] = [fight === 'today' ? start : withFight(start, fight)]
  const fought = packNight(park, seed, who, fight, states)
  return { played: { fight, level: start.level, rows: rowsOf(states) }, fought, states }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let failed = 0
  for (const fight of fights) for (const who of whos) for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) {
    const row = packNight(park, seed, who, fight)
    failed += row.bad.length
    console.log(JSON.stringify(row))
  }
  if (check) {
    console.error(failed === 0 ? 'check: every rise on easy prey, every landing by a turned pair after its warning and a second in the frame, every night ended' : `check: ${failed} failed`)
    if (failed > 0) process.exit(1)
  }
}
