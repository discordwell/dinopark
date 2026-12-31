/**
 * The park's people who answer. A station's team takes an order at once and does the rest by itself: it drives, gets down in reach, and
 * fires as long as it has the animal in reach and in line; every volley is a hit. The keepers are sent by nobody. They come to a quiet
 * animal with feed, wait until nothing presses it, and it walks home behind them.
 */
import { BILL, CONTROL_TICKS, GUNS, KEEPERS, QUIET, TEAM, ticks } from '../data/control.ts'
import { scare } from './crowd.ts'
import { along, clear, far, footing, goes, paceOn, squareAt, toward, wayTo, type Spot } from './ground.ts'
import { frightened, pressing, struck } from './minds.ts'
import { armed, drugged, hunts, loose, onFoot, reachOf, turnTo, type Aim, type Arms, type Beast, type Escape, type Unit } from './state.ts'

export const aimAt = (e: Escape, aim: Aim): Spot => ('spot' in aim ? aim.spot : e.beasts[aim.beast]!.at)
/** A plant-eater nobody has frightened: a truck stops short of it, and the men walk. */
const isQuiet = (b: Beast): boolean => b.wild.nature === 'grazer' && b.mood === 'quiet'

/** Where a truck makes for: the animal, or, of one that hunts and is on its way, the place on that way where they will be at once. */
function meets(e: Escape, u: Unit, b: Beast): Spot {
  if (!hunts(b) || b.mood !== 'hunt' || !b.way.length) return b.at
  const seconds = far(u.at, b.at) / TEAM.truck
  return along(b.at, [...b.way], Math.min(TEAM.leadsM, seconds * b.wild.walk * TEAM.leads))
}
const go = (u: Unit, mode: Unit['mode'], until = 0): void => {
  u.mode = mode
  u.until = until
  u.way = []
  u.wayFor = null
}

/** The order as the team takes it: it moves off on this tick. */
export function send(e: Escape, u: Unit, aim: Aim): void {
  if (!(u.aim && 'beast' in u.aim && 'beast' in aim && u.aim.beast === aim.beast)) u.had = -1
  u.aim = aim
  if (!u.used) { u.used = true; e.billM += BILL[u.kind] }
  if (u.mode === 'post' || u.mode === 'ride' || u.mode === 'down') return go(u, 'ride')
  if ('beast' in aim && hasIt(e, u, e.beasts[aim.beast]!, u.arms)) return go(u, 'stand')
  if (far(u.at, aimAt(e, aim)) < WALKS) return go(u, 'walk')
  go(u, 'board', e.tick + ticks(TEAM.aboard))
}
/** A place this near is walked to. */
const WALKS = 24

/** Whether men where they stand have an animal in reach of what they fire, and in line. */
export const hasIt = (e: Escape, u: Unit, b: Beast, arms: Arms, share = 1): boolean => far(u.at, b.at) <= reachOf(e, arms) * share && clear(e.ground, u.at, b.at)

const moveOn = (e: Escape, u: Unit, to: Spot, who: 'truck' | 'foot', speed: number, near: number): boolean => {
  const from = u.at
  if (far(u.at, to) <= near) return true
  if (u.wayFor === null || far(u.wayFor, to) > 9 || e.tick - u.wayAt > 60) {
    u.way = wayTo(e.ground, who, u.at, to)
    u.wayFor = to
    u.wayAt = e.tick
    if (!u.way.length) return true
  }
  u.at = along(u.at, u.way, (speed * paceOn(e.ground, who, u.at)) / CONTROL_TICKS)
  const d = far(from, u.at)
  u.moved = d * CONTROL_TICKS
  if (d > 1e-6) u.face = { x: (u.at.x - from.x) / d, y: (u.at.y - from.y) / d }
  if (who === 'truck' || u.kind === 'keepers') u.truck = u.at
  return u.way.length === 0 || far(u.at, to) <= near
}

