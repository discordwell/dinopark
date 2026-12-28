// What a ride is worth on the island (R358), against the best animals still to be had there for the same money:
//   node tools/areas/rides.ts [seeds 1-24] [days 0.4,6] [rows.json] [--areas=landing,safari|all]     one island a seed, on each day; the landing and the cliffs where none is named
//   node tools/areas/rides.ts --sum rows.json rows2.json ...            the table of them
// The coaster and the gondola are a good scripted builder's (running/coasterBuilders.ts, lineBuilders.ts); "his own" is the coaster that came over
// from the zoo in pieces, set down where it brings most of some sixty places tried, its gaps joined up as the hand joins them.
import { readFileSync, writeFileSync } from 'node:fs'
import { areaAct, tryAct, type AreaAct, type Tried } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { moreToSee } from '../../src/core/areas/players.ts'
import { lent } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { HEARTS, OURS, WILDS, heartOf, type HeartId } from '../../src/core/data/areas.ts'
import { setDown, stood } from '../../src/core/frontback/coasterAct.ts'
import { readCoasters } from '../../src/core/frontback/coasterRead.ts'
import { cellOf } from '../../src/core/frontback/park.ts'
import { homeward, wayHome, wholeOf } from '../../src/core/frontback/coasterWay.ts'
import { readLines } from '../../src/core/frontback/line.ts'
import { stationSpots } from '../../src/core/frontback/lineAct.ts'
import { createRng, type Rng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'

interface Row { readonly seed: number; readonly day: number; readonly area: HeartId; readonly pens: number; readonly what: string; readonly priceM: number; readonly wanted: number; readonly netM: number; readonly thrill?: number; readonly view?: number }
type Ok = Extract<Tried, { ok: true }>
const named = process.argv.find((a) => a.startsWith('--areas='))?.slice(8)
const AREAS: readonly HeartId[] = !named ? ['landing', 'aviary'] : named === 'all' ? OURS : (named.split(',') as HeartId[]), BUILDERS = ['follower', 'careful', 'optimiser'] as const

/** An area as somebody has it who has just bought it and wants a ride there: the range with two lots of gallimimus and one of raptors before the jeeps' gate, elsewhere three more animals. */
function begun(isle: Isle, area: HeartId, seed: number): Isle {
  const doing = (act: AreaAct): void => { const out = areaAct(isle, act); if (out.ok) isle = out.isle }
  if (!areaOf(isle, area)) {
    // Bare ground is sold to whoever has every heart.
    if (WILDS.some((w) => w === area)) for (const h of HEARTS) if (!areaOf(isle, h)) { isle = { ...isle, cashM: 900 }; doing({ do: 'buy', area: h }) }
    isle = { ...isle, cashM: 300 }
    doing({ do: 'buy', area })
    if (!areaOf(isle, area)) return isle
    if (!heartOf(areaOf(isle, area)!).jeepGate) for (let k = 0; k < 3; k++) { const c = moreToSee(isle, createRng(seed * 10 + k), 30, 0, false, area); if (c) isle = c.tried.isle }
  }
  if (heartOf(areaOf(isle, area)!).jeepGate) {
    if (!areaOf(isle, area)!.ranges.length) doing({ do: 'range', area, range: null, from: cellOf(4, 6), to: cellOf(17, 14) })
    const range = areaOf(isle, area)!.ranges[0]
    for (const kind of ['gallimimus', 'gallimimus', 'velociraptor'] as const) if (range && !(kind === 'velociraptor' ? range.pack : range.prey && range.prey.n >= 20)) doing({ do: 'lot', area, range: range.id, kind })
  }
  return isle
}

/** The best animals one after another for `money`, each with the yard it needs. */
function animals(isle: Isle, area: HeartId, money: number, rng: Rng): { priceM: number; wanted: number; netM: number } | null {
  let now: Isle = { ...isle, cashM: money, crates: [] }, wanted = 0, netM = 0
  for (let k = 0; k < 6; k++) {
    const of = [moreToSee(now, rng.fork(`a${k}`), 30, 0, false, area), moreToSee(now, rng.fork(`b${k}`), 30, 0, true, area)].filter((c) => c !== null && c.act.do === 'site').sort((a, b) => b!.worth - a!.worth)[0]
    if (!of) break
    now = of.tried.isle; wanted += of.tried.wanted; netM += of.tried.netM
  }
  return now.cashM < money ? { priceM: money - now.cashM, wanted, netM } : null
}
/** His own coaster where it brings most, of the places tried; null where it goes nowhere. */
function carried(isle: Isle, area: HeartId, rng: Rng): Ok | null {
  const park = { ...lent(areaOf(isle, area)!, isle.day), drawings: isle.drawings ?? [] }, spots = stationSpots(park).filter((s) => s.wayM < 1.5)
  let best: Ok | null = null
  for (const d of park.drawings) for (let k = 0; k < 60 && spots.length; k++) {
    const s = spots[rng.int(spots.length)]!.post, station = { corner: s.corner, turn: s.turn, door: s.door, flip: rng.next() < 0.5 }, on = stood(park, station)
    if ('code' in on) continue
    const laid = setDown(park, d, station)
    let track = laid.wrong.length ? null : laid.before
    if (!track) {
      const half = { station, before: laid.before, after: laid.after, of: on.id }, way = homeward(on.park, half), now = way && { ...half, before: way.before, after: way.after }, home = now && wayHome(on.park, now)
      // One that kept a fifth of itself is not his any more.
      if (!home || now.before.length + now.after.length < d.track.length / 2) continue
      track = wholeOf(now, home)
    }
    const t = track && tryAct(isle, { do: 'site', area, action: { type: 'coaster', do: 'lay', id: null, station, track, set: { open: true }, paper: d.id } })
    if (t && t.ok && (!best || t.wanted - t.priceM / 10 > best.wanted - best.priceM / 10)) best = t
  }
  return best
}

if (process.argv[2] === '--sum') {
  const rows = process.argv.slice(3).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Row[]), at = (xs: readonly number[], q: number): number => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? NaN
  const three = (xs: readonly number[], d = 1): string => (xs.length ? `${at(xs, 0.1).toFixed(d)} / ${at(xs, 0.5).toFixed(d)} / ${at(xs, 0.9).toFixed(d)}` : '')
  console.log(`10% / median / 90%\n${'day, area, what'.padEnd(42)}${'n'.padStart(4)}  ${'price $M'.padEnd(20)} ${'guests more who want to come'.padEnd(30)} ${'for each $10M'.padEnd(18)} ${'$M a day'.padEnd(22)} ${'Thrill'.padEnd(16)} View`)
  for (const key of [...new Set(rows.map((r) => `${r.day}|${r.area}|${r.what}`))].sort()) {
    const of = rows.filter((r) => `${r.day}|${r.area}|${r.what}` === key)
    console.log(`${key.replaceAll('|', ' ').padEnd(42)}${String(of.length).padStart(4)}  ${three(of.map((r) => r.priceM)).padEnd(20)} ${three(of.map((r) => r.wanted)).padEnd(30)} ${three(of.map((r) => (r.wanted / r.priceM) * 10)).padEnd(18)} ${three(of.map((r) => r.netM), 2).padEnd(22)} ${three(of.flatMap((r) => (r.thrill === undefined ? [] : [r.thrill]))).padEnd(16)} ${three(of.flatMap((r) => (r.view === undefined ? [] : [r.view])))}`)
  }
} else {
  const [a, b] = (process.argv[2] ?? '1-24').split('-').map(Number) as [number, number?], days = (process.argv[3] ?? '0.4,6').split(',').map(Number), rows: Row[] = []
  for (let seed = a; seed <= (b ?? a); seed++) {
    const zoo = landingZoo(seed, BUILDERS[seed % 3]!, 'good')
    for (const day of days) {
      const played = playIsle(seed, { ...zoo, drawings: (zoo.drawings ?? []).map((d) => ({ ...d, shipped: true as const })) }, 'sensible', day).isle
      for (const area of AREAS) {
        const isle = begun({ ...played, cashM: 300 }, area, seed)
        if (!areaOf(isle, area)) continue
        const rng = createRng(seed).fork(`rides:${day}:${area}`), site = lent(areaOf(isle, area)!, isle.day), pens = site.pens.length
        const put = (what: string, t: { priceM: number; wanted: number; netM: number } | null, more: { thrill: number; view: number } | null = null): void => { if (t) rows.push({ seed, day, area, pens, what, priceM: t.priceM, wanted: t.wanted, netM: t.netM, ...(more ? { thrill: more.thrill, view: more.view } : {}) }) }
        const did = (act: AreaAct | null): Ok | null => { const t = act && tryAct(isle, act); return t && t.ok ? t : null }
        const newest = (t: Ok | null): { thrill: number; view: number } | null => { const s = t && areaOf(t.isle, area)!.site, c = s?.coasters?.at(-1); return s && c ? readCoasters(s).get(c.id)! : null }
        const g = goodCoaster(site, rng.fork('coaster'), 45), good = did(g && { do: 'site', area, action: g })
        put('coaster', good, newest(good))
        if (good) put('animals for as much as a coaster', animals(isle, area, good.priceM, rng.fork('animals')))
        const own = carried(isle, area, rng.fork('own'))
        put('his own coaster', own, newest(own))
        if (own) put('animals for as much as his own', animals(isle, area, own.priceM, rng.fork('animals3')))
        const l = goodLine(site, rng.fork('line'), 16, named ? 0 : undefined), line = did(l && { do: 'site', area, action: l }), ls = line && areaOf(line.isle, area)!.site
        put('gondola', line, ls && ls.lines?.length ? readLines(ls).get(ls.lines.at(-1)!.id)! : null)
        if (line) put('animals for as much as a gondola', animals(isle, area, line.priceM, rng.fork('animals2')))
      }
    }
    console.log(rows.filter((r) => r.seed === seed).map((r) => `${r.seed} ${r.day} ${r.area} ${r.pens} pens ${r.what}: $${r.priceM.toFixed(1)}M +${r.wanted.toFixed(1)} $${r.netM.toFixed(2)}M a day`).join('\n'))
    if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(rows))
  }
}
