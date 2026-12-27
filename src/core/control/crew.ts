/**
 * The park's people who answer: the keepers with their cart and feed, a station's team with its truck, the helicopter.
 * They take an order at once and do the rest of it by themselves: drive, get down, take cover, shoot what comes within
 * reach, fetch what sleeps, walk in front of what follows. A truck is heard; men on foot are not; men under trees or
 * against a wall are not seen until they shoot.
 */
import { ARMS, BILL, CONTROL_TICKS, DRUG, GRAZER, HELI, KEEPERS, NOISE, RUNNER, TEAM, ticks } from '../data/control.ts'
import { FINE, GROUND, SITE_X, SITE_Y, along, clear, far, footing, goes, lengthOf, paceOn, squareAt, toward, underTrees, wayTo, type Spot } from './ground.ts'
import { beside, hear, struck } from './minds.ts'
import { LOOKS_OUT, armed, loose, makeNoise, onFoot, sees, turnTo, type Aim, type Arms, type Beast, type Escape, type Gait, type Unit } from './state.ts'

/** Where an aim is now, as the screen has it: an animal out of sight is where it was last seen. */
export const aimAt = (e: Escape, aim: Aim): Spot => ('spot' in aim ? aim.spot : e.beasts[aim.beast]!.shown)

/** The place men set down at `at` go to: trees or a wall within a few steps, else where they stand. */
export function coverFor(e: Escape, at: Spot): Spot {
  if (underTrees(e.ground, at)) return at
  let best = at, bestD = Infinity
  const n = Math.ceil(TEAM.coverM / FINE)
  for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) {
    const p = { x: at.x + dx * FINE, y: at.y + dy * FINE }
    if (p.x < 3 || p.y < 3 || p.x > SITE_X - 3 || p.y > SITE_Y - 3) continue
    const i = squareAt(p)
    if (!goes(e.ground, 'foot', i)) continue
    const trees = e.ground.kind[i] === GROUND.trees
    if (!trees && !beside(e.ground, p)) continue
    const d = far(p, at) + (trees ? 0 : 5)
    if (d <= TEAM.coverM + 5 && d < bestD) { bestD = d; best = p }
  }
  return best
}

/**
 * Where a truck at `from` stops to set its men down at `spot`: of the places a truck can stand near it, the one they are
 * there from soonest, driving and walking. (The nearest by the ruler can be across a fence, and half the park round.)
 */
export function stopFor(g: Escape['ground'], from: Spot, spot: Spot): Spot {
  if (goes(g, 'truck', squareAt(spot))) return spot
  const near: Spot[] = []
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const p = { x: spot.x + dx * FINE, y: spot.y + dy * FINE }
    if (p.x > 3 && p.y > 3 && p.x < SITE_X - 3 && p.y < SITE_Y - 3 && goes(g, 'truck', squareAt(p))) near.push(p)
  }
  near.sort((a, b) => far(a, spot) - far(b, spot))
  let best: Spot | null = null, least = Infinity
  for (const p of near.slice(0, 16)) {
    const way = wayTo(g, 'truck', from, p)
    if (!way.length) continue
    const on = wayTo(g, 'foot', p, spot)
    if (!on.length) continue
    const seconds = lengthOf(from, way) / TEAM.truck + lengthOf(p, on) / TEAM.foot
    if (seconds < least) { least = seconds; best = p }
  }
  return best ?? footing(g, 'truck', spot)
}

const go = (u: Unit, mode: Unit['mode'], until = 0): void => {
  u.mode = mode
  u.until = until
  u.way = []
  u.wayFor = null
}