/** One tick of one unit. */
export function crew(e: Escape, u: Unit): void {
  u.moved = 0
  if (u.comesAt > e.tick) return
  if (u.kind === 'keepers') return keep(e, u)
  const { aim } = u, b = aim && 'beast' in aim ? e.beasts[aim.beast]! : null
  // What it was sent at is taken, or home: it stays where it is, and fires at what comes.
  if (b && !loose(b)) { u.aim = null; if (u.mode === 'ride') go(u, 'down', e.tick + ticks(TEAM.down)); else if (u.mode !== 'down' && u.mode !== 'post') go(u, 'stand'); return }
  switch (u.mode) {
    case 'post': case 'lead': return
    case 'board':
      if (far(u.at, u.truck) > 1.5) { const step = Math.min(far(u.at, u.truck), (TEAM.foot * 2) / CONTROL_TICKS); u.at = toward(u.at, u.truck, step); u.moved = TEAM.foot; u.until = e.tick + ticks(TEAM.aboard); return }
      if (e.tick >= u.until) go(u, 'ride')
      return
    case 'ride': {
      if (!aim) return go(u, 'stand')
      const stops = b && (isQuiet(b) ? far(u.at, b.at) <= TEAM.shortM && clear(e.ground, u.at, b.at) : hasIt(e, u, b, u.arms, TEAM.stops))
      if (stops || moveOn(e, u, footing(e.ground, 'truck', b ? meets(e, u, b) : aimAt(e, aim)), 'truck', TEAM.truck, b ? 4 : 2)) {
        go(u, 'down', e.tick + ticks(TEAM.down))
        e.events.push({ kind: 'arrive', unit: u.id, at: u.at })
      }
      return
    }
    case 'down':
      if (e.tick < u.until) return
      // They stand a few steps before their truck, toward what they came for.
      if (aim) { const s = toward(u.at, aimAt(e, aim), Math.min(STEPS, far(u.at, aimAt(e, aim)))); if (goes(e.ground, 'foot', squareAt(s))) u.at = s }
      return go(u, 'walk')
    case 'walk':
      if (!aim) return go(u, 'stand')
      if (!b) { if (moveOn(e, u, footing(e.ground, 'foot', aimAt(e, aim)), 'foot', TEAM.foot, 1)) go(u, 'stand'); return }
      if (hasIt(e, u, b, u.arms, 0.95)) return go(u, 'stand')
      if (soonerAboard(e, u, b)) return go(u, 'board', e.tick + ticks(TEAM.aboard))
      moveOn(e, u, b.at, 'foot', TEAM.foot, 3)
      return
    case 'stand':
      if (b && !hasIt(e, u, b, u.arms)) go(u, 'walk')
  }
}
/** Whether men on foot have it in reach sooner by going back for the truck. */
function soonerAboard(e: Escape, u: Unit, b: Beast): boolean {
  if (isQuiet(b) && far(u.at, b.at) < TEAM.shortM + 10) return false
  const beyond = Math.max(0, far(u.at, b.at) - reachOf(e, u.arms) * TEAM.stops), back = far(u.at, u.truck) / (TEAM.foot * 2) + TEAM.aboard + TEAM.down
  // One that walks away from them they never have on foot: it is the faster. They had walked after it for a minute (a player of 2026-12-31: "reach Otto in 186 s", the truck beside him).
  if (hunts(b) && beyond > 0 && b.pace > TEAM.foot && (b.at.x - u.at.x) * b.face.x + (b.at.y - u.at.y) * b.face.y > 0) return true
  return beyond / TEAM.foot > back + beyond / (TEAM.truck * 0.7) + 1
}

/** He has the men of a team change what they fire. */
export function changeArms(e: Escape, u: Unit, arms: Arms): void {
  if (u.arms === arms) return
  u.arms = arms
  u.readyAt = e.tick + ticks(GUNS.changes)
}

// ---------------------------------------------------------------- the keepers

