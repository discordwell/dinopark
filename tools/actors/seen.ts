// Usage: node tools/actors/seen.ts [--parks compact,sprawling,exposed] [--players skilled,firstTimer] [--json out.json]
// How much animal a player sees (lane/actors round two, step 1). Plays each reference park's night
// (tools/test-door/parks.ts, cut to the attack) with the scripted night players, and once a second of
// game clock reads the first-person view as the screen gets it and asks, for every animal entity,
// what stands between it and the 320 x 180 print, in this order:
//   far    beyond the night eye's far plane (NIGHT_PRINT.far: nothing is drawn past the fog)
//   out    its box projects outside the frame
//   small  its box projects to fewer than SEEN_PIXELS print pixels (a silhouette fills about half its box)
//   hands  more than half its projected box lies under the hands (the bottom-middle of the frame)
//   dark   no pool of light reaches it (R102: outside a pool the night is black)
//   seen   none of these
// Each second counts as seen when any animal is `seen`; as eyes when the view lists a glint for an
// animal whose head is in the frame inside the far plane. It prints, per night: seconds, seconds seen,
// seconds with eyes, the longest stretch with neither, the same for the first ten minutes, and which
// limit stopped the nearest animal in each second nothing was seen. Occlusion by buildings, trees and
// fences is not counted, so `seen` is an upper bound; tools/actors/seen-frames.ts checks a sample of
// seconds against the real print.
// --strikes (round three, step 2: "the pack is seen coming"): for every hit the rules land (on you or on a
// member), the seconds of the STRIKE_LOOKBACK before it in which the striker itself was drawable in the
// view (seen as above, or a far shape against the band inside FAR_SHAPES.toMetres, or its eyes on the
// print), sampled every 0.1 s, and the share of strikes with none.
import { mkdirSync, writeFileSync } from 'node:fs'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView, LampView } from '../../src/contract/view.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { EYES, FAR_SHAPES, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { buildReferencePark } from '../test-door/parks.ts'

// The measure's own thresholds (a tool's, not the game's).
const W = 320
const H = 180
/** "More than a handful" of the print's pixels. */
const SEEN_PIXELS = 12
/** A silhouette covers about this share of its projected box. */
const FILL = 0.5
/** The hands: the bottom-middle of the frame, as shares of width and height (measured on the print with the rifle and flare up). */
const HANDS = { x0: 0.3, x1: 0.95, y0: 0.62 }
/** Reaches of the pools (docs/art/looks/brochure.md, "Night light R102", table): a walk or station post, a flare, the eye's own return. */
const POOL = { post: 10.4, flare: 7.1, eye: 8, handLamp: 3.5 }
const NIGHT_SECONDS_MAX = 60 * 60
/** How far back from a strike the striker is looked for, and how often. */
const STRIKE_LOOKBACK = 10
const STRIKE_SAMPLE_TICKS = 3
const FIRST_MINUTES = 10

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['skilled', 'firstTimer']) as BreachProfile[]

type Verdict = 'far' | 'out' | 'small' | 'hands' | 'dark' | 'seen'
const ORDER: readonly Verdict[] = ['far', 'out', 'small', 'hands', 'dark', 'seen']

interface Eye { x: number; y: number; z: number; yaw: number; pitch: number; f: number }

function eyeOf(view: FirstPersonView): Eye {
  const c = view.camera
  return { x: c.at.x, y: c.at.y, z: c.at.z, yaw: c.yaw, pitch: c.pitch, f: H / 2 / Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) }
}

/** A world point on the print (pixels, y down), or null behind the eye. Three's camera: yaw about +Y, looking down -Z at yaw 0. */
function project(eye: Eye, x: number, y: number, z: number): { u: number; v: number; d: number } | null {
  const dx = x - eye.x
  const dy = y - eye.y
  const dz = z - eye.z
  const cy = Math.cos(eye.yaw)
  const sy = Math.sin(eye.yaw)
  // Into the camera's frame: undo yaw, then pitch.
  const rx = cy * dx - sy * dz
  const rz0 = sy * dx + cy * dz
  const cp = Math.cos(eye.pitch)
  const sp = Math.sin(eye.pitch)
  const ry = cp * dy + sp * rz0
  const rz = -sp * dy + cp * rz0
  const ahead = -rz
  if (ahead < 0.05) return null
  return { u: W / 2 + (eye.f * rx) / ahead, v: H / 2 - (eye.f * ry) / ahead, d: ahead }
}

const isAnimal = (e: EntityView): boolean => e.asset in EYES.assets && !e.key.startsWith('opening:')

interface Judged { verdict: Verdict; metres: number; pixels: number; range: 'lit' | 'frame' | null; resident: boolean; band?: number }

