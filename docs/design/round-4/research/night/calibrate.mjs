// node calibrate.mjs [--seeds 40] [--only <run>]
// The measured tables behind need.md and proxy.mjs (round 4, the night's research, 2026-12-19).
//
// It plays the round-3 synthesis (../../../round-3/synthesis/sim.mjs: 05's rules 1 to 12, its skilled player and
// first-timer) on today's six parks (../../../round-3/research/parks-ipo/: the three reference parks and the three
// six-round parks at the IPO's cut), with up to three patches applied to a copy in the system's temp folder. sim.mjs
// itself is not changed. Each patch is one of the owner's rulings of 2026-12-19, played the simplest way:
//
//   ownHit      "yes you can take a hit yourself": the first raptor or charge that lands hurts the player and spends
//               no man; a man is spent only on a hit to a hurt player; hurt mends in a station or 60 s after the
//               last hit (the coordinator's Addendum 15 (3); "about 60 s quiet" is read as 60 s since the last hit).
//   addsNothing "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park": no guard at a
//               job and no raptor beside a stretch of walk. The band keeps its hold-back (rule 12: over its count,
//               the park's packs farthest from the walk sleep) and its rounds (1.6 a raptor awake, 14 at least, no
//               rack over 12). The door's pair stays, read as two of the park's own.
//   own         the park's own raptors placed on open ground instead of by their pens' back gates: n raptors in all
//               (the door's pair included), packs of `size`, each pack on a cell with no way, pen or building, at
//               `d` metres (cell centre to the nearest cell of the band's walk), packs at least `space` cells apart.
//               Where too few cells qualify, the distance band widens 24 m at a time.
//
// It prints one table and writes grid.json (every run's rows, pooled and per park) and facts.json (the six parks'
// facts at night seed 1 as proxy.mjs reads them, from the run "owned"). One process, about 4 minutes at 40 seeds.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const SIM = fileURLToPath(new URL('../../../round-3/synthesis/sim.mjs', import.meta.url))
const PARKS = fileURLToPath(new URL('../../../round-3/research/parks-ipo', import.meta.url))
const argv = process.argv.slice(2)
const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback)
const SEEDS = Number(opt('--seeds', 40))
const ONLY = opt('--only', null)

/** Replace `from` with `to` in `src`, where `from` must occur exactly once. */
function patch(src, from, to) {
  const at = src.indexOf(from)
  if (at < 0 || src.indexOf(from, at + 1) >= 0) throw new Error(`calibrate: anchor not found once in sim.mjs: ${from.slice(0, 60)}`)
  return src.slice(0, at) + to + src.slice(at + from.length)
}

