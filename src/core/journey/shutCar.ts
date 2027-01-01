/**
 * R430: the door he can pull to in a car that does not go. As he found it it stands open, and that is what killed its battery; as soon as something comes his hand goes to it, and E draws it shut: slowly, and it clicks, or
 * let go of on the way, and it bangs. Behind it he is found by nobody while he sits still (`hidesHim`). How far he stirs is kept here; who comes to look for him through the glass, and what comes of it, is atTheGlass.ts.
 * A car that runs, or that would, has none of it. One tick at a time, pure.
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { JeepEvent, JeepNight, RoadLevel } from '../../contract/journey.ts'
import type { MadeSound } from '../../contract/prowl.ts'
import type { GameEvent } from '../../contract/game.ts'
import { JEEP } from '../data/journey.ts'
import { SHUT_CAR as S } from '../data/shutCar.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'

const since = (b: Pick<BreachState, 'tick'>, t: number): number => ((b.tick as number) - t) / TICK_HZ

/** Whether it is one that does not go, as he knows once he has sat in it: its battery is flat, or it stands for good. */
export const goesNoMore = (n: JeepNight): boolean => !n.runs && (n.dead !== undefined || n.flat !== undefined)
/** How far its door is to while he sits in it, 0 standing open to 1 shut; of one that goes, or that he has not tried, nothing is said: it is as it always was. */
export const doorShare = (n: JeepNight): number => n.door?.shut ?? 0
/** Whether its door stands open beside him where he sits: in one that does not go, and in one whose battery is all but flat, till he pulls it to. */
export const standsOpen = (road: Pick<RoadLevel, 'jeeps'>, n: JeepNight, id: number): boolean => !n.runs && doorShare(n) < 1 && (goesNoMore(n) || (n.has !== true && road.jeeps[id]?.wants !== undefined))
/** Torn open by what came to it, it hides nobody. */
const whole = (n: JeepNight): boolean => n.broken === undefined && n.struck < JEEP.smash.blows - 2

/** The car he sits in with its door pulled to and its glass whole, and which; null: he does not. */
export function shutIn(b: Pick<BreachState, 'player' | 'jeeps' | 'tick'>): { readonly n: JeepNight; readonly id: number } | null {
  const s = b.player.jeep, n = s === undefined ? undefined : b.jeeps?.[s.id]
  return s === undefined || n === undefined || s.leaves !== undefined || since(b, s.since as number) < JEEP.inSeconds || !goesNoMore(n) || doorShare(n) < 1 || !whole(n) ? null : { n, id: s.id }
}
/** Whether nothing finds him there: he sits still behind that door, and nobody has him already. */
export function hidesHim(b: Pick<BreachState, 'player' | 'jeeps' | 'tick'>): boolean {
  const at = shutIn(b)
  return at !== null && at.n.looks?.found === undefined && (at.n.stir ?? 0) < S.stir.found
}

/** 468: a large one that has growled at him already, or is at the car: a door is nothing to it, and what there is to do is to be out by the other side. */
const bigAtHim = (b: Pick<BreachState, 'actors' | 'attention' | 'player'>): boolean => b.actors.some((a) => a.pack === null && a.mode !== 'dead' && a.mode !== 'stunned' && (a.toldAt !== undefined || b.attention[a.id]?.state === 'hostile') && distance(a.at, b.player.at) < S.comes.big)

/** Whether something comes, or is about so near that he hears it: what sends his hand to the door. */
export function somethingComes(b: Pick<BreachState, 'actors' | 'prowl' | 'player'>): boolean {
  const minds = new Map((b.prowl ?? []).map((m) => [m.pack, m]))
  return b.actors.some((a) => {
    if (a.mode === 'dead' || a.mode === 'stunned' || (a.standoff ?? 0) < 0 || a.busy !== undefined) return false
    const d = distance(a.at, b.player.at)
    if (d > S.comes.hunts) return false
    if (a.pack === null) return d <= S.comes.large && a.mode !== 'rest' && a.kind !== 'compy' && a.penned === undefined
    const knows = minds.get(a.pack)?.knows
    return knows === 'coming' || knows === 'searching' || knows === 'curious' || knows === 'following' || knows === 'atGlass' || (d <= S.comes.near && a.prowl?.does !== 'sleeps')
  })
}