function judge(eye: Eye, e: EntityView, lit: (x: number, z: number) => boolean, residents: ReadonlySet<string>): Judged {
  const metres = Math.hypot(e.at.x - eye.x, e.at.z - eye.z)
  const resident = residents.has(e.key)
  const shown = framed(eye, e)
  if (metres > NIGHT_PRINT.far) {
    // What the far plane hides: an animal in the frame and big enough, and whether a lit pool holds it.
    const range = shown && shown.pixels >= SEEN_PIXELS ? (lit(e.at.x, e.at.z) ? 'lit' : 'frame') : null
    // Against the fog's lit band, which starts at the horizon: the part of its box above the eye's level.
    const horizon = H / 2 + eye.f * Math.tan(eye.pitch)
    const band = shown ? Math.max(0, Math.min(shown.cv1, horizon) - shown.cv0) * (shown.cu1 - shown.cu0) * FILL : 0
    return { verdict: 'far', metres, pixels: shown?.pixels ?? 0, range, resident, band }
  }
  const base = { metres, range: null, resident }
  if (!shown) return { ...base, verdict: 'out', pixels: 0 }
  const { box, pixels, cu0, cu1, cv0, cv1 } = shown
  if (pixels < SEEN_PIXELS) return { ...base, verdict: 'small', pixels }
  const hx0 = Math.max(cu0, HANDS.x0 * W), hx1 = Math.min(cu1, HANDS.x1 * W), hy0 = Math.max(cv0, HANDS.y0 * H)
  const under = hx1 > hx0 && cv1 > hy0 ? (hx1 - hx0) * (cv1 - hy0) : 0
  if (under > box / 2) return { ...base, verdict: 'hands', pixels }
  if (!lit(e.at.x, e.at.z) && metres > POOL.eye) return { ...base, verdict: 'dark', pixels }
  return { ...base, verdict: 'seen', pixels }
}

/** The animal's box on the print, clipped to the frame; null outside it. */
function framed(eye: Eye, e: EntityView) {
  const [sx, sy, sz] = assetSpec(e.asset).size
  const s = e.scale
  const cf = Math.cos(e.facing)
  const sf = Math.sin(e.facing)
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (const a of [-0.5, 0.5]) for (const b of [0, 1]) for (const c of [-0.5, 0.5]) {
    const lx = a * sx * s
    const lz = c * sz * s
    const p = project(eye, e.at.x + cf * lx + sf * lz, e.at.y + b * sy * s, e.at.z - sf * lx + cf * lz)
    if (!p) continue
    u0 = Math.min(u0, p.u); u1 = Math.max(u1, p.u); v0 = Math.min(v0, p.v); v1 = Math.max(v1, p.v)
  }
  const cu0 = Math.max(0, u0), cu1 = Math.min(W, u1), cv0 = Math.max(0, v0), cv1 = Math.min(H, v1)
  if (!(cu1 > cu0 && cv1 > cv0)) return null
  const box = (cu1 - cu0) * (cv1 - cv0)
  return { box, pixels: box * FILL, cu0, cu1, cv0, cv1 }
}

function poolsOf(view: FirstPersonView): (x: number, z: number) => boolean {
  const on = view.lamps.filter((l: LampView) => l.on)
  const held = view.entities.some((e) => e.key === 'held:flare')
  const lamps = view.entities.filter((e) => e.key.startsWith('station:') && e.clip === 'unpowered')
  return (x, z) =>
    on.some((l) => Math.hypot(l.at.x - x, l.at.z - z) < (l.key.startsWith('flare:') ? POOL.flare : POOL.post)) ||
    (held && Math.hypot(view.camera.at.x - x, view.camera.at.z - z) < POOL.flare) ||
    lamps.some((s) => Math.hypot(s.at.x - x, s.at.z - z) < POOL.handLamp)
}

interface Second { t: number; seen: boolean; eyes: boolean; nearest: Verdict | null; nearestMetres: number | null; animals: number; farLit: boolean; farFrame: boolean; residentSeen: boolean; eyesFar: boolean; band: boolean }

function eyesShow(eye: Eye, view: FirstPersonView, range = NIGHT_PRINT.far + 2, only?: string): boolean {
  const byKey = new Map(view.entities.map((e) => [e.key, e]))
  return view.glints.some((g) => {
    if (only !== undefined && g.key !== only) return false
    const e = byKey.get(g.key)
    if (!e) return false
    const metres = Math.hypot(e.at.x - eye.x, e.at.z - eye.z)
    // The renderer reads the pair from the posed head; past the far plane only a fallback anchor to 36 m.
    if (metres > range) return false
    const warn = (EYES.assets as Record<string, { warn: readonly number[] }>)[e.asset]!.warn
    const cf = Math.cos(e.facing), sf = Math.sin(e.facing)
    const p = project(eye, e.at.x + sf * warn[2]! * e.scale, e.at.y + warn[1]! * e.scale, e.at.z + cf * warn[2]! * e.scale)
    return p !== null && p.u >= 0 && p.u < W && p.v >= 0 && p.v < H
  })
}

