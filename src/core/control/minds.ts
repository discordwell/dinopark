/**
 * What an animal that is out does next. It knows what it has seen and heard and nothing else, and it goes to the last of
 * it: a noise, a person it saw. Four natures (data/control.ts): the hunter, which hides from armed men and comes round
 * another way; the tyrant, which nothing turns; the grazer, which runs from a noise straight through what is there; the
 * runner, which runs from everything toward the gate. Everything it is about to do shows a moment before in how it stands.
 */
import { GRAZER, HOME, HUNTER, PAIR, RUNNER, SENSES, TYRANT, ticks } from '../data/control.ts'
import { FINE, GROUND, SITE_X, SITE_Y, clear, far, footing, goes, inSite, squareAt, toward, underTrees, wayTo, type Shun, type Spot } from './ground.ts'
import { about, armed, between, goTo, inAir, loose, onFoot, sees, showsAs, turnTo, weather, type Beast, type Escape, type Guest, type Heard, type Unit } from './state.ts'

/** What frightens or threatens an animal now: men on foot, a truck on the move, the helicopter, with how it knows. */
interface Threat {
  readonly unit: Unit
  readonly at: Spot
  readonly d: number
  readonly kind: 'men' | 'truck' | 'rotor'
}

/** The units this animal sees or cannot help hearing. Men in cover are seen from close by, or for a moment after they shoot. */
function threatsTo(e: Escape, b: Beast): Threat[] {
  const out: Threat[] = []
  for (const u of e.units) {
    const d = far(u.at, b.at)
    if (u.kind === 'helicopter') {
      if (inAir(u) && d < 130) out.push({ unit: u, at: u.at, d, kind: 'rotor' })
      continue
    }
    if (u.mode === 'ride') {
      // The keepers' cart is small and quiet: only a truck is worth running from.
      if (u.kind === 'team' && d < 90 && sees(e, b.at, u.at, 90)) out.push({ unit: u, at: u.at, d, kind: 'truck' })
      continue
    }
    if (!onFoot(u) || !armed(u)) continue
    const shown = (b.knows.get(u.id)?.tick ?? -1e9) > e.tick - ticks(4)
    // Men who run are heard, behind whatever they are; men who lie still are not.
    if (sees(e, b.at, u.at, u.covered && !shown ? SENSES.covered : SENSES.men) || (b.wild.nature === 'hunter' && u.moved > 2 && d < SENSES.steps * weather(e))) out.push({ unit: u, at: u.at, d, kind: 'men' })
  }
  for (const t of out) b.knows.set(t.unit.id, { at: t.at, tick: e.tick })
  return out.sort((p, q) => p.d - q.d)
}

const shuns = (e: Escape, b: Beast, metres: number, more: number): Shun[] => {
  const out: Shun[] = []
  for (const [, k] of b.knows) if (e.tick - k.tick < ticks(20)) out.push({ at: k.at, metres, more })
  return out
}

/** The people this animal sees, nearest first; none that stand under the guns of men it knows of. */
function preyOf(e: Escape, b: Beast, metres: number, wary: boolean): Guest[] {
  // A man it ran over is kept under a number of his own below nought (tramples, `run`): no unit to look up.
  const guarded = wary ? [...b.knows].filter(([id, k]) => id >= 0 && e.tick - k.tick < ticks(15) && e.units[id]!.kind !== 'helicopter').map(([, k]) => k.at) : []
  return e.guests
    .filter((g) => about(g) && sees(e, b.at, g.at, metres * showsAs(g)) && !guarded.some((s) => far(s, g.at) < HUNTER.guardM * b.nerve))
    .sort((p, q) => far(p.at, b.at) - far(q.at, b.at) || p.id - q.id)
}

/** Where the most people are, as an animal has it from the hum of them; null once nobody is about within its hearing. */
function hum(e: Escape, b: Beast): Spot | null {
  let best: Guest | null = null
  let most = 0
  for (const g of e.guests) {
    if (!about(g)) continue
    const d = far(g.at, b.at)
    if (d > 330 * weather(e)) continue
    let n = 0
    for (const o of e.guests) if (about(o) && far(o.at, g.at) < 24) n++
    const pull = n / (60 + d)
    if (pull > most) { most = pull; best = g }
  }
  return best ? best.at : null
}

const setMood = (e: Escape, b: Beast, mood: Beast['mood'], seconds = 0): void => {
  b.mood = mood
  // Where it was going before is no reason to stand there: it thinks again where the people are.
  if (mood === 'seek' || mood === 'creep') b.goal = null
  b.until = e.tick + ticks(seconds)
  b.way = []
  b.wayFor = null
}
const call = (e: Escape, b: Beast, why: 'unseen' | 'hears' | 'startle' | 'charge'): void => void e.events.push({ kind: 'call', at: b.at, beast: b.id, why })

