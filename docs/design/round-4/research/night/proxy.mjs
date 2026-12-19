// proxy.mjs: one stand-alone estimate of the night on a park, from the park's facts (round 4, 2026-12-19).
// node proxy.mjs [facts.json ...]   prints the table for the three reference parks and two invented late parks,
//                                   or for the parks in the files given (each an object or an array of objects).
// import { nightOf } from '../../research/night/proxy.mjs'; nightOf(parkFacts) -> the night (README.md has the schema).
//
// HOW EACH ESTIMATE IS DERIVED
//
// 1. Counts: exact, by rule 12 as the owner left it on 2026-12-19 (05 section 7 rule 12, less the guard at each job and
//    the raptor beside each stretch of walk; src/core/frontback/band.ts and BAND_05 for every constant). The door's pair
//    is two of the park's own, taken from the pack nearest the door (my reading: "the night adds no animal"). A pack is
//    split into packs of two at most. The band's count is own + 0.3 x (walk / 40 m - own); over it, the packs
//    farthest from the walk sleep all night. A raptor is in reach when its pack sleeps within 48 m (one earshot) of the
//    walk. A ground with `depthM` spreads its pairs evenly from `fromWalkM` to `fromWalkM + depthM`.
// 2. Rounds: exact, by rule 12: 1.6 a raptor awake (door pair included), 14 at least, 6 of them in the rifle at the door,
//    the rest on the racks of stations 96 m or more from the door, an armoury's a double share, no rack over 12, the
//    overflow on to the next rack and past the last rack not placed. "Next along the walk" is read here as the next
//    farther from the door, which the facts carry. A park may give its own `racks` (06's lodge).
// 3. Men lost, first nights lost, kills and the longest quiet stretch: read off grid.json, which calibrate.mjs measured
//    by playing the round-3 synthesis (05's rules 1 to 11 and its two scripted players) on today's six parks with the
//    owner's three rulings patched in (the player takes one hit of their own; the night adds nothing; the park's
//    raptors on open ground), 40 night seeds a park, at 10 to 52 raptors, packs of 2, 3 and 4, near (within 48 m of
//    the walk) and far, and packs 48 m apart or crowded 24 m apart. The estimate is a straight-line interpolation in
//    raptors in reach between grid rows of the same pack size (and between pack sizes), plus the crowding difference
//    measured for pairs, scaled by how crowded the park's grounds are. Below 10 in reach it interpolates to the run
//    "owned" (today's parks with only what they own: 2 in reach). Above the grid it holds the last row and says so.
//
// HOW WRONG IT CAN BE
//
// - The spread printed with each estimate is the lowest and highest of the six parks at the same facts: the same
//   raptors, placed alike, give that range on today's parks. At 40 seeds a park a count of 20 lost nights of 100 is
//   itself +-12 (binomial, 95 percent), so the park-to-park range carries that noise as well.
// - The grid is the design round's simulation, not the game. On today's night (rule 12 with the band's added raptors)
//   the sim and the core differ by more than a fifth on quiet minutes, rounds left and the first shot (gameplay's
//   01:31Z line in asks/ready.md: "the sim reads every band pack on the way as met, where the night's bot never sees
//   many of them"). The core's first nights lost were 1 of 20 on every row where the sim had 5 to 24 of 100
//   (round-3/after-verb.md, as published). Read the proxy as an ordering of parks, good to a factor of two in counts.
// - Nobody has played, in the core or by hand, a night whose raptors live in packs on open ground. The grid's open
//   ground is today's parks' empty cells; its packs are unlit; its large animals and big one are today's parks'.
// - The player's own hit is modelled as: the first landing hurts, the next before mending spends a man, mending at a
//   station or 60 s after the last hit. Large animals and the big one are not "stunned and damaged" here: they rest as
//   05 has them. Neither is built in the core.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Rule 12 and 05 section 7, as numbers (src/core/data/frontBack.ts BAND_05 at d699c6fa). */
export const RULES = {
  rifleAtDoor: 6, rifleHolds: 12, roundsPerRaptor: 1.6, minRounds: 14, pull: 0.3, metresPerRaptor: 40, packMost: 2,
  doorPair: 2, earshotM: 48, walkM: [1500, 2100], rackFromDoorM: 96, armouryShares: 2,
}

