/**
 * Whether a gate of the night stands in something (597; far-11, 2026-12-27: "I walked ROUND its post, 5 m, and was already on the outer side"): on the ground of a leg as it is laid, from ten metres inside each
 * gate to ten metres outside it, by everything his body can do: squeezed through a gap, up on what bears him, over sills and banks, off any drop, through a drain. More than he can, never less.
 *
 *   node tools/play/gates.ts --islands=1001-1012 [--areas=landing,hatchery] [--legs=areas|roads] [--pictures=DIR (a map of each leg with a way round, .ppm)] [--all (a map of every leg)]
 *   node tools/play/gates.ts --night=FILE,FILE   the kept nights of players, each on the leg it is on
 *
 * One line a gate: `shut` or `ROUND` with the way's metres and where it goes over the gate's line, and whether it is gone through when it opens. ISLES: a folder islands are kept in.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { goesRound, roundPens, type GateAt, type Round } from '../../src/core/testing/roundGates.ts'
import { walksOf } from '../../src/core/breach/wayThrough.ts'
import { isReached } from '../../src/core/ground/ways.ts'
import { spotOf } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { seedsOf } from './one-night.ts'
import { isleOf } from './ways.ts'

const said = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

const total = { shut: 0, round: 0, stuck: 0 }, pictures = said('pictures', '')
if (pictures !== '') mkdirSync(pictures, { recursive: true })

/** Every half metre of the ground a dot: what stops him, what he comes to from inside, the way round, the gate. */
function picture(name: string, level: BreachAct['level'], r: Round): void {
  const { grid } = r, step = Math.max(1, Math.round(0.5 / grid.cell)), w = Math.floor(grid.cols / step), h = Math.floor(grid.rows / step), px = Buffer.alloc(w * h * 3), way = new Set(r.way.map((p) => `${Math.floor((p.x - grid.origin.x) / 0.5)},${Math.floor((p.z - grid.origin.z) / 0.5)}`))
  const G = level.road?.ends ?? [{ at: level.way!.town.gate.at }]
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * step * grid.cols + i * step, at = { x: grid.origin.x + (i + 0.5) * 0.5, z: grid.origin.z + (j + 0.5) * 0.5 }
    const c = way.has(`${i},${j}`) ? [255, 0, 0] : G.some((g) => Math.hypot(g.at.x - at.x, g.at.z - at.z) < 1.5) ? [255, 160, 0] : grid.stops[k] === 1 ? [20, 20, 20] : r.seen[k] === 1 ? [150, 200, 150] : [235, 235, 235]
    px.set(c, (j * w + i) * 3)
  }
  writeFileSync(`${pictures}/${name}.ppm`, Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), px]))
}

function leg(name: string, act: BreachAct): void {
  const { level } = act, gates: readonly (GateAt & { readonly to: string })[] = level.road === undefined ? [{ ...level.way!.town.gate, to: 'the road' }] : level.road.ends.map((e) => ({ at: e.at, yaw: e.yaw, to: e.to ?? 'where he came from' }))
  for (const g of gates) {
    const r = goesRound(level, g), what = `${name} gate to ${g.to} at ${g.at.x.toFixed(0)},${g.at.z.toFixed(0)}`
    if (r.round) { total.round++; console.log(`ROUND ${what}: ${(r.way.length * r.grid.cell).toFixed(0)} m, over its line ${r.over.map((o) => o.toFixed(1)).join(', ')} m aside`) }
    else { total.shut++; console.log(`shut  ${what}`) }
    if (!r.opens) { total.stuck++; console.log(`STUCK ${what}: open, it is not gone through`) }
    if (pictures !== '' && (r.round || process.argv.includes('--all'))) picture(`${name.replaceAll(' ', '-')}-${g.to.replaceAll(' ', '-')}`, level, r)
  }
  for (const p of roundPens(level)) {
    const what = `${name} keepers' gate of pen ${p.pen} at ${p.at.x.toFixed(0)},${p.at.z.toFixed(0)}`
    if (p.way === null) { total.shut++; console.log(`shut  ${what}`) }
    else { total.round++; console.log(`ROUND ${what}: ${(p.way.length * 0.25).toFixed(0)} m, by ${p.way.filter((_, i) => i % 16 === 0).slice(0, 14).map((q) => `${q.x.toFixed(0)},${q.z.toFixed(0)}`).join(' ')}`) }
  }
}

function kept(file: string): void {
  const s = readFileSync(file, 'utf8'), d = JSON.parse(s.includes('SAVE{') ? s.slice(s.indexOf('SAVE{') + 4, s.lastIndexOf('}END') + 1) : s) as Record<string, string>, game = d['dinopark.game']
  const { stands } = JSON.parse(game!) as { stands: { isle: string; night?: string } }
  if (stands.night === undefined) { console.log(`${file}: no night in it`); return }
  const { isle } = openIsle(stands.isle)!.run, j = journeyIn(stands.night, isle)!
  const act = openNight(stands.night, layLeg(isle, j))!, { level, breach: b } = act, name = file.split('/').slice(-3).join('/'), below = b.player.underground !== null
  const { seen, home } = walksOf(level), at = spotOf(level, b.player)
  console.log(`night ${name}: ${j.leg.kind === 'area' ? j.leg.area : `the road from ${j.leg.road.from}`}${j.through === undefined ? '' : `, gone out to ${j.through.to}`}, he stands ${below ? 'below' : `at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}, ${isReached(level, seen, at, 1.5) ? 'come to' : 'NOT COME TO'} from the leg's beginning and ${isReached(level, home, at, 1.5) ? 'with a way back' : 'WITH NO WAY BACK'}`}`)
  leg(name, act)
}

const only = said('areas', '').split(',').filter(Boolean), legs = said('legs', 'areas,roads')
for (const file of said('night', '').split(',').filter(Boolean)) kept(file)
if (said('night', '') === '') for (const seed of seedsOf(said('islands', '1001')).filter((n) => n !== undefined)) {
  const isle: Isle = isleOf(seed, Number(said('day', '20'))), j = startJourney(isle)
  for (const [k, area] of j.areas.entries()) {
    if (only.length > 0 && !only.includes(area)) continue
    const on = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area' as const, area } }
    if (legs.includes('areas')) leg(`${seed} ${area}`, layLeg(isle, on))
    if (legs.includes('roads')) leg(`${seed} road from ${area}`, layLeg(isle, legAfter(isle, { ...on, done: j.areas.slice(0, k + 1) }, 'road')))
  }
}
console.log(JSON.stringify(total))