/** A sound reaches it. */
export function hear(e: Escape, b: Beast, heard: Heard, metres: number): void {
  if (b.mood === 'in' || b.mood === 'hurt' || b.mood === 'slowed') return
  const nature = b.wild.nature
  if (nature === 'grazer') {
    const nerve = e.tick < b.nervousTo ? GRAZER.nerve : 1
    const limit = heard.kind === 'engine' ? GRAZER.truckM : heard.kind === 'rotor' ? GRAZER.rotorM : heard.kind === 'shot' ? GRAZER.shotM : heard.kind === 'scream' ? GRAZER.screamM : 0
    if (metres < limit * nerve * (b.wild.reach > 8 ? 0.7 : 1)) startle(e, b, heard.at)
    return
  }
  if (nature === 'runner') {
    if (heard.kind !== 'idle' && heard.kind !== 'dart' && metres < RUNNER.shyM && b.mood === 'look') { b.fright = heard.at; setMood(e, b, 'run', between(e.rng, RUNNER.runs)); b.goal = null }
    return
  }
  if (heard.kind === 'dart' || heard.kind === 'rotor') return
  if (heard.by >= 0 && (b.bored.get(heard.by) ?? -1) > e.tick) return
  if (b.mood === 'wake' || b.mood === 'maul' || b.mood === 'shy' || b.mood === 'chase' || b.mood === 'run' || b.mood === 'show') return
  const weight = heard.weight * (heard.kind === 'scream' ? 1.25 : heard.kind === 'shot' ? 1.1 : heard.kind === 'idle' ? 0.9 : 1)
  const old = b.heard
  const left = old ? old.weight * (1 - (e.tick - old.tick) / ticks(SENSES.remembers)) : 0
  if (old && weight < left && far(old.at, heard.at) > 14) return
  const fresh = !old || e.tick - old.tick > ticks(4) || far(old.at, heard.at) > 30
  b.heard = { ...heard, weight }
  if (!fresh || b.mood === 'lurk') return
  turnTo(b, heard.at)
  call(e, b, 'hears')
  setMood(e, b, 'listen', between(e.rng, SENSES.listens))
}

function startle(e: Escape, b: Beast, from: Spot): void {
  if (b.mood === 'startle' || b.mood === 'run') return
  b.fright = from
  turnTo(b, from)
  call(e, b, 'startle')
  setMood(e, b, 'startle', GRAZER.startles)
}

/** A dart or a round has hit it. */
export function struck(e: Escape, b: Beast, from: Spot, lethal: boolean): void {
  const w = b.wild
  if (w.nature === 'grazer') {
    if (lethal || b.darts < w.darts) {
      b.fright = from
      // A dart stings; it moves off a little. A round sends it through whatever is there.
      if (lethal) setMood(e, b, 'run', between(e.rng, GRAZER.runs))
      else if (b.mood !== 'run') startle(e, b, from)
      b.goal = null
    }
    return
  }
  if (w.nature === 'tyrant') {
    turnTo(b, from)
    if (b.mood !== 'maul' && b.mood !== 'run') {
      b.heard = { at: from, tick: e.tick, kind: 'shot', by: -1, weight: 2 }
      setMood(e, b, 'listen', 0.7)
    }
    return
  }
  b.fright = from
  if (w.nature === 'hunter') hide(e, b, [{ at: from }], 0.55)
  else { setMood(e, b, 'run', 4); b.goal = null }
}

