/**
 * What the keepers' trolley (R384) makes of the tunnels, over whole scripted nights: how long each tunnel takes on foot and by trolley, who is at the far hatch, and who is bitten there.
 *
 *   node tools/play/trolleys.ts <way> <seed> <walk|ride> [days=16] [minutes=120]     one night: a line for each tunnel gone through from end to end, and the night's own
 *   node tools/play/trolleys.ts --sum FILE...                                        the table of the lines in those files
 */
import { readFileSync } from 'node:fs'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { zoneBelow } from '../../src/core/breach/roomPlace.ts'
import { railed, trolleyOf } from '../../src/core/breach/trolley.ts'
import { inTunnel, tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import { playNight } from './ways.ts'

interface Went { seed: string; how: string; long: number; rails: boolean; seconds: number; rode: number; out: boolean; happens: string | null; bangs: number; met: number; waits: boolean; bitten: boolean; left: number | null }
const args = process.argv.slice(2)
if (args[0] === '--sum') {
  const rows = args.slice(1).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"seed"')).map((l) => JSON.parse(l) as Went))
  const mean = (x: readonly number[]): string => (x.length === 0 ? '-' : (x.reduce((a, b) => a + b, 0) / x.length).toFixed(1)), share = (x: readonly boolean[]): string => (x.length === 0 ? '-' : `${Math.round((100 * x.filter(Boolean).length) / x.length)}% of ${x.length}`)
  for (const how of ['walk', 'ride']) {
    const all = rows.filter((r) => r.how === how), long = all.filter((r) => r.rails), up = long.filter((r) => r.out), nights = new Set(all.map((r) => r.seed)).size
    console.log(`${how}: ${nights} nights, ${all.length} tunnels gone through, ${long.length} with rails (${(long.length / Math.max(1, nights)).toFixed(1)} a night)`)
    console.log(`  those with rails: ${mean(long.map((r) => r.long))} m, ${mean(long.map((r) => r.seconds))} s each (longest ${Math.max(0, ...long.map((r) => r.seconds))}); all tunnels of a night ${mean([...new Set(all.map((r) => r.seed))].map((s) => all.filter((r) => r.seed === s).reduce((a, r) => a + r.seconds, 0)))} s; over 60 s: ${long.filter((r) => r.seconds > 60).length}`)
    // Where he had left it at the other end he walks.
    const on = long.filter((r) => r.rode > 0), over = on.filter((r) => r.out)
    if (how === 'ride') console.log(`  of those ridden ${on.length}: ${mean(on.map((r) => r.long))} m, ${mean(on.map((r) => r.seconds))} s each (longest ${Math.max(0, ...on.map((r) => r.seconds))}); up by its hatch: somebody within 16 m ${share(over.map((r) => r.met > 0))}, waiting at it ${share(over.map((r) => r.waits))}, bitten within 25 s ${share(over.map((r) => r.bitten))}`)
    console.log(`  up by its hatch: somebody within 16 m of it ${share(up.map((r) => r.met > 0))}, waiting at it ${share(up.map((r) => r.waits))}, bitten within 25 s ${share(up.map((r) => r.bitten))}`)
    if (how === 'ride') console.log(`  happened: ${[...new Set(long.map((r) => String(r.happens)))].map((w) => `${w} ${long.filter((r) => String(r.happens) === w).length}`).join(', ')}; run against the stop ${long.filter((r) => r.bangs > 0).length}`)
  }
  process.exit(0)
}
const [way = 'sneak', seed = '1', how = 'walk', days = '16', minutes = '120'] = args
let on: { hatch: number; long: number; from: number; since: number; rode: number; bangs: number; pen: number; rails: boolean } | null = null, up: Went | null = null, upAt = 0, clock = 0
const say = (w: Went): void => console.log(JSON.stringify(w))
const row = playNight(Number(seed), Number(days), way as Parameters<typeof playNight>[2], Number(minutes), undefined, undefined, undefined, undefined, (act, events, tick) => {
  const b = act.breach, room = zoneBelow(act.level, b.player), here = room === undefined ? null : inTunnel(room, b.player.at)
  clock = tick / TICK_HZ
  if (up !== null && (events.some((e) => (e.kind === 'hurt' || e.kind === 'guardSaves' || (e.kind === 'hit' && e.hit.takenBy === 'player'))) || clock - upAt > 25)) { up.bitten = clock - upAt <= 25; say(up); up = null }
  if (here !== null && room !== undefined) {
    const h = room.hatches[here.hatch]!, long = tunnelMetres(h), t = trolleyOf(b, h.pen)
    if (on === null || on.hatch !== here.hatch) on = { hatch: here.hatch, long, from: here.metres, since: clock, rode: 0, bangs: 0, pen: h.pen, rails: railed(room, h) }
    if (b.rooms?.ride !== undefined) on.rode += 1 / TICK_HZ
    // Hard enough to be heard in all the tunnel; stepped off a little before it, it only touches.
    on.bangs += events.filter((e) => e.kind === 'trolley' && e.what === 'bangs' && e.hard > 0.3).length
    const gone = (metres: number): boolean => Math.abs(metres - on!.from) > long * 0.75
    if (events.some((e) => e.kind === 'hatchAjar') && gone(here.metres)) {
      const near = b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && distance(a.at, h.at) < 16), waits = b.prowl?.some((m) => m.guards !== undefined && room.hatches[m.guards.hatch] === h && m.guards.eats !== true) === true
      up = { seed, how, long: Math.round(long), rails: on.rails, seconds: Math.round(clock - on.since), rode: Math.round(on.rode), out: true, happens: t?.happens?.since === undefined ? null : t.happens.what, bangs: on.bangs, met: near.length, waits, bitten: false, left: t === undefined ? null : Math.round(t.metres) }
      upAt = clock; on = null
    }
  } else if (on !== null) {
    // Into the hall by its door.
    const h = room?.hatches[on.hatch], t = h === undefined ? undefined : trolleyOf(b, h.pen)
    if (room !== undefined && on.from > on.long * 0.6) say({ seed, how, long: Math.round(on.long), rails: on.rails, seconds: Math.round(clock - on.since), rode: Math.round(on.rode), out: false, happens: t?.happens?.since === undefined ? null : t.happens.what, bangs: on.bangs, met: 0, waits: false, bitten: false, left: t === undefined ? null : Math.round(t.metres) })
    if (b.player.underground === null || room !== undefined) on = null
  }
}, undefined, how === 'ride') as Record<string, unknown>
console.log(JSON.stringify({ night: seed, how, ended: row.ended, minutes: row.minutes, hurts: row.hurts, again: row.again, below: Math.round((row.below as number) / TICK_HZ) }))