const PATCHED = (() => {
  let s = readFileSync(SIM, 'utf8')
  s = patch(s, "const TIMELINES = SHOW ? [SHOW] : ['compact:first:1', 'sprawling:skilled:1', 'six-careful-60:first:1']",
    "const __cfg = JSON.parse(process.env.NIGHT_CFG || '{}')\nconst TIMELINES = []")
  // own: the park's raptors on open ground
  s = patch(s, "  for (const pen of G.park.pens) {\n    if (!pen.traits.hunter || !loose(pen)) continue",
    "  if (__cfg.own) __ownOnGround(G, best, free, quietOf, addPack, R)\n  else for (const pen of G.park.pens) {\n    if (!pen.traits.hunter || !loose(pen)) continue")
  // addsNothing: no guard, no pacing raptor
  s = patch(s, "  // a guard at every job but the one nearest the door; dark ground first\n  for (const j of jobs) {",
    "  if (!__cfg.addsNothing) for (const j of jobs) {")
  s = patch(s, "  const walks = [best.cells]\n  for (const a of ends) for (const b of ends) if (a < b) walks.push(walk(paths(G, a), b))",
    "  const walks = __cfg.addsNothing ? [] : [best.cells]\n  if (!__cfg.addsNothing) for (const a of ends) for (const b of ends) if (a < b) walks.push(walk(paths(G, a), b))")
  // what the night served, read for the grid and the facts
  s = patch(s, "    men, posted, tour: best.tour, raw: own, middle, served: count, rounds: total - over, gap,\n  }",
    "    men, posted, tour: best.tour, raw: own, middle, served: count, rounds: total - over, gap,\n    __x: __extra(G, seed, best, packs, larges, stations, racks, start, total - over, middle),\n  }")
  // ownHit
  s = patch(s, "posted: new Set(N.posted), breaking: false,", "posted: new Set(N.posted), hurt: false, hurtAt: 0, hitsTaken: 0, hitsOnHurt: 0, breaking: false,")
  s = patch(s, "  function spendMan(what) {\n",
    "  function spendMan(what) {\n    if (__cfg.ownHit) {\n      if (S.hurt && S.t - S.hurtAt >= 60) S.hurt = false\n      S.hitsTaken++\n      if (!S.hurt) { S.hurt = true; S.hurtAt = S.t; log(`${what.split(';')[0]}: it lands on you, and you are hurt`); return }\n      S.hitsOnHurt++; S.hurtAt = S.t\n    }\n")
  s = patch(s, "    const take = Math.min(rack, RULE.rifle.holds - S.rounds)", "    S.hurt = false\n    const take = Math.min(rack, RULE.rifle.holds - S.rounds)")
  s = patch(s, "      breaks: mean(F.map((S) => S.breaks)),",
    "      breaks: mean(F.map((S) => S.breaks)),\n      menMean: mean(F.map((S) => S.menLost)), lostLater: nights.filter((x) => x.E.last.lost).length, hits: mean(F.map((S) => S.hitsTaken)),\n" +
    "      x: Object.fromEntries(Object.keys(nights[0].N.__x.n).map((k) => [k, median(nights.map((y) => y.N.__x.n[k]))])),")
  s += `
// ---------- calibrate.mjs's additions ----------
function __ownOnGround(G, best, free, quietOf, addPack, R) {
  const { n, size, d, space } = __cfg.own
  const off = (x) => Math.min(...best.cells.map((c) => metres(c, x)))
  const cands = [...G.nodes.values()].filter((v) => !v.way && v.pen == null && !v.inside && free(v.id) && !quietOf(v.id))
    .map((v) => ({ id: v.id, off: off(v.id), r: R() }))
  let left = n - 2 // the door's pair is two of the park's own
  const placed = []
  for (let widen = 0; left > 0 && widen < 12; widen++) {
    const lo = Math.max(0, d[0] - widen * 24), hi = d[1] + widen * 24
    for (const c of cands.filter((c) => c.off >= lo && c.off <= hi).sort((a, b) => a.r - b.r)) {
      if (left <= 0) break
      if (placed.some((p) => cheb(p, c.id) < space)) continue
      const k = Math.min(size, left)
      addPack(c.id, k, 'own', { pen: 'ground' })
      placed.push(c.id)
      left -= k
    }
  }
}
function __extra(G, seed, best, packs, larges, stations, racks, start, rounds, middle) {
  const off = (x) => Math.min(...best.cells.map((c) => metres(c, x)))
  const awake = packs.filter((p) => p.state !== 'held')
  const sum = (xs) => xs.reduce((a, p) => a + p.size, 0)
  const reach = awake.filter((p) => off(p.node) <= RULE.carry)
  const n = {
    owned: sum(packs), awake: sum(awake), asleep: sum(packs.filter((p) => p.state === 'held')), inReach: sum(reach),
    packsInReach: reach.length, offMean: Math.round(awake.reduce((a, p) => a + off(p.node), 0) / Math.max(1, awake.length)),
    darkInReach: sum(reach.filter((p) => !G.lit0.has(p.node))), rounds, walk: best.tour, middle,
  }
  if (__cfg.factsOut && seed === 1) {
    const penOf = (p) => (p.pen && p.pen !== 'ground' ? G.park.pens.find((q) => q.name === p.pen) ?? null : null)
    const facts = {
      name: G.name,
      walkM: best.tour,
      packs: packs.filter((p) => p.kind === 'own').map((p) => ({ raptors: p.size, ground: penOf(p) ? 'pen' : 'open', groundCells: penOf(p)?.cells.length ?? null,
        lit: G.lit0.has(p.node), fromDoorM: Math.round(metres(p.node, start)), fromWalkM: Math.round(off(p.node)) })),
      large: larges.map((l) => ({ species: l.name.replace(/^the /, ''), fromDoorM: Math.round(metres(l.node, start)), fromWalkM: Math.round(off(l.node)) })),
      pens: G.park.pens.map((p) => ({ species: p.species, hunter: p.traits.hunter, large: p.traits.large, out: p.night.state !== 'held', raptors: p.traits.hunter && !p.traits.large ? p.traits.packsWhenOut * 3 : 0 })),
      stations: stations.map((s) => ({ fromDoorM: Math.round(metres(s.node, start)), fromWalkM: Math.round(off(s.node)), armoury: s.armoury })),
    }
    process.stdout.write('FACTS ' + JSON.stringify(facts) + '\\n')
  }
  return { n }
}
if (process.env.NIGHT_CFG) console.log('JSON ' + JSON.stringify(rows.map(({ N, ...r }) => r)))
`
  return s
})()

const dir = mkdtempSync(join(tmpdir(), 'night-calibrate-'))
const file = join(dir, 'sim.mjs')
writeFileSync(file, PATCHED)

/** One run: the patched sim on the six parks with `cfg`; its rows and any facts it printed. */
function run(cfg) {
  const out = execFileSync('node', [file, '--parks', PARKS, '--seeds', String(SEEDS)], {
    cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, NIGHT_CFG: JSON.stringify(cfg) },
  })
  const rows = JSON.parse(out.split('\n').find((l) => l.startsWith('JSON ')).slice(5))
  const facts = out.split('\n').filter((l) => l.startsWith('FACTS ')).map((l) => JSON.parse(l.slice(6)))
  return { rows, facts }
}

