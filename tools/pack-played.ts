// Usage: node tools/pack-played.ts <played.json>                 a night played in the page, read out of it by the hand
//        node tools/pack-played.ts --bot <park> <seed> <who> [today|wound]   a scripted night through the same reader
// lane/pack, 2026-12-19 (07 section 19, step 5: "Their hits a shot and the share of turned pairs that come back choose the
// fight and set the racks"): what one played night came to, read from the rules' state only. The page shows the hand its
// whole state (`window.__dino.state()`, src/contract/hooks.ts) and nothing else is added to it: tools/proof/hand.ts keeps
// `playedScript()`'s rows from the moment the page loads, and `op=played` hands them back as the JSON this reads.
// A row is kept every `ROW_TICKS` ticks and on any tick a count could change (rounds, a hurt, a hit, an animal hurt,
// killed or turned), so every count is exact and every time is within a frame of the page's; `--bot` keeps a row a tick
// and must equal tools/pack-fight.ts's counts for the same night (pack-played.test.ts).
import { readFileSync } from 'node:fs'
import type { BreachState, PlayerState } from '../src/contract/breach.ts'
import type { GameState } from '../src/contract/game.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import type { Tick } from '../src/contract/ids.ts'
import { framedAfter } from '../src/core/breach/animals/step.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { botPlayed } from './pack-fight.ts'

/** One animal as a row keeps it: id, pack (-1 none), x, z, mode, damaged (0/1), rounds still needed, turned phase, since, avenges (-1). */
export type PlayedAnimal = [number, number, number, number, string, number, number, string, number, number]

/** The night at one tick, as much of it as the counts read. */
export interface PlayedRow {
  readonly t: number
  readonly armed: boolean
  /** The map taken: the night proper has begun (the rifle's lowest counts from here). */
  readonly open: boolean
  readonly rounds: number
  /** Rounds left on every rack (power.ts `rackAt`): what the rifle took between rows is not mistaken for rounds unfired. */
  readonly racks: number
  readonly hurtAt: number | null
  readonly hits: number
  /** Nights lost so far (a death begins the night again at the door: what was hurt or killed stands again). */
  readonly lost: number
  /** x, z, yaw, under ground or inside (1/0). */
  readonly p: [number, number, number, number]
  readonly a: PlayedAnimal[]
  /** The hits added since the last row, whom each took ('player' or a man). */
  readonly took: string[]
}

export interface Played {
  readonly fight: string
  readonly level: BreachLevel
  readonly rows: readonly PlayedRow[]
}

/** A row from the state. Self-contained (no imports, plain JS once types are stripped): the page runs it as it is. */
export function rowOf(b: BreachState, level: BreachLevel, hitsBefore: number): PlayedRow {
  return {
    t: b.tick as number,
    armed: b.armed,
    open: b.opening === null,
    rounds: b.rounds,
    racks: level.stations.reduce((n, s) => {
      if (b.racksTaken.includes(s.cell)) return n
      const left = b.racksLeft.find((r) => r.station === s.cell)
      return n + (left === undefined ? s.rounds : left.rounds)
    }, 0),
    hurtAt: b.hurt === undefined ? null : (b.hurt.at as number),
    hits: b.hits.length,
    lost: b.lostNights === undefined ? 0 : b.lostNights.length,
    p: [b.player.at.x, b.player.at.z, b.player.yaw, b.player.underground !== null || b.player.inside !== null ? 1 : 0],
    a: b.actors.map((x) => [
      x.id as number, x.pack === null ? -1 : (x.pack as number), x.at.x, x.at.z, x.mode, x.damaged === true ? 1 : 0, x.rounds,
      x.turned === undefined ? '' : x.turned.phase, x.turned === undefined ? -1 : (x.turned.since as number),
      x.turned === undefined || x.turned.avenges === undefined ? -1 : (x.turned.avenges as number),
    ]),
    took: b.hits.slice(Math.min(hitsBefore, b.hits.length)).map((h) => h.takenBy as string),
  }
}

/** Ticks between rows kept in the page when nothing countable changed (0.1 s). */
export const ROW_TICKS = 3

/** What could change a count: two rows alike in this need not both be kept. */
function countable(r: PlayedRow): string {
  return `${r.armed}|${r.open}|${r.rounds}|${r.racks}|${r.hurtAt}|${r.hits}|${r.lost}|${r.a.map((x) => `${x[4] === 'dead' ? 1 : 0}${x[5]}${x[6]}${x[7]}${x[8]}`).join(',')}`
}

