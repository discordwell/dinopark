/** Temporary (home/wake): where a scripted night goes, second by second, and what stands on each leg of it: a row a leg. node tools/play/wayBackTrack.ts <way> <seed> */
import type { BreachAct } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { playNight } from './ways.ts'

const [, , way = 'sneak', seed = '1'] = process.argv
let leg: unknown = null, row: { leg: string; things: [string, number, number][]; track: number[][] } | null = null
const say = (): void => { if (row !== null) console.log(JSON.stringify({ way, seed: Number(seed), ...row })) }
const r = (n: number): number => Math.round(n * 10) / 10
function things({ level, breach: b }: BreachAct): [string, number, number][] {
  const out: [string, number, number][] = [], put = (what: string, p: Vec2): void => { out.push([what, r(p.x), r(p.z)]) }
  for (const f of level.finds ?? []) put('camp', f.at)
  for (const h of (level.rooms ?? []).flatMap((x) => x.hatches)) { put('pen', h.gate.at); put('hatch', h.at) }
  if (level.road?.fork != null) put('fork', level.road.fork)
  for (const g of level.road?.shut ?? []) put('shut', g.at)
  for (const n of b.jeeps ?? []) put('jeep', n.at)
  for (const p of level.road?.posts ?? []) put('post', p.at)
  for (const l of level.land?.lamps ?? []) if (l.on) put(l.own === undefined ? 'lamp' : 'ownlamp', l.at)
  for (const s of level.land?.stands ?? []) if (s.kind === 'mark' || s.kind === 'place' || (s as { lamp?: boolean }).lamp === true) put(s.kind === 'mark' || s.kind === 'place' ? s.kind : 'litstand', s.at)
  for (const t of level.land?.things ?? []) put(t.asset, t.at)
  for (const c of level.land?.crossings ?? []) put(`bridge ${c.kind}`, { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 })
  for (const h of level.houses?.houses ?? []) put(h.name === undefined ? 'house' : 'named house', h.at)
  for (const d of level.houses?.doors ?? []) put('housesdoor', d.at)
  for (const n of level.way?.named ?? []) put(`named ${n.kind}`, n.at)
  for (const s of level.way?.signs ?? []) put('sign', s.at)
  for (const d of level.decks ?? []) put('deck', { x: (d.box.min.x + d.box.max.x) / 2, z: (d.box.min.z + d.box.max.z) / 2 })
  return out
}
playNight(Number(seed), 16, way as Parameters<typeof playNight>[2], 120, undefined, undefined, undefined, undefined, (act) => {
  const b = act.breach
  if (act.journey!.leg !== leg) { say(); leg = act.journey!.leg; row = { leg: act.journey!.leg.kind === 'road' ? 'road' : act.journey!.leg.area, things: things(act), track: [] } }
  if ((b.tick as number) % TICK_HZ !== 0 || b.opening !== null || !b.armed || b.leaving !== undefined || act.journey!.through !== undefined) return
  row!.track.push([Math.round((b.tick as number) / TICK_HZ), r(b.player.at.x), r(b.player.at.z), b.player.jeep !== undefined ? 2 : b.player.underground !== null ? 1 : 0, b.rooms?.last === undefined ? 0 : 1, b.reloads])
})
say()
