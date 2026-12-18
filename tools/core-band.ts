// Usage: node tools/core-band.ts [port|cut|order] [--seeds 100] [--out <dir>] [--players 60]
//
// 05 rule 12 in the core (src/core/frontback/band.ts) against the design round's simulation
// (docs/design/round-3/synthesis/sim.mjs), which is loaded as it stands with its run cut off.
// - port: on the design round's six park files, `bandOf` and sim's `makeNight` night by night: jobs,
//   K, tour, served, rounds and racks must be equal on every seed.
// - cut: the six parks of today's game, from the real `cutOf`, written to the design round's schema
//   (dinopark-night-park/1, the fields sim.mjs reads) in --out; sim's makeNight on those files
//   against `bandOf(siteOf(cut))`, and its job places, lit cells and names; then the table sim prints.
// - order: sixty seeds of each scripted builder at its cut: the raptors served on each, and where
//   the careful park is served more than the follower's or the optimiser's of the same seed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { BAND_05 } from '../src/core/data/frontBack.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { bandOf, siteOf, type Band, type BandSite, type StepKind } from '../src/core/frontback/band.ts'
import { cutOf, type CutPark } from '../src/core/frontback/cut.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'

const argv = process.argv.slice(2)
const mode = argv[0] ?? 'port'
const opt = (name: string, fallback: string): string => (argv.includes(name) ? argv[argv.indexOf(name) + 1]! : fallback)
// --set key=value,...: try other values of the band's table (BAND_05) in this process only.
for (const kv of opt('--set', '').split(',').filter(Boolean)) {
  const [k, v] = kv.split('=') as [keyof typeof BAND_05, string]
  if (!(k in BAND_05)) throw new Error(`--set: BAND_05 has no ${k}`)
  ;(BAND_05 as Record<string, unknown>)[k] = v.includes('/') ? v.split('/').map(Number) : Number(v)
}
// --held 05: the owner's held decisions taken 05's way (ALL_05; for the band, decision 4: it only adds); without it, HELD_05.
const HELD = opt('--held', '') === '05' ? ALL_05 : HELD_05
const SEEDS = Number(opt('--seeds', '100'))
const ROOT = new URL('../', import.meta.url)
const PARKS = new URL('docs/design/round-3/research/parks/', ROOT)
const NAMES = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60'] as const

/** sim.mjs as a module: its run cut off, its parks read from `dir` (or given as objects), its band and its players exported. */
async function sim(dir: URL): Promise<Sim> {
  const text = readFileSync(new URL('docs/design/round-3/synthesis/sim.mjs', ROOT), 'utf8')
  const head = text.slice(0, text.indexOf('// ---------- run ----------'))
    .replace(/^const DIR = .*$/m, `const DIR = new URL(${JSON.stringify(dir.href)})`)
    .replace('const park = JSON.parse(readFileSync(', 'const park = typeof name === \'object\' ? name : JSON.parse(readFileSync(')
  const file = join(tmpdir(), `core-band-sim-${process.pid}-${Math.abs(hash(dir.href))}.mjs`)
  writeFileSync(file, `${head}\nexport { load, makeNight, evening, minutes, seconds, PLAYERS }\n`)
  const m = (await import(pathToFileURL(file).href)) as Omit<Sim, 'run'>
  const runFile = join(tmpdir(), `core-band-run-${process.pid}-${Math.abs(hash(dir.href))}.mjs`)
  writeFileSync(runFile, text.replace(/^const DIR = .*$/m, `const DIR = new URL(${JSON.stringify(dir.href)})`))
  return { ...m, run: runFile }
}
interface Sim {
  load: (name: string | object) => SimPark
  makeNight: (G: unknown, seed: number) => SimNight
  evening: (N: unknown, P: unknown, seed: number) => { first: SimState; last: SimState; tries: SimState[] }
  minutes: (S: SimState) => { gap: number; idle: number; decided: number; per: unknown[] }
  seconds: (G: unknown, a: number, b: number) => number
  PLAYERS: Record<'skilled' | 'first', unknown>
  run: string
}
interface SimPark { park: ParkFile }
interface SimState { events: { text?: string }[]; lost: boolean; menLost: number; t: number; rounds: number; dry: number; kills: number; shots: number; siren: boolean; sirenWoke: number; killsAtSiren: number; menAtSiren: number }
const hash = (s: string): number => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)

interface SimNight {
  jobs: { node: number; name: string }[]
  K: number
  tour: number
  served: number
  rounds: number
  racks: Map<number, number>
  raw: number
  middle: number
  packs: { node: number; size: number; kind: string; state: string; d: number }[]
  larges: { node: number; d: number }[]
  bigHome: number | null
  men: number
  posted: Set<number>
  gap: number
}

