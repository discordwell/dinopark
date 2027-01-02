// Usage: node tools/night-strikes.ts [--who firstTimer|skilled|backTurner] [--parks compact,sprawling,exposed] [--seeds 1-10]
// R139 as the owner now holds it (an animal's cleverness counts only where the player can see it;
// night-local-6: "player.hurt. A ragged blood frame and blood on my gloves, with nothing in view."): for each hit that lands on the player (a hurt, a man's scene, a death), whether its striker stood inside a 90 degree view (45 degrees either side of the look) for every
// tick of the second before. One JSON row a night, on the test door's parks at each night seed, by a scripted player;
// and the men lost, with the seconds between the hurt and the man's scene that spent each.
// `--opening dawdle|run|hesitant`: the beginning of the one night alone (R446), played by the scripted opener slowed to a third of its walk (`dawdle`), as it is (`run`: it sprints for the door), or `hesitant`
// (stranger R at 11 to 13 fps): no sprint; each key held 2.5 s at a time with a second's pause between; the input changed only 12 times a second. When it had him, and whether he got out.
import type { Vec2 } from '../src/core/geom/vec2.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { playNight } from './night-measure.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { doorNight } from './night-lead.ts'
import type { BreachAct } from '../src/contract/game.ts'
import type { Seed } from '../src/contract/ids.ts'
import { withOneNight } from '../src/core/breach/oneNight.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { stepNight } from '../src/core/testing/oneNight.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'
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

export type OpeningStyle = 'dawdle' | 'run' | 'hesitant'
const OPENING_STYLES: readonly string[] = ['dawdle', 'run', 'hesitant']

export function openingCatchesOf(park: ReferenceParkName, style: OpeningStyle) {
  const { park: of, seed } = referencePark(park)
  let act = withOneNight(nightOf(of, seed as Seed).act as BreachAct), held: FirstPersonInput = IDLE_INPUT, t = 0
  const caughtAt: number[] = []
  for (; t < 4 * 60 * TICK_HZ && act.breach.opening !== null; t++) {
    const { deaths } = act.breach.opening
    let input = nextOpeningInput(act)
    if (style === 'dawdle') input = { ...input, moveZ: input.moveZ * 0.35, moveX: input.moveX * 0.35 }
    // hesitant: the input as last decided, twelve a second.
    if (style === 'hesitant') {
      if (Math.floor((t * 12) / TICK_HZ) !== Math.floor(((t - 1) * 12) / TICK_HZ)) {
        const keyDown = t % Math.round(3.5 * TICK_HZ) < 2.5 * TICK_HZ
        input = held = { ...input, sprint: false, moveZ: keyDown ? input.moveZ : 0, moveX: keyDown ? input.moveX : 0, use: keyDown && input.use }
      } else input = { ...held, yawDelta: 0 }
    }
    act = stepNight(act, input).act
    if ((act.breach.opening?.deaths ?? deaths) > deaths) caughtAt.push(Math.round(t / TICK_HZ))
  }
  return { park, style, caughtAt, out: act.breach.opening === null, seconds: Math.round(t / TICK_HZ) }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const opening = flag('--opening', '')
  if (OPENING_STYLES.includes(opening)) for (const park of parks) console.log(JSON.stringify(openingCatchesOf(park, opening as OpeningStyle)))
  else for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(strikesOf(park, seed, who)))
}