/**
 * The page's recorder, as a script for `page.addInitScript({ content })`: each animation frame it reads
 * `window.__dino.state()` and keeps a row in `window.__played` when the night has moved on.
 */
export function playedScript(): string {
  return `${rowOf.toString()}\n${countable.toString()}\n(() => {
  const keep = { fight: '', level: null, rows: [] }
  window.__played = keep
  let last = null, lastKey = '', hits = 0
  const frame = () => {
    try {
      const d = window.__dino
      const g = d && d.ready ? d.state().game : null
      if (g && g.act === 'breach') {
        const b = g.breach
        if (keep.level === null) { keep.level = g.level; keep.fight = b.fight || 'today' }
        if (last === null || b.tick !== last.t) {
          const row = rowOf(b, g.level, hits)
          const key = countable(row)
          if (last === null || key !== lastKey || row.t - last.t >= ${ROW_TICKS} || row.t < last.t) { keep.rows.push(row); last = row; lastKey = key; hits = b.hits.length }
        }
      }
    } catch (e) { keep.error = String(e) }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
})()`
}

/** What one night came to. */
export interface PlayedNight {
  readonly fight: string
  readonly seconds: number
  readonly fired: number
  readonly hits: number
  readonly kills: number
  readonly wounds: number
  /** Hits a round fired. */
  readonly hitsAShot: number | null
  /** Pairs that turned and ran (a pair turned twice counts twice), and how many pairs that was. */
  readonly runs: number
  readonly pairsTurned: number
  /** Turned pairs (run, or a mate crying) that later came in; and each coming in, by why: its mate killed, the rifle empty, you hurt. */
  readonly cameBack: number
  readonly cameBackShare: number | null
  readonly comes: Record<'avenge' | 'empty' | 'hurt', number>
  /** R167 (1): pairs that gave you up, refused twice running by a station's door (a pair each time). */
  readonly givesUp: number
  readonly hurts: number
  readonly men: number
  readonly deaths: number
  readonly lowest: number | null
  readonly emptySeconds: number
  /**
   * Seconds from each wound to its pair next standing in your frame once it has run out of it (R139's test, within the fog's
   * `NIGHT_PRINT.far`); 0: it never left the frame; null: it was not seen again (or the night was lost first).
   */
  readonly woundToFrame: (number | null)[]
}

const PHASE = 7
const SINCE = 8
const AVENGES = 9