/** Runs for cover out of sight of what it fears, nearer to people if it can; with nowhere to go it goes through the nearest man. */
function hide(e: Escape, b: Beast, from: readonly { readonly at: Spot }[], lurkShare = 1): void {
  const g = e.ground
  const people = hum(e, b)
  for (const t of from) if ('unit' in t) b.bored.set(USED - (t as Threat).unit.id, e.tick + ticks(HUNTER.usedFor))
  const turn = e.rng.next() * 6.283
  b.put = e.tick - b.putAt < ticks(HUNTER.again) ? b.put + 1 : 0
  b.putAt = e.tick
  const leaves = b.put >= HUNTER.leaves && lurkShare === 1
  const clearOf = leaves ? HUNTER.leavesOf : HUNTER.clearOf
  let best: Spot | null = null, bestScore = Infinity
  for (const metres of leaves ? HUNTER.leavesM : [HUNTER.hideM[0], 62, 95, HUNTER.hideM[1]]) {
    for (let k = 0; k < 12; k++) {
      const dir = DIRECTIONS[(k * 2 + Math.floor(turn * 3.8)) % 24]!
      const want = { x: b.at.x + dir.x * metres, y: b.at.y + dir.y * metres }
      if (want.x < 6 || want.y < 6 || want.x > SITE_X - 6 || want.y > SITE_Y - 6) continue
      const at = coverNear(g, footing(g, 'small', want))
      if (from.some((t) => far(t.at, at) < clearOf || (clear(g, t.at, at) && far(t.at, at) < 110))) continue
      const near = Math.min(...from.map((t) => far(t.at, b.at)))
      // Never past what it runs from.
      if (from.some((t) => { const mid = toward(b.at, at, Math.min(far(b.at, at), near)); return far(t.at, mid) < near * 0.55 })) continue
      const score = metres * (leaves ? 0.15 : 0.6) + (people ? far(at, people) * (leaves ? 0.9 : 0.45) : 0) - (underTrees(g, at) ? 26 : 0) + e.rng.next() * 18
      if (score < bestScore) { bestScore = score; best = at }
    }
  }
  if (!best && leaves) {
    b.put = 0
    b.putAt = -1e9
    return hide(e, b, from, lurkShare)
  }
  if (!best) {
    const t = from[0]!
    const men = e.units.filter((u) => onFoot(u) && armed(u) && far(u.at, b.at) < HUNTER.cornerM).sort((p, q) => far(p.at, b.at) - far(q.at, b.at))[0]
    if (men && b.wild.nature === 'hunter') {
      // Cornered: through them.
      b.goal = inSite(toward(b.at, men.at, far(b.at, men.at) + 30))
      call(e, b, 'charge')
      setMood(e, b, 'run', 3.2)
      return
    }
    best = footing(g, 'small', inSite(toward(b.at, t.at, -80)))
  }
  b.goal = best
  b.heard = null
  setMood(e, b, 'shy')
  b.until = e.tick + ticks(12)
  // How long it lies there once it is in.
  b.nervousTo = Math.round(ticks(between(e.rng, HUNTER.lurks)) * (leaves ? 0.3 : lurkShare))
}
/** A cover square within two of `s`: trees, or a wall beside it; `s` when there is none. */
function coverNear(g: Escape['ground'], s: Spot): Spot {
  let best = s, bestD = Infinity
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const p = { x: s.x + dx * FINE, y: s.y + dy * FINE }
    if (p.x < 0 || p.y < 0 || p.x >= SITE_X || p.y >= SITE_Y) continue
    const i = squareAt(p)
    if (!goes(g, 'small', i)) continue
    const k = g.kind[i] === GROUND.trees ? 0 : beside(g, p) ? 10 : 40
    const d = k + far(p, s)
    if (d < bestD) { bestD = d; best = p }
  }
  return best
}
/** Whether a building or a rock stands within a step of `s`. */
export function beside(g: Escape['ground'], s: Spot): boolean {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const p = { x: s.x + dx * 8, y: s.y + dy * 8 }
    if (p.x < 0 || p.y < 0 || p.x >= SITE_X || p.y >= SITE_Y) continue
    const k = g.kind[squareAt(p)]
    if (k === GROUND.building || k === GROUND.rock) return true
  }
  return false
}
/** Twenty-four steps round the compass, written out so every machine has the same ones. */
const S = [0, 0.2588, 0.5, 0.7071, 0.866, 0.9659, 1]
const DIRECTIONS: readonly Spot[] = Array.from({ length: 24 }, (_, i) => {
  const at = (n: number): number => { const k = ((n % 24) + 24) % 24; return k <= 6 ? S[k]! : k <= 12 ? S[12 - k]! : k <= 18 ? -S[k - 12]! : -S[24 - k]! }
  return { x: at(i + 6), y: at(i) }
})

/** Whether, quiet and close to its own open gate, it goes in. */
function goesHome(e: Escape, b: Beast): boolean {
  if (e.tick < ticks(18) || far(b.at, b.out) > HOME.metres) return false
  if (b.heard && e.tick - b.heard.tick < ticks(HOME.quiet) && far(b.heard.at, b.out) > HOME.metres) return false
  b.homeFor = 'gate'
  setMood(e, b, 'in')
  return true
}
export function walkIn(e: Escape, b: Beast): boolean {
  const own = b.pen
  if (far(b.at, b.home) > 2 && !goTo(e, b, b.home, b.wild.walk * 1.4, b.wild.large ? 'large' : 'small', 4, [], own)) return false
  b.fate = 'home'
  return true
}

