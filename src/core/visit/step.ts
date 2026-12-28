/**
 * A tick of a visit by night (R444): the night's own, of which he has his feet, his rides and, where he is hunted, his gun. What the night is about does not begin: nothing is there to be pulled,
 * opened or got to, and nothing comes to an end.
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { Advance, BreachAct, GameEvent } from '../../contract/game.ts'
import type { StirsState } from '../../contract/stirs.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { usableOf } from '../breach/usable.ts'
import { startHeadline } from '../breach/animals/spawn.ts'
import { calmTick, keeperTick } from './calm.ts'

/** What his hand can be put to: his rides, and the arm he binds. */
const HIS: ReadonlySet<string> = new Set(['cable', 'rungs', 'rope', 'brake', 'seat', 'arm', 'rounds', 'aid', 'rack'])

export function visitTick(act: BreachAct, input: FirstPersonInput, tick: (act: BreachAct, input: FirstPersonInput) => Advance): Advance {
  const calm = act.visit === 'calm', { level, breach: b } = act
  const at = input.use ? usableOf(level, b) : null, use = at !== null && HIS.has(at.kind) && !(calm && ['rounds', 'aid', 'rack', 'arm'].includes(at.kind))
  const { map: _map, flare: _flare, ...asked } = input
  const out = tick(act, { ...asked, use, choose: null, ...(calm ? { fire: false, aim: false, open: false, swap: false } : {}) })
  if (!out.ok || out.state.act !== 'breach') return out
  const now = out.state, { gateOpens: _o, gateUnlocked: _u, ...mapNight } = now.breach.mapNight ?? {}
  const breach: BreachState = now.breach.mapNight === undefined ? now.breach : { ...now.breach, mapNight: mapNight as NonNullable<typeof now.breach.mapNight> }
  if (!calm) return { ...out, state: { ...now, breach } }
  const peace = atPeace(b, breach, now)
  return { ...out, state: { ...now, breach: peace, keeper: keeperTick(level, act.keeper, peace.player.at, peace.tick) }, events: out.events.filter(isCalm) }
}
/** What is heard of itself on a calm night: a call from a pen, a flag's rope, the last of a stall's tune; and no thunder over a coaster's fall. */
const STIRS: ReadonlySet<string> = new Set(['call', 'flag', 'stall'])
const isCalm = (e: GameEvent): boolean => (e.kind === 'nightStirs' ? STIRS.has(e.what) : e.kind === 'coaster' ? e.what !== 'sky' : e.kind !== 'wakes')
function inPen(level: BreachLevel, { x, z }: Vec2): boolean {
  const m = level.cellWorldMetres, cell = (Math.floor(z / m) * SITE.width + Math.floor(x / m)) as SiteCell
  return level.animals.some((a) => a.cells.includes(cell))
}
/** Nobody comes, nothing hurts him, he runs as long as he likes, as by day, and at the edge of a sunk pen his foot is held for good: the great night lets him down into it after a while (HEIGHTS.lip). */
function atPeace(was: BreachState, now: BreachState, { level }: Pick<BreachAct, 'level'>): BreachState {
  const { hurt: _hurt, ...well } = now, { winded: _winded, lip, brink, ...body } = now.player
  const held = (lip !== undefined || brink !== undefined || body.fell !== undefined) && inPen(level, body.at), { fell, ...stands } = body
  // Where the pen's bank comes up by the wall it is no deep drop, and the night has no lip there: he does not step off it either.
  const off = held && fell !== undefined && was.player.fell === undefined
  const player = off ? { ...stands, at: was.player.at, ...(was.player.feet === undefined ? {} : { feet: was.player.feet }) } : held ? body : { ...body, ...(lip === undefined ? {} : { lip }), ...(brink === undefined ? {} : { brink }) }
  // Nor do the small ones run by, or a lamp of his gutter.
  const { on: _on, ...stirs } = now.stirs ?? {}
  return { ...well, ...(now.stirs === undefined ? {} : { stirs: stirs as StirsState }), player: { ...player, sprintLeft: PLAYER.sprintSeconds }, actors: calmTick(was.actors, player.at, now.tick), attention: was.attention, headline: startHeadline(level), prowl: [], hits: [], noises: [] }
}