/** `--dump n`: the states of up to n seconds of each verdict per night go to .audit/look-states, to photograph with tools/look/walk.ts. */
const dump = Number(flag('--dump') ?? 0)
/** `--every s --states dir`: the state every s seconds of each night, as <park>-<player>-<second>.json, for tools/actors/seen-frames.ts. */
const every = Number(flag('--every') ?? 0)
const statesDir = flag('--states')
if (statesDir) mkdirSync(statesDir, { recursive: true })

interface Strike { t: number; by: string; on: string; park: string; profile: string; body5: number; eyes5: number; body: number; seen: number; cone: number; turned: number; kind: string; crouch?: { seconds: number; seen: number; hands: number; eyes: number }; leap?: { draws: number; inFrame: number } }
const strikes: Strike[] = []
const measureStrikes = args.includes('--strikes')
/** `--strike-states dir`: with --strikes, the state 2.5 s before each pack animal's strike, for tools/actors/scene-frames.ts. */
const strikeStates = flag('--strike-states')
if (strikeStates) mkdirSync(strikeStates, { recursive: true })

/** How the striker `key` stood in the view of a state before its strike: drawable (seen, a far shape, or its eyes), or only in the frame's cone. */
/**
 * How the striker `key` stood in the view of a state before its strike: its body drawable (seen, a far
 * shape against the band), its eyes on the print, in the frame's cone at
 * all; and its body drawable had the eye been turned to face it (a stranger turning at the hiss).
 */
function strikerIn(state: BreachAct, key: string): { body: boolean; eyes: boolean; cone: boolean; turned: boolean; trace: string } {
  const view = breachView(state, [])
  const e = view.entities.find((x) => x.key === key)
  if (!e) return { body: false, eyes: false, cone: false, turned: false, trace: '-' }
  const lit = poolsOf(view)
  const bodyIn = (eye: Eye) => {
    const j = judge(eye, e, lit, new Set())
    const shape = j.verdict === 'far' && j.metres <= FAR_SHAPES.toMetres && (j.band ?? 0) >= SEEN_PIXELS
    return { j, body: j.verdict === 'seen' || shape }
  }
  const eye = eyeOf(view)
  const { j, body } = bodyIn(eye)
  const cone = framed(eye, e) !== null && j.metres <= FAR_SHAPES.toMetres
  const facing = { ...eye, yaw: Math.atan2(-(e.at.x - eye.x), -(e.at.z - eye.z)) }
  const turned = bodyIn(facing).body
  // Where it stands from you: metres, degrees off where you look, and the verdict's first letters.
  const off = facing.yaw - eye.yaw
  const deg = Math.round((Math.atan2(Math.sin(off), Math.cos(off)) * 180) / Math.PI)
  return { body, eyes: eyesShow(eye, view, FAR_SHAPES.toMetres, key), cone, turned, trace: `${j.metres.toFixed(0)}m/${deg}/${j.verdict.slice(0, 2)}${body ? '+' : ''}` }
}