/** 05 section 8 as amended on 2026-12-19 (src/core/data/measure.ts carries the old men-lost row: 0-2 and 2-4). */
export const TARGETS = {
  men: { skilled: [0, 1], firstTimer: [1, 2] },
  lostOf100: { skilled: 5, firstTimer: 20 },
  /** 05 section 9 (c): a park the first-timer loses fewer than 3 first nights of 100 on is the window's floor. */
  firstTimerFloorOf100: 3,
  kills: { skilled: 6, firstTimer: 3 },
  quietS: 90,
}

const GRID = JSON.parse(readFileSync(new URL('./grid.json', import.meta.url), 'utf8'))

/**
 * The grid's rows for one pack size: near, packs 48 m apart (or 24 m, `tight`), sorted by raptors in reach, with the
 * run "owned" first. A row whose packs did not all fit within reach of the walk (in reach under nine tenths of the
 * raptors placed: pairs at 46 and 52) is left out, since its extra raptors stood beyond reach and its x would repeat.
 */
function rowsOf(size, tight = false) {
  const owned = GRID.grid.find((r) => r.run === 'owned')
  const rs = GRID.grid.filter((r) => r.size === size && r.d === 'near' && r.space === (tight ? 1 : 2) && r.inReach >= 0.9 * r.n).sort((a, b) => a.inReach - b.inReach)
  return rs.length ? [owned, ...rs] : []
}

/** One player's numbers from a grid row: pooled, and each of the six parks. */
function valuesOf(row, player) {
  const p = row[player]
  const parks = p.parks
  const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)] }
  return {
    lost: p.lostOf100, menMean: p.menMean, men: p.menMedian, kills: med(parks.map((x) => x.kills)), quietS: med(parks.map((x) => x.gap)),
    parks: parks.map((x) => ({ lost: x.lostOf100, menMean: x.menMean, men: x.men })),
  }
}

/** Straight-line interpolation of every number in `valuesOf` along raptors in reach. */
function along(rows, x, player) {
  if (!rows.length) return null
  let i = rows.findIndex((r) => r.inReach >= x)
  const beyond = i < 0
  if (beyond) i = rows.length - 1
  const b = rows[i], a = rows[Math.max(0, i - 1)]
  const t = beyond || b.inReach === a.inReach ? 1 : (x - a.inReach) / (b.inReach - a.inReach)
  const A = valuesOf(a, player), B = valuesOf(b, player)
  const mix = (u, v) => u + t * (v - u)
  return {
    beyond, lost: mix(A.lost, B.lost), menMean: mix(A.menMean, B.menMean), men: mix(A.men, B.men), kills: mix(A.kills, B.kills), quietS: mix(A.quietS, B.quietS),
    parks: A.parks.map((p, k) => ({ lost: mix(p.lost, B.parks[k].lost), menMean: mix(p.menMean, B.parks[k].menMean), men: mix(p.men, B.parks[k].men) })),
  }
}

const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

/**
 * The night on a park. `facts` is README.md's schema; `opts.packMost` tries another pack size than rule 12's two.
 * Returns the band's counts, the rounds, the estimates for both scripted players with their spread, and 05's targets.
 */
