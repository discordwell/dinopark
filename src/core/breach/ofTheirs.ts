/**
 * R413, the coordinating session's (2026-12-27): by day each of the six looks after some of the animals, and has something to say of them (view/carerWords.ts). By night he
 * meets them again, and what he says then is the other half of what he said by day. Nothing explains it, no animal is named (each has the name the player gave it), and
 * nothing comes of it. Each is said once a night at the most, by a man who lives: by the one who is near (hits.ts `manNear`), or on his radio by one who has heard his own
 * animal call as the player has. Never while something is after the player, never within half a minute of another, never while somebody speaks. On a night on which nobody
 * looks after an animal, or that began before this was there, nobody says anything. The words are data/speech.ts's, the numbers data/ofTheirs.ts's.
 */
import type { BreachState, TheirsNight } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { LovedPen } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomsEvent } from '../../contract/room.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { OF_THEIRS as T } from '../data/ofTheirs.ts'
import { AIM } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { youSee } from '../ground/sight.ts'
import { tickOf } from '../ids.ts'
import { pensOfPacks } from './animals/alongside.ts'
import { laidWith } from './animals/spawn.ts'
import { whereIs } from './atHome.ts'
import { manNear } from './hits.ts'
import { nothingAfterHim } from './mapNight.ts'
import { offLook } from './usable.ts'
import { underGround } from './aloft.ts'

/** By their places in the roster: whose own sentence is which. */
const OKAFOR = 0, REYES = 1, DANA = 2, MARSH = 3, ABARA = 4, LINDQVIST = 5
const hunts = (l: Pick<LovedPen, 'species'>): boolean => FB_SPECIES[l.species].tags.includes('hunter')
const seconds = (b: BreachState, since: number): number => (b.tick - since) / TICK_HZ

/** As the night begins, on an island: first they have their names to say. */
export const beginsTheirs = (level: BreachLevel, tick: number): Pick<BreachState, 'theirs'> => (T.on && level.kept !== undefined ? { theirs: { said: [], until: tickOf(tick + T.over.long * TICK_HZ) } } : {})

/** Something is on its way to him. */
const afterHim = (b: BreachState): boolean => !nothingAfterHim(b) || b.headline.phase === 'striking' || (b.headline.phase === 'called' && b.headline.hunt === undefined)
/** Out in the open on his feet. */
const outside = (level: BreachLevel, b: BreachState): boolean => !underGround(level, b.player) && b.player.jeep === undefined && b.player.up === undefined && b.player.inside === null

/** Seconds somebody else's line that begins now has the air; 0: nobody speaks. */
function speaks(events: readonly GameEvent[]): number {
  let s = 0
  for (const e of events) switch (e.kind) {
    case 'lockdown': case 'gateStill': case 'rollCall': case 'radio': s = Math.max(s, T.over.long); break
    case 'wires': if (e.bids === true || e.what === 'stings') s = Math.max(s, T.over.short); break
    case 'firstTime': case 'jobPulled': case 'wrecksFound': case 'manHeard': case 'guardSaves': case 'deskAsks': case 'townName': case 'townOwes': case 'dryFire': case 'hurt': s = Math.max(s, T.over.short); break
  }
  return s
}

/** Whether a place is before his eyes. */
const before = (level: BreachLevel, b: BreachState, body: { readonly at: Vec2; readonly feet?: number }, metres: number, degrees: number): boolean =>
  distance(body.at, b.player.at) <= metres && offLook(b.player.at, b.player.yaw, body.at) <= (degrees * Math.PI) / 180 && youSee(level, b.player, body, T.sees.over)