function playSeconds(start: BreachAct, profile: BreachProfile, name: string): Second[] {
  const dumped = new Map<string, number>()
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  const out: Second[] = []
  const ring: BreachAct[] = []
  for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
    if (measureStrikes) {
      if (tick % STRIKE_SAMPLE_TICKS === 0) {
        ring.push(state)
        if (ring.length > (STRIKE_LOOKBACK * TICK_HZ) / STRIKE_SAMPLE_TICKS) ring.shift()
      }
      const b = state.breach
      for (const h of b.hits) {
        if (h.tick !== b.tick || h.by === undefined || state.breach.opening !== null) continue
        const key = h.by === 'headline' ? 'headline' : `actor:${h.by}`
        const kind = h.by === 'headline' ? 'headline' : (b.actors[h.by]?.kind ?? '?')
        const looks = ring.filter((r) => r.breach.tick < b.tick).map((r) => strikerIn(r, key))
        const every = STRIKE_SAMPLE_TICKS / TICK_HZ
        const secs = (f: (l: (typeof looks)[number]) => boolean) => looks.filter(f).length * every
        // Round five, step 3 (R126 f): the last five seconds before a death, as the stranger's "about 1.3 s after the tell".
        const last5 = looks.slice(-Math.round((5 * TICK_HZ) / STRIKE_SAMPLE_TICKS))
        strikes.push({ t: b.tick / TICK_HZ, by: key, kind, on: h.takenBy === 'player' ? 'you' : `member ${h.takenBy}`, body: secs((l) => l.body), seen: secs((l) => l.body || l.eyes), cone: secs((l) => l.cone), turned: secs((l) => l.turned), body5: last5.filter((l) => l.body).length * every, eyes5: last5.filter((l) => l.body || l.eyes).length * every, park: name, profile })
        const last = strikes[strikes.length - 1]!
        // Round four, step 2 (R125, the leap read): of the striker's crouch, the share in the frame clear of the
        // hands (`seen`), under them, and with its eyes listed; of its leap, the 1/8 s draws, and those in the frame.
        if (h.by !== 'headline') {
          const own = ring.filter((r) => r.breach.tick < b.tick)
          const modes = own.map((r) => r.breach.actors[h.by as number]?.mode)
          const crouch = own.filter((_, i) => modes[i] === 'crouch')
          const leap = own.filter((_, i) => modes[i] === 'leap')
          const verdicts = crouch.map((r) => {
            const view = breachView(r, [])
            const e = view.entities.find((x) => x.key === key)
            return e ? judge(eyeOf(view), e, poolsOf(view), new Set()).verdict : 'out'
          })
          const eyed = crouch.filter((r) => breachView(r, []).glints.some((g) => g.key === key)).length
          const leapIn = leap.filter((r) => {
            const view = breachView(r, [])
            const e = view.entities.find((x) => x.key === key)
            return e !== undefined && framed(eyeOf(view), e) !== null
          }).length
          const every = STRIKE_SAMPLE_TICKS / TICK_HZ
          last.crouch = { seconds: crouch.length * every, seen: verdicts.filter((v) => v === 'seen').length * every, hands: verdicts.filter((v) => v === 'hands').length * every, eyes: eyed * every }
          last.leap = { draws: Math.round(leap.length * every * 8), inFrame: Math.round(leapIn * every * 8) }
          console.log(`    crouch ${last.crouch.seconds.toFixed(1)} s: clear in the frame ${last.crouch.seen.toFixed(1)} s, under the hands ${last.crouch.hands.toFixed(1)} s, eyes on you ${last.crouch.eyes.toFixed(1)} s; leap ${last.leap.draws} draws at 8 fps, ${last.leap.inFrame} in the frame`)
          if (strikeStates) {
            writeFileSync(`${strikeStates}/strike-${name}-${profile}-${b.tick}.json`, JSON.stringify(ring[Math.max(0, ring.length - Math.round((2.5 * TICK_HZ) / STRIKE_SAMPLE_TICKS))]))
            // R125's leap as gameplay is making it come: the same moment, half a second before its last crouch, with
            // the player turned to face the striker, to photograph the crouch and the leap in the frame.
            let first = own.length
            while (first > 0 && (modes[first - 1] === 'crouch' || modes[first - 1] === 'leap')) first--
            const before = own[Math.max(0, first - Math.round((0.5 * TICK_HZ) / STRIKE_SAMPLE_TICKS))]
            const a = before?.breach.actors[h.by as number]
            if (before && a && first < own.length) {
              const p = before.breach.player.at
              const yaw = Math.atan2(-(a.at.x - p.x), -(a.at.z - p.z))
              writeFileSync(`${strikeStates}/faced-${name}-${profile}-${b.tick}.json`, JSON.stringify({ ...before, breach: { ...before.breach, player: { ...before.breach.player, yaw, pitch: 0 } } }))
            }
          }
        }
        // Where it stood 8, 6, 4, 3, 2, 1 and 0.5 s before.
        const at = (sec: number) => looks[looks.length - Math.round((sec * TICK_HZ) / STRIKE_SAMPLE_TICKS)]?.trace ?? '-'
        console.log(`  strike ${name} ${profile} ${last.t.toFixed(1)} s ${last.kind} (${key}) on ${last.on}: body ${last.body.toFixed(1)} s, body or eyes ${last.seen.toFixed(1)} s, in the cone ${last.cone.toFixed(1)} s, had you turned to it ${last.turned.toFixed(1)} s, of the ${STRIKE_LOOKBACK} s before; -8 ${at(8)} -6 ${at(6)} -4 ${at(4)} -3 ${at(3)} -2 ${at(2)} -1 ${at(1)} -0.5 ${at(0.5)}`)
      }
    }
    if (tick % TICK_HZ === 0 && state.breach.opening === null) {
      if (statesDir && every > 0 && (tick / TICK_HZ) % every === 0) writeFileSync(`${statesDir}/${name}-${profile}-${String(tick / TICK_HZ).padStart(4, '0')}.json`, JSON.stringify(state))
      const view = breachView(state, [])
      const eye = eyeOf(view)
      const lit = poolsOf(view)
      const animals = view.entities.filter(isAnimal).filter((e) => e.clip !== 'death')
      const held = new Set(state.level.animals.filter((p) => p.state === 'held').map((p) => p.pen))
      const residents = new Set(state.breach.actors.filter((a) => a.pen !== null && held.has(a.pen)).map((a) => `actor:${a.id}`))
      const judged = animals.map((e) => judge(eye, e, lit, residents)).sort((a, b) => a.metres - b.metres)
      const seen = judged.some((j) => j.verdict === 'seen')
      // The limit that held back the nearest animal (the one most worth seeing).
      const best = judged.reduce<(typeof judged)[number] | null>((b, j) => (b === null || ORDER.indexOf(j.verdict) > ORDER.indexOf(b.verdict) ? j : b), null)
      const kind = seen ? 'seen' : best?.verdict === 'far' && judged.some((j) => j.range === 'lit') ? 'farlit' : (best?.verdict ?? 'none')
      if (dump > 0 && (dumped.get(kind) ?? 0) < dump && tick % (TICK_HZ * 20) === 0) {
        dumped.set(kind, (dumped.get(kind) ?? 0) + 1)
        writeFileSync(`.audit/look-states/seen-${name}-${profile}-${tick / TICK_HZ}-${kind}.json`, JSON.stringify(state))
      }
      out.push({ t: tick / TICK_HZ, seen, eyes: eyesShow(eye, view), nearest: best?.verdict ?? null, nearestMetres: judged[0]?.metres ?? null, animals: animals.length, farLit: judged.some((j) => j.range === 'lit'), farFrame: judged.some((j) => j.range !== null), residentSeen: judged.some((j) => j.resident && j.verdict === 'seen'), eyesFar: eyesShow(eye, view, Infinity), band: judged.some((j) => (j.band ?? 0) >= SEEN_PIXELS) })
    }
    if (measureShots && state.breach.opening === null) followShots(state, name, profile)
    if (measureMembers && state.breach.opening === null) followMembers(state, name, profile)
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
    if (measureShots && next.state.act === 'breach') for (const e of next.events) if (e.kind === 'shot') aimed.push(shotOf(state, next.state, e.hit, name, profile))
    state = next.state
  }
  if (measureShots) for (const s of aimed.splice(0)) closeShot(s)
  if (measureMembers) for (const m of watching.splice(0)) closeMember(m)
  return out
}