export function nightOf(facts, opts = {}) {
  const packMost = opts.packMost ?? RULES.packMost
  const notes = []
  const owned = sum(facts.packs, (p) => p.raptors)

  // The door's pair: two of the park's own, from the pack nearest the door.
  let doorLeft = Math.min(RULES.doorPair, owned)
  const doorPair = doorLeft
  const groups = facts.packs.map((p, i) => ({ ...p, i, left: p.raptors })).sort((a, b) => a.fromDoorM - b.fromDoorM)
  for (const g of groups) { const k = Math.min(g.left, doorLeft); g.left -= k; doorLeft -= k }
  if (owned < RULES.doorPair) notes.push(`owns ${owned} raptors: the door's pair is short`)

  // Split each group into night packs of `packMost` at most, spread over its ground.
  const packs = []
  for (const g of groups) {
    const n = Math.ceil(g.left / packMost)
    const cellsPerPack = g.ground === 'pen' ? 1 : g.groundCells ? g.groundCells / Math.max(1, n) : 4
    for (let k = 0; k < n; k++) {
      const size = Math.min(packMost, g.left - k * packMost)
      const fromWalkM = g.depthM ? g.fromWalkM + (g.depthM * (k + 0.5)) / n : g.fromWalkM
      packs.push({ group: g.name ?? `pack ${g.i + 1}`, size, fromWalkM, lit: !!g.lit, crowd: clamp((4 - cellsPerPack) / 3, 0, 1), asleep: false })
    }
  }

  // The band's count, and its one hand: over the count, the packs farthest from the walk sleep.
  const own = sum(packs, (p) => p.size)
  const middle = Math.round(facts.walkM / RULES.metresPerRaptor)
  const want = Math.round(own + RULES.pull * (middle - own))
  let count = own
  for (const p of [...packs].sort((a, b) => b.fromWalkM - a.fromWalkM)) if (count - p.size >= want) { p.asleep = true; count -= p.size }
  const awakePacks = packs.filter((p) => !p.asleep)
  const awake = doorPair + sum(awakePacks, (p) => p.size)
  const asleep = own - sum(awakePacks, (p) => p.size)
  const reachPacks = awakePacks.filter((p) => p.fromWalkM <= RULES.earshotM)
  const inReach = doorPair + sum(reachPacks, (p) => p.size)

  // Rounds follow the raptors awake (rule 12, items 12 and 14).
  const total = Math.max(RULES.minRounds, Math.round(RULES.roundsPerRaptor * awake))
  const stations = facts.stations ?? []
  let racks, placed
  if (facts.racks) {
    racks = facts.racks.slice()
    placed = RULES.rifleAtDoor + sum(racks)
    notes.push('racks as the park gives them, not rule 12\'s')
  } else {
    const holders = stations.filter((s) => s.fromDoorM >= RULES.rackFromDoorM)
    const hold = holders.length ? holders : stations
    const share = (s) => (s.armoury ? RULES.armouryShares : 1)
    const shares = sum(hold, share)
    racks = stations.map(() => 0)
    let left = total - RULES.rifleAtDoor
    for (const s of hold) { const k = Math.min(Math.round(((total - RULES.rifleAtDoor) * share(s)) / shares), left); racks[stations.indexOf(s)] = k; left -= k }
    if (left > 0 && stations.length) racks[0] += left
    let over = 0
    const along = [...hold].sort((a, b) => a.fromDoorM - b.fromDoorM)
    for (const s of [...along, ...along, ...stations.filter((x) => !hold.includes(x))]) {
      const i = stations.indexOf(s), k = racks[i] + over
      racks[i] = Math.min(k, RULES.rifleHolds)
      over = k - racks[i]
    }
    placed = total - over
    if (!stations.length) notes.push('no station: no rack, only the rifle\'s 6')
    if (over > 0) notes.push(`${over} rounds not placed: every rack is full at ${RULES.rifleHolds}`)
  }
  const rounds = stations.length || facts.racks ? placed : RULES.rifleAtDoor

  // The estimate: interpolate the grid in raptors in reach, by pack size, plus crowding.
  const sizes = reachPacks.length ? sum(reachPacks, (p) => p.size) / reachPacks.length : 2
  const crowd = reachPacks.length ? sum(reachPacks, (p) => p.crowd * p.size) / sum(reachPacks, (p) => p.size) : 0
  const s0 = clamp(Math.floor(sizes), 2, 4), s1 = clamp(Math.ceil(sizes), 2, 4), ts = s1 === s0 ? 0 : sizes - s0
  const estimate = (player) => {
    const a = along(rowsOf(s0), inReach, player), b = along(rowsOf(s1), inReach, player)
    const loose = along(rowsOf(2), inReach, player), tight = along(rowsOf(2, true), inReach, player)
    const mix = (f) => f(a) + ts * (f(b) - f(a)) + crowd * (f(tight) - f(loose))
    const parks = a.parks.map((_, k) => ({ lost: mix((v) => v.parks[k].lost), menMean: mix((v) => v.parks[k].menMean), men: mix((v) => v.parks[k].men) }))
    const span = (key) => [Math.max(0, Math.min(...parks.map((p) => p[key]))), Math.max(...parks.map((p) => p[key]))]
    return {
      men: Math.max(0, mix((v) => v.men)), menRange: span('men'), menMean: Math.max(0, mix((v) => v.menMean)), menMeanRange: span('menMean'),
      lostOf100: Math.max(0, mix((v) => v.lost)), lostRange: span('lost'), kills: mix((v) => v.kills), quietS: mix((v) => v.quietS), beyond: a.beyond || b.beyond,
    }
  }
  const skilled = estimate('skilled'), firstTimer = estimate('firstTimer')
  if (skilled.beyond) notes.push(`${inReach} in reach is beyond the measured grid: the last row is held`)

  const nearLarge = (facts.large ?? []).filter((l) => l.fromWalkM <= 24 && !l.held).length
  const within = (x, [lo, hi]) => Math.round(x) >= lo && Math.round(x) <= hi
  const targets = [
    { name: 'walk 1,500 to 2,100 m (R99)', met: facts.walkM >= RULES.walkM[0] && facts.walkM <= RULES.walkM[1] },
    { name: 'rifle at the door, 6 rounds; the rifle holds 12', met: true, why: 'rule 1; every estimate here plays it' },
    { name: 'no rack over 12, rounds never raised', met: racks.every((r) => r <= RULES.rifleHolds) && (!facts.racks || rounds <= Math.max(RULES.minRounds, Math.round(RULES.roundsPerRaptor * awake))) },
    { name: 'one hit of the player\'s own', met: true, why: 'modelled: the first landing hurts, a man goes on a hit to a hurt player' },
    { name: 'two to a pack at most (rule 12)', met: packMost <= 2 },
    { name: 'skilled loses 0 or 1 men (median)', met: within(skilled.men, TARGETS.men.skilled) },
    { name: 'first-timer loses 1 or 2 men (median)', met: within(firstTimer.men, TARGETS.men.firstTimer) },
    { name: 'skilled loses 5 first nights of 100 or fewer', met: skilled.lostOf100 <= TARGETS.lostOf100.skilled },
    { name: 'first-timer loses 20 first nights of 100 or fewer', met: firstTimer.lostOf100 <= TARGETS.lostOf100.firstTimer },
    { name: 'first-timer loses 3 or more (05 section 9 (c), the floor)', met: firstTimer.lostOf100 >= TARGETS.firstTimerFloorOf100 },
    { name: 'kills: skilled 6, first-timer 3', met: skilled.kills >= TARGETS.kills.skilled && firstTimer.kills >= TARGETS.kills.firstTimer },
    { name: 'no quiet stretch over 90 s', met: firstTimer.quietS <= TARGETS.quietS && skilled.quietS <= TARGETS.quietS },
    { name: 'large animals stunned, not killed', met: null, why: `not modelled; ${nearLarge} large animal(s) stand within 24 m of the walk` },
  ]
  return {
    name: facts.name, owned, doorPair, awake, asleep, inReach, beyond: awake - inReach, packsInReach: reachPacks.length + (doorPair ? 1 : 0),
    packSize: Math.round(sizes * 10) / 10, crowd: Math.round(crowd * 100) / 100, middle, count: want, walkM: facts.walkM,
    rounds, racks, roundsPerAwake: awake ? rounds / awake : null, roundsPerInReach: inReach ? rounds / inReach : null,
    skilled, firstTimer, targets, met: targets.filter((t) => t.met === true).length, judged: targets.filter((t) => t.met !== null).length, notes,
  }
}