/** sim.mjs's night (the `N` its players play) from the core's band on the same park. */
function simNightOf(S: Sim, G: SimPark, site: BandSite, b: Band, seed: number): SimNight {
  const jobs = b.jobs.map((j) => ({ id: j.id, node: j.node, name: j.name }))
  const job1 = jobs.reduce((a, c) => (S.seconds(G, site.start, a.node) <= S.seconds(G, site.start, c.node) ? a : c))
  const pen = (id: number | null) => G.park.pens.find((p) => p.id === id)
  const big = pen(b.bigOne)
  return {
    G, seed, jobs, K: b.k, job1,
    packs: b.packs.map((p, id) => ({ id, node: p.node, size: p.size, kind: p.kind, state: p.held ? 'held' : 'asleep', d: p.nearM, ...(p.pen !== null ? { pen: pen(p.pen)!.name } : {}) })),
    larges: b.larges.map((l) => ({ node: l.node, name: `the ${pen(l.pen)!.species}`, pen: pen(l.pen)!.name, alive: true, d: l.nearM })),
    stations: site.stations.map((s, i) => ({ ...s, label: `station ${i + 1}` })),
    racks: new Map(b.racks), bigHome: big?.viewingSpot.node ?? null, headName: big?.name ?? 'nothing', headSpecies: big?.species ?? 'none',
    men: b.men, posted: new Set(b.posted), tour: b.tourM, raw: b.own, middle: b.middle, served: b.served, rounds: b.rounds, gap: b.gapS,
    sirenWakes: BAND_05.sirenWakes,
  } as unknown as SimNight
}

/** A design-round park file as the band reads it, by sim.mjs's own reading (`load`, `stationsOf`). */
function siteOfFile(park: ParkFile): BandSite {
  const nodes = park.graph.nodes.map((n) => n.id)
  const next = new Map<number, [number, number, StepKind][]>(nodes.map((id) => [id, []]))
  for (const e of park.graph.edges) {
    if (e.open === false) continue
    next.get(e.a)!.push([e.b, e.s, e.kind])
    next.get(e.b)!.push([e.a, e.s, e.kind])
  }
  const builtStations = park.night.stations.filter((s) => typeof s.origin === 'object')
  const list = builtStations.length ? builtStations : park.night.stations
  return {
    nodes,
    next,
    lit: new Set(park.graph.nodes.filter((n) => n.way === 'path' || n.way === 'both').map((n) => n.id)),
    start: park.places.start,
    controlRoom: park.places.controlRoom,
    wayOut: park.places.wayOut,
    exit: park.places.wayOutStep,
    labDoor: park.places.labDoor,
    pens: park.pens.map((p) => ({
      id: p.id, name: p.name, species: p.species, front: p.viewingSpot.node, back: p.keeperGate.node,
      state: p.night.state === 'headline' ? 'headline' : p.night.state === 'loose' ? 'loose' : 'held',
      moat: p.fence === 'moat', hunter: p.traits.hunter, large: p.traits.large, packs: p.traits.packsWhenOut, strength: p.traits.strength,
    })),
    yards: park.buildings.filter((b) => b.kind === 'yard').map((b) => b.door.node),
    stations: list.map((s) => ({ node: s.node, door: next.get(s.node)!.find(([, , k]) => k === 'door')?.[0] ?? s.node, built: typeof s.origin === 'object', armoury: !!s.armoury })),
    culled: park.night.detail.culled,
    inRoom: park.night.detail.inRoom,
  }
}

interface ParkFile {
  name: string
  places: { start: number; controlRoom: number; wayOut: number; wayOutStep: number; labDoor: number; firstRifle: number | null; visitorCenterDoor: number }
  graph: { nodes: { id: number; x: number; z: number; way?: string }[]; edges: { a: number; b: number; kind: StepKind; s: number; open?: false }[] }
  pens: { id: number; name: string; species: never; fence: string; viewingSpot: { node: number }; keeperGate: { node: number }; traits: { hunter: boolean; large: boolean; packsWhenOut: number; strength: number }; night: { state: string } }[]
  buildings: { id: number; kind: string; door: { node: number } }[]
  night: { stations: { node: number; origin: unknown; armoury: boolean }[]; detail: { culled: number; inRoom: boolean } }
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]!