const BASE = { quiet: true }
const RUNS = [
  { name: 'today', cfg: {} },
  { name: 'today+hit', cfg: { ownHit: true } },
  { name: 'owned', cfg: { ownHit: true, addsNothing: true, factsOut: true } },
]
const NEAR = [20, 50], FAR = [50, 100]
for (const size of [2, 3, 4]) for (const [dn, d] of [['near', NEAR], ['far', FAR]]) for (const n of dn === 'near' ? [10, 16, 22, 28, 34, 40, 46, 52] : [10, 16, 22, 28, 34, 40])
  RUNS.push({ name: `ground n${n} s${size} ${dn}`, cfg: { ownHit: true, addsNothing: true, own: { n, size, d, space: 2 } }, n, size, d: dn, space: 2 })
for (const n of [10, 16, 22, 28, 34, 40]) RUNS.push({ name: `ground n${n} s2 near tight`, cfg: { ownHit: true, addsNothing: true, own: { n, size: 2, d: NEAR, space: 1 } }, n, size: 2, d: 'near', space: 1 })

const grid = []
let facts = []
const t0 = Date.now()
const pct = (x) => `${Math.round(100 * x)}`
const pad = (s, w) => String(s).padEnd(w)
console.log(`${SEEDS} night seeds a park; six parks a row (research/parks-ipo). Per player: lost = first nights lost of 100, pooled;`)
console.log('men = mean men lost on a first night, pooled; med = median of the six parks\' medians; hits = hits taken by the player, mean.')
console.log('owned / awake / asleep / reach = medians over the six parks of the raptors the park owns, the band leaves awake,')
console.log('the band holds asleep, and awake within 48 m of the walk (door pair included); rds = rounds in the night.')
console.log(pad('run', 26) + pad('owned', 6) + pad('awake', 6) + pad('sleep', 6) + pad('reach', 6) + pad('rds', 5) +
  pad('sk lost', 8) + pad('sk men', 7) + pad('sk med', 7) + pad('ft lost', 8) + pad('ft men', 7) + pad('ft med', 7) + pad('ft hits', 8) + 'ft lost by park')
for (const R of RUNS) {
  if (ONLY && !R.name.startsWith(ONLY)) continue
  const { rows, facts: f } = run({ ...BASE, ...R.cfg })
  if (f.length) facts = [...new Map(f.map((x) => [x.name, x])).values()] // seed 1 is drawn once for each player: the same night
  const by = (key) => rows.filter((r) => r.key === key)
  const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)] }
  const pooled = (key) => {
    const rs = by(key)
    return {
      lostOf100: (100 * rs.reduce((a, r) => a + r.lost, 0)) / (SEEDS * rs.length),
      menMean: rs.reduce((a, r) => a + r.menMean, 0) / rs.length,
      menMedian: med(rs.map((r) => r.men)),
      hits: rs.reduce((a, r) => a + r.hits, 0) / rs.length,
      parks: rs.map((r) => ({ park: r.park, lostOf100: (100 * r.lost) / SEEDS, menMean: r.menMean, men: r.men, left: r.left, dry: r.dry, kills: r.kills, min: r.min, gap: r.gap, idle: r.idle, inReach: r.x.inReach, rounds: r.x.rounds, walk: r.x.walk })),
    }
  }
  const x = (k) => med(by('skilled').map((r) => r.x[k]))
  const row = { run: R.name, n: R.n ?? null, size: R.size ?? null, d: R.d ?? null, space: R.space ?? null,
    owned: x('owned'), awake: x('awake'), asleep: x('asleep'), inReach: x('inReach'), rounds: x('rounds'), skilled: pooled('skilled'), firstTimer: pooled('first') }
  grid.push(row)
  console.log(pad(R.name, 26) + pad(row.owned, 6) + pad(row.awake, 6) + pad(row.asleep, 6) + pad(row.inReach, 6) + pad(row.rounds, 5) +
    pad(row.skilled.lostOf100.toFixed(1), 8) + pad(row.skilled.menMean.toFixed(2), 7) + pad(row.skilled.menMedian, 7) +
    pad(row.firstTimer.lostOf100.toFixed(1), 8) + pad(row.firstTimer.menMean.toFixed(2), 7) + pad(row.firstTimer.menMedian, 7) + pad(row.firstTimer.hits.toFixed(2), 8) +
    row.firstTimer.parks.map((p) => Math.round(p.lostOf100)).join(' '))
}
rmSync(dir, { recursive: true, force: true })
if (!ONLY) {
  // One run a line, numbers to two places: small enough to keep beside the proxy.
  const two = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)
  writeFileSync(join(HERE, 'grid.json'), `{"seeds":${SEEDS},"parks":"round-3/research/parks-ipo","made":"node calibrate.mjs","grid":[\n${grid.map((r) => JSON.stringify(r, two)).join(',\n')}\n]}\n`)
  writeFileSync(join(HERE, 'facts.json'), JSON.stringify(facts, null, 1) + '\n')
}
console.log(`${RUNS.length} runs, ${Math.round((Date.now() - t0) / 1000)} s.`)
