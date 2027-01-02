/**
 * The games a stranger begins with who is to meet the control screen (newcomerDay.ts `open --game`), made by the scripted builders and kept as the page keeps a game:
 *
 *   node tools/play/controlGames.ts zoo SEED BUILDER OUT.json.gz [--before=45]                so many seconds of the first speed before the zoo's first escape
 *   node tools/play/controlGames.ts isle SEED OUT.json.gz [--months=6] [--current=stables] [--calm]    an island of so many months on which nothing has got out yet; the fences of that zone are strong ones, and the next storm is overdue: it
 *                                                                                           comes as soon as one may, two months after the first escape; --calm: every animal is at rest as it begins, for nobody has been let out for half a year and the first went in the first second
 *   node tools/play/controlGames.ts great SEED OUT.json.gz [--before=120]                     so many seconds before the great evening
 *   node tools/play/controlGames.ts case CASE.case.json.gz OUT.json.gz [--cash=0.3] [--out]    an island of worth.ts as it stood, and who gets out in it there goes in 23 s, behind wire, with people in the zone: whoever hears of a storm
 *                                                                                           closes for it and has nothing to do, and with money he puts up a fence;
 *                                                                                           --out: kept as the siren goes (three of three strangers had the $1.0M for a fence together in those seconds)
 *
 * Each says what would come if the scripted player went on with it: who gets out, where, when. A stranger does other things, so it is no promise.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { playIsle, playOn } from '../../src/core/areas/play.ts'
import type { IsleRun } from '../../src/core/areas/run.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { dueOut, isOut } from '../../src/core/areas/escapes.ts'
import { tickIsle } from '../../src/core/areas/run.ts'
import { stirsOf } from '../../src/core/running/unrest.ts'
import { unrestFor } from '../areas/goesSoon.ts'
import { bigNow } from '../../src/core/areas/bigOne.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { STORM } from '../../src/core/data/storm.ts'
import type { Case } from '../../src/core/control/state.ts'
import { buildingsOf, penById, type FbPark } from '../../src/core/frontback/park.ts'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import { keepZoo, openZoo, type ZooKept } from '../../src/core/keep/zooKeep.ts'
import { goesIn } from '../../src/core/running/escapes.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'
import { encodeGame, type Stands } from '../../src/game/app/gameSave.ts'
import { flag } from './newcomerHelper.ts'

const [what, seedArg, ...more] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string, ...string[]]
const seed = Number(seedArg), S = RUN_CLOCK.ticksASecond
const month = (tick: number): string => (tick / MONTH_TICKS + 1).toFixed(1)
const who = (park: FbPark, c: Case): string => `${c.pens.map((id) => { const p = penById(park, id)!; return `${p.name} the ${p.species}` }).join(' and ')}${c.rain ? ' in a storm' : ''}; stations there ${buildingsOf(park, 'station').length}`

function keeps(out: string, stands: Stands): void {
  writeFileSync(out, gzipSync(JSON.stringify({ 'dinopark.game': encodeGame(stands, Date.now()), 'dinopark.last': '1' })))
}

class Enough extends Error {}
/** Plays until `has` says so, and stops there: the run is changed in place, so what is wanted of it is taken in `has`. */
const until = (play: (has: (is: boolean) => void) => void): void => { try { play((is) => { if (is) throw new Enough() }) } catch (e) { if (!(e instanceof Enough)) throw e } }

/** What would come on an island, one line an escape, till the great evening or for so many months. */
function comesOn(r: IsleRun, months: number): string[] {
  const all: string[] = []
  let outs = r.isle.outs
  until((stop) => playOn(r, 'squares', months, { desk: 'first-timer', keepers: 'back', night: true, onTick(now) {
    if (now.isle.outs > outs && now.escape) { outs = now.isle.outs; const { area, case: c } = now.escape; all.push(`month ${month(now.tick)}, ${area}: ${who(areaOf(now.isle, area)!.site, c)}, road ${c.road} s`) }
    if (now.isle.big?.came) { all.push(`month ${month(now.tick)}: the great evening`); stop(true) }
  } }))
  return all
}
const opened = (text: string): IsleRun => { const o = openIsle(text); if (!o || o.gone.length) throw new Error('the island does not open again as it was kept'); return o.run }

