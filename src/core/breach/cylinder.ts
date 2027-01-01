/**
 * The cylinder swung out, or the rifle's magazine drawn (R238; LOOK_IN, src/core/data/ownHands.ts). The owner, 2026-12-27: "loading bullets into the revolver being off".
 *
 * `HandsState.chambers` is the cylinder as it stands: the first is before his thumb, and shut it is the next to come under the hammer; the last is under the hammer. It goes round only
 * by being turned (`turn`, a click for each chamber), so what the picture shows in a chamber is what is in it, open, shut and between.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Chamber, HandsState } from '../../contract/ownHands.ts'
import type { Gun } from '../../contract/way.ts'
import { LOOK_IN, REVOLVER } from '../data/ownHands.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'

const SIX = REVOLVER.chambers
const A_TICK_TURNS = 1 / Math.round(LOOK_IN.turnSeconds * TICK_HZ)
const HAIR = 1e-6

export const liveIn = (chambers: readonly Chamber[]): number => chambers.filter((c) => c === 'live').length
/** A chamber for a round and a round in the coat for it. */
export const canLoad = (h: Pick<HandsState, 'chambers' | 'loose'>): boolean => h.loose > 0 && liveIn(h.chambers) < SIX
/** Pressed open and let go of, it stays open so long by itself, seconds looked into: a look; or, with nothing to put in, till what is spent is out of it and he has seen that. */
export const looksFor = (h: Pick<HandsState, 'chambers' | 'loose'>, gun: Gun): number => (gun === 'pistol' && canLoad(h) ? LOOK_IN.lookSeconds : LOOK_IN.none.lookSeconds)

/** Seconds the round he is at takes him: the first a little longer, the last two of those he has room for hurried. */
export function roundTakes(h: Pick<HandsState, 'put' | 'chambers' | 'loose'>): number {
  const R = LOOK_IN.round, put = h.put ?? 0
  return put === 0 ? R.first : Math.min(h.loose, SIX - liveIn(h.chambers)) <= 2 ? R.hurried : put === 1 ? R.second : R.usual
}

/** The rounds in his left palm at the open cylinder. It comes with them, unless it has fired cases to strike out first. */
export function inPalm(h: HandsState): number {
  if (h.open === 0) return 0
  const strikes = h.chambers.includes('spent')
  return h.palm ?? (strikes ? 0 : Math.min(SIX, h.loose))
}

/** The cylinder turned on by `by` chambers (back, below 0). */
function turnedBy(h: HandsState, by: number, events: GameEvent[]): HandsState {
  const { turn = 0, ...rest } = h
  let { chambers, turned } = h, at = turn + by
  for (; at >= 1 - HAIR; at -= 1) {
    chambers = [...chambers.slice(1), chambers[0]!]
    turned += 1
    events.push({ kind: 'hands', did: 'turn', gun: 'pistol' })
  }
  for (; at <= -1 + HAIR; at += 1) {
    chambers = [chambers[SIX - 1]!, ...chambers.slice(0, -1)]
    turned += SIX - 1
    events.push({ kind: 'hands', did: 'turn', gun: 'pistol' })
  }
  return Math.abs(at) < HAIR ? { ...rest, chambers, turned } : { ...rest, chambers, turned, turn: at }
}

/** How far the cylinder has to be turned from where `chambers` has it, so that as many shots as there are follow one another before a click: to the first of its longest run of live ones, the shorter way from `turn`. */
function toFirstLive(chambers: readonly Chamber[], turn: number): number {
  let best = Math.round(turn), most = 0
  for (let i = 0; i < SIX; i++) {
    if (chambers[i] !== 'live' || chambers[(i + SIX - 1) % SIX] === 'live') continue
    let run = 1
    while (chambers[(i + run) % SIX] === 'live') run++
    const to = Math.abs(i - turn) <= Math.abs(i - SIX - turn) ? i : i - SIX
    if (run > most || (run === most && Math.abs(to - turn) < Math.abs(best - turn))) [best, most] = [to, run]
  }
  return best
}

/** A tick of its being shut: turned so before it is back in its frame. */
function towardLive(h: HandsState, aTick: number, events: GameEvent[]): HandsState {
  const turn = h.turn ?? 0, to = toFirstLive(h.chambers, turn)
  return to === turn ? h : turnedBy(h, (to - turn) / Math.max(1, Math.ceil((h.open - LOOK_IN.closedAt) / aTick)), events)
}

/** The gun let down and shut at once, wherever his hands were with it: he begins again, or goes on elsewhere. */
export function letDown(h: HandsState): HandsState {
  const { loading: _l, pressed: _p, palm: _m, put: _n, snaps: _s, owed: _o, shoots: _c, ...rest } = h
  return towardLive({ ...rest, raised: 0, steady: 0, hammer: 0, open: 0, looked: 0 }, 1, [])
}