const hurtSomeone = (e: Escape, b: Beast, g: Guest): void => {
  g.mood = 'hurt'
  g.way = []
  b.had++
  e.guestsHurt++
  if (!b.marked) { b.mark = g.at; b.marked = true }
  e.events.push({ kind: 'guestHurt', at: g.at, beast: b.id })
}
const hurtMen = (e: Escape, b: Beast, u: Unit, n: number): void => {
  for (let i = 0; i < n && armed(u); i++) {
    u.down++
    e.menHurt++
    e.events.push({ kind: 'manHurt', at: u.at, unit: u.id })
  }
  void b
}
/** Whoever it runs over: people and men within its reach. */
function tramples(e: Escape, b: Beast): void {
  for (const g of e.guests) if (about(g) && far(g.at, b.at) < b.wild.reach * 0.75) hurtSomeone(e, b, g)
  for (const u of e.units) if (onFoot(u) && armed(u) && far(u.at, b.at) < b.wild.reach * 0.8 && (b.knows.get(-1 - u.id)?.tick ?? -1e9) < e.tick - ticks(6)) {
    b.knows.set(-1 - u.id, { at: u.at, tick: e.tick })
    hurtMen(e, b, u, 1)
  }
}

/** One tick of one animal. */
export function mind(e: Escape, b: Beast): void {
  if (b.fate !== null || b.mood === 'asleep' || b.mood === 'follow') { b.pace = 0; return }
  if (b.mood === 'in') return void walkIn(e, b)
  if (b.mood === 'slowed') { b.pace = 0; return }
  if (b.mood === 'hurt') {
    // Shot, it makes for its pen by the straightest way, through anyone on it.
    if (far(b.at, b.out) < 6 || goTo(e, b, b.out, b.wild.run, 'large', 6)) { b.fate = 'shot'; return }
    tramples(e, b)
    return
  }
  if (b.wild.nature === 'grazer') return grazer(e, b)
  if (b.wild.nature === 'runner') return runner(e, b)
  if (b.wild.nature === 'tyrant') return tyrant(e, b)
  hunter(e, b)
}

// ---------------------------------------------------------------- the hunter