/** Night by night, sim's makeNight on a park file against bandOf on the same file; the first difference, or none. */
function compare(name: string, G: unknown, site: BandSite, S: Sim): string {
  const served: number[] = [], tours: number[] = [], rounds: number[] = []
  let diff = ''
  for (let seed = 1; seed <= SEEDS; seed++) {
    const s = S.makeNight(G, seed)
    const b = bandOf(site, seed, HELD)
    served.push(b.served); tours.push(b.tourM); rounds.push(b.rounds)
    const n = simNightOf(S, G as SimPark, site, b, seed)
    const night = (x: SimNight) => ({ jobs: x.jobs.map((j) => [j.node, j.name]), k: x.K, tour: x.tour, served: x.served, rounds: x.rounds, racks: [...x.racks],
      packs: x.packs.map((p) => [p.node, p.size, p.kind, p.state, p.d]), larges: x.larges.map((l) => [l.node, l.d]), big: x.bigHome, men: x.men, posted: [...x.posted], gap: x.gap })
    const sim = night(s), core = night(n)
    if (!diff && !same(sim, core)) {
      const fields = (Object.keys(sim) as (keyof typeof sim)[]).filter((k) => !same(sim[k], core[k]))
      diff = `seed ${seed}: ${fields.map((f) => `${f} sim ${JSON.stringify(sim[f])} core ${JSON.stringify(core[f])}`).join('; ')}`
    }
  }
  const b1 = bandOf(site, 1, HELD)
  return `${name.padEnd(17)} jobs ${b1.k}/${b1.jobs.length}  tour ${median(tours)} m  served ${median(served)}  rounds ${median(rounds)}  (medians of ${SEEDS})  ${diff ? `DIFFERS ${diff}` : `equal to sim on all ${SEEDS} seeds`}`
}

// ---------------------------------------------------------------- the cut, written as a design-round park file

const CELL = 24
const centre = (c: number): { x: number; z: number } => ({ x: ((c % 30) + 0.5) * CELL, z: (Math.floor(c / 30) + 0.5) * CELL })

/** The fields of dinopark-night-park/1 that sim.mjs reads, from the cut alone (no night generated). */
function fileOf(name: string, cut: CutPark): unknown {
  const site = siteOf(cut)
  const edges: { a: number; b: number; kind: StepKind; s: number }[] = []
  for (const a of site.nodes) for (const [b, s, kind] of site.next.get(a)!) if (b > a) edges.push({ a, b, kind, s })
  // siteOf pushes each step to both ends as it meets it from the lower cell; listing them by the lower
  // cell in that order gives sim.mjs's `load` the same neighbour order.
  edges.sort((x, y) => x.a - y.a || order(site, x.a, x.b) - order(site, y.a, y.b))
  const path = new Set(cut.path), lane = new Set(cut.lane)
  return {
    schema: 'dinopark-night-park/1',
    name,
    source: { built: 'cutOf(park) then siteOf(cut): the hand-over alone, no night generated (tools/core-band.ts cut)' },
    places: { start: site.start, controlRoom: site.controlRoom, wayOut: site.wayOut, wayOutStep: site.exit, labDoor: site.labDoor, visitorCenterDoor: cut.visitorCenterDoor, firstRifle: null },
    graph: {
      nodes: site.nodes.map((id) => ({ id, ...centre(id), ...(path.has(id) && lane.has(id) ? { way: 'both' } : path.has(id) ? { way: 'path' } : lane.has(id) ? { way: 'lane' } : {}) })),
      edges,
    },
    pens: cut.pens.map((p) => {
      const b = site.pens.find((x) => x.id === p.id)!
      return {
        id: p.id, name: p.name, named: p.named, species: p.species, fence: p.fence, count: p.count,
        viewingSpot: { node: p.front }, keeperGate: { node: p.back },
        traits: { hunter: p.hunter, large: p.large, packsWhenOut: p.packs, strength: b.strength },
        night: { state: b.state, out: p.out },
      }
    }),
    buildings: cut.buildings.map((b) => ({ id: b.id, kind: b.kind, door: { node: b.door } })),
    night: {
      stations: cut.stations.map((s) => ({ node: s.cell, origin: s.building === null ? 'cut' : { building: s.building }, armoury: s.armoury })),
      detail: { culled: site.culled, inRoom: site.inRoom },
    },
  }
}
const order = (site: BandSite, a: number, b: number): number => site.next.get(a)!.findIndex(([to]) => to === b)