/** The order as the unit takes it: it moves off on this tick. */
export function send(e: Escape, u: Unit, aim: Aim): void {
  u.aim = aim
  u.stop = null
  if (!u.used) {
    u.used = true
    e.billM += BILL[u.kind]
  }
  if (u.beast >= 0) {
    // Called off what it was fetching.
    const b = e.beasts[u.beast]!
    if (b.mood === 'follow') { b.mood = b.darts >= b.wild.darts ? 'slowed' : 'graze'; b.until = e.tick + ticks(2) }
    u.beast = -1
  }
  if (u.kind === 'helicopter') {
    if (u.mode === 'post') go(u, 'lift', e.tick + ticks(HELI.lifts))
    else if (u.mode === 'fly' || u.mode === 'back') u.mode = u.fuel > 0 ? 'fly' : 'back'
    return
  }
  const to = aimAt(e, aim)
  // Half out of the truck they are in it again at a word.
  if (u.mode === 'post' || u.mode === 'ride' || u.mode === 'down') return go(u, 'ride')
  const feet = lengthOf(u.at, wayTo(e.ground, 'foot', u.at, to))
  if (feet <= TEAM.walks) go(u, 'walk')
  else go(u, 'board', e.tick + ticks(TEAM.aboard))
}

/**
 * The way on to `to` for one already under way. Where the shortest would turn them round, they keep to the way they have
 * begun unless it is a good deal longer: an animal heard now here, now there sent them round one side of a barn and then
 * the other, and it was gone (isle-3, 2026-12-22).
 */
function wayOn(e: Escape, u: Unit, to: Spot, who: 'truck' | 'foot'): Spot[] {
  const fresh = wayTo(e.ground, who, u.at, to), end = u.way.at(-1)
  if (!end || !fresh.length || (fresh[0]!.x - u.at.x) * u.face.x + (fresh[0]!.y - u.at.y) * u.face.y >= 0) return fresh
  const on = wayTo(e.ground, who, end, to)
  return on.length && lengthOf(u.at, u.way) + lengthOf(end, on) < lengthOf(u.at, fresh) * TURNS_BACK ? [...u.way, ...on] : fresh
}
/** How much longer the way they have begun may be. */
const TURNS_BACK = 1.4

const moveOn = (e: Escape, u: Unit, to: Spot, who: 'truck' | 'foot', speed: number, near: number): boolean => {
  const from = u.at
  if (far(u.at, to) <= near) return true
  if (u.wayFor === null || far(u.wayFor, to) > 9 || e.tick - u.wayAt > 60) {
    u.way = wayOn(e, u, to, who)
    u.wayFor = to
    u.wayAt = e.tick
    if (!u.way.length) return true
  }
  const rain = e.case.rain && who === 'truck' && e.ground.kind[squareAt(u.at)] !== GROUND.road ? 0.65 : 1
  u.at = along(u.at, u.way, (speed * paceOn(e.ground, who, u.at) * rain) / CONTROL_TICKS)
  const d = far(from, u.at)
  u.moved = d * CONTROL_TICKS
  if (d > 1e-6) u.face = { x: (u.at.x - from.x) / d, y: (u.at.y - from.y) / d }
  // The keepers' cart is with them, as the screen draws it: they turned back for one left behind that nobody could see (isle-3).
  if (who === 'truck' || u.kind === 'keepers') u.truck = u.at
  return u.way.length === 0 || far(u.at, to) <= near
}

