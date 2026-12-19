// Usage: node tools/island-pieces.ts [--who skilled,firstTimer] [--islands 1-20] [--check]
// 07 section 19, build step 4 (leaders, pens and the plane), on the twenty prebuilt islands at the cut (src/core/testing/
// islands.ts), each cut as the test door's ?islandcut= cuts it and played from the door by a scripted player:
// - each pen the night placed is in rule 17's state as the island's rules read it (cut.ts; held: held, out: loose, den:
//   its animal dead in it and a pair of raptors feeding over it under the truce);
// - every animal placed is one the island owns (a pen of a placed exhibit; a pack out of an island pen or ground);
// - the bot sees each of the three states (a pen's middle in the night's frame, within NIGHT_PRINT.far, nothing between);
// - the night's minutes against section 20's rows on 2 by 2 zones (skilled 15.2, first-timer 15.4; a fifth either way).
// One JSON row a night, then the totals. `--check` exits 1 when a pen's state or an animal's owner is wrong, or a
// state is never seen.
import type { Seed } from '../src/contract/ids.ts'
import type { BreachAct } from '../src/contract/game.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { islandNight } from '../src/core/island/night.ts'
import { newRisk } from '../src/core/park/newPark.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { TWENTY_ISLANDS, islandGameAtTheCut } from '../src/core/testing/islands.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { levelColliders } from '../src/level/geometry.ts'
import { cellCentreWorld } from '../src/core/ids.ts'
import { spawnActors } from '../src/core/breach/animals/spawn.ts'
import { playNight } from './night-measure.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const whos = flag('--who', 'skilled,firstTimer').split(',') as BreachProfile[]
const [i0, i1] = flag('--islands', '1-20').split('-').map(Number) as [number, number]
const check = args.includes('--check')

/** 07 section 20's rows on 2 by 2 zones with the strip where the player wakes (section 19, step 2). */
const SIM_MINUTES: Partial<Record<BreachProfile, number>> = { skilled: 15.2, firstTimer: 15.4 }