// ---------------------------------------------------------------- --shots (round five, step 1: a hit shows)
// For every shot the player fires: whether it hit, and over the SHOT_AFTER seconds after it, sampled every
// 0.1 s, how the animal it hit stood on the print (its body `seen` as above) and what the rules did to it:
// a change of mode (a flinch the rules make: a crouch broken), its death, and whether its body stays on the
// print once down. `reacts` counts a hit as reacting when the drawing shows something on the animal while its
// body is on the print: its death (the fall), a mode change, or (from round five, HIT_READ) the drawn flinch.
const measureShots = args.includes('--shots')
const SHOT_AFTER = 2
interface Shot { t: number; tick: number; park: string; profile: string; hit: number | null; kind: string; metres: number; roundsLeft: number; samples: { s: number; mode: string; verdict: Verdict; clip: string | null; at: { x: number; z: number } }[]; open: boolean }
const shots: Shot[] = []
const aimed: Shot[] = []
const shotStates = flag('--shot-states')
if (shotStates) mkdirSync(shotStates, { recursive: true })

/** `before`: the tick the shot is fired on, saved (with --shot-states) turned to where the shot went and ready to fire, for tools/actors/shot-frames.ts. */
function shotOf(before: BreachAct, state: BreachAct, hit: number | null, park: string, profile: string): Shot {
  const b = state.breach
  const a = hit === null ? undefined : b.actors[hit]
  const p = b.player.at
  const s: Shot = { t: b.tick / TICK_HZ, tick: b.tick, park, profile, hit, kind: a?.kind ?? '-', metres: a ? Math.hypot(a.at.x - p.x, a.at.z - p.z) : 0, roundsLeft: a?.rounds ?? 0, samples: [], open: true }
  if (shotStates && hit !== null) {
    const player = { ...before.breach.player, yaw: b.player.yaw, pitch: b.player.pitch, cooldown: 0 }
    writeFileSync(`${shotStates}/shot-${park}-${profile}-${b.tick}-a${hit}-${a?.rounds ?? 0}.json`, JSON.stringify({ ...before, breach: { ...before.breach, player } }))
  }
  return s
}

function followShots(state: BreachAct, _park: string, _profile: string): void {
  const b = state.breach
  for (const s of aimed) {
    const ago = (b.tick - s.tick) / TICK_HZ
    if (ago > SHOT_AFTER) { s.open = false; continue }
    if (s.hit === null || (b.tick - s.tick) % STRIKE_SAMPLE_TICKS !== 0) continue
    const a = b.actors[s.hit]
    const view = breachView(state, [])
    const e = view.entities.find((x) => x.key === `actor:${s.hit}`)
    const verdict = e ? judge(eyeOf(view), e, poolsOf(view), new Set()).verdict : 'out'
    s.samples.push({ s: ago, mode: a?.mode ?? '-', verdict, clip: e?.clip ?? null, at: a?.at ?? { x: 0, z: 0 } })
  }
  for (const s of aimed.filter((x) => !x.open)) closeShot(s)
  aimed.splice(0, aimed.length, ...aimed.filter((x) => x.open))
}

