/**
 * 415 (playtest far-9: "I saw the stairs and could not step on them", stuck at a pier and a kerb three times with two dilophosaurs coming): every way up out of a sunk way, walked straight at from eight directions round its foot, by his own
 * feet. A direction counts where he can stand on the low ground there and sees the steps he goes for. He goes straight for them, and up from there. `--near`: sixteen directions, from one to three metres off, at the first steps, the
 * third and the fifth that he sees; that is how one goes for them with something behind him.
 *
 *   node tools/play/ups.ts <seed|kept game>... [--near] [--which] [--control]     --which: each that holds him: from where, where he stands, and what is round him there. ISLES: a folder with islands ways.ts has kept (SEED-16.v8).
 */
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { fitsAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { goesUp } from '../../src/core/land/ground.ts'

const args = process.argv.slice(2), which = args.includes('--which'), near = args.includes('--near'), OFF = near ? [1, 1.6, 2.2, 3] : [2.2], AT = near ? [0.45, 1.1, 1.8] : [0.45], DIRS = near ? 16 : 8
const n = { ways: 0, dirs: 0, up: 0, all: 0, held: new Map<string, number>() }
/** `--control`: a wall across the mouth of every way up, which every walk must meet: that the tool sees what holds him. */
function withPosts({ level }: BreachAct): BreachAct['level'] {
  const walls = (level.land?.ways ?? []).filter(goesUp).map((w) => { const [f, h] = [w.at[1]!, w.at[2]!], l = Math.hypot(h[0] - f[0], h[1] - f[1]), u = { x: (h[0] - f[0]) / l, z: (h[1] - f[1]) / l }, c = { x: f[0] + u.x * 0.2, z: f[1] + u.z * 0.2 }; return { id: `control:${w.id}`, shape: { kind: 'wall' as const, a: { x: c.x - u.z * 4, z: c.z + u.x * 4 }, b: { x: c.x + u.z * 4, z: c.z - u.x * 4 }, thickness: 0.2 }, blocksMove: true, blocksSight: false } })
  return { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...walls] } }
}
function walked(act: BreachAct, w: NonNullable<BreachAct['level']['land']>['ways'][number], where: string): void {
  const level = args.includes('--control') ? withPosts(act) : act.level, g = worldOf(level), [foot, head] = [w.at[1]!, w.at[2]!], long = Math.hypot(head[0] - foot[0], head[1] - foot[1]), u = { x: (head[0] - foot[0]) / long, z: (head[1] - foot[1]) / long }
  if (head[2] - foot[2] < 0.7) return
  const on = (m: number): { x: number; z: number } => ({ x: foot[0] + u.x * m, z: foot[1] + u.z * m }), steep = (head[2] - foot[2]) / long
  let dirs = 0, up = 0
  for (const m of AT) for (const METRES of OFF) for (let k = 0; k < DIRS; k++) {
    const first = on(m), a = (k * 2 * Math.PI) / DIRS, from = { x: first.x + (u.x * Math.cos(a) - u.z * Math.sin(a)) * METRES, z: first.z + (u.z * Math.cos(a) + u.x * Math.sin(a)) * METRES }, y = groundAt(level, from)
    if (Math.abs(y - foot[2]) > 0.35 || !fitsAt(g, from, y, PLAYER.radius, HEIGHTS.you.stand) || !clear(level, { x: from.x, y: y + 1.6, z: from.z }, { x: first.x, y: foot[2] + steep * m + 0.3, z: first.z })) continue
    dirs++
    let p = { ...act.breach.player, at: from, feet: y, yaw: 0, pitch: 0, stance: 'walk' as const, underground: null, inside: null }, on_ = false
    for (let t = 0; t < 4.5 / TICK_SECONDS; t++) {
      on_ ||= distance(p.at, first) < 0.5
      const to = on_ ? on(Math.min(long, m + 2)) : first
      p = movePlayer(level, { ...p, yaw: Math.atan2(-(to.x - p.at.x), -(to.z - p.at.z)) }, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player as typeof p
    }
    // Up is so much higher, or so far along it where it is a gentle one.
    if ((p.feet ?? 0) > foot[2] + 0.4 || (p.at.x - foot[0]) * u.x + (p.at.z - foot[1]) * u.z > m + 1.2) { up++; continue }
    const by = [...new Set(collidersIn(g.set, { min: { x: p.at.x - 1, z: p.at.z - 1 }, max: { x: p.at.x + 1, z: p.at.z + 1 } }, (c) => c.blocksMove && signedDistance(c.shape, p.at).distance < PLAYER.radius + 0.06).map((c) => c.id.replace(/\d+/g, 'N')))]
    for (const id of by.length === 0 ? ['nothing'] : by) n.held.set(id, (n.held.get(id) ?? 0) + 1)
    if (which) console.log(`held: ${where}, ${w.id} foot ${foot[0].toFixed(1)}, ${foot[1].toFixed(1)}, from ${(k * 360) / DIRS} degrees off its way up, ${METRES} m, for the steps ${m} m up, at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}, ${distance(p.at, first).toFixed(2)} m short: ${by.join(' ')}`)
  }
  if (dirs === 0) return
  n.ways++; n.dirs += dirs; n.up += up
  if (up === dirs) n.all++
}
/** An island ways.ts has kept, or the one a player's kept game holds (a file with the browser's own `dinopark.game`). */
const isleOf = (seed: string): Isle => (seed.endsWith('.json') ? openIsle((JSON.parse(JSON.parse(readFileSync(seed, 'utf8'))['dinopark.game']) as { stands: { isle: string } }).stands.isle)!.run.isle : deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle)
for (const seed of args.filter((a) => !a.startsWith('--'))) {
  const isle = isleOf(seed), j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j
    for (const act of [layLeg(isle, at), layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))]) for (const w of (act.level.land?.ways ?? []).filter(goesUp)) walked(act, w, `island ${seed}, ${act.level.road === undefined ? area : `the road out of ${area}`}`)
  })
}
console.log(`ways up ${n.ways}; got on to from every side one can come from: ${n.all}; directions ${n.dirs}, up ${n.up}, held ${n.dirs - n.up}`)
for (const [id, k] of [...n.held].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`  ${k}  ${id}`)
