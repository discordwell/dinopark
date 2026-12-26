/**
 * Whether a bite can land with its own warning unheard (playtest far-7, 2026-12-26, who plays by ear: twice in one night "no snap in the second before").
 *
 *   node tools/play/warned.ts <way> <seed> [days=16] [minutes=60]
 *
 * Plays a scripted night (ways.ts) and says of every bite of a pack's animal what of it was to be heard before: its growl (the rules' `tell`), and
 * the snap its crouch ends with (src/game/sound/tells.ts, asked as the page's sound asks it): a line of JSON each, and the night's count.
 */
import type { ActorId } from '../../src/contract/ids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { createTells } from '../../src/game/sound/tells.ts'
import { playNight } from './ways.ts'

const [, , way = 'run', seed = '1', days = '16', minutes = '60'] = process.argv
const tells = createTells<ActorId>(), growled = new Map<ActorId, number>(), snaps = new Map<ActorId, number>()
let shotAt = -Infinity, ticks = 0
const n = { bites: 0, noSnap: 0, snapEarly: 0, noGrowl: 0, wasNoSnap: 0, wasEarly: 0 }
/** The rule until 2026-12-26: eight tenths of a second from the crouch's beginning, one to a pack. */
let was = new Set<ActorId>()
const packs = new Map<number, number>(), wasSnaps = new Map<ActorId, number>()
const round = (x: number): number | null => (Number.isFinite(x) ? Math.round(x * 100) / 100 : null)
playNight(Number(seed), Number(days), way as Parameters<typeof playNight>[2], Number(minutes), undefined, undefined, undefined, undefined, (act, events) => {
  // The clock of the page's sound runs on where a death sets the night's own back.
  const b = act.breach, now = ticks++ / TICK_HZ
  for (const e of events) {
    if (e.kind === 'shot') shotAt = now
    if (e.kind === 'tell' && typeof e.by === 'number') growled.set(e.by, now)
    if ((e.kind !== 'hurt' && e.kind !== 'hit') || typeof e.by !== 'number' || b.actors[e.by]?.pack == null) continue
    const since = now - (snaps.get(e.by) ?? -Infinity), then = now - (wasSnaps.get(e.by) ?? -Infinity), growl = now - (growled.get(e.by) ?? -Infinity)
    n.bites++
    if (since > 3) n.noSnap++
    else if (since > 1) n.snapEarly++
    if (then > 3) n.wasNoSnap++
    else if (then > 1) n.wasEarly++
    if (growl > 4) n.noGrowl++
    console.log(JSON.stringify({ bite: e.kind, at: round((b.tick as number) / TICK_HZ), kind: b.actors[e.by]!.kind, snap: round(since), was: round(then), growl: round(growl), shot: round(now - shotAt), stance: b.player.stance, metres: round(distance(b.actors[e.by]!.at, b.player.at)) }))
  }
  const down = b.actors.filter((a) => a.mode === 'crouch')
  for (const a of down) {
    if (was.has(a.id) || now < (packs.get(a.pack ?? -1) ?? -Infinity)) continue
    packs.set(a.pack ?? -1, now + 0.8)
    wasSnaps.set(a.id, now + 0.8)
  }
  was = new Set(down.map((a) => a.id))
  for (const t of tells.heard(down.map((a) => ({ key: a.id, left: a.timer })), now)) snaps.set(t.key, now + t.seconds)
})
console.log(JSON.stringify({ way, seed, ...n }))