/** His palm on the rod: the fired cases fall where he stands. */
function struck(b: Pick<BreachState, 'tick' | 'player'>, h: HandsState, events: GameEvent[]): HandsState {
  const from = h.chambers.flatMap((c, i) => (c === 'spent' ? [i] : [])), { at, yaw, feet, underground, jeep, up } = b.player
  events.push({ kind: 'hands', did: 'cases', gun: 'pistol', count: from.length })
  // From a jeep's seat or a cabin over the ground they are not looked for again.
  const lies = jeep !== undefined || up !== undefined ? [] : [{ tick: b.tick, at, yaw, ...(feet === undefined ? {} : { feet }), underground, from }]
  return { ...h, chambers: h.chambers.map((c): Chamber => (c === 'spent' ? 'empty' : c)), ...(lies.length === 0 ? {} : { dropped: [...(h.dropped ?? []), ...lies].slice(-LOOK_IN.lots) }) }
}

/** One thing done, his hands are at the next in the same tick, where there is one: a round for the chamber before his thumb, or the cylinder on past a live one. */
function goesOn(h: HandsState): HandsState {
  if (h.turn !== undefined || !canLoad(h)) return h
  return h.chambers[0] === 'empty' ? { ...h, loading: { of: 'round', seconds: 0 } } : { ...h, turn: 2 * HAIR }
}

/** One tick of the open cylinder or the magazine drawn, `wants` while it is to be open. */
export function stepOpen(b: Pick<BreachState, 'tick' | 'player'>, was: HandsState, gun: Gun, wants: boolean, events: GameEvent[], hurries = false): HandsState {
  if (!wants) {
    // Nothing went in: he lets it slowly to, and it is not heard as a gun that was loaded.
    const eased = was.put === undefined && was.snaps !== true && !hurries, aTick = TICK_SECONDS / (was.snaps === true ? LOOK_IN.snapSeconds : eased ? LOOK_IN.none.shutSeconds : LOOK_IN.shutSeconds), open = Math.max(0, was.open - aTick)
    if (open === 0 && was.open > 0) events.push({ kind: 'hands', did: eased ? 'eased' : 'shut', gun })
    // A round still between the fingers goes back in the coat with the rest of the palm: they were never out of `loose`.
    const { loading: _kept, pressed: _done, put, palm, ...rest } = was
    const now = { ...rest, open, looked: open === 0 ? 0 : -1, ...(open === 0 || palm === undefined ? {} : { palm }), ...(open === 0 || put === undefined ? {} : { put }) }
    return gun === 'pistol' ? towardLive(now, aTick, events) : now
  }
  if (was.open === 0) events.push({ kind: 'hands', did: 'open', gun })
  const open = Math.min(1, was.open + TICK_SECONDS / LOOK_IN.openSeconds)
  const h: HandsState = { ...was, open, looked: open >= 1 ? Math.max(0, was.looked) + TICK_SECONDS : 0, hammer: 0, steady: 0 }
  if (gun === 'rifle' || h.looked < LOOK_IN.lookSeconds) return h
  if (h.turn !== undefined) return goesOn(turnedBy(h, h.turn < 0 ? Math.min(-h.turn, A_TICK_TURNS) : Math.min(1 - h.turn, A_TICK_TURNS), events))
  // ---- loading, for as long as it is open
  const { loading, ...idle } = h
  if (loading?.of === 'cases' || h.chambers.includes('spent')) {
    const before = loading?.of === 'cases' ? loading.seconds : 0, seconds = before + TICK_SECONDS
    const now = before < LOOK_IN.strikeAt && seconds >= LOOK_IN.strikeAt ? struck(b, idle, events) : idle
    return seconds < LOOK_IN.casesSeconds ? { ...now, loading: { of: 'cases', seconds } } : goesOn({ ...now, palm: Math.min(SIX, h.loose) })
  }
  if (!canLoad(h)) return idle
  const palm = h.palm ?? Math.min(SIX, h.loose)
  if (h.chambers[0] !== 'empty') return turnedBy({ ...idle, palm }, A_TICK_TURNS, events)
  const before = loading?.seconds ?? 0, seconds = before + TICK_SECONDS, takes = roundTakes(h), slides = takes - LOOK_IN.slideSeconds
  if (before < slides && seconds >= slides) events.push({ kind: 'hands', did: 'round', gun })
  if (seconds < takes) return { ...h, palm, loading: { of: 'round', seconds } }
  return turnedBy({ ...idle, palm: palm - 1, put: (h.put ?? 0) + 1, loose: h.loose - 1, chambers: ['live', ...h.chambers.slice(1)] }, A_TICK_TURNS, events)
}
