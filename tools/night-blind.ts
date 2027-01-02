// Usage: node tools/night-blind.ts [--parks compact,sprawling,exposed] [--seeds 0-0] [--minutes 20] [--trace 5] [--json] [--animals] [--look 3] [--err 20] [--world [--nolamps]]
// Round eighteen, step 1 (R157; stranger S, notes/play/breach-s: lost 65% of compact and 41% of exposed "behind an arrow
// that your scripted walkers follow to every job in seconds"): the measure of the way is a walker that knows no nav
// graph. It reads what the screen shows (breachView, the scene's createLead, the keycaps), turns its heading toward the
// lead's arrow at most LEAD_ONE.swingDegrees a second as the drawn arrow does, and walks that way until something solid
// stands within `AHEAD` metres in front of it; then it turns along it, the way the lead leans, and keeps that hand until
// the straight way is open again. It holds E only where a keycap shows E (or, taught at the first job, within reach of the next). The night's animals are taken off: this is
// the way, not the fights. One row a night: seconds from the map to each job, the night's seconds, and the seconds lost.
//
// Lost (S's L, in rules' terms): a second is lost when, over the `LOST_WINDOW` seconds before it on the same lead, the
// walk to the lead's place (the walking-cost field, metres) came less than `LOST_SHARE` of a walk's pace closer.
import type { FirstPersonInput } from '../src/contract/breach.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../src/contract/game.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import type { RelayId } from '../src/contract/ids.ts'
import { leadOf, litWayOf } from '../src/core/breach/lead.ts'
import { boardNumberOf, doorRelaysOf, socketsOf } from '../src/core/breach/power.ts'
import { insideOf } from '../src/core/breach/player.ts'
import { clearLine, costFrom, fieldTo } from '../src/core/breach/way.ts'
import { AMMO, JOB, PLAYER } from '../src/core/data/breach.ts'
import { LEAD_ONE } from '../src/core/data/look.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { moveCircle } from '../src/core/geom/move.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { nextOpeningInput } from '../src/core/scripted/breachBot.ts'
import { spineOf } from '../src/core/breach/shot.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { breachView } from '../src/core/view/firstPersonView.ts'
import { keycapsOf } from '../src/core/view/keycaps.ts'
import { createLead } from '../src/game/scene/lead.ts'
import { levelColliders, levelNav } from '../src/level/geometry.ts'
import { doorNight, thingAt } from './night-lead.ts'

/** Something solid this near ahead turns the walker (R157's brief: "until something solid is 2 m ahead"). */
export const AHEAD = 2
/** The lost measure's window and the share of a walk's pace it must close. */
const LOST_WINDOW = 20
const LOST_SHARE = 0.25

export interface BlindRow {
  park: string
  seed: number
  jobs: { job: number; at: number }[]
  ended: boolean
  seconds: number
  lost: number
  lostShare: number
  firstJob: number | null
  /** Seconds the arrow aimed at the place through something solid. */
  through: number
  stretches: Stretch[]
}

/** A run of lost seconds, and what the lead named, where its arrow aimed and what stood in front of the walker meanwhile. */
export interface Stretch {
  from: number
  to: number
  lead: string
  aims: Record<string, number>
  against: Record<string, number>
  e: number
}

const yawOf = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const ahead = (yaw: number): { x: number; z: number } => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) })