function closeShot(s: Shot): void {
  shots.push(s)
  if (s.hit === null) return void console.log(`  shot ${s.park} ${s.profile} ${s.t.toFixed(1)} s: miss`)
  const first = s.samples[0]
  const died = s.samples.find((x) => x.mode === 'dead')
  const changed = s.samples.find((x) => x.mode !== first?.mode && x.mode !== 'dead')
  const seenDown = s.samples.filter((x) => x.mode === 'dead' && x.verdict === 'seen').length * 0.1
  const seenAt = s.samples.filter((x) => x.verdict === 'seen').length * 0.1
  console.log(`  shot ${s.park} ${s.profile} ${s.t.toFixed(1)} s: hit ${s.kind} at ${s.metres.toFixed(1)} m (${s.roundsLeft} rounds left), first ${first?.mode}/${first?.verdict}; body on the print ${seenAt.toFixed(1)} s of ${SHOT_AFTER}; ${died ? `down at +${died.s.toFixed(1)} s, down and on the print ${seenDown.toFixed(1)} s` : 'lives'}${changed ? `; mode ${first?.mode} -> ${changed.mode} at +${changed.s.toFixed(1)} s` : ''}; verdicts ${s.samples.map((x) => x.verdict.slice(0, 2)).join('')}`)
}

// ---------------------------------------------------------------- --members (round five, step 2: the man who takes the hit is in view)
// For every hit a member takes for you: over the scene (the 2 s of WITNESS's hold, the eye drawn through
// src/game/fp/witness.ts as the screen draws it) the seconds his body is on the print; and over the
// MEMBER_AFTER seconds after the scene (R123's busy seconds) the seconds the animal that struck him, and he,
// are on the print for a player who does not turn: the eye given back to where they looked when the scene began
// (before round five), and with the aim turned to him then (round five's createWitness).
const measureMembers = args.includes('--members')
const MEMBER_AFTER = 4
/** The height on him a player turning to him would put in the frame's middle (round eight's WITNESS.aimHeight, deleted by the owner's 2026-12-19 ruling). */
const HIS_MIDDLE = 0.35
interface Watch { park: string; profile: string; t: number; tick: number; member: string; by: string | null; died: boolean; from: number | null; to: number | null; pitchFrom: number; pitchTo: number; during: number; samples: number; after: { him: number; it: number; himTurned: number; itTurned: number; n: number } }
const watching: Watch[] = []
const watched: Watch[] = []

function followMembers(state: BreachAct, park: string, profile: string): void {
  const b = state.breach
  for (const h of b.hits) {
    if (h.tick !== b.tick || h.takenBy === 'player') continue
    const by = h.by === undefined ? null : h.by === 'headline' ? 'headline' : `actor:${h.by}`
    watching.push({ park, profile, t: b.tick / TICK_HZ, tick: b.tick, member: `member:${h.takenBy}`, by, died: h.died, from: null, to: null, pitchFrom: 0, pitchTo: 0, during: 0, samples: 0, after: { him: 0, it: 0, himTurned: 0, itTurned: 0, n: 0 } })
  }
  for (const w of watching) {
    const ticks = b.tick - w.tick
    if (ticks % STRIKE_SAMPLE_TICKS !== 0) continue
    const s = ticks / TICK_HZ
    const view = breachView(state, [])
    const seen = (v: FirstPersonView, key: string | null) => {
      const e = key === null ? undefined : v.entities.find((x) => x.key === key)
      return e !== undefined && judge(eyeOf(v), e, poolsOf(v), new Set()).verdict === 'seen'
    }
    const him = view.entities.find((x) => x.key === w.member)
    if (w.from === null && him) {
      const p = view.camera.at
      w.from = view.camera.yaw
      w.to = Math.atan2(-(him.at.x - p.x), -(him.at.z - p.z))
      w.pitchFrom = view.camera.pitch
      const face = him.at.y + assetSpec(him.asset).size[1] * him.scale * HIS_MIDDLE
      w.pitchTo = Math.atan2(face - p.y, Math.max(0.3, Math.hypot(him.at.x - p.x, him.at.z - p.z)))
    }
    if (s <= 2) {
      w.samples++
      // The owner, 2026-12-19: nothing turns the eye to him; the view is where the player looks.
      if (seen(w.from === null ? view : { ...view, camera: { ...view.camera, yaw: w.from, pitch: w.pitchFrom } }, w.member)) w.during++
    } else if (s > 2 + 0.45 && s <= 2 + 0.45 + MEMBER_AFTER) {
      // A player who does not turn: the eye given back where they looked when the scene began (main), or facing him
      // (the aim followed the eye). The scripted players steer to absolute headings, so their own turns are left out.
      const held = (yaw: number | null, pitch: number) => (yaw === null ? view : { ...view, camera: { ...view.camera, yaw, pitch } })
      const given = held(w.from, w.pitchFrom)
      const turned = held(w.to, w.pitchTo)
      w.after.n++
      if (seen(given, w.member)) w.after.him++
      if (seen(given, w.by)) w.after.it++
      if (seen(turned, w.member)) w.after.himTurned++
      if (seen(turned, w.by)) w.after.itTurned++
    }
  }
  for (const w of watching.filter((x) => b.tick - x.tick > (2.45 + MEMBER_AFTER) * TICK_HZ)) closeMember(w)
  watching.splice(0, watching.length, ...watching.filter((x) => b.tick - x.tick <= (2.45 + MEMBER_AFTER) * TICK_HZ))
}