/** They set out by themselves for a quiet one, wait where it can smell them, and walk home in front of it. */
function keep(e: Escape, u: Unit): void {
  if (u.mode === 'lead') return lead(e, u)
  if (e.tick < ticks(2)) return
  const b = e.beasts.filter((x) => loose(x) && x.wild.nature === 'grazer' && !e.units.some((o) => o !== u && o.kind === 'keepers' && o.beast === x.id)).sort((p, q) => far(p.at, u.at) - far(q.at, u.at) || p.id - q.id)[0]
  if (!b) { if (u.mode === 'ride') go(u, 'stand'); return }
  if (!u.used) { u.used = true; e.billM += BILL.keepers }
  const d = far(u.at, b.at), near = clear(e.ground, u.at, b.at)
  if (d <= KEEPERS.feedM && near && willFollow(e, b)) {
    u.beast = b.id
    b.mood = 'follow'
    b.way = []
    b.goal = null
    return go(u, 'lead')
  }
  // They come no nearer than it likes while people press it, and up to it once they do not.
  const stop = willFollow(e, b) ? KEEPERS.feedM - 4 : KEEPERS.waitsM
  if (d <= stop && near) { if (u.mode !== 'stand') go(u, 'stand'); turnTo(u, b.at); return }
  if (u.mode !== 'ride') go(u, 'ride')
  moveOn(e, u, footing(e.ground, 'truck', b.at), 'truck', KEEPERS.cart, 3)
}
/** Whether a quiet one would go with them now: nothing frightens it, and no crowd is about it. */
export const willFollow = (e: Escape, b: Beast): boolean => b.mood === 'quiet' && pressing(e, b) < QUIET.pressed

function lead(e: Escape, u: Unit): void {
  const b = e.beasts[u.beast]
  if (!b || b.mood !== 'follow' || b.fate !== null) { u.beast = -1; return go(u, 'stand') }
  const home = far(u.at, b.out) < 5
  if (!home) moveOn(e, u, b.out, 'foot', far(b.at, u.at) > KEEPERS.followM * 1.8 ? KEEPERS.leads * 0.4 : KEEPERS.leads, 1.5)
  // It walks where they walked.
  const want = home ? b.gate : u.at, keeps = home ? 0 : KEEPERS.followM, reach = far(b.at, want)
  if (reach > keeps) {
    if (!b.way.length || e.tick - b.wayAt > 8) { b.way = wayTo(e.ground, 'large', b.at, want); b.wayAt = e.tick }
    const from = b.at
    b.at = along(b.at, b.way, (KEEPERS.leads * 1.15 * drugged(b)) / CONTROL_TICKS)
    const moved = far(from, b.at)
    b.pace = moved * CONTROL_TICKS
    if (moved > 1e-6) b.face = { x: (b.at.x - from.x) / moved, y: (b.at.y - from.y) / moved }
  } else b.pace = 0
  if (home && far(b.at, b.gate) < 14) { b.fate = 'home'; b.fetchedBy = u.id; u.beast = -1; go(u, 'stand') }
}

// ---------------------------------------------------------------- firing

/** What a team fires at now: what it was sent at when that is in reach, else the nearest that is. One whose darts are in needs no more of them; a live round may still be fired at it. */
export function firesAt(e: Escape, u: Unit): Beast | null {
  if (u.kind !== 'team' || !armed(u) || (u.mode !== 'stand' && u.mode !== 'walk')) return null
  const can = (b: Beast): boolean => loose(b) && b.mood !== 'wake' && !(u.arms === 'stun' && b.downAt >= 0) && hasIt(e, u, b, u.arms)
  const aimed = u.aim && 'beast' in u.aim ? e.beasts[u.aim.beast]! : null
  if (aimed && can(aimed)) return aimed
  return e.beasts.filter(can).sort((p, q) => far(p.at, u.at) - far(q.at, u.at) || p.id - q.id)[0] ?? null
}