function hunter(e: Escape, b: Beast): void {
  const w = b.wild
  if (b.mood === 'wake') {
    b.pace = 0
    if (e.tick >= b.until) setMood(e, b, 'seek')
    return
  }
  if (b.mood === 'maul') {
    b.pace = 0
    if (e.tick < b.until) return
    const t = threatsTo(e, b).filter((x) => x.kind === 'men' && x.d < HUNTER.menM)
    if (t.length) hide(e, b, t)
    else setMood(e, b, 'seek')
    return
  }
  const think = e.tick >= b.thinkAt
  if (think) {
    b.thinkAt = e.tick + ticks(SENSES.thinks)
    if (b.mood !== 'shy' && b.mood !== 'run') {
      const near = threatsTo(e, b).filter((t) => {
        if (t.kind === 'men') return t.d < (armedMost(t.unit) ? HUNTER.menM * b.nerve : 14)
        const used = (b.bored.get(USED - t.unit.id) ?? -1) > e.tick ? HUNTER.usedTo : 1
        return t.d < used * (t.kind === 'truck' ? (comesAt(t.unit, b) ? HUNTER.straightM : HUNTER.truckM) : HUNTER.rotorM * (underTrees(e.ground, b.at) ? 0.35 : 1))
      })
      // A pack's one that shows itself lets them come nearer before it goes.
      if (near.length && !(b.mood === 'show' && near[0]!.d > 34 && near[0]!.kind === 'men')) return hide(e, b, near)
    }
    // Fed, or tired of it, or with nobody left to hear, it walks home.
    if (b.mood !== 'chase' && (e.tick > ticks(HUNTER.tires) || b.had >= HUNTER.sated || (e.tick > ticks(HUNTER.bores) && !b.heard && hum(e, b) === null))) { b.homeFor = e.tick > ticks(HUNTER.tires) || b.had >= HUNTER.sated ? 'enough' : 'nobody'; setMood(e, b, 'in'); return }
  }
  switch (b.mood) {
    case 'listen':
      b.pace = 0
      if (b.heard) turnTo(b, b.heard.at)
      if (e.tick >= b.until) setMood(e, b, 'seek')
      return
    case 'search': {
      b.pace = 0
      if (preyThen(e, b, think)) return
      if (e.tick < b.until) return
      if (b.heard && b.heard.by >= 0) b.bored.set(b.heard.by, e.tick + ticks(SENSES.bored))
      b.heard = null
      if (!goesHome(e, b)) setMood(e, b, 'creep')
      return
    }
    case 'shy':
      if (think) {
        const g = preyOf(e, b, HUNTER.snatchM, true)[0]
        if (g && !e.units.some((u) => onFoot(u) && armedMost(u) && far(u.at, b.at) < 26)) { b.prey = g.id; b.preyUnit = -1; b.preyAt = e.tick; setMood(e, b, 'chase'); return }
      }
      if (goTo(e, b, b.goal!, w.run, 'small', 3, shuns(e, b, 42, 7)) || e.tick >= b.until) {
        setMood(e, b, 'lurk')
        b.until = e.tick + b.nervousTo
      }
      return
    case 'lurk':
      b.pace = 0
      if (think && preyOf(e, b, 24, true).length) { b.prey = preyOf(e, b, 24, true)[0]!.id; b.preyUnit = -1; b.preyAt = e.tick; call(e, b, 'charge'); setMood(e, b, 'chase'); return }
      if (e.tick < b.until) return
      if (!goesHome(e, b)) setMood(e, b, 'creep')
      return
    case 'run': {
      // Cornered, through the men.
      goTo(e, b, b.goal!, w.run, 'small', 3)
      for (const u of e.units) if (onFoot(u) && armed(u) && far(u.at, b.at) < 5 && (b.knows.get(-1 - u.id)?.tick ?? -1e9) < e.tick - ticks(6)) {
        b.knows.set(-1 - u.id, { at: u.at, tick: e.tick })
        hurtMen(e, b, u, 1)
      }
      if (e.tick >= b.until) hide(e, b, threatsTo(e, b).length ? threatsTo(e, b) : [{ at: b.at }])
      return
    }
    case 'show': return show(e, b)
    case 'chase': {
      if (b.preyUnit >= 0) {
        // Two keepers by themselves are two people.
        const u = e.units[b.preyUnit]!
        if (onFoot(u) && armed(u) && sees(e, b.at, u.at, SENSES.prey)) b.preyAt = e.tick
        if (!onFoot(u) || !armed(u) || e.tick - b.preyAt > ticks(HUNTER.persists) || standsBy(e, u)) { b.preyUnit = -1; setMood(e, b, 'seek'); return }
        goTo(e, b, u.at, w.run, 'small', 1)
        if (far(b.at, u.at) < w.reach + 1) {
          hurtMen(e, b, u, 1)
          b.had++
          b.preyUnit = -1
          // The one still standing gets away in the cart.
          u.aim = null
          u.beast = -1
          u.mode = 'board'
          u.until = e.tick + ticks(1)
          u.aim = { spot: u.post }
          setMood(e, b, 'maul', w.worry)
        }
        return
      }
      const g = e.guests[b.prey]
      if (g && about(g) && sees(e, b.at, g.at, SENSES.prey + 15)) b.preyAt = e.tick
      if (!g || !about(g) || e.tick - b.preyAt > ticks(HUNTER.persists)) { setMood(e, b, 'seek'); return }
      goTo(e, b, g.at, w.run, 'small', 1)
      if (far(b.at, g.at) < w.reach) {
        hurtSomeone(e, b, g)
        b.nerve *= HUNTER.bolder
        setMood(e, b, 'maul', w.worry)
      }
      return
    }
    default: {
      if (preyThen(e, b, think)) return
      if (b.decoy && think && partnerOf(e, b)) { setMood(e, b, 'show'); return show(e, b) }
      const heard = b.heard && e.tick - b.heard.tick < ticks(SENSES.remembers) ? b.heard : null
      if (heard) {
        if (goTo(e, b, heard.at, w.walk * 1.25, 'small', 9, shuns(e, b, 24, 4))) setMood(e, b, 'search', 2.4)
        return
      }
      if (think || !b.goal) b.goal = hum(e, b) ?? e.doors[0]!
      const people = far(b.at, b.goal) < 160
      if (goTo(e, b, b.goal, w.walk * (people ? 1.05 : 1.25), people ? 'creep' : 'small', 6, shuns(e, b, 60, 5))) setMood(e, b, 'search', 2.4)
    }
  }
}
/** Whether a truck is coming straight at it: it does not wait to see why. */
const comesAt = (u: Unit, b: Beast): boolean => {
  const d = Math.max(1, far(u.at, b.at))
  return ((b.at.x - u.at.x) * u.face.x + (b.at.y - u.at.y) * u.face.y) / d > 0.86
}
/** Keys in `bored` for what it has got used to running from: apart from the engines it has been to look at. */
const USED = -100
const armedMost = (u: Unit): boolean => u.men - u.down >= 3
/** Whether a team stands near enough to these keepers to shoot over them. */
const standsBy = (e: Escape, u: Unit): boolean => e.units.some((o) => o.kind === 'team' && onFoot(o) && armedMost(o) && far(o.at, u.at) < 30)
/** Someone near enough to run at: it runs. */
function preyThen(e: Escape, b: Beast, think: boolean): boolean {
  if (!think) return false
  const metres = b.mood === 'creep' ? 42 : SENSES.prey
  const g = preyOf(e, b, metres, true)[0]
  // Two keepers on their own are people like any other, unless a team stands by.
  const k = e.units.find((u) => u.kind === 'keepers' && onFoot(u) && armed(u) && sees(e, b.at, u.at, 46) && !standsBy(e, u))
  if (k && (!g || far(k.at, b.at) < far(g.at, b.at))) {
    b.preyUnit = k.id
    b.preyAt = e.tick
    call(e, b, 'charge')
    setMood(e, b, 'chase')
    return true
  }
  if (!g) return false
  b.preyUnit = -1
  b.prey = g.id
  b.preyAt = e.tick
  call(e, b, 'charge')
  setMood(e, b, 'chase')
  return true
}