function closeMember(w: Watch): void {
  watched.push(w)
  const k = STRIKE_SAMPLE_TICKS / TICK_HZ
  const off = w.from === null || w.to === null ? '-' : `${Math.round((Math.atan2(Math.sin(w.to - w.from), Math.cos(w.to - w.from)) * 180) / Math.PI)} deg`
  console.log(`  member ${w.park} ${w.profile} ${w.t.toFixed(1)} s ${w.member} by ${w.by} ${w.died ? 'died' : 'lived'}, ${off} off your look: on the print ${(w.during * k).toFixed(1)} of ${(w.samples * k).toFixed(1)} s of the scene; after it (not turning), ${(w.after.n * k).toFixed(1)} s, given back: him ${(w.after.him * k).toFixed(1)} s, what struck ${(w.after.it * k).toFixed(1)} s; aim turned to him: him ${(w.after.himTurned * k).toFixed(1)} s, what struck ${(w.after.itTurned * k).toFixed(1)} s`)
}

function memberTable(): void {
  const k = STRIKE_SAMPLE_TICKS / TICK_HZ
  const all = watched
  const died = all.filter((w) => w.died)
  const share = (n: number) => `${all.length ? Math.round((100 * n) / all.length) : 0}%`
  const during = all.filter((w) => w.during * k >= 1).length
  const any = all.filter((w) => w.during > 0).length
  const sum = (f: (w: Watch) => number) => (all.reduce((a, w) => a + f(w), 0) * k).toFixed(1)
  console.log(`member hits ${all.length} (died ${died.length}): his body on the print during the scene at all ${any} (${share(any)}), 1 s or more ${during} (${share(during)}); after the scene, not turning, of ${sum((w) => w.after.n)} s, the eye given back: him ${sum((w) => w.after.him)} s, what struck ${sum((w) => w.after.it)} s (seen at all after ${all.filter((w) => w.after.it > 0).length}); with the aim turned to him: him ${sum((w) => w.after.himTurned)} s, what struck ${sum((w) => w.after.itTurned)} s (seen at all after ${all.filter((w) => w.after.itTurned > 0).length})`)
}

function shotTable(): void {
  const hits = shots.filter((s) => s.hit !== null)
  const onPrint = (s: Shot) => s.samples.slice(0, 3).some((x) => x.verdict === 'seen')
  const kills = hits.filter((s) => s.roundsLeft === 0)
  const changed = (s: Shot) => s.samples.some((x) => x.mode !== s.samples[0]?.mode && x.mode !== 'dead')
  const fallSeen = kills.filter((s) => s.samples.some((x) => x.mode === 'dead' && x.verdict === 'seen'))
  const staysSeen = kills.filter((s) => s.samples.filter((x) => x.mode === 'dead' && x.verdict === 'seen').length >= 10)
  // Before HIT_READ the drawing shows a hit only by its death or a mode change; with it, every hit flinches.
  const reacts = (flinch: boolean) => hits.filter((s) => onPrint(s) && (flinch || changed(s) || s.samples.some((x) => x.mode === 'dead' && x.verdict === 'seen'))).length
  const byPark = (p: string) => shots.filter((s) => s.park === p)
  for (const p of [...new Set(shots.map((s) => s.park))]) {
    const ps = byPark(p)
    const ph = ps.filter((s) => s.hit !== null)
    console.log(`shots ${p}: ${ps.length} fired, ${ph.length} hit, ${ph.filter((s) => s.roundsLeft === 0).length} kills`)
  }
  console.log(`shots ${shots.length}, hits ${hits.length}, hits with the body on the print as it lands ${hits.filter(onPrint).length}, hits with a reaction on the print (death or mode change) ${reacts(false)}, (with a drawn flinch on every hit) ${reacts(true)}, kills ${kills.length}, kills whose fall is on the print ${fallSeen.length}, kills that stay on the print 1 s or more of the 2 ${staysSeen.length}; hit metres median ${hits.length ? hits.map((s) => s.metres).sort((a, b) => a - b)[Math.floor(hits.length / 2)]!.toFixed(1) : '-'}`)
}