/** Reads a night's rows: counts from what changed between rows, times from the rows' ticks. */
export function readPlayed(played: Played): PlayedNight {
  const { rows, level } = played
  let fired = 0, hits = 0, kills = 0, wounds = 0, runs = 0, givesUp = 0, hurts = 0, men = 0, deaths = 0, emptyTicks = 0
  let lowest = Infinity
  const comes = { avenge: 0, empty: 0, hurt: 0 }
  const turned = new Set<number>()
  const came = new Set<number>()
  const wounded: { pack: number; t: number; lost: number }[] = []
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!
    const was = rows[i - 1]
    for (const by of r.took) by === 'player' ? deaths++ : men++
    if (was !== undefined && r.open && was.open && r.armed && was.armed && was.rounds === 0) emptyTicks += r.t - was.t
    if (r.open) lowest = Math.min(lowest, r.rounds)
    if (was === undefined) continue
    if (r.hurtAt !== null && r.hurtAt !== was.hurtAt) hurts++
    // A night lost begins again at the door: nothing that stands again counts, and no round the door gives.
    if (r.lost !== was.lost || r.t < was.t) continue
    // Rounds the rifle had, and took from a rack, less what it holds now.
    const shots = was.armed ? Math.max(0, was.rounds + Math.max(0, was.racks - r.racks) - r.rounds) : 0
    fired += shots
    let met = 0
    const ran = new Set<number>()
    const cameNow = new Set<number>()
    const quitNow = new Set<number>()
    for (const x of r.a) {
      const y = was.a[x[0]]
      if (y === undefined) continue
      const died = x[4] === 'dead' && y[4] !== 'dead'
      const hurt = x[5] === 1 && y[5] === 0 && x[4] !== 'dead'
      if (shots > 0 && (died || hurt || (x[6] >= 0 && x[6] < y[6]))) met++
      if (died && shots > 0 && x[1] >= 0) kills++
      if (hurt && x[1] >= 0) {
        wounds++
        wounded.push({ pack: x[1], t: r.t, lost: r.lost })
      }
      if (x[4] === 'dead' || x[1] < 0 || x[PHASE] === '' || (x[SINCE] === y[SINCE] && y[PHASE] !== '')) continue
      if (x[PHASE] === 'run' && !ran.has(x[1])) {
        ran.add(x[1])
        runs++
        turned.add(x[1])
      }
      if (x[PHASE] === 'cry') turned.add(x[1])
      if (x[PHASE] === 'quit' && !quitNow.has(x[1])) {
        quitNow.add(x[1])
        givesUp++
      }
      if (x[PHASE] === 'in' && y[PHASE] === 'rise' && !cameNow.has(x[1])) {
        cameNow.add(x[1])
        came.add(x[1])
        comes[x[AVENGES] >= 0 ? 'avenge' : r.armed && r.rounds === 0 ? 'empty' : 'hurt']++
      }
    }
    hits += Math.min(shots, met)
  }
  // A wound is met in the frame; the time read is to the pair's coming back into it once it has left it (0: it never left).
  const woundToFrame = wounded.map((w) => {
    let left = false
    for (const r of rows) {
      if (r.t <= w.t) continue
      if (r.lost !== w.lost) return null
      const player = { at: { x: r.p[0], z: r.p[1] }, yaw: r.p[2], underground: r.p[3] ? 'x' : null, inside: null } as unknown as PlayerState
      const input = { tick: r.t as Tick, player } as Parameters<typeof framedAfter>[1]
      const seen = r.a.some((x) => x[1] === w.pack && x[4] !== 'dead' && distance({ x: x[2], z: x[3] }, player.at) <= NIGHT_PRINT.far && framedAfter(level, input, undefined, { x: x[2], z: x[3] }) !== undefined)
      if (!seen) left = true
      else if (left) return Math.round(((r.t - w.t) / TICK_HZ) * 10) / 10
      if (!left && r.a.every((x) => x[1] !== w.pack || x[4] === 'dead')) return null
    }
    return left ? null : 0
  })
  const last = rows[rows.length - 1]
  return {
    fight: played.fight,
    seconds: last === undefined ? 0 : Math.round((last.t - rows[0]!.t) / TICK_HZ),
    fired, hits, kills, wounds,
    hitsAShot: fired === 0 ? null : Math.round((hits / fired) * 100) / 100,
    runs, pairsTurned: turned.size,
    cameBack: came.size,
    cameBackShare: turned.size === 0 ? null : Math.round(([...came].filter((p) => turned.has(p)).length / turned.size) * 100) / 100,
    comes, givesUp, hurts, men, deaths,
    lowest: lowest === Infinity ? null : lowest,
    emptySeconds: Math.round(emptyTicks / TICK_HZ),
    woundToFrame,
  }
}

/** The rows of a night the rules played, a row a tick, from the states after each tick. */
export function rowsOf(states: readonly GameState[]): PlayedRow[] {
  const out: PlayedRow[] = []
  let hits = 0
  for (const s of states) {
    if (s.act !== 'breach') continue
    out.push(rowOf(s.breach, s.level, hits))
    hits = s.breach.hits.length
  }
  return out
}

function print(n: PlayedNight): void {
  const share = (x: number | null): string => (x === null ? '-' : `${Math.round(x * 100)}%`)
  const lines = [
    `fight ${n.fight}, ${Math.floor(n.seconds / 60)} min ${n.seconds % 60} s of night`,
    `rounds fired ${n.fired}, hits ${n.hits} (${share(n.hitsAShot)} a shot): kills ${n.kills}, wounds ${n.wounds}`,
    `pairs turned ${n.pairsTurned} (runs ${n.runs}); came back ${n.cameBack} (${share(n.cameBackShare)}): mate killed ${n.comes.avenge}, rifle empty ${n.comes.empty}, you hurt ${n.comes.hurt}`,
    `pairs that gave you up at a station's door ${n.givesUp}`,
    `hurt ${n.hurts}, men lost ${n.men}, nights lost ${n.deaths}`,
    `the rifle's lowest ${n.lowest ?? '-'}, empty ${n.emptySeconds} s`,
    `wound to the pair next in the frame, s: ${n.woundToFrame.length === 0 ? '-' : n.woundToFrame.map((x) => (x === null ? 'never' : x)).join(', ')}`,
  ]
  console.log(lines.join('\n'))
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  if (args[0] === '--bot') {
    const [park, seed, who, fight = 'wound'] = args.slice(1)
    const { played, fought } = botPlayed(park as never, Number(seed), who as never, fight as never)
    const n = readPlayed(played)
    print(n)
    console.log(`pack-fight.ts: ${JSON.stringify(fought)}`)
  } else {
    print(readPlayed(JSON.parse(readFileSync(args[0] ?? '', 'utf8')) as Played))
  }
}
