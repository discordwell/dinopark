// Usage: node tools/night-strikes.ts [--who firstTimer|skilled|backTurner] [--parks compact,sprawling,exposed] [--seeds 1-10]
// R139 as the owner now holds it ("The problem with smart enemies is that if the player doesn't see it it doesn't
// matter."; night-local-6: "player.hurt. A ragged blood frame and blood on my gloves, with nothing in view."; six opening
// catches "with nothing ever seen"): for each hit that lands on the player (a hurt, a man's scene, a death) and each
// catch in the opening, whether its striker stood inside a 90 degree view (45 degrees either side of the look) for every
// tick of the second before. One JSON row a night, on the test door's parks at each night seed, by a scripted player;
// and the men lost, with the seconds between the hurt and the man's scene that spent each.
// `--opening dawdle|glance`: the opening alone, played by the scripted opener slowed to a third of its walk (`dawdle`), or
// slowed and turning round to face the raptor for a second and a half every four (`glance`): its catches and how many
// had the raptor in view the second before. `run`: the scripted opener as it is (it sprints for the door). `glanceRun`:
// glances as `glance` does until it is first caught, then runs as `run` does (a person caught once hurries). `hesitant`
// (the coordinator, 09:16Z, stranger R at 11 to 13 fps): no sprint; each key held 2.5 s at a time with a second's
// pause between; a look back at the raptor for 1.5 s every 10 to 20 s; the input changed only 12 times a second.
import type { Vec2 } from '../src/core/geom/vec2.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { playNight } from './night-measure.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { doorNight } from './night-lead.ts'
import type { GameState } from '../src/contract/game.ts'
import { advanceGame } from '../src/core/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../src/contract/breach.ts'
import { nextOpeningInput } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import { cutOff } from '../src/core/breach/ending.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const who = flag('--who', 'firstTimer') as BreachProfile
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]

const inView = (eye: Vec2, yaw: number, at: Vec2): boolean => {
  const [dx, dz] = [at.x - eye.x, at.z - eye.z]
  const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz
  return Math.abs(Math.atan2(right, ahead)) <= Math.PI / 4
}

export function strikesOf(park: ReferenceParkName, seed: number, player: BreachProfile) {
  const start = doorNight(park, seed)
  // The last second of (eye, yaw, where each striker stood): actors by id, 'headline', and the opening's raptor.
  const past: { eye: Vec2; yaw: number; at: Map<string, Vec2> }[] = []
  const hits: { kind: string; seen: boolean; t: number }[] = []
  const catches: { seen: boolean; t: number }[] = []
  const menGaps: number[] = []
  // R160: each man's fall, in the night's frame (NIGHT_PRINT.fovDegrees across) at the hit and again when he is down.
  const falls: { at: Vec2; downAt: number; atHit: boolean; atDown: boolean | null }[] = []
  const inFrame = (eye: Vec2, yaw: number, at: Vec2): boolean => {
    const [dx, dz] = [at.x - eye.x, at.z - eye.z]
    return Math.abs(Math.atan2(Math.cos(yaw) * dx - Math.sin(yaw) * dz, -Math.sin(yaw) * dx - Math.cos(yaw) * dz)) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360
  }
  let hurtAt: number | null = null
  const { final, ticks } = playNight(start, player, (t) => {
    if (t.before.act !== 'breach') return
    const b = t.before.breach
    const at = new Map<string, Vec2>()
    for (const a of b.actors) if (a.mode !== 'dead') at.set(`a${a.id}`, a.at)
    at.set('headline', b.headline.at)
    if (b.opening?.raptor) at.set('opening', b.opening.raptor.at)
    past.push({ eye: b.player.at, yaw: b.player.yaw, at })
    if (past.length > TICK_HZ) past.shift()
    const seen = (key: string): boolean => past.length >= TICK_HZ && past.every((p) => p.at.has(key) && inView(p.eye, p.yaw, p.at.get(key)!))
    const sec = b.tick / TICK_HZ
    for (const f of falls) if (f.atDown === null && (b.tick as number) >= f.downAt) f.atDown = inFrame(b.player.at, b.player.yaw, f.at)
    for (const e of t.events) {
      if (e.kind === 'hurt') {
        hits.push({ kind: 'hurt', seen: seen(e.by === 'headline' ? 'headline' : `a${e.by}`), t: sec })
        hurtAt = sec
      }
      if (e.kind === 'hit') {
        hits.push({ kind: e.hit.takenBy === 'player' ? 'death' : 'man', seen: e.hit.by === undefined ? false : seen(e.hit.by === 'headline' ? 'headline' : `a${e.hit.by}`), t: sec })
        if (e.hit.takenBy !== 'player' && hurtAt !== null) menGaps.push(Math.round((sec - hurtAt) * 10) / 10)
        if (e.hit.takenBy !== 'player' && e.hit.fell) falls.push({ at: e.hit.fell.at, downAt: (e.hit.downAt as number | undefined) ?? (b.tick as number), atHit: inFrame(b.player.at, b.player.yaw, e.hit.fell.at), atDown: null })
      }
    }
    if (t.after.act === 'breach' && b.opening !== null && t.after.breach.opening !== null && t.after.breach.opening.deaths > b.opening.deaths) catches.push({ seen: seen('opening'), t: sec })
  })
  const count = (xs: readonly { seen: boolean }[]) => ({ n: xs.length, seen: xs.filter((x) => x.seen).length })
  return {
    park, seed, who: player,
    hurts: count(hits.filter((h) => h.kind === 'hurt')),
    men: count(hits.filter((h) => h.kind === 'man')),
    deaths: count(hits.filter((h) => h.kind === 'death')),
    catches: count(catches),
    menGaps,
    // R160: men's falls in the frame at the hit / when down (of the men lost in the night); the claw's man; the cut's.
    falls: { n: falls.length, atHit: falls.filter((f) => f.atHit).length, atDown: falls.filter((f) => f.atDown === true).length },
    grabSeen: final.act === 'breach' ? final.breach.grabSeen : start.breach.grabSeen,
    cut: final.act === 'ending' ? final.card.fates.filter((f) => f.fate === 'culled' && f.shown === false).length : null,
    cardNamed: final.act === 'ending' ? final.card.fates.filter((f) => (f.fate === 'died' || f.fate === 'culled') && f.shown !== false).length : null,
    ending: final.act === 'ending' ? final.card.ending : 'none',
    // The band's men lost (night-measure's menLost, Addendum 14's column): the card's dead, the opening's and the cut's included.
    cardDead: final.act === 'ending' ? final.card.fates.filter((f) => f.fate === 'died').length : null,
    minutes: Math.round(ticks / TICK_HZ / 6) / 10,
  }
}