/** One tick of one unit. */
export function crew(e: Escape, u: Unit): void {
  u.moved = 0
  if (u.kind === 'helicopter') return fly(e, u)
  if (u.kind === 'keepers') keep(e, u)
  const aim = u.aim
  switch (u.mode) {
    case 'post': return
    case 'load': return load(e, u)
    case 'board': {
      // Back to the truck at a run, and up.
      if (far(u.at, u.truck) > 2) {
        const step = Math.min(far(u.at, u.truck), (TEAM.foot * 2.4) / CONTROL_TICKS)
        u.at = toward(u.at, u.truck, step)
        u.moved = TEAM.foot
        return
      }
      if (e.tick >= u.until) go(u, 'ride')
      return
    }
    case 'ride': {
      if (!aim) { go(u, 'stand'); return }
      if (e.tick >= u.noiseAt) {
        // The keepers' cart runs on a battery: nobody hears it.
        if (u.kind === 'team') makeNoise(e, 'engine', u.at, u.id, (b, h, d) => hear(e, b, h, d))
        u.noiseAt = e.tick + ticks(NOISE.engine.every)
      }
      const to = 'spot' in aim ? (u.stop ??= stopFor(e.ground, u.at, aim.spot)) : footing(e.ground, 'truck', aimAt(e, aim))
      const b = 'beast' in aim ? e.beasts[aim.beast]! : null
      const stop = b ? (b.mood === 'asleep' || b.mood === 'slowed' ? 7 : u.kind === 'keepers' ? KEEPERS_STOP : !b.seen ? 10 : b.wild.nature === 'runner' ? ARMS[e.arms].metres * TEAM.stopsReach : TEAM.stops) : 2
      const close = b && b.seen && far(u.at, b.at) <= stop && clear(e.ground, u.at, b.at)
      if (moveOn(e, u, to, 'truck', u.kind === 'keepers' ? KEEPERS.cart : TEAM.truck, b ? 6 : 2) || close) {
        go(u, 'down', e.tick + ticks(TEAM.down))
        e.events.push({ kind: 'arrive', unit: u.id, at: u.at })
      }
      return
    }
    case 'down':
      if (e.tick < u.until) return
      go(u, 'walk')
      return
    case 'walk': {
      if (!aim) { go(u, 'stand'); return }
      if ('spot' in aim) {
        const cover = u.kind === 'team' ? coverFor(e, aim.spot) : footing(e.ground, 'foot', aim.spot)
        if (moveOn(e, u, cover, 'foot', TEAM.foot, 1)) go(u, 'stand')
        return
      }
      const b = e.beasts[aim.beast]!
      if (!loose(b) && b.mood !== 'asleep') { u.aim = null; go(u, 'stand'); return }
      const reach = ARMS[u.kind === 'keepers' ? 'stun' : e.arms].metres * 0.86
      if (soonerAboard(u, b.shown, reach)) { go(u, 'board', e.tick + ticks(TEAM.aboard)); return }
      // One that sleeps is walked up to and roped: they had stood at a dart's reach of it while it slept its time out (zoo-2, steps 1236 to 1246).
      if (u.kind === 'team' && b.mood !== 'asleep' && b.seen && far(u.at, b.at) < reach && clear(e.ground, u.at, b.at)) { u.mode = 'stand'; return }
      if (moveOn(e, u, b.shown, 'foot', u.kind === 'keepers' ? KEEPERS.foot : TEAM.foot, 3)) u.mode = 'stand'
      return
    }
    case 'stand': {
      if (u.kind === 'team' && e.tick >= u.noiseAt) {
        // The truck's engine runs while they are out: what hears it comes to it.
        makeNoise(e, 'idle', u.truck, u.id, (b, h, d) => hear(e, b, h, d))
        u.noiseAt = e.tick + ticks(NOISE.idle.every)
      }
      if (aim && 'spot' in aim && u.kind === 'team') {
        // Nobody stands by while someone is pulled down in front of them.
        const b = e.beasts.find((o) => (o.mood === 'maul' || o.mood === 'chase') && o.seen && far(o.at, u.at) < TEAM.helps && clear(e.ground, u.at, o.at, LOOKS_OUT))
        const reach = ARMS[e.arms].metres * 0.9
        if (b && far(b.at, u.at) > reach) {
          const to = toward(u.at, b.at, Math.min(far(b.at, u.at) - reach, 6))
          if (far(to, aim.spot) < TEAM.leash) moveOn(e, u, footing(e.ground, 'foot', to), 'foot', TEAM.foot, 0.5)
        } else if (!b && e.tick >= u.readyAt + ticks(2) && !e.beasts.some((o) => loose(o) && o.seen && far(o.at, u.at) < TEAM.helps)) {
          const cover = coverFor(e, aim.spot)
          if (far(cover, u.at) > 2) moveOn(e, u, cover, 'foot', TEAM.foot, 1)
        }
        return
      }
      if (aim && 'beast' in aim) {
        const b = e.beasts[aim.beast]!
        if (!loose(b) && b.mood !== 'asleep') { u.aim = null; return }
        if (u.kind === 'team' && b.mood === 'asleep' && far(u.at, b.at) < KEEPERS.loadM && !e.units.some((o) => o.beast === b.id)) {
          u.beast = b.id
          go(u, 'load', e.tick + ticks(TEAM.ropes))
          return
        }
        if (u.kind === 'team' && b.mood === 'asleep' && far(u.at, b.at) >= KEEPERS.loadM && !e.units.some((o) => o.beast === b.id)) { u.mode = 'walk'; return }
        const reach = ARMS[u.kind === 'keepers' ? 'stun' : e.arms].metres
        if (b.seen && (far(u.at, b.at) > reach * 0.95 || !clear(e.ground, u.at, b.at))) u.mode = 'walk'
        else if (!b.seen && far(u.at, b.shown) > 12) u.mode = 'walk'
      }
      return
    }
  }
}
const KEEPERS_STOP = 24
/**
 * Whether men on foot are in reach of a place sooner by going back for the truck. Asked from the moment they are down, so
 * that a team is in it again at once when what it came for runs, and not after half a minute's run after it.
 */