const partnerOf = (e: Escape, b: Beast): Beast | null => (e.case.kind === 'pair' ? e.beasts.find((o) => o !== b && loose(o) && o.downAt < 0 && far(o.at, b.at) < PAIR.apart * 2) ?? null : null)

/** One of a pair stands where the men see it, off from the people, and draws them away while the other comes round. */
function show(e: Escape, b: Beast): void {
  const other = partnerOf(e, b)
  if (!other || other.had > 0 || e.tick > ticks(70)) { b.decoy = false; setMood(e, b, 'creep'); return }
  const men = e.units.filter((u) => u.kind !== 'helicopter' && u.mode !== 'post' && armed(u)).sort((p, q) => far(p.at, b.at) - far(q.at, b.at))[0]
  const people = hum(e, b)
  if (b.goal === null || e.tick >= b.until || (men && far(men.at, b.goal) < 40)) {
    // In the open, in their sight, on the far side from the people.
    const from = men?.at ?? people ?? b.at
    let best = b.at, bestScore = Infinity
    for (let k = 0; k < 24; k++) {
      const at = footing(e.ground, 'small', inSite({ x: from.x + DIRECTIONS[k]!.x * PAIR.standsOff, y: from.y + DIRECTIONS[k]!.y * PAIR.standsOff }))
      const score = far(at, b.at) + (clear(e.ground, from, at) ? 0 : 60) + (underTrees(e.ground, at) ? 40 : 0) - (people ? far(at, people) * 0.5 : 0)
      if (score < bestScore) { bestScore = score; best = at }
    }
    b.goal = best
    b.until = e.tick + ticks(6)
    b.way = []
  }
  if (goTo(e, b, b.goal, b.wild.walk * 1.5, 'small', 4) && men) turnTo(b, men.at)
}

// ---------------------------------------------------------------- the tyrant

function tyrant(e: Escape, b: Beast): void {
  const w = b.wild
  if (b.mood === 'wake') {
    b.pace = 0
    if (e.tick >= b.until) { call(e, b, 'charge'); setMood(e, b, 'seek') }
    return
  }
  if (b.mood === 'maul') {
    b.pace = 0
    if (e.tick >= b.until) setMood(e, b, 'seek')
    return
  }
  if (b.mood === 'run') {
    // It has gone for someone: through them and on past.
    goTo(e, b, b.goal!, w.run, 'large', 3)
    for (const u of e.units) {
      if (u.kind === 'helicopter' || (u.mode !== 'ride' && !onFoot(u)) || far(u.at, b.at) > w.reach) continue
      if ((b.knows.get(-1 - u.id)?.tick ?? -1e9) > e.tick - ticks(8) || !armed(u)) continue
      b.knows.set(-1 - u.id, { at: u.at, tick: e.tick })
      hurtMen(e, b, u, TYRANT.throws[0] + (e.rng.next() < 0.5 ? 1 : 0))
      if (u.mode === 'ride') { u.mode = 'down'; u.until = e.tick + ticks(2); u.way = [] }
    }
    for (const g of e.guests) if (about(g) && far(g.at, b.at) < w.reach * 0.6) { hurtSomeone(e, b, g); setMood(e, b, 'maul', w.worry); return }
    if (e.tick >= b.until || far(b.at, b.goal!) < 5) setMood(e, b, 'listen', 1)
    return
  }
  const think = e.tick >= b.thinkAt
  if (think) {
    b.thinkAt = e.tick + ticks(SENSES.thinks)
    if (e.tick > ticks(TYRANT.tires) || b.had >= TYRANT.sated) { b.homeFor = 'enough'; setMood(e, b, 'in'); return }
    const t = threatsTo(e, b).filter((x) => (x.kind === 'men' && x.d < TYRANT.menM) || (x.kind === 'truck' && x.d < TYRANT.truckM))[0]
    if (t && (b.knows.get(-1 - t.unit.id)?.tick ?? -1e9) < e.tick - ticks(5)) {
      if (t.kind === 'men' || t.d < 26) {
        call(e, b, 'charge')
        b.goal = footing(e.ground, 'large', inSite(toward(b.at, t.at, t.d + TYRANT.past)))
        setMood(e, b, 'run', (t.d + TYRANT.past) / w.run + 1.2)
        return
      }
      b.heard = { at: t.at, tick: e.tick, kind: 'engine', by: t.unit.id, weight: 1.6 }
      if (b.mood === 'listen' || b.mood === 'search') setMood(e, b, 'seek')
    }
  }
  if (b.mood === 'listen') {
    b.pace = 0
    if (b.heard) turnTo(b, b.heard.at)
    if (e.tick >= b.until) setMood(e, b, 'seek')
    return
  }
  if (b.mood === 'search') {
    b.pace = 0
    if (e.tick < b.until) return
    if (b.heard && b.heard.by >= 0) b.bored.set(b.heard.by, e.tick + ticks(SENSES.bored))
    b.heard = null
    if (!goesHome(e, b)) setMood(e, b, 'seek')
    return
  }
  if (b.mood === 'chase') {
    const g = e.guests[b.prey]
    if (g && about(g) && sees(e, b.at, g.at, SENSES.prey + 10)) b.preyAt = e.tick
    if (!g || !about(g) || e.tick - b.preyAt > ticks(2)) { setMood(e, b, 'seek'); return }
    goTo(e, b, g.at, w.run * 0.72, 'large', 1)
    if (far(b.at, g.at) < w.reach * 0.7) { hurtSomeone(e, b, g); setMood(e, b, 'maul', w.worry) }
    return
  }
  const heard = b.heard && e.tick - b.heard.tick < ticks(SENSES.remembers) ? b.heard : null
  const g = think && !(heard && (heard.kind === 'engine' || heard.kind === 'shot')) ? preyOf(e, b, SENSES.prey, false)[0] : undefined
  if (g) { b.prey = g.id; b.preyAt = e.tick; call(e, b, 'charge'); setMood(e, b, 'chase'); return }
  if (heard) {
    if (goTo(e, b, heard.at, w.walk * 1.3, 'large', 11)) setMood(e, b, 'search', 2.6)
    return
  }
  if (think || !b.goal) b.goal = hum(e, b) ?? e.doors[0]!
  if (goTo(e, b, b.goal, w.walk, 'large', 8)) setMood(e, b, 'search', 2.6)
}