type State = 'held' | 'den' | 'out'
const rows: { island: string; who: string; wrong: string[]; seen: Record<State, number>; pens: Record<State, number>; minutes: number; ending: string }[] = []
for (const t of TWENTY_ISLANDS.slice(i0 - 1, i1)) {
  const game = islandGameAtTheCut(t.seed, t.player)
  const night = islandNight(game.island)
  const act: BreachAct = cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: night.state, risk: newRisk(), round: 'seriesA' }).act
  const level = act.level
  const m = level.cellWorldMetres
  const wrong: string[] = []
  // Rule 17's state on every pen placed.
  const pens: Record<State, number> = { held: 0, den: 0, out: 0 }
  const actors = spawnActors(level)
  for (const p of night.pens) {
    pens[p.state]++
    const a = level.animals.find((x) => x.pen === p.id)
    if (a === undefined) { wrong.push(`pen ${p.id} (${p.state}) has no animal in the level`); continue }
    if (a.night !== p.state) wrong.push(`pen ${p.id}: level says ${a.night}, rule 17 ${p.state}`)
    const loose = a.state === 'loose' || a.state === 'headline'
    if (p.state === 'held' && a.state !== 'held') wrong.push(`pen ${p.id}: held by rule 17, ${a.state} in the level`)
    if (p.state !== 'held' && !loose) wrong.push(`pen ${p.id}: ${p.state} by rule 17, held in the level`)
    if (p.state === 'den') {
      if (!level.packs.some((k) => k.den === a.pen && k.truce === true)) wrong.push(`den ${p.id}: no pair feeding in it`)
      if (!actors.some((x) => x.pen === a.pen && x.mode === 'dead')) wrong.push(`den ${p.id}: its animal is not lying dead`)
    }
  }
  // Every animal placed is the island's own.
  const placedPens = new Set(night.placed.filter((p) => p.from === 'pen').map((p) => p.id))
  const placedGrounds = new Set(night.placed.filter((p) => p.from !== 'pen').map((p) => p.id))
  for (const a of level.animals) if (!placedPens.has(a.pen as number)) wrong.push(`animal of pen ${a.pen} (${a.species}) is not an island pen`)
  for (const k of level.packs) {
    const c = k.cause
    const own = (c.kind === 'ground' && placedGrounds.has(c.ground as number)) || ((c.kind === 'fence' || c.kind === 'stun') && placedPens.has(c.pen as number)) || c.kind === 'headline'
    if (!own) wrong.push(`pack ${k.id} (${k.species} x${k.count}, ${c.kind}) is not the island's`)
  }
  const colliders = levelColliders(level)
  for (const who of whos) {
    const seen: Record<State, number> = { held: 0, den: 0, out: 0 }
    const looked = new Set<number>()
    const half = (NIGHT_PRINT.fovDegrees * Math.PI) / 360
    const { final, ticks } = playNight(act, who, (tick) => {
      if (tick.tick % (TICK_HZ / 2) !== 0 || tick.before.act !== 'breach' || tick.before.breach.opening !== null) return
      const p = tick.before.breach.player
      for (const pen of night.pens) {
        if (looked.has(pen.id)) continue
        const a = level.animals.find((x) => x.pen === pen.id)
        if (a === undefined) continue
        // The pen seen: any of its cells' middles in the frame, near enough, with nothing between.
        const inView = a.cells.some((c) => {
          const at = cellCentreWorld(c, m)
          const [dx, dz] = [at.x - p.at.x, at.z - p.at.z]
          const off = Math.atan2(Math.cos(p.yaw) * dx - Math.sin(p.yaw) * dz, -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz)
          return Math.hypot(dx, dz) <= NIGHT_PRINT.far && Math.abs(off) <= half && lineOfSight(colliders, p.at, at)
        })
        if (inView) {
          looked.add(pen.id)
          seen[pen.state]++
        }
      }
    })
    const row = { island: `${t.player} ${t.seed}`, who, wrong, seen, pens, minutes: Math.round(ticks / TICK_HZ / 6) / 10, ending: final.act === 'ending' ? final.card.ending : 'none' }
    rows.push(row)
    console.log(JSON.stringify(row))
  }
}
const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0)
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0
console.log(`pens placed: held ${sum((r) => r.pens.held) / whos.length}, den ${sum((r) => r.pens.den) / whos.length}, out ${sum((r) => r.pens.out) / whos.length}`)
for (const who of whos) {
  const rs = rows.filter((r) => r.who === who)
  const mins = rs.map((r) => r.minutes)
  const sim = SIM_MINUTES[who]
  const inside = sim === undefined ? null : mins.filter((x) => Math.abs(x - sim) <= sim / 5).length
  console.log(`${who}: islands where seen held ${rs.filter((r) => r.seen.held > 0).length}/${rs.filter((r) => r.pens.held > 0).length}, den ${rs.filter((r) => r.seen.den > 0).length}/${rs.filter((r) => r.pens.den > 0).length}, out ${rs.filter((r) => r.seen.out > 0).length}/${rs.filter((r) => r.pens.out > 0).length}; minutes median ${median(mins)} (sim ${sim ?? '-'}; within a fifth on ${inside ?? '-'} of ${rs.length}); ended ${rs.filter((r) => r.ending !== 'none').length}/${rs.length}`)
}
const wrongs = rows.filter((r) => r.wrong.length > 0)
for (const r of wrongs.filter((r) => r.who === whos[0])) console.log(`WRONG ${r.island}: ${r.wrong.join('; ')}`)
const unseen = (['held', 'den', 'out'] as const).filter((s) => !rows.some((r) => r.seen[s] > 0))
if (unseen.length) console.log(`NEVER SEEN: ${unseen.join(', ')}`)
if (check && (wrongs.length > 0 || unseen.length > 0)) process.exit(1)