/** Where he sees an animal, how far off it is, and whether it is out; null: he does not see it. */
function seen(level: BreachLevel, b: BreachState, l: LovedPen, metres: number, degrees: number): { readonly out: boolean; readonly far: number; readonly frightened: boolean } | null {
  const w = whereIs(level, b, l), home = b.homes?.find((h) => h.pen === l.pen)
  if (w.is === 'away' || w.is === 'dead') return null
  // One that hunts nobody and is out is there only as it comes over its own ground for him (atHome.ts).
  if (w.is === 'out') return home?.at !== undefined && home.does !== 'quiet' && home.does !== 'gone' && before(level, b, { at: home.at }, metres, degrees) ? { out: true, far: distance(home.at, b.player.at), frightened: true } : null
  const pens = pensOfPacks(level), bodies = w.is === 'big' ? [b.headline] : b.actors.filter((a) => a.mode !== 'dead' && ((pack) => (pack === null ? a.pen === l.pen : pens.get(pack) === l.pen))(laidWith(a)))
  const it = bodies.find((a) => before(level, b, a, metres, degrees))
  if (it === undefined) return null
  const awake = 'penned' in it ? it.penned === 'listens' || it.penned === 'guards' || it.penned === 'runs' : true
  return { out: w.is !== 'kept', far: distance(it.at, b.player.at), frightened: awake || home?.does === 'stands' }
}

/**
 * Those that have called this moment so that whoever is anywhere about hears it with him: at whose pen he stands (atHome.ts), behind a shut gate by the road (dear.ts), the
 * large one, and a pair as it gives him up, or as one calls the other to it. A pair that keeps in touch on its round is heard by the man who is near, and by no other.
 */
function calling(level: BreachLevel, b: BreachState, events: readonly GameEvent[], near: number | undefined): readonly Pick<LovedPen, 'species' | 'carer'>[] {
  const kept = level.kept ?? [], pens = pensOfPacks(level), called = new Map<PenId, boolean>()
  for (const e of events) {
    if ((e.kind === 'bigOneCalls' || e.kind === 'headlineCall') && level.bigOne !== undefined && distance(e.from, b.player.at) <= T.calls) called.set(level.bigOne.pen, true)
    if (e.kind !== 'prowl' || (e.what !== 'givesUp' && e.what !== 'calls' && e.what !== 'contact')) continue
    const pen = pens.get(e.pack), far = distance(e.at, b.player.at)
    if (pen != null && far <= (e.what === 'contact' ? T.touch : T.calls)) called.set(pen, called.get(pen) === true || e.what !== 'contact')
  }
  return [
    ...kept.filter((l) => { const loud = called.get(l.pen); return loud === true || (loud === false && l.carer === near) || b.homes?.some((h) => h.pen === l.pen && h.called === b.tick) }),
    ...(b.dears ?? []).flatMap((d) => { const g = level.road?.shut?.[d.gate]?.dear; return g !== undefined && d.called === b.tick ? [g] : [] }),
  ]
}