function soonerAboard(u: Unit, to: Spot, reach: number): boolean {
  const keepers = u.kind === 'keepers', back = far(u.at, u.truck) / (TEAM.foot * 2.4) + TEAM.aboard + TEAM.down
  const walks = Math.max(0, far(u.at, to) - reach) / (keepers ? KEEPERS.foot : TEAM.foot)
  return walks > back + Math.max(0, far(u.truck, to) - reach) / (keepers ? KEEPERS.cart : TEAM.truck) + SOONER
}
/** Seconds sooner that make them turn back for it. */
const SOONER = 2

/**
 * One that is out for the leaves and has no dart in it, with nothing that hunts out beside it: the keepers' feed brings it home by itself, as long as no truck frightens it.
 * They say so before the first shot: two people were hurt while a truck chased one that then walked home behind the keepers (day-5, 2026-12-26, D197).
 * Of 70 such escapes in young zoos the keepers alone ended all with no dart: 59 s and 1.8 hurt each, against 118 s and 2.8 with the men alone; of 12 in late ones 0.7 against 2.6.
 */
export function wouldFollow(e: Escape): Beast | null {
  const out = e.beasts.filter(loose)
  return out.every((b) => b.wild.nature === 'grazer') ? out.find((b) => b.darts === 0 && b.rounds === 0) ?? null : null
}
/** The keepers' own work, whatever they were told: what sleeps is fetched, what will follow is led home. */
function keep(e: Escape, u: Unit): void {
  if (u.mode === 'lead') return lead(e, u)
  if (u.mode === 'load') return
  // Idle, or told so: to the nearest that sleeps or stands slowed.
  const told = u.aim && 'beast' in u.aim ? e.beasts[u.aim.beast]! : null
  if (!u.aim || (told && !loose(told) && told.mood !== 'asleep')) {
    const down = e.beasts.filter((b) => b.fate === null && (b.mood === 'asleep' || b.mood === 'slowed')).sort((p, q) => far(p.at, u.at) - far(q.at, u.at))[0]
    if (down) send(e, u, { beast: down.id })
  }
  if (!onFoot(u) && u.mode !== 'ride') return
  for (const b of e.beasts) {
    if (b.fate !== null) continue
    const d = far(b.at, u.at)
    if (b.mood === 'asleep') {
      if (d > KEEPERS.loadM || (u.aim && 'beast' in u.aim && u.aim.beast !== b.id)) continue
      u.beast = b.id
      go(u, 'load', e.tick + ticks(KEEPERS.loads))
      return
    }
    // It has smelt the feed, and nothing frightens it.
    const calm = b.mood === 'slowed' || (b.wild.nature === 'grazer' && (b.mood === 'graze' || b.mood === 'seek' || b.mood === 'wake')) || (b.wild.nature === 'runner' && b.mood === 'look')
    if (calm && d < (b.wild.nature === 'runner' ? RUNNER.feedM : GRAZER.feedM) && clear(e.ground, b.at, u.at) && !e.units.some((o) => o.kind === 'keepers' && o.id !== u.id && o.beast === b.id)) {
      if (u.mode === 'ride') u.truck = u.at
      u.beast = b.id
      u.aim = { beast: b.id }
      b.mood = 'follow'
      b.way = []
      go(u, 'lead')
      return
    }
  }
}