// ---------------------------------------------------------------- the two invented late parks
// Each owns its raptors on two grounds (06 section 3: a safari ground and a hunt ground) and nothing else that hunts,
// with today's compact's stations, large animals and pens (facts.json) and a walk of 1,700 m. Every number here is a
// guess. `late-20` and `late-30` put each ground's gate on the walk, the ground running back from it (6 cells deep
// for the safari, 4 for the hunt). Two variants of `late-30` show what placing the same 30 does: `along`, both grounds
// long and 3 cells deep beside the walk; `beside`, both 1.5 cells deep beside it, so every pair is within 48 m;
// `crowded`, as `along` on 12 and 8 cells.
const COMPACT = () => JSON.parse(readFileSync(new URL('./facts.json', import.meta.url), 'utf8')).find((p) => p.name === 'compact')
export function latePark(name, safari, hunt, shape = 'deep') {
  const base = COMPACT()
  const g = {
    deep: [{ cells: 36, from: 12, depth: 144 }, { cells: 24, from: 12, depth: 96 }],
    along: [{ cells: 36, from: 12, depth: 72 }, { cells: 24, from: 12, depth: 72 }],
    beside: [{ cells: 36, from: 12, depth: 36 }, { cells: 24, from: 12, depth: 36 }],
    crowded: [{ cells: 12, from: 12, depth: 72 }, { cells: 8, from: 12, depth: 72 }],
  }[shape]
  return {
    ...base,
    name,
    walkM: 1700,
    packs: [
      { name: 'safari ground', raptors: safari, ground: 'open', groundCells: g[0].cells, fromDoorM: 260, fromWalkM: g[0].from, depthM: g[0].depth },
      { name: 'hunt ground', raptors: hunt, ground: 'open', groundCells: g[1].cells, fromDoorM: 620, fromWalkM: g[1].from, depthM: g[1].depth },
    ],
  }
}