/** What E does in the seat of one that does not go: it pulls the door to while that stands open and something comes, or he has ducked to hide; else it gets him down. */
export const pullsDoor = (n: JeepNight, down: boolean): boolean => goesNoMore(n) && doorShare(n) < 1 && whole(n) && (n.comes === true || down || n.door !== undefined && n.door.shut > 0)

type Say = (id: number, what: JeepEvent['what']) => void

/**
 * A tick of the door of the one he sits in, and of how still he sits behind it. `use`: E is down. Null: nothing of the door is asked of E now.
 */
export function stepDoor(b: BreachState, n: JeepNight, id: number, input: FirstPersonInput, say: Say): JeepNight {
  const { comes: _c, ...bare } = n, on: JeepNight = goesNoMore(n) && somethingComes(b) && !bigAtHim(b) ? { ...bare, comes: true } : bare
  if (!goesNoMore(on)) return on
  const { door } = on, pressed = input.use && (!b.useHeld || b.player.jeep?.holds === true)
  if (doorShare(on) >= 1) return stirred(b, on, input)
  const begun = door !== undefined && door.shut > 0
  if (door?.swings === true) return closes(b, on, id, door.shut + TICK_SECONDS / S.door.swings, true, say)
  if (begun && !input.use) return { ...on, door: { shut: door.shut, swings: true } }
  return (begun || (pressed && pullsDoor(on, b.player.stance === 'crouch' || b.player.jeep?.holds === true))) && input.use ? closes(b, on, id, (door?.shut ?? 0) + TICK_SECONDS / S.door.draws, false, say) : on
}
function closes(b: BreachState, n: JeepNight, id: number, shut: number, bangs: boolean, say: Say): JeepNight {
  if (shut < 1) return { ...n, door: { shut, ...(bangs ? { swings: true as const } : {}) } }
  say(id, bangs ? 'shuts' : 'clicks')
  const { stir: _t, ...rest } = n
  return { ...rest, door: { shut: 1, at: b.tick }, ...(bangs ? { rocked: { at: b.tick, hard: 0.55 } } : {}) }
}

/** How far he has stirred by now. */
function stirred(b: BreachState, n: JeepNight, input: FirstPersonInput): JeepNight {
  const R = S.stir, was = n.stir ?? 0, turned = Math.abs(input.yawDelta) + Math.abs(input.pitchDelta)
  // Down in the seat or up in it, and the paper: a start each.
  const starts = (input.crouch !== (b.player.stance === 'crouch') && b.player.jeep?.sits !== true ? R.starts : 0) + ((input.map === true) !== ((b.map?.raisedSeconds ?? 0) > 0) ? R.starts : 0)
  const now = Math.max(0, was + turned + starts - R.free * TICK_SECONDS)
  if (now === 0) { if (n.stir === undefined) return n; const { stir: _s, ...rest } = n; return rest }
  return { ...n, stir: Math.min(now, 2 * R.found) }
}
/** He does what nobody does who sits still: as good as found. */
export const startles = (n: JeepNight, by: number = 2 * S.stir.found): JeepNight => ({ ...n, stir: Math.max(n.stir ?? 0, by) })

/** The seconds he has held the key that gets him down, where somebody is at the glass and has not found him: only then it needs that. Null: at once. */
export const holdsOut = (n: JeepNight): number | null => (doorShare(n) < 1 || n.looks?.gone === undefined || n.looks.found !== undefined ? null : (n.holdsOut ?? 0))

/** A door that bangs, as far as an animal hears it. */
export const doorHeard = (events: readonly GameEvent[]): readonly MadeSound[] => events.flatMap((e): readonly MadeSound[] => (e.kind === 'jeep' && e.what === 'shuts' ? [{ kind: 'bump', at: e.at, metres: S.door.bang }] : []))