/** What solid thing is within `metres` along `yaw` from `at` (the collider's name and its face's yaw into it), or null. */
export function solidAhead(level: BreachLevel, at: { x: number; z: number }, yaw: number, metres: number): { what: string; into: number } | null {
  const set = levelColliders(level)
  const d = ahead(yaw)
  const { position } = moveCircle(set, at, { x: d.x * metres, z: d.z * metres }, PLAYER.radius)
  const made = (position.x - at.x) * d.x + (position.z - at.z) * d.z
  if (made >= metres - 0.05) return null
  const probe = { x: position.x + d.x * 0.1, z: position.z + d.z * 0.1 }
  const r = PLAYER.radius + 0.1
  const near = collidersIn(set, { min: { x: probe.x - r, z: probe.z - r }, max: { x: probe.x + r, z: probe.z + r } }, (c) => c.blocksMove)
  const hit = near.map((c) => ({ c, gap: signedDistance(c.shape, probe).distance })).sort((a, b) => a.gap - b.gap)[0]
  if (hit === undefined) return { what: 'edge', into: yaw }
  const n = signedDistance(hit.c.shape, probe).normal
  return { what: hit.c.id.replace(/[:#.\-_]?\d.*$/, ''), into: Math.atan2(n.x, n.z) }
}

/**
 * How the walker is a person: `animals` keeps the night's animals, and turns on one coming at it and fires (as night-lead.ts
 * --animals' follower); dry, it walks on; `lookSeconds` reads the arrow only that
 * often (S: "each look through the hand cost about 3 s of night"), walking the last heading between; `errDegrees` reads
 * it that far off either way, drawn per look.
 */
export interface Person {
  readonly animals?: boolean
  readonly lookSeconds?: number
  readonly errDegrees?: number
  /** Set down here once the map is taken (where a fight or a side trip leaves a person), and stop after this many jobs. */
  readonly from?: { readonly x: number; readonly z: number }
  readonly untilJobs?: number
  /** Start with the rifle dry (S from night 232 to 460: the lead goes to a rack). */
  readonly dry?: boolean
  /** `--starts`: set down within this many metres of a job's box, that job the lead. */
  readonly near?: number
  /**
   * R157 (1), (2): the walker reads no arrow, only the world: the light over the lead's place, seen from anywhere, and
   * the lamps that burn on its way (`Lead.lamps`, `Lead.marks`), which it walks to in turn, the next past the one it stands by (seen
   * within `LAMP_SIGHT` metres); with none it walks at the light.
   */
  readonly world?: boolean
  /** With `world`, false: every lamp lit as before R157, so none says the way: the walker walks at the light alone. */
  readonly lamps?: boolean
  /** Jobs pulled before the walker is set down. */
  readonly done?: readonly RelayId[]
}

const LAMP_SIGHT = 40

function worldAim(level: BreachLevel, b: BreachAct['breach'], eye: { x: number; z: number }, lampsShown = true): { x: number; z: number } {
  const lead = leadOf(level, b)
  if (lead === null) return eye
  const nav = levelNav(level)
  // The place's light once it is a straight walk away.
  if (Math.hypot(lead.at.x - eye.x, lead.at.z - eye.z) <= LAMP_SIGHT && clearLine(nav, eye, lead.at)) return lead.at
  // Else the next lamp burning on the way (they stand over fences and sheds, so seen within LAMP_SIGHT whatever is
  // between), past the one it stands by.
  const near = 0.5 * level.cellWorldMetres
  const lamps = lampsShown ? litWayOf(level, b) : []
  const next = lamps.find((p) => Math.hypot(p.x - eye.x, p.z - eye.z) > near)
  return next !== undefined && Math.hypot(next.x - eye.x, next.z - eye.z) <= LAMP_SIGHT ? next : lead.at
}

const COMES = new Set(['leap', 'crouch', 'stalk', 'charge', 'swing'])
const FIGHT_STALK_METRES = 8

export function blindNight(park: ReferenceParkName, seed: number, minutes: number, traceEvery = 0, person: Person = {}, start: BreachAct = doorNight(park, seed)): BlindRow {
  let s: GameState = atTheDoor(start)
  for (let i = 0; s.act === 'breach' && s.breach.opening !== null; i++) {
    if (i > 600) throw new Error('the map was not taken')
    const next = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    s = next.state
  }
  if (s.act !== 'breach') throw new Error('the night ended at the door')
  if (person.from !== undefined) s = { ...s, breach: { ...s.breach, player: { ...s.breach.player, at: person.from, inside: null } } }
  if (person.done !== undefined && person.done.length > 0) {
    const done = person.done
    s = { ...s, breach: { ...s.breach, relaysOn: s.breach.relaysOn.map((on, id) => on || done.includes(id as RelayId)), pulls: done.map((job) => ({ job, packs: 0 })) } }
  }
  if (person.dry === true) s = { ...s, breach: { ...s.breach, rounds: 0 } }
  const level = s.level
  const lead = createLead(level.cellWorldMetres)
  let events: readonly GameEvent[] = []
  let arrowYaw: number | null = null
  let hand = 0
  const jobs: { job: number; at: number }[] = []
  const costs: { t: number; cost: number; key: string }[] = []
  const lostAt: boolean[] = []
  const per: { lead: string; aim: string; against: string | null; e: boolean }[] = []
  const t0 = s.breach.tick
  let lastSecond = -1
  let through = 0
  let read: number | null = null
  let rng = (seed * 2654435761 + 12345) >>> 0
  const draw = (): number => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
    return rng / 2 ** 32
  }
  const lookTicks = Math.max(1, Math.round((person.lookSeconds ?? 0) * TICK_HZ))
  for (let t = 0; t < minutes * 60 * TICK_HZ && s.act === 'breach' && s.breach.phase !== 'ended' && jobs.length < (person.untilJobs ?? Infinity); t++) {
    const act: BreachAct = person.animals ? s : { ...s, breach: { ...s.breach, actors: [] } }
    const b = act.breach
    const l = lead(breachView(act, events))
    const caps = keycapsOf(act)
    // Look round thirty (each key taught once, src/core/view/keycaps.ts `taught`): E shows at the first job's lever only;
    // a walker taught it there holds E within reach of the next job's box, as a person who has pulled one does.
    const taughtPull = b.relaysOn.some(Boolean) && level.relays.some((r) => !b.relaysOn[r.id] && Math.hypot(r.box.x - b.player.at.x, r.box.z - b.player.at.z) <= PLAYER.relayReachMetres)
    const e = caps.some((c) => c.keys.includes('E')) || taughtPull
    let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
    let against: string | null = null
    // A fight (as night-lead.ts --animals' follower): something on its way in, a crouch, leap, charge or swing within the
    // rifle's reach or a stalker within `FIGHT_STALK_METRES`, is turned on, the nearest first, and fired at once the
    // sights are on it; a pack holding at the edge farther off is walked past, as a person walks on watching it.
    const reach = Math.min(20, AMMO.rangeCells * level.cellWorldMetres)
    const foe = !person.animals
      ? undefined
      : b.actors
          .filter((a) => COMES.has(a.mode) && Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) <= (a.mode === 'stalk' ? FIGHT_STALK_METRES : reach))
          .sort((x, y) => Math.hypot(x.at.x - b.player.at.x, x.at.z - b.player.at.z) - Math.hypot(y.at.x - b.player.at.x, y.at.z - b.player.at.z))[0]
    if (b.phase === 'atStrongpoint') input = { ...input, choose: 'escape' }
    else if (foe !== undefined && b.rounds > 0) {
      const turn = wrap(yawOf(b.player.at, foe.at) - b.player.yaw)
      const spine = spineOf(foe)
      const pitch = Math.atan2((spine.low + spine.high) / 2 - PLAYER.eyeHeight, Math.hypot(foe.at.x - b.player.at.x, foe.at.z - b.player.at.z))
      input = { ...input, yawDelta: Math.max(-0.3, Math.min(0.3, turn)), pitchDelta: pitch - b.player.pitch, fire: Math.abs(turn) < 0.05 && b.player.cooldown === 0 }
      read = null
    } else if (e) input = { ...input, use: true }
    else if (l !== null) {
      const eye = b.player.at
      const aim = person.world ? worldAim(level, b, eye, person.lamps !== false) : l.clear || l.here ? { x: l.x, z: l.z } : l.toward
      const most = (LEAD_ONE.swingDegrees * Math.PI) / 180 / TICK_HZ
      const shown = yawOf(eye, aim)
      arrowYaw = arrowYaw === null ? shown : arrowYaw + Math.max(-most, Math.min(most, wrap(shown - arrowYaw)))
      // A look: the arrow read now (off by the person's error); between looks the walker keeps the heading it read.
      if (read === null || t % lookTicks === 0) read = arrowYaw + (person.errDegrees ? ((draw() * 2 - 1) * person.errDegrees * Math.PI) / 180 : 0)
      const wanted = read
      let heading = read
      const solid = solidAhead(level, eye, heading, AHEAD)
      against = solid?.what ?? null
      if (solid === null) hand = 0
      else {
        // Turn along it the way the lead leans from straight into it (kept while blocked), the first heading in
        // 15-degree steps that is open.
        if (hand === 0) hand = wrap(wanted - solid.into) >= 0 ? 1 : -1
        for (let k = 1; k <= 12; k++) {
          const h = heading + hand * k * (Math.PI / 12)
          if (solidAhead(level, eye, h, AHEAD) === null) {
            heading = h
            break
          }
          if (k === 12) heading = heading + Math.PI
        }
      }
      const turn = wrap(heading - b.player.yaw)
      input = { ...input, yawDelta: turn, moveZ: 1 }
    }
    const second = Math.floor(t / TICK_HZ)
    if (second !== lastSecond && b.phase === 'crossing') {
      lastSecond = second
      const r = leadOf(level, b)
      if (r !== null) {
        const key = r.kind === 'job' ? `job ${boardNumberOf(level, r.job!) ?? 'off'}` : r.kind === 'rack' ? `rack ${r.station}` : r.kind
        const cost = costFrom(level, fieldTo(level, r.at, JOB.leadOffWalkCost), b.player.at)
        costs.push({ t: second, cost, key })
        const window = costs.filter((c) => c.key === key && c.t >= second - LOST_WINDOW)
        const first = window[0]!
        const span = second - first.t
        const need = Math.min(LOST_SHARE * PLAYER.walk * LOST_WINDOW, Math.max(0, first.cost - PLAYER.relayReachMetres))
        lostAt[second] = span >= LOST_WINDOW / 2 && first.cost - cost < need * (span / LOST_WINDOW) && !e
        const aim = l === null ? 'none' : thingAt(act, l.clear ? { x: l.x, z: l.z } : l.toward)
        // The arrow aimed through something solid: at the place itself (within WAY.nearMetres) with no straight walk to it.
        if (l !== null && l.clear && !l.here && !clearLine(levelNav(level), b.player.at, { x: l.x, z: l.z })) through++
        per[second] = { lead: key, aim, against, e }
        if (traceEvery > 0 && second % traceEvery === 0 && process.env.NEAR) console.log('     near', b.actors.filter((a) => a.mode !== 'dead' && Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) < 30).map((a) => `${a.kind}:${a.mode}:${Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z).toFixed(0)}`).join(' '), JSON.stringify(input))
        if (traceEvery > 0 && second % traceEvery === 0) {
          console.log(`  t=${String(second).padStart(4)} ${key.padEnd(9)} walk ${cost.toFixed(0).padStart(4)} m at ${b.player.at.x.toFixed(0)},${b.player.at.z.toFixed(0)} arrow ${l?.clear ? 'V' : '>'} ${aim.padEnd(14)} ${against ? `against ${against}` : ''}${lostAt[second] ? ' LOST' : ''}${e ? ' E' : ''}`)
        }
      }
    }
    const next = advanceGame(act, { act: 'breach', input })
    if (!next.ok) break
    if (next.state.act === 'breach') {
      next.state.breach.relaysOn.forEach((on, id) => {
        if (on && !b.relaysOn[id]) jobs.push({ job: boardNumberOf(level, id as never) ?? -1, at: Math.round((next.state.act === 'breach' ? next.state.breach.tick - t0 : 0) / TICK_HZ) })
      })
    }
    s = next.state
    events = next.events
  }
  const ended = s.act !== 'breach' || s.breach.phase === 'ended'
  const seconds = s.act === 'breach' ? Math.round((s.breach.tick - t0) / TICK_HZ) : lastSecond
  const lost = lostAt.filter(Boolean).length
  const stretches: Stretch[] = []
  for (let i = 0; i < lostAt.length; i++) {
    if (!lostAt[i]) continue
    let j = i
    while (lostAt[j + 1]) j++
    const st: Stretch = { from: Math.max(0, i - LOST_WINDOW / 2), to: j, lead: per[i]?.lead ?? '?', aims: {}, against: {}, e: 0 }
    for (let k = i; k <= j; k++) {
      const p = per[k]
      if (!p) continue
      st.aims[p.aim] = (st.aims[p.aim] ?? 0) + 1
      if (p.against) st.against[p.against] = (st.against[p.against] ?? 0) + 1
      if (p.e) st.e++
    }
    stretches.push(st)
    i = j
  }
  return { park, seed, jobs, ended, seconds, lost, lostShare: Math.round((lost / Math.max(1, seconds)) * 100) / 100, firstJob: jobs[0]?.at ?? null, through, stretches }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const flag = (name: string, or: string): string => {
    const i = args.indexOf(name)
    return i >= 0 ? (args[i + 1] ?? or) : or
  }
  const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
  const [s0, s1] = flag('--seeds', '0-0').split('-').map(Number) as [number, number]
  const minutes = Number(flag('--minutes', '20'))
  const traceEvery = Number(flag('--trace', '0'))
  const person: Person = { animals: args.includes('--animals'), lookSeconds: Number(flag('--look', '0')), errDegrees: Number(flag('--err', '0')), dry: args.includes('--dry'), world: args.includes('--world'), lamps: !args.includes('--nolamps'), ...(args.includes('--near') ? { near: Number(flag('--near', '25')) } : {}) }
  const starts = Number(flag('--starts', '0'))
  if (starts > 0) {
    for (const park of parks) startsOf(park, starts, person)
    process.exit(0)
  }
  for (const park of parks) {
    for (let seed = s0; seed <= (s1 ?? s0); seed++) {
      if (traceEvery > 0) console.log(`${park} seed ${seed}`)
      const r = blindNight(park, seed, minutes, traceEvery, person)
      if (args.includes('--json')) console.log(JSON.stringify(r))
      else {
        console.log(`${park} seed ${seed}: jobs ${r.jobs.map((j) => `#${j.job}@${j.at}s`).join(' ') || 'none'}; ${r.ended ? 'ended' : 'not ended'} at ${r.seconds} s; lost ${r.lost} s (${Math.round(r.lostShare * 100)}%); arrow through a solid ${r.through} s`)
        for (const st of r.stretches) console.log(`   lost ${st.from}-${st.to} s on ${st.lead}: arrow at ${Object.entries(st.aims).map(([k, v]) => `${k} ${v}`).join(', ')}; against ${Object.entries(st.against).map(([k, v]) => `${k} ${v}`).join(', ') || 'nothing'}${st.e ? `; E shown ${st.e} s` : ''}`)
      }
    }
  }
}

/**
 * `--starts N`: the walker set down at N open points of the park (seeded, the same each run) once the map is taken,
 * walked to the first job; per start the seconds against the way's own (walk cost at walking pace), and the lost share.
 */
function startsOf(park: ReferenceParkName, n: number, person: Person): void {
  const act = doorNight(park, 0)
  const level = act.level
  const nav = levelNav(level)
  let rng = 987654321
  const draw = (): number => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
    return rng / 2 ** 32
  }
  const rows: { from: string; secs: number; best: number; lost: number; stretches: Stretch[] }[] = []
  // `near` (--near 25): each start within that many metres of a job's box, that job the lead (the jobs before it in the
  // night's order pulled): where S stood at a post "behind a barrier" under the mark.
  const order = doorRelaysOf(level)
  let tries = 0
  while (rows.length < n && tries++ < n * 400) {
    const nth = person.near === undefined ? 0 : rows.length % socketsOf(level)
    const job = level.relays.find((r) => r.id === order[nth])!
    const field = fieldTo(level, job.box, JOB.leadOffWalkCost)
    const at =
      person.near === undefined
        ? (() => {
            const k = Math.floor(draw() * nav.cols * nav.rows)
            return { x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize, z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize }
          })()
        : { x: job.box.x + (draw() * 2 - 1) * person.near, z: job.box.z + (draw() * 2 - 1) * person.near }
    const i = Math.floor((at.x - nav.origin.x) / nav.cellSize)
    const j = Math.floor((at.z - nav.origin.z) / nav.cellSize)
    if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows || nav.blocked[j * nav.cols + i]) continue
    if (insideOf(level, at) !== null) continue
    const cost = costFrom(level, field, at)
    if (!Number.isFinite(cost)) continue
    const r = blindNight(park, 0, 6, 0, { ...person, from: at, untilJobs: 1, done: order.slice(0, nth) }, act)
    const secs = r.jobs[0]?.at ?? Infinity
    rows.push({ from: `job ${nth + 1} from ${at.x.toFixed(0)},${at.z.toFixed(0)}`, secs, best: Math.round(cost / PLAYER.walk), lost: r.lost, stretches: r.stretches })
  }
  const late = rows.filter((r) => r.secs > 2 * r.best + 30)
  const lost = rows.reduce((a, r) => a + r.lost, 0)
  const all = rows.reduce((a, r) => a + (Number.isFinite(r.secs) ? r.secs : 360), 0)
  console.log(`${park}: ${n} starts; reached ${rows.filter((r) => Number.isFinite(r.secs)).length}; late (over twice the way + 30 s) ${late.length}; lost ${lost} of ${all} s (${Math.round((lost / all) * 100)}%)`)
  for (const r of late.slice(0, 8)) console.log(`   from ${r.from}: ${r.secs} s against the way's ${r.best} s; ${r.stretches.map((st) => `lost ${st.from}-${st.to} arrow ${Object.keys(st.aims).join('/')} against ${Object.keys(st.against).join('/') || 'nothing'}`).join('; ')}`)
}