// ---------------------------------------------------------------- the table
const f0 = (x) => (x === null || x === undefined ? '-' : Math.round(x))
const f1 = (x) => (x === null || x === undefined ? '-' : x.toFixed(1))
export function table(nights) {
  const head = ['park', 'owned', 'awake', 'sleep', 'reach', 'size', 'rounds', 'rd/aw', 'sk men', 'sk lost/100', 'ft men', 'ft lost/100', 'ft kills', 'quiet s', 'met']
  const rows = nights.map((n) => [
    n.name, n.owned, n.awake, n.asleep, n.inReach, n.packSize, n.rounds, f1(n.roundsPerAwake),
    `${f0(n.skilled.men)} (${f1(n.skilled.menMean)})`, `${f0(n.skilled.lostOf100)} [${f0(n.skilled.lostRange[0])}-${f0(n.skilled.lostRange[1])}]`,
    `${f0(n.firstTimer.men)} (${f1(n.firstTimer.menMean)})`, `${f0(n.firstTimer.lostOf100)} [${f0(n.firstTimer.lostRange[0])}-${f0(n.firstTimer.lostRange[1])}]`,
    f0(n.firstTimer.kills), f0(Math.max(n.skilled.quietS, n.firstTimer.quietS)), `${n.met}/${n.judged}`,
  ])
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
  return [line(head), ...rows.map(line)].join('\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = process.argv.slice(2)
  const parks = files.length
    ? files.flatMap((f) => [JSON.parse(readFileSync(f, 'utf8'))].flat())
    : [...JSON.parse(readFileSync(new URL('./facts.json', import.meta.url), 'utf8')).filter((p) => ['compact', 'sprawling', 'exposed'].includes(p.name)),
      latePark('late-20', 12, 8), latePark('late-30', 18, 12), latePark('late-30 along', 18, 12, 'along'),
      latePark('late-30 beside', 18, 12, 'beside'), latePark('late-30 crowded', 18, 12, 'crowded')]
  const nights = parks.map((p) => nightOf(p))
  console.log(table(nights))
  console.log('\nmen = median men lost on a first night (mean in brackets); lost/100 = first nights lost of 100 [lowest-highest of the six parks];')
  console.log('quiet s = the longer of the two players\' longest stretch with nothing at stake. Targets missed:')
  for (const n of nights) console.log(`  ${n.name}: ${n.targets.filter((t) => t.met === false).map((t) => t.name).join('; ') || 'none'}${n.notes.length ? ` (${n.notes.join('; ')})` : ''}`)
}