/** An animal asleep put on the cart, or roped by a team that stands over it: it is out of the park's hands no longer. */
function load(e: Escape, u: Unit): void {
  const b = e.beasts[u.beast]!
  if (b.mood !== 'asleep') { u.beast = -1; go(u, 'stand'); return }
  if (e.tick < u.until) return
  b.fate = 'carried'
  b.fetchedBy = u.id
  u.beast = -1
  u.aim = null
  go(u, 'stand')
}

/** Walking home in front of an animal that follows the feed, or a slowed one on a line. */
function lead(e: Escape, u: Unit): void {
  const b = e.beasts[u.beast]!
  if (b.mood !== 'follow' || b.fate !== null) { u.beast = -1; u.aim = null; go(u, 'stand'); return }
  const slowed = b.darts >= b.wild.darts
  const speed = slowed ? 4.2 : KEEPERS.leads
  const home = far(u.at, b.out) < 5
  if (!home) moveOn(e, u, b.out, 'foot', far(b.at, u.at) > GRAZER.followM * 1.8 ? speed * 0.4 : speed, 1.5)
  // It walks where they walked.
  const want = home ? b.gate : u.at
  const keep_ = home ? 0 : GRAZER.followM
  const reach = far(b.at, want)
  if (reach > keep_) {
    const step = Math.min(reach - keep_, (speed * 1.15) / CONTROL_TICKS)
    if (b.way.length === 0 || e.tick - b.wayAt > 8) { b.way = wayTo(e.ground, 'large', b.at, want); b.wayAt = e.tick }
    const from = b.at
    b.at = along(b.at, b.way, step)
    const moved = far(from, b.at)
    b.pace = moved * CONTROL_TICKS
    if (moved > 1e-6) b.face = { x: (b.at.x - from.x) / moved, y: (b.at.y - from.y) / moved }
  } else b.pace = 0
  if (home && far(b.at, b.gate) < 14) {
    b.fate = 'home'
    b.fetchedBy = u.id
    if (u.kind === 'keepers' && b.darts === 0 && b.rounds === 0) b.led = true
    u.beast = -1
    u.aim = null
    go(u, 'stand')
  }
}

function fly(e: Escape, u: Unit): void {
  if (u.mode === 'lift') {
    if (e.tick >= u.until) u.mode = 'fly'
    else return
  }
  if (u.mode === 'fill') {
    if (e.tick >= u.until) { u.fuel = ticks(HELI.fuel); u.mode = u.aim ? 'fly' : 'post' }
    return
  }
  if (u.mode === 'post') return
  if (e.tick >= u.noiseAt) {
    makeNoise(e, 'rotor', u.at, u.id, (b, h, d) => hear(e, b, h, d))
    u.noiseAt = e.tick + ticks(NOISE.rotor.every)
  }
  if (u.mode === 'fly') {
    u.fuel--
    if (u.fuel <= 0) { u.mode = 'back'; return }
    const to = u.aim ? aimAt(e, u.aim) : u.at
    airTo(u, to, u.aim && 'beast' in u.aim ? 16 : 2)
    if (u.aim && 'beast' in u.aim && !loose(e.beasts[u.aim.beast]!)) u.aim = null
    if (!u.aim) u.mode = 'back'
    return
  }
  if (airTo(u, u.post, 1)) { u.mode = u.aim ? 'fill' : 'post'; u.until = e.tick + ticks(HELI.fills); if (!u.aim) u.fuel = ticks(HELI.fuel) }
}
function airTo(u: Unit, to: Spot, near: number): boolean {
  const d = far(u.at, to)
  if (d <= near) return true
  const from = u.at
  const step = Math.min(d - near, (HELI.speed * Math.min(1, 0.25 + d / 70)) / CONTROL_TICKS)
  u.at = toward(u.at, to, step)
  u.moved = step * CONTROL_TICKS
  turnTo({ at: from, face: u.face } as { at: Spot; face: Spot }, to)
  u.face = { x: (to.x - from.x) / d, y: (to.y - from.y) / d }
  return d - step <= near
}

