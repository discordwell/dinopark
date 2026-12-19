// Usage: node tools/night-strikes.ts [--who firstTimer|skilled] [--parks compact,sprawling,exposed] [--seeds 1-10]
// R139 as the owner now holds it ("The problem with smart enemies is that if the player doesn't see it it doesn't
// matter."; night-local-6: "player.hurt. A ragged blood frame and blood on my gloves, with nothing in view."; six opening
// catches "with nothing ever seen"): for each hit that lands on the player (a hurt, a man's scene, a death) and each
// catch in the opening, whether its striker stood inside a 90 degree view (45 degrees either side of the look) for every
// tick of the second before. One JSON row a night, on the test door's parks at each night seed, by a scripted player;
// and the men lost, with the seconds between the hurt and the man's scene that spent each.
import type { Vec2 } from '../src/core/geom/vec2.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { playNight, type NightPlayer } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const who = flag('--who', 'firstTimer') as NightPlayer
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]

const inView = (eye: Vec2, yaw: number, at: Vec2): boolean => {
  const [dx, dz] = [at.x - eye.x, at.z - eye.z]
  const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz
  return Math.abs(Math.atan2(right, ahead)) <= Math.PI / 4
}

export function strikesOf(park: ReferenceParkName, seed: number, player: NightPlayer) {
  const start = doorNight(park, seed)
  // The last second of (eye, yaw, where each striker stood): actors by id, 'headline', and the opening's raptor.
  const past: { eye: Vec2; yaw: number; at: Map<string, Vec2> }[] = []
  const hits: { kind: string; seen: boolean; t: number }[] = []
  const catches: { seen: boolean; t: number }[] = []
  const menGaps: number[] = []
  let hurtAt: number | null = null
  playNight(start, player, (t) => {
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
    for (const e of t.events) {
      if (e.kind === 'hurt') {
        hits.push({ kind: 'hurt', seen: seen(e.by === 'headline' ? 'headline' : `a${e.by}`), t: sec })
        hurtAt = sec
      }
      if (e.kind === 'hit') {
        hits.push({ kind: e.hit.takenBy === 'player' ? 'death' : 'man', seen: e.hit.by === undefined ? false : seen(e.hit.by === 'headline' ? 'headline' : `a${e.hit.by}`), t: sec })
        if (e.hit.takenBy !== 'player' && hurtAt !== null) menGaps.push(Math.round((sec - hurtAt) * 10) / 10)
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
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(strikesOf(park, seed, who)))
}