// ---------------------------------------------------------------- the grazer

function grazer(e: Escape, b: Beast): void {
  const w = b.wild
  const think = e.tick >= b.thinkAt
  if (think) {
    b.thinkAt = e.tick + ticks(SENSES.thinks)
    const nerve = e.tick < b.nervousTo ? GRAZER.nerve : 1
    if (b.mood !== 'run' && b.mood !== 'startle') {
      const t = threatsTo(e, b).find((x) => x.unit.kind !== 'keepers' && x.d < nerve * (x.kind === 'truck' ? GRAZER.truckM : x.kind === 'men' ? GRAZER.menM : GRAZER.rotorM) * (w.reach > 8 ? 0.6 : 1))
      if (t) return startle(e, b, t.at)
      const round = e.guests.filter((g) => about(g) && far(g.at, b.at) < GRAZER.pressM)
      if (round.length >= GRAZER.pressed && e.rng.next() < GRAZER.pressChance * SENSES.thinks) return startle(e, b, round[Math.floor(e.rng.next() * round.length)]!.at)
    }
    if (e.tick > ticks(GRAZER.tires)) { b.homeFor = 'enough'; setMood(e, b, 'in'); return }
  }
  switch (b.mood) {
    case 'startle':
      b.pace = 0
      if (e.tick < b.until) return
      b.goal = null
      setMood(e, b, 'run', between(e.rng, GRAZER.runs))
      return
    case 'run':
      if (!b.goal) b.goal = away(e, b, b.fright ?? b.at, 95)
      goTo(e, b, b.goal, w.run, 'large', 5)
      tramples(e, b)
      if (e.tick >= b.until || far(b.at, b.goal) < 6) {
        b.nervousTo = e.tick + ticks(GRAZER.nervous)
        b.goal = null
        setMood(e, b, 'graze', 2.4)
      }
      return
    case 'graze':
      b.pace = 0
      if (e.tick < b.until) return
      if (!goesHome(e, b)) { setMood(e, b, 'seek', 6 + e.rng.next() * 4); b.goal = null }
      return
    case 'wake':
      b.pace = 0
      if (e.tick >= b.until) setMood(e, b, 'seek', 9)
      return
    default:
      // To where the food and the people are, a stretch at a time.
      if (!b.goal) b.goal = hum(e, b) ?? e.crowd
      if (goTo(e, b, b.goal, w.walk, 'large', 9)) { setMood(e, b, 'graze', 5 + e.rng.next() * 3); return }
      if (e.tick >= b.until) setMood(e, b, 'graze', 2 + e.rng.next() * 1.5)
  }
}