function summary(seconds: readonly Second[]) {
  let longest = 0, run = 0
  for (const s of seconds) {
    run = s.seen || s.eyes ? 0 : run + 1
    longest = Math.max(longest, run)
  }
  const blind = seconds.filter((s) => !s.seen)
  const limits = Object.fromEntries(ORDER.slice(0, -1).map((v) => [v, blind.filter((s) => s.nearest === v).length]))
  const near = seconds.map((s) => s.nearestMetres).filter((m): m is number => m !== null).sort((a, b) => a - b)
  return {
    seconds: seconds.length,
    seen: seconds.filter((s) => s.seen).length,
    eyes: seconds.filter((s) => s.eyes).length,
    either: seconds.filter((s) => s.seen || s.eyes).length,
    longestNeither: longest,
    limits,
    nearestMedianMetres: near.length ? Math.round(near[Math.floor(near.length / 2)]!) : null,
    within34: near.filter((m) => m <= NIGHT_PRINT.far).length,
    // Seconds nothing was seen but an animal past the far plane stood in the frame, big enough: in a lit pool, at all.
    farLit: blind.filter((s) => s.farLit).length,
    farFrame: blind.filter((s) => s.farFrame).length,
    residentSeen: seconds.filter((s) => s.residentSeen).length,
    // Seconds an animal looks at you from past the far plane with its head in the frame.
    eyesFar: seconds.filter((s) => s.eyesFar && !s.eyes).length,
    // Seconds nothing was seen but an animal past the far plane stands a handful of pixels above the horizon, against the fog.
    band: blind.filter((s) => s.band).length,
  }
}

const report: Record<string, unknown> = {}
for (const name of parks) {
  const { act } = cutAt(buildReferencePark(name))
  for (const profile of players) {
    const seconds = playSeconds(act, profile, name)
    const all = summary(seconds)
    const first = summary(seconds.filter((s) => s.t - seconds[0]!.t < FIRST_MINUTES * 60))
    report[`${name}/${profile}`] = { all, first }
    const line = (s: ReturnType<typeof summary>) =>
      `${s.seconds} s: seen ${s.seen}, eyes ${s.eyes}, either ${s.either}, longest neither ${s.longestNeither} s; nearest animal median ${s.nearestMedianMetres} m, within ${NIGHT_PRINT.far} m in ${s.within34} s; unseen because ${Object.entries(s.limits).map(([k, v]) => `${k} ${v}`).join(', ')}; past the far plane in frame ${s.farFrame} s, in a lit pool ${s.farLit} s; a pen's resident seen ${s.residentSeen} s; eyes on you from past the far plane ${s.eyesFar} s; past the far plane above the horizon ${s.band} s`
    console.log(`${name} ${profile}\n  night  ${line(all)}\n  10 min ${line(first)}`)
  }
}
if (measureStrikes) {
  const median = (xs: number[]) => (xs.length ? xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]! : 0)
  const pct = (n: number) => `${strikes.length ? Math.round((100 * n) / strikes.length) : 0}%`
  const stat = (name: string, f: (x: Strike) => number) => {
    const none = strikes.filter((x) => f(x) === 0).length
    const under2 = strikes.filter((x) => f(x) < 2).length
    return `${name}: none ${none} (${pct(none)}), under 2 s ${under2} (${pct(under2)}), median ${median(strikes.map(f)).toFixed(1)} s`
  }
  const packs = strikes.filter((x) => x.crouch && x.crouch.seconds > 0)
  const total = (f: (x: (typeof packs)[number]) => number) => packs.reduce((a, x) => a + f(x), 0)
  console.log(`pack strikes with a crouch ${packs.length}: crouch ${total((x) => x.crouch!.seconds).toFixed(1)} s in all, clear in the frame ${total((x) => x.crouch!.seen).toFixed(1)} s, under the hands ${total((x) => x.crouch!.hands).toFixed(1)} s, eyes ${total((x) => x.crouch!.eyes).toFixed(1)} s; crouch clear in the frame at all ${packs.filter((x) => x.crouch!.seen > 0).length}; leap draws median ${median(packs.map((x) => x.leap!.draws))}, leaps with a draw in the frame ${packs.filter((x) => x.leap!.inFrame > 0).length}`)
  console.log(`strikes ${strikes.length} (seconds of the ${STRIKE_LOOKBACK} before each) | ${stat('body', (x) => x.body)} | ${stat('body or eyes', (x) => x.seen)} | ${stat('in the cone', (x) => x.cone)} | ${stat('had you turned', (x) => x.turned)}`)
  const deaths = strikes.filter((x) => x.on === 'you')
  for (const d of deaths) console.log(`  death ${d.park} ${d.profile} ${d.t.toFixed(1)} s by ${d.kind} (${d.by}): its body on the print ${d.body5.toFixed(1)} s of the 5 before, body or eyes ${d.eyes5.toFixed(1)} s`)
  const tally = (f: (x: Strike) => number) => `none ${deaths.filter((x) => f(x) === 0).length}, under 2 s ${deaths.filter((x) => f(x) < 2).length}, 2 s or more ${deaths.filter((x) => f(x) >= 2).length}, median ${median(deaths.map(f)).toFixed(1)} s`
  console.log(`your deaths ${deaths.length}: the killer's body in the 5 s before: ${tally((x) => x.body5)} | body or eyes: ${tally((x) => x.eyes5)}`)
  report.strikes = strikes
}
if (measureShots) shotTable()
if (measureMembers) memberTable()
const json = flag('--json')
if (json) writeFileSync(json, JSON.stringify(report, null, 1))