/** From when it can: his animal in reach and in line, their guns ready; or they are at the place he showed them. */
export function has(e: Escape, u: Unit): void {
  if (u.had >= 0 || !u.aim || !armed(u)) return
  if ('spot' in u.aim ? u.mode === 'stand' : e.tick >= u.readyAt && (u.mode === 'stand' || u.mode === 'walk') && e.beasts[u.aim.beast]!.mood !== 'wake' && loose(e.beasts[u.aim.beast]!) && hasIt(e, u, e.beasts[u.aim.beast]!, u.arms)) u.had = e.tick
}
export function shoot(e: Escape, u: Unit): void {
  has(e, u)
  if (e.tick < u.readyAt) return
  const b = firesAt(e, u)
  if (!b) return
  const { arms } = u
  u.readyAt = e.tick + ticks(GUNS[arms].every)
  u.fired++
  turnTo(u, b.at)
  e.events.push({ kind: 'shot', unit: u.id, from: u.at, to: b.at, arms, beast: b.id })
  if (arms === 'stun') {
    b.darts++
    e.events.push({ kind: 'call', at: b.at, beast: b.id, why: 'dart' })
    if (b.darts >= b.wild.darts) { b.downAt = e.tick + ticks(GUNS.takes); b.tookBy = u.id }
    return struck(e, b, u)
  }
  b.rounds++
  scare(e, u.at, GUNS.frightensM)
  for (const o of e.beasts) if (o !== b && o.wild.nature === 'grazer' && far(o.at, u.at) < QUIET.shotM) frightened(e, o, u.at)
  if (b.rounds < b.wild.rounds) return struck(e, b, u)
  b.tookBy = u.id
  b.fate = 'dead'
  b.pace = 0
  e.events.push({ kind: 'call', at: b.at, beast: b.id, why: 'die' })
}

/** The darts take it. */
export function drugs(e: Escape, b: Beast): void {
  if (b.fate !== null || b.downAt < 0 || e.tick < b.downAt || b.mood === 'asleep') return
  b.way = []
  b.pace = 0
  b.mood = 'asleep'
  e.events.push({ kind: 'asleep', beast: b.id })
}

/** Seconds men on foot need from a place until they have an animal in reach, going straight at it. */
const afoot = (e: Escape, u: Unit, from: Spot, b: Beast): number => Math.max(0, far(from, b.at) - reachOf(e, u.arms)) / (TEAM.foot * paceOn(e.ground, 'foot', from))
/** The steps they stand before their truck as they are down. */
const STEPS = 5
/** Seconds until a team can fire at an animal where it stands now: its road, getting down, and what is left of a change of guns or of the last volley. Infinity where it cannot come. */
export function secondsTo(e: Escape, u: Unit, b: Beast): number {
  const ready = Math.max(0, u.readyAt - e.tick) / CONTROL_TICKS, onRoad = Math.max(0, u.comesAt - e.tick) / CONTROL_TICKS, quiet = isQuiet(b)
  if (!armed(u)) return Infinity
  if (onFoot(u) && u.mode !== 'down' && hasIt(e, u, b, u.arms)) return ready
  if (u.mode === 'down' && hasIt(e, u, b, u.arms)) return Math.max(ready, (u.until - e.tick) / CONTROL_TICKS)
  // To a calm one they go on foot from where the truck stops short of it (`crew`): with the truck's road to within reach reckoned in it said 42 seconds, and they had it after 32 (tools/areas/alarm.ts, 2026-12-31).
  if (quiet && onFoot(u) && !soonerAboard(e, u, b)) return Math.max(ready, (u.mode === 'down' ? (u.until - e.tick) / CONTROL_TICKS : 0) + afoot(e, u, u.at, b))
  const reach = quiet ? TEAM.shortM : reachOf(e, u.arms) * TEAM.stops, way = wayTo(e.ground, 'truck', u.at, footing(e.ground, 'truck', b.at))
  if (!way.length) return Infinity
  // As far as it has to go: to the first place of its road from which it has it in reach and in line; where the road ends short of that they walk the rest.
  let seconds = 0, at = u.at, there = far(at, b.at) <= reach && clear(e.ground, at, b.at)
  for (const to of there ? [] : way) {
    const d = far(at, to), steps = Math.max(1, Math.ceil(d / 8)), from = at
    for (let i = 1; i <= steps && !there; i++) {
      at = toward(from, to, (d * i) / steps)
      seconds += d / steps / (TEAM.truck * paceOn(e.ground, 'truck', at))
      there = far(at, b.at) <= reach && clear(e.ground, at, b.at)
    }
    if (there) break
    at = to
  }
  const walks = quiet || !there ? afoot(e, u, toward(at, b.at, Math.min(STEPS, far(at, b.at))), b) : 0
  const board = onFoot(u) && u.mode !== 'down' ? far(u.at, u.truck) / (TEAM.foot * 2) + TEAM.aboard : 0
  return Math.max(ready, onRoad + board + seconds + walks + TEAM.down)
}