/** One tick: at most one of them, and an event for the ear. */
export function stepOfTheirs(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const was = b.theirs
  if (was === undefined || b.hands === undefined || b.opening !== null || b.leaving !== undefined) return b
  const kept = level.kept ?? [], near = manNear(level, b) as number | undefined, lives = (m: number): boolean => b.withYou.some((x) => (x as number) === m), at = b.tick
  let t: TheirsNight = was
  // While something is after him nobody speaks, nor in the first moment after.
  const after = afterHim(b), talk = Math.max(speaks(events), after ? T.over.danger : 0), until = tickOf(at + Math.round(talk * TICK_HZ))
  if (talk > 0 && (t.until === undefined || t.until < until || t.until > at + T.over.long * TICK_HZ)) t = { ...t, until }
  // Taken back to an earlier tick by a lost night, what was said is said, and its time is counted from there.
  if (t.last !== undefined && t.last > at) t = { ...t, last: at }
  if (t.until !== undefined && t.until > at + T.over.long * TICK_HZ) t = { ...t, until: at }
  if ((t.mine !== undefined && t.mine.at > at) || (t.fell !== undefined && t.fell.at > at)) { const { mine: _m, fell: _f, ...rest } = t; t = rest }

  const free = !after && (t.last === undefined || seconds(b, t.last) >= T.apart) && (t.until === undefined || at >= t.until)
  const says = (line: string, by: number, more: { readonly of?: number; readonly call?: true } = {}): BreachState => {
    events.push({ kind: 'ofTheirs', line, by, ...more } satisfies RoomsEvent)
    return { ...b, theirs: { ...t, said: [...t.said, line], last: at } }
  }
  const fresh = (line: string): boolean => !t.said.includes(line)

  // Whose animal the gun is on, from the moment it is at his eye: then or not at all, for a moment later it might have been fired.
  const raised = b.hands.raised >= AIM.atEye && b.player.underground === null
  const on = raised ? kept.find((l) => seen(level, b, l, T.aims.metres, T.aims.degrees) !== null) : undefined, comes = on !== undefined && t.aims !== on.pen
  if (t.aims !== on?.pen) { const { aims: _a, ...rest } = t; t = on === undefined ? rest : { ...rest, aims: on.pen } }
  if (comes && free && fresh('mine') && near !== undefined && on.carer === near) { t = { ...t, mine: { pen: on.pen, by: near, at } }; return says('mine', near) }

  const { mine } = t
  if (mine !== undefined) {
    const shot = mine.shot === true || events.some((e) => e.kind === 'shot'), down = b.hands.raised > 0 ? undefined : mine.down ?? at
    if (shot !== (mine.shot === true) || down !== mine.down) { const { down: _d, ...rest } = mine; t = { ...t, mine: { ...rest, ...(down === undefined ? {} : { down }), ...(shot ? { shot: true as const } : {}) } } }
    const now = t.mine!, since = seconds(b, now.at)
    if (free && fresh('saw') && near === now.by && now.shot !== true && now.down !== undefined && seconds(b, now.down) >= T.saw.down && since >= T.saw.from && since <= T.saw.to && outside(level, b)) return says('saw', now.by)
  }

  // One of the near man's has fallen to him.
  if (near !== undefined && t.fell === undefined && fresh('minute')) {
    const pens = pensOfPacks(level), hit = events.some((e) => { if (e.kind !== 'actorDown' || e.by !== 'you') return false; const a = b.actors[e.actor], pen: PenId | null | undefined = a && (a.pack === null ? a.pen : pens.get(laidWith(a)!)); return kept.some((l) => l.pen === pen && l.carer === near) })
    if (hit) t = { ...t, fell: { by: near, at } }
  }
  if (t.fell !== undefined && free && near === t.fell.by && fresh('minute') && seconds(b, t.fell.at) >= T.minute.from && seconds(b, t.fell.at) <= T.minute.to) return says('minute', near)

  // What is heard is heard by whoever has his radio on, wherever he is; and answered while it is in the air yet.
  const calls = calling(level, b, events, near), who = [REYES, LINDQVIST].find((m) => fresh(`own.${m}`) && lives(m) && calls.some((l) => l.carer === m && (m === REYES || hunts(l))))
  if (who !== undefined) t = { ...t, heard: { by: who, at } }
  if (t.heard !== undefined && (seconds(b, t.heard.at) > T.answers || t.heard.at > at)) { const { heard: _h, ...rest } = t; t = rest }
  if (t.heard !== undefined && free && lives(t.heard.by)) { const { heard, ...rest } = t; t = rest; return says(`own.${heard.by}`, heard.by, seconds(b, heard.at) < 1 ? { call: true } : {}) }

  const stays = t === was ? b : { ...b, theirs: t }
  if (!free) return stays
  if (near === undefined || !outside(level, b) || at % T.every !== 0) return stays
  if (fresh(`own.${near}`)) for (const l of kept) {
    if (l.carer !== near) continue
    const s = seen(level, b, l, T.sees.metres, T.sees.degrees)
    if (s === null) continue
    const fits = near === OKAFOR || near === MARSH ? s.out : near === DANA ? !hunts(l) && s.frightened && s.far <= T.stands : near === ABARA ? s.out && !hunts(l) : near === LINDQVIST ? hunts(l) : false
    if (fits) return says(`own.${near}`, near)
  }
  if (fresh('was')) for (const l of kept) {
    if (l.carer === undefined || !b.dead.some((d) => (d as number) === l.carer) || seen(level, b, l, T.dead, T.sees.degrees) === null) continue
    return says('was', near, { of: l.carer })
  }
  return stays
}