export type OpeningStyle = 'dawdle' | 'glance' | 'run' | 'glanceRun' | 'hesitant'
const OPENING_STYLES: readonly string[] = ['dawdle', 'glance', 'run', 'glanceRun', 'hesitant']

export function openingCatchesOf(park: ReferenceParkName, seed: number, style: OpeningStyle) {
  let s: GameState = doorNight(park, seed)
  const past: { eye: Vec2; yaw: number; raptor: Vec2 | null }[] = []
  let n = 0
  let seen = 0
  // hesitant: the input as last decided (12 a second), and when it next looks back (every 10 to 20 s, by the seed).
  let held: FirstPersonInput = IDLE_INPUT
  let lookAt = (10 + (seed % 3) * 5) * TICK_HZ
  let lookUntil = -1
  const tries: number[] = []
  for (let t = 0; t < 4 * 60 * TICK_HZ && s.act === 'breach' && s.breach.opening !== null; t++) {
    const b = s.breach
    const o = b.opening!
    past.push({ eye: b.player.at, yaw: b.player.yaw, raptor: o.raptor?.at ?? null })
    if (past.length > TICK_HZ) past.shift()
    let input = nextOpeningInput(s)
    if (style === 'hesitant') {
      const r = o.raptor
      if (t >= lookAt && r !== null) {
        lookUntil = t + 1.5 * TICK_HZ
        lookAt = t + (10 + ((seed * 7 + t) % 11)) * TICK_HZ
      }
      if (Math.floor((t * 12) / TICK_HZ) !== Math.floor(((t - 1) * 12) / TICK_HZ)) {
        const keyDown = t % Math.round(3.5 * TICK_HZ) < 2.5 * TICK_HZ
        held = { ...input, sprint: false, moveZ: keyDown ? input.moveZ : 0, moveX: keyDown ? input.moveX : 0, use: keyDown && input.use }
        if (t < lookUntil && r !== null) {
          const want = Math.atan2(-(r.at.x - b.player.at.x), -(r.at.z - b.player.at.z))
          held = { ...held, moveZ: 0, moveX: 0, use: false, yawDelta: Math.atan2(Math.sin(want - b.player.yaw), Math.cos(want - b.player.yaw)) }
        }
        input = held
      } else input = { ...held, yawDelta: 0 }
      const next = advanceGame(s, { act: 'breach', input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      if (next.state.act === 'breach' && next.state.breach.opening !== null && next.state.breach.opening.deaths > o.deaths) {
        n++
        tries.push(Math.round(b.tick / TICK_HZ))
        if (past.length >= TICK_HZ && past.every((p) => p.raptor !== null && inView(p.eye, p.yaw, p.raptor))) seen++
      }
      s = next.state
      continue
    }
    const hurried = style === 'run' || (style === 'glanceRun' && n > 0)
    if (!hurried) input = { ...input, moveZ: input.moveZ * 0.35, moveX: input.moveX * 0.35 }
    const r = o.raptor
    if (!hurried && style !== 'dawdle' && r !== null && t % (4 * TICK_HZ) < 1.5 * TICK_HZ) {
      const want = Math.atan2(-(r.at.x - b.player.at.x), -(r.at.z - b.player.at.z))
      input = { ...input, moveZ: 0, moveX: 0, yawDelta: Math.atan2(Math.sin(want - b.player.yaw), Math.cos(want - b.player.yaw)) }
    }
    const next = advanceGame(s, { act: 'breach', input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    if (next.state.act === 'breach' && next.state.breach.opening !== null && next.state.breach.opening.deaths > o.deaths) {
      n++
      if (past.length >= TICK_HZ && past.every((p) => p.raptor !== null && inView(p.eye, p.yaw, p.raptor))) seen++
    }
    s = next.state
  }
  return { park, seed, style, catches: { n, seen }, ...(style === 'hesitant' ? { caughtAt: tries } : {}), out: s.act === 'breach' && (s.breach.opening === null || s.breach.opening.beat === 'outside' || s.breach.opening.beat === 'map'), seconds: Math.round((s.act === 'breach' ? s.breach.tick : 0) / TICK_HZ) }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const opening = flag('--opening', '')
  if (OPENING_STYLES.includes(opening)) {
    for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(openingCatchesOf(park, seed, opening as OpeningStyle)))
  } else for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(strikesOf(park, seed, who)))
}
