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
import { bandOf, siteOf, type BandSite, type StepKind } from '../src/core/frontback/band.ts'
import { cutOf, type CutPark } from '../src/core/frontback/cut.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'

const argv = process.argv.slice(2)
const mode = argv[0] ?? 'port'
const opt = (name: string, fallback: string): string => (argv.includes(name) ? argv[argv.indexOf(name) + 1]! : fallback)
const SEEDS = Number(opt('--seeds', '100'))
const ROOT = new URL('../', import.meta.url)
const PARKS = new URL('docs/design/round-3/research/parks/', ROOT)
const NAMES = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60'] as const

/** sim.mjs as a module: its run cut off, its parks read from `dir`, `load` and `makeNight` exported. */
async function sim(dir: URL): Promise<{ load: (name: string) => unknown; makeNight: (G: unknown, seed: number) => SimNight; run: string }> {
  const text = readFileSync(new URL('docs/design/round-3/synthesis/sim.mjs', ROOT), 'utf8')
  const head = text.slice(0, text.indexOf('// ---------- run ----------'))
    .replace(/const DIR = new URL\([^)]*\)/, `const DIR = new URL(${JSON.stringify(dir.href)})`)
  const file = join(tmpdir(), `core-band-sim-${process.pid}-${Math.abs(hash(dir.href))}.mjs`)
  writeFileSync(file, `${head}\nexport { load, makeNight }\n`)
  const m = (await import(pathToFileURL(file).href)) as { load: (n: string) => unknown; makeNight: (G: unknown, s: number) => SimNight }
  const runFile = join(tmpdir(), `core-band-run-${process.pid}-${Math.abs(hash(dir.href))}.mjs`)
  writeFileSync(runFile, text.replace(/const DIR = new URL\([^)]*\)/, `const DIR = new URL(${JSON.stringify(dir.href)})`))
  return { ...m, run: runFile }
}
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
function compare(name: string, G: unknown, site: BandSite, makeNight: (G: unknown, s: number) => SimNight): string {
  const served: number[] = [], tours: number[] = [], rounds: number[] = []
  let diff = ''
  for (let seed = 1; seed <= SEEDS; seed++) {
    const s = makeNight(G, seed)
    const b = bandOf(site, seed)
    served.push(b.served); tours.push(b.tourM); rounds.push(b.rounds)
    const sim = { jobs: s.jobs.map((j) => [j.node, j.name]), k: s.K, tour: s.tour, served: s.served, rounds: s.rounds, racks: [...s.racks] }
    const core = { jobs: b.jobs.map((j) => [j.node, j.name]), k: b.k, tour: b.tourM, served: b.served, rounds: b.rounds, racks: [...b.racks] }
    if (!diff && !same(sim, core)) {
      const fields = (Object.keys(sim) as (keyof typeof sim)[]).filter((k) => !same(sim[k], core[k]))
      diff = `seed ${seed}: ${fields.map((f) => `${f} sim ${JSON.stringify(sim[f])} core ${JSON.stringify(core[f])}`).join('; ')}`
    }
  }
  const b1 = bandOf(site, 1)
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
    console.log(compare(name, S.load(name), siteOfFile(park), S.makeNight))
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
    console.log(compare(name, S.load(name), site, S.makeNight))
    const b = bandOf(site, 1)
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
      const b = bandOf(site, seed).jobs.map((j) => `${j.name}@${j.node}`)
      if (same(a, b)) jobsEqual++
      if (same(a.map((x) => x.split('@')[0]), b.map((x) => x.split('@')[0]))) namesEqual++
      else if (!firstDiff.length) firstDiff.push(`seed ${seed}: sim ${a.join(', ')} | core ${b.join(', ')}`)
    }
    const fileStations = file.night.stations.filter((s) => typeof s.origin === 'object').map((s) => s.node).sort((x, y) => x - y)
    console.log(`${name.padEnd(17)} lit cells ${cut.path.length} (differ ${litDiff}); pen names differ ${nameDiff}; built stations file ${fileStations.join(',')} cut ${cut.stations.filter((x) => x.building !== null).map((x) => x.cell).sort((x, y) => x - y).join(',')}; ` +
      `jobs equal (places and names) on ${jobsEqual} of ${SEEDS} seeds, names on ${namesEqual}${firstDiff.length ? `\n    first: ${firstDiff[0]}` : ''}`)
  }
} else if (mode === 'order') {
  const n = Number(opt('--players', '60'))
  const players: PlayerName[] = ['follower', 'optimiser', 'careful']
  const served = new Map<PlayerName, number[]>(players.map((p) => [p, []]))
  const parts = new Map<PlayerName, { own: number; middle: number }[]>(players.map((p) => [p, []]))
  for (let seed = 1; seed <= n; seed++) {
    for (const player of players) {
      const b = bandOf(siteOf(cutOf(playGame(seed, player).park)), seed)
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