/** The farthest place it can run to, away from `from`, in about a straight line. */
function away(e: Escape, b: Beast, from: Spot, metres: number): Spot {
  const who = b.wild.large ? 'large' : 'small'
  let best = b.at, bestScore = -Infinity
  const d = Math.max(1, far(from, b.at))
  const back = { x: (b.at.x - from.x) / d, y: (b.at.y - from.y) / d }
  for (const dir of DIRECTIONS) {
    const dot = dir.x * back.x + dir.y * back.y
    if (dot < 0.2) continue
    let go = 0
    for (let m = 6; m <= metres; m += 6) {
      const s = { x: b.at.x + dir.x * m, y: b.at.y + dir.y * m }
      if (s.x < 6 || s.y < 6 || s.x > SITE_X - 6 || s.y > SITE_Y - 6 || !goes(e.ground, who, squareAt(s))) break
      go = m
    }
    const score = go * (0.35 + dot)
    if (score > bestScore) { bestScore = score; best = { x: b.at.x + dir.x * go, y: b.at.y + dir.y * go } }
  }
  return best
}

// ---------------------------------------------------------------- the runner

function runner(e: Escape, b: Beast): void {
  const w = b.wild
  const gate = e.doors[0]!
  if (far(b.at, gate) < 13) {
    // Out, unless the way is full of people or men stand in it.
    const full = e.guests.filter((g) => about(g) && far(g.at, gate) < 15).length >= 5 || e.units.some((u) => u.kind !== 'helicopter' && u.mode !== 'post' && far(u.at, gate) < 24)
    if (!full && e.tick > ticks(8)) { b.fate = 'gone'; return }
  }
  const think = e.tick >= b.thinkAt
  if (think) {
    b.thinkAt = e.tick + ticks(0.3)
    if (b.mood === 'look') {
      const t = threatsTo(e, b).find((x) => x.d < RUNNER.shyM * (x.kind === 'men' ? 0.7 : 1))
      if (t) { b.fright = t.at; b.goal = null; setMood(e, b, 'run', between(e.rng, RUNNER.runs)); return }
    }
  }
  if (b.mood === 'wake' || b.mood === 'look') {
    b.pace = 0
    if (e.tick < b.until) return
    if (b.mood === 'look' && goesHome(e, b)) return
    b.goal = null
    b.fright = null
    setMood(e, b, 'run', between(e.rng, RUNNER.runs))
    return
  }
  if (!b.goal) {
    const threats = [...threatsTo(e, b).map((t) => t.at), ...[...b.knows.values()].filter((k) => e.tick - k.tick < ticks(9)).map((k) => k.at), ...(b.fright ? [b.fright] : [])]
    const now = far(b.at, gate)
    let best = b.at, bestScore = -Infinity
    // The way out, a stretch at a time, when nothing it knows of stands on it: what comes from behind only sends it on.
    const out = wayTo(e.ground, 'small', b.at, gate, -1, shuns(e, b, 60, 8))
    const next = out.length ? along(b.at, out, 58) : gate
    if (out.length && threats.every((t) => far(t, next) > RUNNER.shyM && far(t, along(b.at, out, 28)) > 34)) { best = next; bestScore = Infinity }
    if (bestScore < 0) for (const dir of DIRECTIONS) {
      let go = 0
      for (let m = 8; m <= 60; m += 8) {
        const s = { x: b.at.x + dir.x * m, y: b.at.y + dir.y * m }
        if (s.x < 6 || s.y < 6 || s.x > SITE_X - 6 || s.y > SITE_Y - 6 || !goes(e.ground, 'small', squareAt(s))) break
        go = m
      }
      if (go < 16) continue
      const s = { x: b.at.x + dir.x * go, y: b.at.y + dir.y * go }
      let score = go * 0.5 + e.rng.next() * 12 + (now - far(s, gate)) * 0.3
      for (const t of threats) score += Math.min(0, far(s, t) - 80) * 1.3
      for (const g of e.guests) if (about(g) && far(g.at, s) < RUNNER.guestsM) score -= 7
      if (score > bestScore) { bestScore = score; best = s }
    }
    b.goal = best
  }
  const there = goTo(e, b, b.goal, w.run, 'small', 3)
  if (there || e.tick >= b.until) {
    b.goal = null
    // It tires: it stands longer each time.
    setMood(e, b, 'look', between(e.rng, RUNNER.looks) * (1 + e.tick / ticks(RUNNER.tires)))
  }
}
const along = (from: Spot, way: readonly Spot[], metres: number): Spot => {
  let at = from, left = metres
  for (const p of way) {
    const d = far(at, p)
    if (d > left) return toward(at, p, left)
    left -= d
    at = p
  }
  return at
}