if (what === 'zoo') {
  const [builder, out] = more as [Builder, string], before = Number(flag('before', '45')) * S
  let zoo: ZooKept | null = null, at = 0
  until((stop) => playRunning(seed, builder, { days: 14, onTick(r: Run) { if (!zoo && r.met.length === 0 && goesIn(r) <= before) { zoo = structuredClone(keepZoo({ run: r, entries: null })); at = r.tick; stop(true) } } }))
  if (!zoo || !openZoo(zoo)) throw new Error(`zoo ${seed} of ${builder}: no first escape, or it does not open`)
  keeps(out, { at: 'zoo', zoo })
  const next: string[] = []
  let met = 0
  playRunning(seed, builder, { days: 16, leaves: true, onTick(r) { if (r.met.length > met) { met = r.met.length; next.push(`month ${month(r.tick)}: ${who(r.park, r.escape!.case)}`) } } })
  console.log(`${out}: zoo ${seed} of ${builder}, month ${month(at)}\n  ${next.join('\n  ')}`)
} else if (what === 'isle') {
  const [out] = more as [string], { run } = playIsle(seed, landingZoo(seed), 'squares', Number(flag('months', '6')), { keepers: 'back' }), kind = flag('current', 'stables')
  const zone = run.isle.areas.find((a) => kindOf(a.id) === kind && a.site.pens.length > 0)
  if (!zone) throw new Error(`island ${seed} has no ${kind} with an animal`)
  const strong = (id: HeartId): Isle['areas'] => run.isle.areas.map((a) => (a.id !== id ? a : { ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) } }))
  const isle: Isle = { ...run.isle, ...(process.argv.includes('--calm') ? { unrest: [], first: undefined } : {}), areas: strong(zone.id), storms: { n: 0, since: run.tick - 2 * STORM.every * MONTH_TICKS } }
  // The walks of the zones are made anew from the island as it opens.
  const text = encodeIsle({ run: { ...run, isle } }, 1)
  opened(text)
  keeps(out, { at: 'island', isle: text })
  console.log(`${out}: island ${seed}, month ${month(run.tick)}, ${isle.areas.map((a) => `${a.id} ${a.site.pens.length} pens ${buildingsOf(a.site, 'station').length} stations${buildingsOf(a.site, 'control').length ? ', the command center' : ''}`).join('; ')}; strong fences in ${zone.id}\n  ${comesOn(opened(text), 12).join('\n  ')}`)
} else if (what === 'great') {
  const [out] = more as [string], before = Number(flag('before', '120')) * S
  // It is known a month ahead and no sooner: found by playing, then kept on a second way there.
  const first = playIsle(seed, landingZoo(seed), 'squares', 11, { desk: 'first-timer', keepers: 'back' }).run, text = encodeIsle({ run: first }, 1)
  let on = 0, kept: string | null = null
  until((stop) => playOn(opened(text), 'squares', 24, { desk: 'first-timer', keepers: 'back', onTick(r) { if (bigNow(r)) { on = r.tick; stop(true) } } }))
  until((stop) => playOn(opened(text), 'squares', 24, { desk: 'first-timer', keepers: 'back', onTick(r) { if (r.tick >= on - before && !r.escape) { kept = encodeIsle({ run: r }, 1); stop(true) } } }))
  if (!on || !kept) throw new Error(`island ${seed}: no great evening in 24 months`)
  keeps(out, { at: 'island', isle: kept })
  const r = opened(kept)
  console.log(`${out}: island ${seed}, month ${month(r.tick)}, the great evening ${((on - r.tick) / S).toFixed(0)} s on, ${r.isle.outs} small ones before; ${r.isle.areas.map((a) => `${a.id} ${a.site.pens.length} pens ${buildingsOf(a.site, 'station').length} stations`).join('; ')}`)
} else if (what === 'case') {
  const k = JSON.parse(gunzipSync(readFileSync(seedArg)).toString()) as { readonly area: HeartId; readonly case: Case; readonly game: string; readonly seed: number; readonly month: number }, [out] = more as [string], run = opened(k.game)
  const areas = run.isle.areas.map((a) => (a.id !== k.area ? a : { ...a, site: { ...a.site, pens: a.site.pens.map((p) => (k.case.pens.includes(p.id) ? { ...p, fence: 'wire' as const } : p)) } })), { site } = areas.find((a) => a.id === k.area)!
  const unrest = k.case.pens.map((id) => { const stirs = stirsOf(site).find((s) => s.pen === id)!; return { area: k.area, pen: id, at: unrestFor({ cause: 'wire', pen: penById(site, id)!, stirs }, run.isle.seed, 1), since: run.tick - Math.round(0.6 * MONTH_TICKS) } })
  const isle: Isle = { ...run.isle, areas, big: null, outs: 1, lastOver: run.tick - 3 * MONTH_TICKS, cashM: Number(flag('cash', '0.3')), first: undefined, unrest, storms: { n: 0, since: run.tick } }, text = encodeIsle({ run: { ...run, isle } }, 1)
  const now = opened(text)
  let due = dueOut(now)
  const from = now.tick
  while (!due && now.tick < from + 2 * MONTH_TICKS) { tickIsle(now); due = dueOut(now) }
  const isOutNow = process.argv.includes('--out') && due !== null && isOut(now, due.area, due.case)
  keeps(out, { at: 'island', isle: isOutNow ? encodeIsle({ run: now }, 1) : text })
  console.log(`${out}: island ${k.seed}, month ${month(from)}, ${due ? `${((now.tick - from) / S).toFixed(0)} s on, ${due.area}: ${who(areaOf(now.isle, due.area)!.site, due.case)}, road ${due.case.road} s` : 'nobody goes'}`)
} else throw new Error('controlGames.ts zoo|isle|great|case ...')