const PARK_OF: Record<(typeof NAMES)[number], () => ReturnType<typeof playGame>['park']> = {
  compact: () => referencePark('compact').park,
  sprawling: () => referencePark('sprawling').park,
  exposed: () => referencePark('exposed').park,
  'six-follower-1': () => playGame(1, 'follower').park,
  'six-optimiser-30': () => playGame(30, 'optimiser').park,
  'six-careful-60': () => playGame(60, 'careful').park,
}

if (mode === 'port') {
  const S = await sim(PARKS)
  console.log(`bandOf against sim.mjs's makeNight on the design round's six park files, ${SEEDS} seeds each:`)
  for (const name of NAMES) {
    const park = JSON.parse(readFileSync(new URL(`${name}.json`, PARKS), 'utf8')) as ParkFile
    console.log(compare(name, S.load(name), siteOfFile(park), S))
  }
} else if (mode === 'cut') {
  const out = new URL(`${opt('--out', join(tmpdir(), 'core-band-parks'))}/`, 'file:///')
  mkdirSync(out, { recursive: true })
  const cuts = new Map<string, CutPark>()
  for (const name of NAMES) {
    const cut = cutOf(PARK_OF[name]())
    cuts.set(name, cut)
    writeFileSync(new URL(`${name}.json`, out), `${JSON.stringify(fileOf(name, cut))}\n`)
  }
  const S = await sim(out)
  console.log(`The six parks from the real cutOf, written to ${out.pathname}; sim.mjs's makeNight on them against bandOf(siteOf(cut)), ${SEEDS} seeds each:`)
  for (const name of NAMES) {
    const cut = cuts.get(name)!
    const site = siteOf(cut)
    console.log(compare(name, S.load(name), site, S))
    const b = bandOf(site, 1, HELD)
    console.log(`  seed 1 jobs: ${b.jobs.map((j) => `${j.name} @${j.node}`).join(', ')}; lit cells ${site.lit.size}; stations ${cut.stations.map((s) => `${s.building === null ? 'cut' : 'built'}@${s.cell}`).join(' ')}`)
  }
  console.log(`\nsim.mjs's own table on these files: node ${S.run} --seeds ${SEEDS}`)
} else if (mode === 'against') {
  // 05 section 11 step 2's check: the job places, lit cells and names from the real hand-over against
  // sim.mjs's on the same six parks dumped from the night as built (dump.ts, e.g. the oracle lane's parks-ipo).
  const dir = new URL(`${opt('--dir', '')}/`, 'file:///')
  const S = await sim(dir)
  for (const name of NAMES) {
    const cut = cutOf(PARK_OF[name]())
    const site = siteOf(cut)
    const file = JSON.parse(readFileSync(new URL(`${name}.json`, dir), 'utf8')) as ParkFile
    const lit = new Set(file.graph.nodes.filter((n) => n.way === 'path' || n.way === 'both').map((n) => n.id))
    const litDiff = [...cut.path].filter((c) => !lit.has(c)).length + [...lit].filter((c) => !site.lit.has(c)).length
    const nameDiff = file.pens.filter((p) => cut.pens.find((q) => q.id === p.id)?.name !== p.name).length + Math.abs(file.pens.length - cut.pens.length)
    let jobsEqual = 0, namesEqual = 0
    const firstDiff: string[] = []
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = S.makeNight(S.load(name), seed).jobs.map((j) => `${j.name}@${j.node}`)
      const b = bandOf(site, seed, HELD).jobs.map((j) => `${j.name}@${j.node}`)
      if (same(a, b)) jobsEqual++
      if (same(a.map((x) => x.split('@')[0]), b.map((x) => x.split('@')[0]))) namesEqual++
      else if (!firstDiff.length) firstDiff.push(`seed ${seed}: sim ${a.join(', ')} | core ${b.join(', ')}`)
    }
    const fileStations = file.night.stations.filter((s) => typeof s.origin === 'object').map((s) => s.node).sort((x, y) => x - y)
    console.log(`${name.padEnd(17)} lit cells ${cut.path.length} (differ ${litDiff}); pen names differ ${nameDiff}; built stations file ${fileStations.join(',')} cut ${cut.stations.filter((x) => x.building !== null).map((x) => x.cell).sort((x, y) => x - y).join(',')}; ` +
      `jobs equal (places and names) on ${jobsEqual} of ${SEEDS} seeds, names on ${namesEqual}${firstDiff.length ? `\n    first: ${firstDiff[0]}` : ''}`)
  }
} else if (mode === 'cost') {
  /** What a man died to, and how a night was lost, by the lines sim.mjs's night logs (first attempts). */
  const CAUSES = [['raptor', 'dies with it'], ['big', 'it feeds on him'], ['large', 'is thrown'], ['lostTruce', 'nobody steps in a second time'], ['lostNoMen', 'nobody left: the night is lost'], ['break', 'the truce breaks']] as const
  // 05 section 8's costs on parks from the real cut: each park's band (bandOf) played by sim.mjs's skilled
  // player and first-timer on --nights night seeds. One JSON line a park. --ref adds the three reference
  // parks; --builders and --from/--to choose the scripted builders' six-round parks (the game's seed).
  const S = await sim(new URL('file:///nowhere/'))
  const nights = Number(opt('--nights', '100'))
  const builders = opt('--builders', 'follower,optimiser,careful').split(',').filter(Boolean) as PlayerName[]
  const [from, to] = [Number(opt('--from', '1')), Number(opt('--to', '60'))]
  const parks: { park: string; builder: string; seed: number; get: () => ReturnType<typeof playGame>['park'] }[] = []
  if (argv.includes('--ref')) for (const n of ['compact', 'sprawling', 'exposed'] as const) parks.push({ park: n, builder: 'reference', seed: 0, get: PARK_OF[n] })
  for (const builder of builders) for (let seed = from; seed <= to; seed++) parks.push({ park: `six-${builder}-${seed}`, builder, seed, get: () => playGame(seed, builder).park })
  for (const x of parks) {
    const cut = cutOf(x.get())
    const site = siteOf(cut)
    const G = S.load(fileOf(x.park, cut) as object)
    const rows = { served: [] as number[], own: [] as number[], want: [] as number[], tour: [] as number[], gapS: [] as number[], jobs: [] as number[], rounds: [] as number[] }
    const fresh = () => ({ cost: [] as number[], lost: 0, sirenLost: 0, sirens: 0, woke: 0, homeKills: 0, menLost: 0, sirenMen: 0, dry: 0, quiet: [] as number[], idle: [] as number[], men: [] as number[], min: [] as number[], left: [] as number[], causes: {} as Record<string, number> })
    const per = { skilled: fresh(), first: fresh() }
    for (let seed = 1; seed <= nights; seed++) {
      const b = bandOf(site, seed, HELD)
      rows.served.push(b.served); rows.own.push(b.own); rows.want.push(Math.round(b.own + BAND_05.pull * (b.middle - b.own)))
      rows.tour.push(b.tourM); rows.gapS.push(b.gapS); rows.jobs.push(b.jobs.length); rows.rounds.push(b.rounds)
      const N = simNightOf(S, G, site, b, seed)
      for (const key of ['skilled', 'first'] as const) {
        const E = S.evening(N, S.PLAYERS[key], seed)
        const r = per[key]
        r.cost.push(E.first.menLost + (E.first.lost ? 4 : 0))
        if (E.first.lost) r.lost++
        // Rule 11 on first attempts: nights lost after the siren sounded, and on nights that reach it the raptors it woke and those shot on the way home.
        r.menLost += E.first.menLost
        if (E.first.siren) { r.sirenMen += E.first.menLost - E.first.menAtSiren; r.sirens++; r.woke += E.first.sirenWoke; r.homeKills += E.first.kills - E.first.killsAtSiren; if (E.first.lost) r.sirenLost++ }
        const M = S.minutes(E.last)
        r.quiet.push(M.gap); r.idle.push(M.idle / M.per.length); r.men.push(E.first.menLost)
        r.min.push(E.tries.reduce((t, y) => t + y.t, 0) / 60)
        for (const e of E.first.events) for (const [cause, text] of CAUSES) if (e.text?.includes(text)) r.causes[cause] = (r.causes[cause] ?? 0) + 1
        if (E.first.dry > 0) r.dry++
        if (!E.last.lost) r.left.push(E.last.rounds)
      }
    }
    const mean = (xs: readonly number[]): number => Math.round((1000 * xs.reduce((a, b) => a + b, 0)) / Math.max(1, xs.length)) / 1000
    const pl = (r: (typeof per)['first']) => ({ cost: mean(r.cost), lost: r.lost, sirenLost: r.sirenLost, sirens: r.sirens, woke: r.woke, homeKills: r.homeKills, menLost: r.menLost, sirenMen: r.sirenMen, dry: r.dry, quiet: Math.round(median(r.quiet)), idle: mean(r.idle), men: median(r.men), min: Math.round(10 * median(r.min)) / 10, left: r.left.length ? median(r.left) : null, causes: r.causes })
    console.log(JSON.stringify({
      park: x.park, builder: x.builder, seed: x.seed, nights, served: median(rows.served), servedMin: Math.min(...rows.served), own: median(rows.own), want: median(rows.want),
      tour: median(rows.tour), gapS: median(rows.gapS), jobs: median(rows.jobs), rounds: median(rows.rounds), skilled: pl(per.skilled), first: pl(per.first),
    }))
  }
} else if (mode === 'show') {
  // One night's first attempt, line by line: show <builder> <game seed> <night seed> [first|skilled]
  const [builder, gs, ns, who] = argv.slice(1, 5) as [PlayerName, string, string, 'first' | 'skilled' | undefined]
  const S = await sim(new URL('file:///nowhere/'))
  const cut = cutOf(builder in PARK_OF ? PARK_OF[builder as keyof typeof PARK_OF]() : playGame(Number(gs), builder).park)
  const site = siteOf(cut)
  const b = bandOf(site, Number(ns), HELD)
  const E = S.evening(simNightOf(S, S.load(fileOf(builder, cut) as object), site, b, Number(ns)), S.PLAYERS[who ?? 'first'], Number(ns))
  console.log(`served ${b.served} own ${b.own} tour ${b.tourM} k ${b.k}/${b.jobs.length} rounds ${b.rounds} racks ${[...b.racks].map(([n, v]) => `${n}:${v}`).join(' ')} men ${b.men} packs ${b.packs.map((p) => `${p.kind[0]}${p.size}@${p.node}${site.lit.has(p.node) ? 'L' : ''}${p.held ? 'h' : ''}`).join(' ')}`)
  for (const e of (E.first as unknown as { events: { t: number; text: string }[] }).events) if (e.text) console.log(`${(e.t / 60).toFixed(1).padStart(5)} ${e.text}`)
} else if (mode === 'sum') {
  // The targets of the core's round six on the JSON lines `cost` printed (files named after --set or plain):
  // (a) careful < optimiser < follower in median and on 4 seeds in 5 paired by seed; (b) the first-timer's
  // cost spans 2.0 or less across the builders' medians; (c) every park loses 3 to 20 first-timer first
  // nights of 100; (d) the least any park is served; (e) the longest quiet stretch (median a park).
  type Row = { park: string; builder: string; seed: number; served: number; servedMin: number; own: number; want: number; tour: number; gapS: number
    skilled: { cost: number; lost: number; quiet: number; idle: number; men: number; min: number; sirenLost?: number; sirens?: number; woke?: number; homeKills?: number; menLost?: number; sirenMen?: number }; first: Row['skilled'] }
  // First nights lost are counted out of 100 (a file of 50 nights a park counts each twice).
  const rows: Row[] = argv.slice(1).filter((a) => a.endsWith('.jsonl')).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row & { nights?: number }))
    .map((r) => { const k = 100 / (r.nights ?? Number(opt('--nights', '100'))); return { ...r, skilled: { ...r.skilled, lost: r.skilled.lost * k, sirenLost: (r.skilled.sirenLost ?? 0) * k }, first: { ...r.first, lost: r.first.lost * k, sirenLost: (r.first.sirenLost ?? 0) * k } } })
  const of = (b: string): Row[] => rows.filter((r) => r.builder === b).sort((x, y) => x.seed - y.seed)
  const [fol, opt_, car] = [of('follower'), of('optimiser'), of('careful')]
  const q = (xs: readonly number[], f: number): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(f * (s.length - 1)))]! }
  const span = (xs: readonly number[]): string => `${q(xs, 0)}/${q(xs, 0.5)}/${q(xs, 1)}`
  for (const key of ['first', 'skilled'] as const) {
    const med = (rs: Row[]): number => q(rs.map((r) => r[key].cost), 0.5)
    const paired = (a: Row[], b: Row[]): string => {
      const pairs = a.map((r) => [r, b.find((y) => y.seed === r.seed)] as const).filter((p) => p[1])
      return `${pairs.filter(([x, y]) => x[key].cost < y![key].cost).length}/${pairs.length}`
    }
    const meds = [med(car), med(opt_), med(fol)]
    console.log(`${key.padEnd(7)} cost median careful ${meds[0]} optimiser ${meds[1]} follower ${meds[2]}; careful<optimiser ${paired(car, opt_)}, optimiser<follower ${paired(opt_, fol)}, careful<follower ${paired(car, fol)}; ` +
      `span of medians ${(Math.max(...meds) - Math.min(...meds)).toFixed(2)}`)
    for (const r of rows.filter((x) => x.builder === 'reference')) console.log(`        ${r.park.padEnd(10)} cost ${r[key].cost} lost ${r[key].lost} quiet ${r[key].quiet} s idle ${r[key].idle} men ${r[key].men} min ${r[key].min.toFixed(1)}`)
    for (const [b, rs] of [['careful', car], ['optimiser', opt_], ['follower', fol]] as const) {
      const lost = rs.map((r) => r[key].lost)
      console.log(`        ${b.padEnd(10)} cost ${span(rs.map((r) => r[key].cost))}; first nights lost min/median/max ${span(lost)}, over 20 on ${lost.filter((l) => l > 20).length}, under 3 on ${lost.filter((l) => l < 3).length}; ` +
        `quiet ${span(rs.map((r) => r[key].quiet))} s; minutes ${span(rs.map((r) => r[key].min))}`)
    }
    // Rule 11 (round seven): the share of first nights lost after the siren, and on nights that reach it the raptors it woke and those shot on the way home.
    const all = rows.filter((r) => r[key].sirens !== undefined)
    if (all.length) {
      const tot = (f: (r: Row) => number, rs: Row[] = all): number => rs.reduce((t, r) => t + f(r), 0)
      const line = (rs: Row[]): string => `lost after the siren ${(tot((r) => r[key].sirenLost!, rs) / Math.max(1, tot((r) => r[key].lost, rs))).toFixed(2)} of lost; men ${(tot((r) => r[key].sirenMen ?? 0, rs) / Math.max(1, tot((r) => r[key].menLost ?? 0, rs))).toFixed(2)} of men lost, cost ${((tot((r) => r[key].sirenMen ?? 0, rs) + 4 * tot((r) => r[key].sirenLost! / (100 / ((r as Row & { nights?: number }).nights ?? 100)), rs)) / Math.max(1, tot((r) => (r[key].menLost ?? 0) + 4 * r[key].lost / (100 / ((r as Row & { nights?: number }).nights ?? 100)), rs))).toFixed(2)} of cost; ` +
        `woke ${(tot((r) => r[key].woke!, rs) / Math.max(1, tot((r) => r[key].sirens!, rs))).toFixed(2)}, shot on the way home ${(tot((r) => r[key].homeKills!, rs) / Math.max(1, tot((r) => r[key].sirens!, rs))).toFixed(2)} raptors a night that reaches it`
      console.log(`        siren: all ${line(all)}`)
      for (const b of ['careful', 'optimiser', 'follower']) console.log(`               ${b.padEnd(9)} ${line(all.filter((r) => r.builder === b))}`)
    }
    const s33 = rows.find((r) => r.park === 'six-follower-33')
    if (s33) console.log(`        follower 33: cost ${s33[key].cost} lost ${s33[key].lost}`)
  }
  for (const [b, rs] of [['reference', of('reference')], ['careful', car], ['optimiser', opt_], ['follower', fol]] as const)
    console.log(`served ${b.padEnd(10)} median ${span(rs.map((r) => r.served))}, least ${Math.min(...rs.map((r) => r.servedMin))}; own ${span(rs.map((r) => r.own))}; want ${span(rs.map((r) => r.want))}; tour ${span(rs.map((r) => r.tour))}; pacing gap ${span(rs.map((r) => r.gapS))}`)
} else if (mode === 'why') {
  // Round six's step 1: what the band does to each builder's park on the given seeds (night seed = the
  // game's): its own raptors, the pull, the pacing's floor, and where along the walk the raptors stand.
  const spec = opt('--seeds', '13,50,60')
  const seeds = spec.includes('-') ? Array.from({ length: Number(spec.split('-')[1]) - Number(spec.split('-')[0]) + 1 }, (_, i) => Number(spec.split('-')[0]) + i) : spec.split(',').map(Number)
  const tally = new Map<string, number[][]>()
  for (const seed of seeds) {
    for (const player of ['follower', 'optimiser', 'careful'] as const) {
      const cut = cutOf(playGame(seed, player).park)
      const site = siteOf(cut)
      const b = bandOf(site, seed, HELD)
      const want = Math.round(b.own + BAND_05.pull * (b.middle - b.own))
      const inPlay = b.packs.filter((p) => p.kind !== 'door' && !p.held)
      const sum = (k: string): number => inPlay.filter((p) => p.kind === k).reduce((t, p) => t + p.size, 0)
      const cheb = (a: number, c: number): number => Math.max(Math.abs((a % 30) - (c % 30)), Math.abs(Math.floor(a / 30) - Math.floor(c / 30)))
      const along = (n: number): number | null => { const i = b.tour.findIndex((c) => cheb(c, n) <= 1); return i < 0 ? null : i / (b.tour.length - 1) }
      const thirds = [0, 0, 0]
      let off = 0
      for (const p of inPlay) { const f = along(p.node); if (f === null) off += p.size; else thirds[Math.min(2, Math.floor(f * 3))]! += p.size }
      const hunters = cut.pens.filter((p) => p.hunter)
      console.log(`seed ${seed} ${player.padEnd(9)} hunters ${hunters.map((p) => `${p.species}:${p.fence}:${p.out}`).join(' ') || 'none'}; own ${b.own} (held ${b.packs.filter((p) => p.held).reduce((t, p) => t + p.size, 0)}); ` +
        `middle ${b.middle}, pulled in ${want - b.own}, want ${want}; served ${b.served} (over ${b.served - want}): guards ${sum('guard')}, walk ${sum('walk')} in ${inPlay.filter((p) => p.kind === 'walk').length} packs, own ${sum('own')}; ` +
        `tour ${b.tourM} m, ${b.k}/${b.jobs.length} jobs, stations ${site.stations.length} (${site.stations.filter((x) => x.built).length} built), gap ${b.gapS} s; ` +
        `beside the walk by thirds ${thirds.join('/')}, off it ${off}`)
      const t = tally.get(player) ?? []
      t.push([b.own, want, b.served, b.served - want, sum('walk'), off, site.stations.length, b.tourM, b.served > want && b.own - b.packs.filter((p) => p.held).reduce((x, p) => x + p.size, 0) === 0 ? 1 : 0])
      tally.set(player, t)
    }
  }
  if (seeds.length > 3) {
    const cols = ['own', 'want', 'served', 'over', 'walk', 'off the walk', 'stations', 'tour m', 'over with nothing held']
    for (const [player, t] of tally) console.log(`means ${player.padEnd(9)} ${cols.map((c, i) => `${c} ${(t.reduce((s, r) => s + r[i]!, 0) / t.length).toFixed(i === 8 ? 2 : 1)}`).join(', ')}`)
  }
} else if (mode === 'order') {
  const n = Number(opt('--players', '60'))
  const players: PlayerName[] = ['follower', 'optimiser', 'careful']
  const served = new Map<PlayerName, number[]>(players.map((p) => [p, []]))
  const parts = new Map<PlayerName, { own: number; middle: number }[]>(players.map((p) => [p, []]))
  for (let seed = 1; seed <= n; seed++) {
    for (const player of players) {
      const b = bandOf(siteOf(cutOf(playGame(seed, player).park)), seed, HELD)
      served.get(player)!.push(b.served)
      parts.get(player)!.push({ own: b.own, middle: b.middle })
    }
  }
  const dist = (xs: readonly number[]): string => {
    const s = [...xs].sort((a, b) => a - b)
    const q = (f: number): number => s[Math.min(s.length - 1, Math.floor(f * (s.length - 1)))]!
    return `min ${s[0]} p25 ${q(0.25)} median ${q(0.5)} p75 ${q(0.75)} max ${s.at(-1)} mean ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)}`
  }
  console.log(`Raptors served by 05 rule 12 at each scripted builder's cut, seeds 1-${n} (night seed = the game's):`)
  for (const p of players) console.log(`  ${p.padEnd(9)} ${dist(served.get(p)!)}   own ${dist(parts.get(p)!.map((x) => x.own))}   middle ${dist(parts.get(p)!.map((x) => x.middle))}`)
  for (const other of ['follower', 'optimiser'] as const) {
    const over = served.get('careful')!.map((c, i) => ({ seed: i + 1, by: c - served.get(other)![i]!, c: parts.get('careful')![i]!, o: parts.get(other)![i]! })).filter((x) => x.by > 0)
    // The band serves own + pull * (middle - own): a careful park is served more only where it owns more loose raptors or its walk is longer.
    const fromWalk = over.filter((x) => x.c.middle > x.o.middle && x.c.own <= x.o.own).length
    // What the band allows: the difference of the two amounts it aims at, own + pull * (middle - own).
    const want = (x: { own: number; middle: number }): number => Math.round(x.own + BAND_05.pull * (x.middle - x.own))
    const beyond = over.filter((x) => x.by > Math.max(0, want(x.c) - want(x.o)))
    console.log(`  careful over ${other}: ${over.length} of ${n} seeds, by ${dist(over.map((x) => x.by))}; ${fromWalk} of them by a longer walk alone; ` +
      `beyond the band's own amounts on ${beyond.length}${beyond.length ? ` (seeds ${beyond.map((x) => `${x.seed}: +${x.by} against +${want(x.c) - want(x.o)}`).join(', ')})` : ''}`)
  }
}
