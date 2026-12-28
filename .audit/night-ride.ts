// Rides everything he built in a visit by night, by the rules and E alone: SAVE=... AREAS=landing KIND=calm node .audit/run.mjs .audit/night-ride.ts
import { advanceGame } from '../src/core/game.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { K_OUT } from './night-ride-k.ts'
import { layVisit, visitFrom } from '../src/core/visit/lay.ts'
import { leverFront, rideStep, type Ride } from '../src/core/scripted/rideBot.ts'
import { besideCar, gunwaleOf } from '../src/core/breach/seat.ts'
import { onPlan } from '../src/core/breach/coasters.ts'
import { usableOf } from '../src/core/breach/usable.ts'
import { sayOf } from '../src/game/app/visitPage.ts'
import { isleOf } from './isles.ts'

const { isle } = isleOf('d7').run, kind = (process.env.KIND ?? 'calm') as 'calm', areas = (process.env.AREAS ?? isle.areas.map((a: any) => a.id).join()).split(',')
const yawTo = (a: any, b: any): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
for (const area of areas) {
  const night: any = layVisit(isle as never, area as never, kind), { level } = night, lines = level.own?.lines ?? [], tracks = level.own?.coasters ?? []
  console.log(`\n${area}: ${lines.length} cables, ${tracks.length} coasters`)
  const all: string[] = []
  const next = (g: any, input: any): any => { const o = advanceGame(g, { act: 'breach', input: { ...IDLE_INPUT, ...input } } as never) as any; if (!o.ok) throw new Error(JSON.stringify(o.refusal)); for (const e of o.events) all.push(e.kind === 'cable' || e.kind === 'coaster' ? `${e.kind}:${e.what}` : e.kind); return o.state }
  lines.forEach((c: any, i: number) => {
    if (c.lift) return console.log(`  cable ${i}: the high land's lift, not taken`)
    const s = c.stations[0], front = leverFront(s)
    let g = visitFrom(night, { x: front.x, z: front.z, yaw: yawTo(front, s.lever.at), feet: s.deck + 0.2 }), ride: Ride | null = { line: i, from: 0 }, k = 0
    const words = new Set<string>()
    all.length = 0
    for (; k < 420 * 30 && ride !== null; k++) { const say = sayOf(g); if (say) words.add(say); const step = rideStep(level, g.breach, ride, false); ride = step.ride; g = next(g, step.input) }
    console.log(`  cable ${i}: ${c.stations.length} stations, ${c.long.toFixed(0)} m; ${ride === null ? 'over' : 'NOT OVER'} after ${(k / 30).toFixed(0)} s, now at`, JSON.stringify(g.breach.player.at), '| read:', [...words].join(' / '), '| heard:', [...new Set(all)].join(' '))
  })
  tracks.forEach((c: any, i: number) => {
    const s = c.station, at = onPlan(s, K_OUT.along, K_OUT.out), words = new Set<string>()
    all.length = 0
    let g = visitFrom(night, { ...at, yaw: yawTo(at, s.brake.at), feet: s.deck + 0.2 }), k = 0
    const n = (): any => g.breach.coasters[i], says = (): void => { const w = sayOf(g); if (w) words.add(w) }
    says()
    for (; k < 12 * 30 && n().phase === 'stands'; k++) g = next(g, { use: true })
    const rang = n().phase, b = besideCar(c), p = { ...g.breach.player, at: { x: b.x, z: b.z }, feet: s.deck, yaw: yawTo(b, gunwaleOf(c)), pitch: -0.1 }
    g = { ...g, breach: { ...g.breach, player: p } }
    for (let q = 0; q < 5; q++) g = next(g, {})
    says()
    g = next(g, { use: true }); g = next(g, {})
    let sat = false, t = 0
    for (; t < 300 * 30; t++) { g = next(g, {}); if (g.breach.player.up?.on === 'seat') sat = true; if (n().phase === 'runs') break }
    const ran = n().phase
    for (; t < 400 * 30 && n().phase === 'runs'; t++) g = next(g, {})
    for (let q = 0; q < 90; q++) g = next(g, {})
    says()
    const u = usableOf(level, g.breach)?.kind
    g = next(g, { use: true }); for (let q = 0; q < 60; q++) g = next(g, {})
    console.log(`  coaster ${i}: lever ${rang}, sat ${sat}, ${ran}, home after ${(t / 30).toFixed(0)} s, then E is ${u}, up again ${g.breach.player.up === undefined}, hurt ${g.breach.hurt !== undefined} | read:`, [...words].join(' / '), '| heard:', [...new Set(all)].join(' '))
  })
}