// ---------------------------------------------------------------- what they wait for

/** Why men sent at an animal do nothing to it now: it is too far for what they fire, something stands between, it was lost sight of, or it runs from the keepers' feed. Null: they are at it, or on their way. */
export type Waits = 'far' | 'blocked' | 'lost' | 'runs'
export function waitsFor(e: Escape, u: Unit): Waits | null {
  if (!u.aim || !('beast' in u.aim) || !armed(u) || (u.mode !== 'walk' && u.mode !== 'stand' && u.mode !== 'board')) return null
  const b = e.beasts[u.aim.beast]!
  if (!loose(b) || b.mood === 'slowed' || b.downAt >= 0) return null
  if (!b.seen) return 'lost'
  if (u.kind === 'keepers') return b.pace > 0.5 && b.wild.nature !== 'hunter' && far(b.at, u.at) > RUNNER.feedM ? 'runs' : null
  const { metres } = ARMS[e.arms]
  return far(b.at, u.at) > metres ? 'far' : sees(e, u.at, b.at, metres / (e.case.rain ? 0.6 : 1), LOOKS_OUT) ? null : 'blocked'
}

// ---------------------------------------------------------------- shooting

/** What a unit's people have before them, whether or not they are ready to fire again: which animal, how it goes, whether it knows of them, and the chance that they hit it. */
export interface Before { readonly beast: Beast; readonly arms: Arms; readonly gait: Gait; readonly unseen: boolean; readonly chance: number }

/** What a unit's people shoot at now: what they were sent at when it is in reach, else the nearest animal that is. */
export function aimsAt(e: Escape, u: Unit): Before | null {
  const air = u.kind === 'helicopter'
  // On their feet, or from the bed of the truck as it comes up to what they were sent at: darts only.
  const aboard = u.kind === 'team' && (u.mode === 'ride' || u.mode === 'down')
  if (air ? u.mode !== 'fly' : u.mode !== 'stand' && u.mode !== 'walk' && !(aboard && e.arms === 'stun')) return null
  if (!armed(u)) return null
  const arms: Arms = u.kind === 'keepers' ? 'stun' : e.arms
  const a = air ? ARMS.door[arms] : ARMS[arms]
  const inReach = (b: Beast): boolean => loose(b) && b.mood !== 'slowed' && b.mood !== 'in' && b.downAt < 0 && far(b.at, u.at) <= a.metres && (air ? !underTrees(e.ground, b.at) : sees(e, u.at, b.at, a.metres / (e.case.rain ? 0.6 : 1), LOOKS_OUT))
    // The keepers feed what can be fed: no dart for it unless they were sent at it and it runs.
    && !(u.kind === 'keepers' && (b.wild.nature === 'grazer' || b.wild.nature === 'tyrant'))
  const aimed = u.aim && 'beast' in u.aim ? e.beasts[u.aim.beast]! : null
  const b = aimed && inReach(aimed) ? aimed : aboard ? null : e.beasts.filter(inReach).sort((p, q) => far(p.at, u.at) - far(q.at, u.at))[0]
  if (!b) return null
  const unseen = !air && u.kind === 'team' && u.covered && (b.knows.get(u.id)?.tick ?? -1e9) < e.tick - ticks(3)
  const gait: Gait = b.pace < 0.5 ? 0 : b.pace < b.wild.run * 0.65 ? 1 : 2
  const chance = (unseen ? ARMS.hidden : a.hit)[gait]! * (e.case.rain ? ARMS.rain : 1) * (u.kind === 'keepers' ? KEEPERS.volley / 0.7 : 1) * (aboard ? TEAM.aboardHits : 1)
  return { beast: b, arms, gait, unseen, chance }
}

export function shoot(e: Escape, u: Unit): void {
  if (e.tick < u.readyAt) return
  const at = aimsAt(e, u)
  if (!at) return
  const { beast: b, arms, gait, chance } = at, air = u.kind === 'helicopter'
  const slow = u.kind === 'keepers' ? 1.7 : 1 + 0.25 * u.down
  u.readyAt = e.tick + ticks((air ? ARMS.door[arms] : ARMS[arms]).every * slow)
  const hit = e.rng.next() < chance
  u.fired++
  if (hit) u.hits++
  if (!air) turnTo(u, b.at)
  e.events.push({ kind: 'shot', unit: u.id, from: u.at, to: b.at, arms, hit, beast: b.id, gait })
  // They have shown themselves.
  b.knows.set(u.id, { at: u.at, tick: e.tick })
  makeNoise(e, arms === 'lethal' ? 'shot' : 'dart', u.at, u.id, (o, h, d) => { if (o !== b) hear(e, o, h, d) })
  if (!hit) {
    if (b.wild.nature === 'hunter' && arms === 'lethal') struck(e, b, u.at, true)
    return
  }
  if (arms === 'stun') {
    b.darts++
    e.events.push({ kind: 'call', at: b.at, beast: b.id, why: 'dart' })
    if (b.darts >= b.wild.darts && b.downAt < 0) { b.downAt = e.tick + ticks(DRUG.takes); b.tookBy = u.id }
    struck(e, b, u.at, false)
    return
  }
  b.rounds++
  if (b.rounds < b.wild.rounds) return struck(e, b, u.at, true)
  b.tookBy = u.id
  if (!b.wild.large) {
    b.fate = 'dead'
    b.pace = 0
    e.events.push({ kind: 'call', at: b.at, beast: b.id, why: 'die' })
    return
  }
  // A large one is never killed: hurt, it makes for its pen.
  b.mood = 'hurt'
  b.way = []
  b.wayFor = null
  e.events.push({ kind: 'call', at: b.at, beast: b.id, why: 'die' })
}

/** The darts take it: a small one lies down, a large one stands with its head low; in time both shake it off. */
export function drugs(e: Escape, b: Beast): void {
  if (b.fate !== null) return
  if (b.downAt >= 0 && e.tick >= b.downAt) {
    b.downAt = -1
    b.way = []
    b.pace = 0
    b.mood = b.wild.large ? 'slowed' : 'asleep'
    b.wakesAt = e.tick + ticks(b.wild.large ? DRUG.slowed : DRUG.sleeps)
    e.events.push({ kind: 'asleep', beast: b.id })
    return
  }
  if ((b.mood === 'asleep' || b.mood === 'slowed') && e.tick >= b.wakesAt && !e.units.some((u) => u.beast === b.id && u.mode === 'load')) {
    b.darts = 0
    b.tookBy = -1
    b.mood = b.wild.nature === 'grazer' ? 'graze' : 'seek'
    b.until = e.tick
    b.heard = null
  }
}

/** Whether men are hidden where they stand. */
export function hides(e: Escape, u: Unit): boolean {
  return onFoot(u) && u.mode !== 'lead' && (underTrees(e.ground, u.at) || beside(e.ground, u.at))
}
