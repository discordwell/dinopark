// Seat A's scripted night: the night is short of rounds.
// Run from this folder: `node sim.mjs`. Flags: `--seeds N` (default 20), `--all` (every reference timeline),
// `--show park:player:seed` (one timeline, e.g. `--show exposed:first:3`).
// Stands alone: reads the six parks from ../../research/parks/ and nothing from src/.
// Every number in RULES, BAND and PLAYERS is a guess, tuned by this file's own table.
import { readFileSync } from 'node:fs'

const PARKS = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
const REFERENCE = PARKS.slice(0, 3)
const argv = process.argv.slice(2)
const flag = (f) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : null)
const SEEDS = Number(flag('--seeds')) || 20
const ALL = argv.includes('--all')
const SHOW = flag('--show')?.split(':') ?? null

// The rules of the night (design section 7).
const RULES = {
  startRounds: 6, //        the rifle the claw's man dropped at the door
  carry: 12, //             the rifle holds 12; a rack keeps what does not fit
  holdS: 3, //              a job's hold
  hornCells: 3, //          a job's horn calls every feeding pack within 3 cells (72 m)
  crouchSeen: 0.1, //       a feeding pack sees you crouched beside it, per lit cell
  charge: [0.5, 0.1], //    a loose large animal charges once as you pass its ground: unseen / seen or crouched
  strikeAfter: [30, 90], //  the big one answers the second lamp's horn and the last one's, this many seconds outside later
  strikeCall: 30, //        its call comes this long before it does; a station that near is a way out of it
  waitS: 45, //             a feeding pack on your way moves off if you wait this long out of its sight
  strikeHits: 3, //         hits that turn the big one until its next strike
  heavyShells: 3, //        the armoury's heavy gun; one shell turns the big one
  detail: 5, //             the detail after the claw
  withYou: 3, //            at the door; the rest wait one to a station, farthest first
}
// The band (design section 8): what the generator moves so every park lands in one band.
const BAND = {
  walkM: 1500, //           jobs are added round the park until the tour through them is this long (04: 1,500-2,100 m)
  jobs: [5, 9], //          jobs on the map, fewest and most
  spare: 2, //              the shelter needs all but two of them
  ratio: 0.75, //           rounds on rifle and racks against what shooting every guard and strike would take (skilled)
  walkPack: [1, 1, 1, 2, 2, 3], // the director's pack on a walk, drawn from these sizes...
  quietCap: 40, //          ... put beside the way ahead after this many seconds with nothing seen (none while
  //                          the rifle is empty or nobody is with you: then it is a body)
  rhythm: ['pack', 'pack', 'body'], // what the director puts on the way, in turn
  bodyRounds: 2, //         ... a body is a keeper's, by his handlamp, a cell or two off the way, with 2 rounds
  firstAt: 45, //           the first raptor, alone, comes for you this many seconds after the map
  jobEyes: 3, //            at most this many raptors answer a job's horn; the band holds the rest
  clearOfDoor: 3, //        no pack within 3 cells of the door but that one
}
const PLAYERS = {
  skilled: { key: 'skilled', acc: 0.8, ambush: 0.1, plans: true, reserve: 2, notice: 1, pace: 1 },
  first: { key: 'first-timer', acc: 0.55, ambush: 0.1, plans: false, reserve: 0, notice: 0.85, pace: 1.25 }, // pace: walking time, with looking at the map
}
const NAMES = ['Reyes', 'Lindqvist', 'Mbeki', 'Tan', 'Kowalski', 'Haddad', 'Novak']

// ---------- the park as a graph ----------
function load(name) {
  const park = JSON.parse(readFileSync(new URL(`../../research/parks/${name}.json`, import.meta.url), 'utf8'))
  const nodes = new Map(park.graph.nodes.map((n) => [n.id, n]))
  const adj = new Map(park.graph.nodes.map((n) => [n.id, []]))
  for (const e of park.graph.edges) if (e.open !== false) adj.get(e.a).push([e.b, e.s]), adj.get(e.b).push([e.a, e.s])
  return { name, park, nodes, adj }
}
const col = (c) => c % 30
const row = (c) => Math.floor(c / 30)
const cheb = (a, b) => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b)))
const ring = (W, c, r) => {
  const out = []
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const x = col(c) + dx, z = row(c) + dz
    if ((dx || dz) && x >= 0 && x < 30 && z >= 0 && z < 20 && W.nodes.has(z * 30 + x)) out.push(z * 30 + x)
  }
  return out
}
const lit = (W, c) => { const w = W.nodes.get(c)?.way; return w === 'path' || w === 'both' } // the guest path is the lit way

// Fewest seconds from `from` to `to`; `banned` cells are not entered; `slow` cells cost double (crouched).
function route(W, from, to, banned = null, slow = null) {
  const best = new Map([[from, 0]]), back = new Map(), heap = [[0, from]]
  const up = (i) => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const down = (i) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) return; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } }
  while (heap.length) {
    const [d, at] = heap[0], last = heap.pop()
    if (heap.length) heap[0] = last, down(0)
    if (d > best.get(at)) continue
    if (at === to) break
    for (const [n, s] of W.adj.get(at)) {
      if (banned?.has(n) && n !== to) continue
      const cost = d + (slow?.has(n) ? 2 * s : s)
      if (cost < (best.get(n) ?? Infinity)) best.set(n, cost), back.set(n, at), heap.push([cost, n]), up(heap.length - 1)
    }
  }
  if (!best.has(to)) return null
  const cells = [to]
  while (cells[0] !== from) cells.unshift(back.get(cells[0]))
  return { cells, secs: best.get(to) }
}
const edgeSecs = (W, a, b) => W.adj.get(a).find(([n]) => n === b)[1]
function rng(seed) { let s = seed >>> 0; return () => ((s = (s + 0x6d2b79f5) >>> 0), (((s ^ (s >>> 15)) * (1 | s) ^ ((s ^ (s >>> 7)) * (61 | s))) >>> 0) / 4294967296) }

// ---------- the night a park makes ----------
function generate(W, seed) {
  const { park } = W
  const rand = rng(seed * 101 + 7)
  const start = park.places.start, wayOut = park.places.wayOut
  W.reach ??= (() => { const seen = new Set([start]), todo = [start]; while (todo.length) for (const [n] of W.adj.get(todo.pop())) if (!seen.has(n)) seen.add(n), todo.push(n); return seen })()
  const secs = (a, b) => route(W, a, b).secs
  // Refuges: the stations the player built. A park with none (a Series A park) has the ones the cut supplied.
  const built = park.night.stations.filter((s) => s.origin?.building !== undefined)
  const refuges = (built.length ? built : park.night.stations).filter((s) => W.reach.has(s.node)).map((s) => s.node)
  const armouries = park.buildings.filter((b) => b.armoury && refuges.includes(b.night?.node)).map((b) => b.night.node)
  // Jobs: a relay at each pen's front, a feed gate at its back, a valve at each keeper yard, a breaker in each refuge.
  const cand = []
  for (const p of park.pens) cand.push({ node: p.viewingSpot.node, kind: 'relay', name: p.name })
  for (const p of park.pens) cand.push({ node: p.keeperGate.node, kind: 'gate', name: `${p.name}'s back gate` })
  for (const b of park.buildings) if (b.kind === 'yard') cand.push({ node: b.door.node, kind: 'valve', name: `the yard by ${nearestPen(park, b.door.node)}` })
  for (const r of refuges) cand.push({ node: r, kind: 'breaker', name: `station ${refuges.indexOf(r) + 1}` })
  const pool = cand.filter((c, i) => cheb(c.node, start) >= 4 && W.reach.has(c.node) && c.node !== wayOut && cand.findIndex((d) => d.node === c.node) === i)
  // Spread round the park, farthest from the door and from each other first, until the tour is long enough.
  // A tour: from the door to the nearest job left, `take` of them, then to the way out (the walk a player who
  // always goes to the nearest job would walk).
  const jobs = [], tourOf = (js, take = js.length) => { const t = [start], left = [...js]; while (left.length && t.length <= take) { left.sort((a, b) => secs(t.at(-1), a.node) - secs(t.at(-1), b.node)); t.push(left.shift().node) } return [...t, wayOut] }
  const tourM = (t) => t.slice(1).reduce((m, c, i) => m + (route(W, t[i], c).cells.length - 1) * 24, 0)
  while (pool.length > jobs.length && jobs.length < BAND.jobs[1] && (jobs.length < BAND.jobs[0] || tourM(tourOf(jobs, jobs.length - BAND.spare)) < BAND.walkM)) {
    const far = (c) => Math.min(cheb(c.node, start) * 0.8, ...jobs.map((j) => cheb(j.node, c.node))) + (c.kind === 'relay' ? 1 : 0) + rand() * 0.5
    jobs.push(pool.filter((c) => !jobs.includes(c)).sort((a, b) => far(b) - far(a))[0])
  }
  const M = jobs.length, K = M - BAND.spare, tour = tourOf(jobs, K)
  const packs = []
  const free = (c) => W.reach.has(c) && !W.nodes.get(c).inside && cheb(c, start) > BAND.clearOfDoor && !packs.some((p) => p.node === c)
  const near = (c, r) => ring(W, c, r).filter(free)
  const pick = (cells) => { const dark = cells.filter((n) => !lit(W, n)); const from = dark.length ? dark : cells; return from[Math.floor(rand() * Math.min(3, from.length))] }
  // The park's own hunters: a loose exhibit's pack feeds at the nearest keeper yard (the larder), else at its pen's back.
  const yards = park.buildings.filter((b) => b.kind === 'yard').map((b) => b.door.node)
  for (const p of park.pens.filter((p) => p.traits.hunter && p.night.state === 'loose' && p.traits.role === 'fodder')) {
    const home = [...yards].sort((a, b) => cheb(a, p.keeperGate.node) - cheb(b, p.keeperGate.node))[0] ?? p.keeperGate.node
    const spot = pick(near(home, 2))
    if (spot !== undefined) packs.push({ node: spot, size: 3, species: p.species, role: 'larder', at: `the larder by ${nearestPen(park, home)}` })
  }
  // A guard at each job, one to three raptors; the job nearest the door gets at most two.
  const byDoor = [...jobs].sort((a, b) => secs(start, a.node) - secs(start, b.node))
  const sizes = Array.from({ length: M }, (_, i) => [1, 2, 3][i % 3]).sort(() => rand() - 0.5)
  if (sizes[0] === 3) sizes.push(sizes.shift())
  byDoor.forEach((j, i) => {
    if (packs.some((p) => cheb(p.node, j.node) <= 2)) return
    const spot = pick(near(j.node, 2))
    if (spot !== undefined) packs.push({ node: spot, size: sizes[i], species: 'velociraptor', role: 'guard', at: j.name })
  })
  // The band's eyes: the park's own packs that feed at no job sleep in their larder tonight; the walks get
  // what is left of the band's eyes, put on them as they are walked (the director, in play).
  for (const p of packs) if (p.role === 'larder' && !jobs.some((j) => cheb(j.node, p.node) <= RULES.hornCells)) p.held = true
  for (const j of jobs) { let n = 0; for (const p of packs.filter((p) => !p.held && cheb(j.node, p.node) <= RULES.hornCells)) if ((n += p.size) > (j === byDoor[0] ? 2 : BAND.jobEyes)) p.held = true }
  const tonight = packs.filter((p) => !p.held)
  const guardEyes = tonight.reduce((n, p) => n + p.size, 0)
  // Loose large animals hold their pens' ground. They cannot be shot.
  const large = park.pens.filter((p) => p.night.state === 'loose' && p.traits.role === 'large').map((p) => {
    const cells = p.cells.filter((c) => W.nodes.has(c))
    return { node: cells[Math.floor(cells.length / 2)] ?? p.viewingSpot.node, species: p.species, name: p.name }
  })
  // Rounds on racks: a share of what a skilled player would fire at every guard of the jobs needed and every strike.
  // The walks pay for themselves: the director brings brass to them as well as eyes (in play).
  const need = (guardEyes * K / M + 1 + 2 * RULES.strikeHits) / PLAYERS.skilled.acc
  const supply = Math.max(RULES.startRounds + 4, Math.round(BAND.ratio * need))
  const rackRounds = supply - RULES.startRounds
  const stocked = refuges.filter((r) => cheb(r, start) >= 4)
  const shares = stocked.map((r) => (armouries.includes(r) ? 2 : 1)), whole = shares.reduce((a, b) => a + b, 0)
  const racks = new Map()
  let given = 0
  stocked.forEach((r, i) => { const n = i === stocked.length - 1 ? rackRounds - given : Math.round((rackRounds * shares[i]) / whole); racks.set(r, n), (given += n) })
  const menAt = new Map([...refuges].sort((a, b) => cheb(b, start) - cheb(a, start)).slice(0, RULES.detail - RULES.withYou).map((r) => [r, 1]))
  return { start, wayOut, K, M, jobs, packs: tonight, large, refuges: new Set(refuges), racks, menAt,
    armouries: new Set(armouries), menWithYou: RULES.detail - menAt.size, supply, tourM: tourM(tour) }
}
function nearestPen(park, c) { return [...park.pens].sort((a, b) => cheb(a.viewingSpot.node, c) - cheb(b.viewingSpot.node, c))[0].name }

// ---------- one night, one player ----------
function play(W, N, P, seed) {
  const rand = rng(seed * 31 + (P.plans ? 1 : 2))
  const S = { at: N.start, t: 0, rounds: RULES.startRounds, men: N.menWithYou, heavy: 0, lamps: 0, done: new Set(), left: new Set(),
    racks: new Map(N.racks), menAt: new Map(N.menAt), clock: 0, T: 0, armed: false, lost: false, out: false,
    passed: new Set(), causes: {}, shots: 0, kills: 0, menLost: 0, dryCount: 0, dry: false, lastThreat: 0, quiet: 0, firstShot: null, strikes: 0, events: [], names: [...NAMES] }
  const packs = N.packs.map((p) => ({ ...p })), large = N.large.map((l) => ({ ...l })), bodies = new Map()
  const live = () => packs.filter((p) => !p.gone)
  const zone = (p) => (p.zone ??= new Set([p.node, ...ring(W, p.node, 1).filter((n) => lit(W, n))]))
  // A decision is a point with two open courses after which the night differs (the inventory's definition);
  // a hard one is where the courses cost about the same.
  const say = (text, decided = null, real = false, hard = false) => { S.events.push({ t: S.t, text, decided, real, hard: real && hard, rounds: S.rounds, men: S.men }) }
  const mark = () => { if (S.t - S.lastThreat > S.quiet) (S.quiet = S.t - S.lastThreat), (S.quietEnd = S.t); S.lastThreat = S.t }
  const sense = (c) => { let any = false; for (const p of live()) if (cheb(p.node, c) <= 2) (p.met = true), (any = true); for (const l of large) if (cheb(l.node, c) <= 2) any = true; if (any) mark() }
  const nextT = () => RULES.strikeAfter[0] + rand() * (RULES.strikeAfter[1] - RULES.strikeAfter[0])
  const fire = (hitsWanted, acc) => {
    let hits = 0, shots = 0
    while (hits < hitsWanted && S.rounds > 0) { S.rounds--, shots++, S.shots++; if (rand() < acc) hits++ }
    if (shots) S.firstShot ??= S.t
    if (S.rounds === 0 && hits < hitsWanted && !S.dry) (S.dry = true), S.dryCount++ // the click: empty, and it is still coming
    S.t += 2 + shots
    return { hits, shots }
  }
  const loseMan = (what) => {
    if (S.men <= 0) { S.lost = true; say(`${what} lands with nobody left: the night is lost`); return }
    S.men--, S.menLost++, (S.t += 4), (S.causes[what] = (S.causes[what] ?? 0) + 1)
    say(`${S.names.shift()} steps in front of ${what} and is taken`)
  }
  const fight = (p, acc, how) => {
    p.met = p.fought = p.gone = true
    mark(); S.t += 4
    const { hits, shots } = fire(p.size, acc)
    S.kills += hits
    say(`${how}: ${p.size} raptor${p.size > 1 ? 's' : ''} at ${p.at}, ${shots} shot${shots === 1 ? '' : 's'}, ${hits} down`)
    if (hits < p.size) loseMan(p.size - hits > 1 || !hits ? 'the pack' : 'the last one')
  }
  const enterRefuge = (c) => {
    S.t += 8
    const rack = S.racks.get(c) ?? 0, take = Math.min(rack, RULES.carry - S.rounds), man = S.menAt.get(c) ?? 0
    if (take) S.rounds += take, S.racks.set(c, rack - take), (S.dry = false)
    if (man) S.men += man, S.menAt.delete(c)
    const heavy = N.armouries.has(c) && !S.heavy && !S.hadHeavy
    if (heavy) (S.heavy = RULES.heavyShells), (S.hadHeavy = true)
    say(`in a station${take ? `, took ${take} (${rack - take} left on its rack)` : rack ? ', the rifle is full' : ', its rack is bare'}${man ? ', a member waiting there joins' : ''}${heavy ? ', the heavy gun' : ''}`)
  }
  // The big one: it finds you after so long outside; a refuge loses it, three hits or a heavy shell turn it, or a man pays.
  const strike = () => {
    S.strikes++, mark()
    // Its call lights the nearest station on the board, and the shelter once it is open.
    const run = [...N.refuges, ...(S.lamps >= N.K ? [N.wayOut] : [])].map((c) => route(W, S.at, c)).filter((r) => r && r.secs <= RULES.strikeCall).sort((a, b) => a.secs - b.secs)[0]
    const seesRun = !!run
    const can = { refuge: !!seesRun, heavy: S.heavy > 0, shoot: S.rounds > 0, pay: S.men > 1 }
    const real = Object.values(can).filter(Boolean).length >= 2, hard = can.pay && can.shoot && S.rounds <= Math.ceil(RULES.strikeHits / P.acc) + 3
    const enough = S.rounds >= Math.ceil(RULES.strikeHits / P.acc)
    const choice = can.refuge ? 'refuge' : can.heavy ? 'heavy' : !P.plans ? (can.shoot ? 'shoot' : 'pay') : enough || S.men <= 1 ? 'shoot' : 'pay'
    S.armed = false
    if (choice === 'refuge') { S.t += run.secs, (S.at = run.cells.at(-1)); say(`the big one's call: ran ${Math.round(run.secs)} s for ${S.at === N.wayOut ? 'the shelter' : 'a station'}`, 'run', real, real); if (S.at !== N.wayOut) enterRefuge(S.at); return 'refuge' }
    if (choice === 'heavy') { S.heavy--, (S.t += 4); say('the big one comes: one heavy shell turns it', 'heavy shell', real); return }
    if (choice === 'pay') { say(S.rounds ? `the big one comes; kept the ${S.rounds} rounds` : 'the big one comes, and the rifle is dry', S.rounds ? 'let it come' : null, real, hard); loseMan('the big one'); return }
    const { hits, shots } = fire(RULES.strikeHits, P.acc)
    say(`the big one comes: ${shots} shots, ${hits} hit${hits >= RULES.strikeHits ? ', it turns away' : ''}`, 'shoot it', real, hard)
    if (hits < RULES.strikeHits) loseMan('the big one')
  }

  // What a round and a man are worth to this player now, in seconds of walking.
  const roundV = (ahead) => (S.rounds < ahead + P.reserve ? 35 : 18)
  const manV = () => (S.men <= 1 ? 600 : 150)
  const expect = (size, ambush) => size / (P.acc + (ambush ? P.ambush : 0))
  const payFor = (list, ambush, ahead, rounds = S.rounds) => {
    let r = rounds, cost = 0
    for (const p of list) { const e = expect(p.size, ambush); if (r >= e) (r -= e), (cost += e * roundV(ahead)); else (cost += r * roundV(ahead) + manV()), (r = 0) }
    return { cost, left: r }
  }
  // A pack near an unfinished job is that job's: its horn will call it.
  const nearJob = (p, to) => !S.done.has(to) && N.jobs.some((j) => j.node === to) && cheb(p.node, to) <= RULES.hornCells
  const guardsAt = (c) => live().filter((p) => cheb(p.node, c) <= RULES.hornCells)
  const eyesOf = (list) => list.reduce((n, p) => n + p.size, 0)

  // A leg: the plain way and shoot what is on it, the plain way crouched past it, or the dark way round it.
  function plan(to, ahead) {
    const plain = route(W, S.at, to)
    const on = live().filter((p) => plain.cells.some((c) => zone(p).has(c)) && cheb(p.node, to) > RULES.hornCells)
    const largeOn = (cells) => large.filter((l) => !l.rested && cells.some((c) => cheb(c, l.node) <= 1)).length
    const shoot = payFor(on, true, ahead)
    const opts = [{ how: 'shoot', r: plain, packs: on, cost: plain.secs + shoot.cost + largeOn(plain.cells) * 0.5 * manV(), left: shoot.left }]
    if (on.length) {
      const slow = new Set(on.flatMap((p) => [...zone(p)]))
      const low = route(W, S.at, to, null, slow)
      if (!on.some((p) => low.cells.includes(p.node))) {
        const risk = on.reduce((n, p) => n + (1 - (1 - RULES.crouchSeen) ** low.cells.filter((c) => zone(p).has(c)).length) * payFor([p], false, ahead).cost, 0)
        opts.push({ how: 'crouch', r: low, packs: on, slow, cost: low.secs + risk + largeOn(low.cells) * 0.2 * manV(), left: S.rounds })
      }
      const banned = new Set([...live().flatMap((p) => (cheb(p.node, to) > RULES.hornCells ? [...zone(p)] : [])), ...large.flatMap((l) => [l.node, ...ring(W, l.node, 1)])])
      banned.delete(S.at)
      const dark = route(W, S.at, to, banned)
      if (dark) opts.push({ how: 'go round', r: dark, packs: [], cost: dark.secs, left: S.rounds })
    }
    return opts.sort((a, b) => a.cost - b.cost)
  }

  // Walk a way cell by cell; the park answers each cell.
  function walk(cells) {
    const slow = new Set(), shoot = new Set()
    for (let i = 1; i < cells.length; i++) {
      if (!S.firstDone && S.t >= BAND.firstAt) {
        S.firstDone = true
        say('one raptor comes out of the dark ahead, in view before it leaps')
        fight({ size: 1, at: 'the first walk' }, P.acc, 'stood')
        if (S.lost) return
      }
      // The director: after so long with nothing to decide, the way ahead gets a pack beside it, out of sight.
      if ((S.lamps >= 1 || S.t >= 90) && S.t - Math.max(S.lastThreat, S.directedAt ?? 0) >= BAND.quietCap && cells.length - i >= 3) {
        S.directedAt = S.t
        const at = cells[i + 2]
        // A job's horn would call it: only where that job's eyes stay within the band's three.
        const size = BAND.walkPack[Math.floor(rand() * BAND.walkPack.length)]
        const hornOk = (n) => N.jobs.every((j) => S.done.has(j.node) || cheb(j.node, n) > RULES.hornCells || eyesOf(guardsAt(j.node)) + size <= BAND.jobEyes)
        const spots = ring(W, at, 1).filter((n) => W.reach.has(n) && !W.nodes.get(n).inside && !cells.includes(n) && !N.refuges.has(n) && hornOk(n) && !packs.some((p) => p.node === n) && cheb(n, N.start) > BAND.clearOfDoor)
        // Beside a lit way it feeds in the dark, where the lit way shows you to it; on a dark way it feeds on the way.
        // A body lies a cell or two off the way, in the dark.
        const dark = spots.filter((n) => !lit(W, n))
        // With nobody of the detail left with you, or an empty rifle, the next thing is a body, never a pack
        // (R110's "a little bit easier").
        const what = S.men === 0 || S.rounds === 0 ? 'body' : BAND.rhythm[(S.directed = (S.directed ?? -1) + 1) % BAND.rhythm.length]
        if (what === 'body') {
          const off = ring(W, cells[i + 2], 2).filter((n) => !lit(W, n) && !cells.includes(n) && W.reach.has(n) && !W.nodes.get(n).inside && !bodies.has(n))
          if (off.length) bodies.set(off[Math.floor(rand() * off.length)], BAND.bodyRounds)
        }
        const from = what === 'body' ? [] : lit(W, at) ? (dark.length ? dark : spots) : hornOk(at) && !packs.some((p) => p.node === at) ? [at] : spots
        if (from.length) packs.push({ node: from[Math.floor(rand() * from.length)], size, role: 'walk', at: `the walk by ${nearestPen(W.park, at)}` })
      }
      // A job's eyes, seen from two cells off: fight them here, from the dark, or leave the job for another.
      const job = N.jobs.find((j) => j.node === cells.at(-1) && !S.done.has(j.node))
      if (job && !job.looked && guardsAt(job.node).length && (cheb(cells[i], job.node) <= 2 || guardsAt(job.node).some((p) => cells.slice(i, i + 2).some((n) => zone(p).has(n))))) {
        job.looked = true
        if (look(job) === 'leave') return 'left'
        if (S.lost) return
      }
      // Eyes ahead: decide what this pack costs before it sees you.
      for (const p of live()) {
        if (p.decided || nearJob(p, cells.at(-1)) || !cells.slice(i, i + 2).some((n) => zone(p).has(n))) continue
        p.decided = true
        const how = meet(p, cells, i)
        if (how === 'shoot') shoot.add(p)
        if (how === 'crouch') for (const n of zone(p)) slow.add(n)
        if (how === 'go round') cells.splice(i, cells.length, ...S.reroute.slice(1)), (S.reroute = null)
        if (S.lost || S.at !== cells[i - 1]) return // lost, or the big one came while waiting and you ran
      }
      // A lit station beside the way, with brass on its rack: go in, or keep on (the first-timer; the skilled plans racks).
      if (!P.plans) for (const r of N.refuges) {
        if (cells.includes(r) || cheb(r, S.at) > 2 || !(S.racks.get(r) > 0) || S.rounds > RULES.carry - 4 || S.passed.has(r)) continue
        S.passed.add(r)
        const go = rand() < (S.rounds <= 3 ? 0.8 : 0.4)
        say(`a lit station ${cheb(r, S.at)} cells off, brass on its rack`, go ? 'go in' : 'keep on', true)
        if (!go) continue
        walk(route(W, S.at, r).cells)
        if (S.lost) return
        if (S.at === r) enterRefuge(r)
        return
      }
      // A handlamp in the dark off the way: a body with rounds on it. Go for it, or keep on.
      for (const [b, n] of bodies) {
        if (cells.includes(b) || cheb(b, S.at) > 2 || S.rounds > RULES.carry - n || (S.passed.has(b) && S.rounds > 0)) continue
        const there = route(W, S.at, b), back = route(W, b, cells.at(-1)), on = route(W, S.at, cells.at(-1))
        const extra = there.secs + back.secs - on.secs
        if (extra > 120) continue
        mark()
        const go = P.plans ? extra < n * roundV(eyesOf(guardsAt(cells.at(-1)))) || S.rounds === 0 : S.rounds <= 3 ? rand() < 0.8 : rand() < 0.35
        say(`a handlamp ${Math.round(extra)} s off the way`, go ? 'go for the body' : 'leave the body', extra >= 8)
        if (!go) { S.passed.add(b); continue }
        bodies.delete(b)
        walk(there.cells)
        if (S.lost) return
        S.rounds += n, (S.dry = false), (S.t += 3)
        say(`took ${n} rounds off a keeper's body`)
        return
      }
      const c = cells[i]
      const s = edgeSecs(W, S.at, c) * (slow.has(c) ? 2 : 1) * P.pace
      S.t += s, (S.at = c)
      sense(c)
      if (S.armed && !N.refuges.has(c) && (S.clock += s) >= S.T) { if (strike() === 'refuge' || S.lost) return }
      for (const p of live()) {
        if (!zone(p).has(c) || (nearJob(p, cells.at(-1)) && i === cells.length - 1)) continue
        if (shoot.has(p)) { fight(p, P.acc + P.ambush, 'shot first, from the dark'); continue }
        if (slow.has(c) && c !== p.node && rand() >= RULES.crouchSeen) continue
        fight(p, P.acc, slow.has(c) ? 'seen while crouched' : 'walked into its sight')
      }
      if (S.lost) return
      for (const l of large) {
        if (!l.noticed && cells.slice(i, i + 3).some((x) => cheb(x, l.node) <= 1)) (l.noticed = true), (l.seen = rand() < P.notice)
        if (l.rested || l.passed || cheb(c, l.node) > 1) continue
        l.passed = true
        if (rand() >= RULES.charge[slow.has(c) || l.seen ? 1 : 0]) continue
        l.rested = true, mark()
        say(`the ${l.species} at ${l.name} charges`)
        loseMan(`the ${l.species}`)
        if (S.lost) return
      }
    }
  }
  // Eyes ahead: shoot it first from the dark, crouch past it, or go round it. The first-timer may miss the eyes.
  function meet(p, cells, i) {
    const seen = P.plans || rand() < P.notice
    if (!seen) return 'unseen'
    mark(), (p.met = true)
    const to = cells.at(-1), ahead = eyesOf(guardsAt(to))
    const rest = cells.slice(i - 1)
    const crouchOk = !rest.slice(0, 4).includes(p.node)
    const banned = new Set([...zone(p)]), round = route(W, S.at, to, banned)
    const plainSecs = route(W, S.at, to).secs
    const opts = []
    if (S.rounds > 0) opts.push({ how: 'shoot', cost: payFor([p], true, ahead).cost })
    if (crouchOk) opts.push({ how: 'crouch', cost: rest.filter((c) => zone(p).has(c)).length * 8 + (1 - (1 - RULES.crouchSeen) ** 2) * payFor([p], false, ahead).cost })
    if (round && round.secs - plainSecs < 150) opts.push({ how: 'go round', cost: round.secs - plainSecs, r: round })
    opts.push({ how: 'wait', cost: RULES.waitS })
    if (!opts.length) return 'none'
    let pickd
    if (P.plans) pickd = [...opts].sort((a, b) => a.cost - b.cost)[0]
    else {
      const has = (h) => opts.find((o) => o.how === h)
      pickd = (S.rounds >= p.size + 2 || !has('crouch')) && has('shoot') && (S.rounds >= p.size + 2 || rand() < 0.5) ? has('shoot')
        : has('crouch') && rand() < 0.75 ? has('crouch') : rand() < 0.5 ? has('go round') ?? has('wait') : has('wait')
    }
    const sorted = [...opts].sort((a, b) => a.cost - b.cost)
    const real = opts.length >= 2, hard = real && sorted[1].cost - sorted[0].cost <= Math.max(25, 0.6 * sorted[0].cost)
    say(`${p.size} pair${p.size > 1 ? 's' : ''} of eyes ahead, ${S.rounds} in the rifle${pickd.how === 'crouch' ? ': crouched past' : pickd.how === 'go round' ? `: went round, ${Math.round(pickd.cost)} s longer` : pickd.how === 'wait' ? `: waited in the dark until it moved off` : ''}`, pickd.how, real, hard)
    if (pickd.how === 'go round') S.reroute = pickd.r.cells
    if (pickd.how === 'wait') { S.t += RULES.waitS * P.pace, mark(); if (S.armed) S.clock += RULES.waitS * P.pace; p.gone = true; if (S.armed && S.clock >= S.T) strike() } // watched it the whole time
    return pickd.how
  }
  // At a job: count the eyes, count the brass; fight here, or leave it for another job.
  function look(job) {
    const guards = guardsAt(job.node), eyes = eyesOf(guards)
    const seen = P.plans || rand() < P.notice
    if (!seen) return 'unseen'
    mark()
    const others = N.jobs.filter((j) => !S.done.has(j.node) && j.node !== job.node && !S.left.has(j.node)).length
    const canLeave = others >= N.K - S.lamps, canShoot = S.rounds > 0
    const leave = canLeave && (P.plans ? S.rounds < expect(eyes, true) - 1 : eyes > S.rounds + 1)
    const hard = canLeave && canShoot && Math.abs(S.rounds - expect(eyes, true)) <= 2
    say(`${eyes} pair${eyes > 1 ? 's' : ''} of eyes round ${job.name}, ${S.rounds} in the rifle`, leave ? 'leave it' : canShoot ? 'fight here' : 'go in dry', canLeave && (canShoot || leave), hard)
    if (leave) { S.left.add(job.node); return 'leave' }
    if (canShoot) for (const p of guards) { fight(p, P.acc + P.ambush, 'shot first, from the dark'); if (S.lost) return }
    return 'fight'
  }
  function atJob(job) {
    for (const p of guardsAt(job.node)) { fight(p, P.acc, 'the horn calls them'); if (S.lost) return }
    S.t += RULES.holdS, S.done.add(job.node), S.lamps++
    if (S.lamps === 2 || S.lamps === N.K) (S.armed = true), (S.T = nextT()), (S.clock = 0)
    say(`${job.kind} at ${job.name}: lamp ${S.lamps} of ${N.K}`)
  }
  // Where next. The skilled weighs every job, rack and the shelter; the first-timer follows the lead.
  function choose() {
    const jobsLeft = N.jobs.filter((j) => !S.done.has(j.node))
    const racks = [...S.racks].filter(([c, n]) => (n > 0 && S.rounds < RULES.carry - 2) || S.menAt.has(c)).map(([c]) => c)
    if (!P.plans) {
      const near = (cs) => cs.sort((a, b) => route(W, S.at, a).secs - route(W, S.at, b).secs)[0]
      const rack = near(racks.filter((c) => S.racks.get(c) > 0))
      if (S.lamps >= N.K) return { to: N.wayOut, why: 'the lead, to the shelter' }
      const man = near([...S.menAt.keys()])
      if (S.men <= 1 && man !== undefined) return { to: man, why: 'the lead, to a station with a member in it' }
      // The board lights the two nearest jobs not yet done; the first-timer mostly takes the nearer.
      const open = jobsLeft.filter((j) => !S.left.has(j.node)), two = (open.length ? open : jobsLeft).map((j) => j.node).sort((a, b) => route(W, S.at, a).secs - route(W, S.at, b).secs).slice(0, 2)
      const to = two.length > 1 && rand() < 0.3 ? two[1] : two[0]
      if (rack !== undefined && S.rounds < eyesOf(guardsAt(to)) + 1) return { to: rack, why: `the lead, short, to the nearest rack` }
      return { to, why: `the board, to ${N.jobs.find((j) => j.node === to).name}${two.length > 1 ? ', over ' + N.jobs.find((j) => j.node === two.find((n) => n !== to)).name : ''}`, real: two.length > 1 && N.K - S.lamps < open.length }
    }
    const opts = []
    if (S.lamps < N.K) for (const j of jobsLeft) {
      const g = guardsAt(j.node), leg = plan(j.node, eyesOf(g))[0]
      opts.push({ to: j.node, what: `${j.name} (${eyesOf(g)} eyes)`, cost: leg.cost + payFor(g, true, eyesOf(g), leg.left).cost })
    }
    else opts.push({ to: N.wayOut, what: 'the shelter', cost: plan(N.wayOut, 0)[0].cost })
    const nextNeed = Math.min(...jobsLeft.map((j) => eyesOf(guardsAt(j.node))), 99)
    for (const c of racks) {
      const leg = plan(c, 0)[0], take = Math.min(S.racks.get(c), RULES.carry - S.rounds)
      const gain = take * (S.rounds < nextNeed / P.acc + P.reserve ? 25 : 4) + (S.menAt.get(c) ?? 0) * 100 + (S.armed ? 60 : 0)
      opts.push({ to: c, what: `a station's rack (${S.racks.get(c)})`, cost: leg.cost + 30 - gain })
    }
    opts.sort((a, b) => a.cost - b.cost)
    const gap = opts.length >= 2 ? opts[1].cost - opts[0].cost : Infinity
    const real = gap <= Math.max(90, Math.abs(opts[0].cost)), hard = gap <= Math.max(40, 0.4 * Math.abs(opts[0].cost))
    return { to: opts[0].to, why: opts[0].what + (real ? `, over ${opts[1].what}` : ''), real, hard }
  }

  say(`map taken; the dead man's rifle, ${S.rounds} rounds; ${N.K} lamps of ${N.M} jobs open the shelter`)
  let turns = 0
  while (!S.lost && !S.out && S.t < 45 * 60) {
    if (++turns > 400) { say('stuck'); break }
    const { to, why, real, hard } = choose()
    say(`to ${why}`, real ? 'where' : null, !!real, hard)
    if (walk(route(W, S.at, to).cells) === 'left') continue
    if (S.lost || S.at !== to) continue
    if (N.refuges.has(to)) enterRefuge(to)
    const job = N.jobs.find((j) => j.node === to && !S.done.has(j.node))
    if (job && S.lamps < N.K) atJob(job)
    if (to === N.wayOut && S.lamps >= N.K) { S.t += 4, (S.out = true); say(`the shelter opens: out with ${S.rounds} rounds and ${S.men} of the detail`) }
  }
  mark()
  S.faced = packs.filter((p) => p.met && p.role === 'walk').length // a job's guards come to its horn: only walk packs can be passed
  S.eyes = packs.filter((p) => p.met).reduce((n, p) => n + p.size, 0)
  S.slipped = packs.filter((p) => p.met && p.role === 'walk' && !p.fought).length
  return S
}

// ---------- the report ----------
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

function timeline(name, P, S, N, seed) {
  const lines = [`${name}, ${P.key}, seed ${seed}: ${S.out ? 'out' : S.lost ? 'LOST' : 'unfinished'} at ${mmss(S.t)}. ${N.K} lamps of ${N.M} jobs, ${N.supply} rounds on the rifle and racks, ${S.eyes} raptors met; longest quiet ${Math.round(S.quiet)} s, to ${mmss(S.quietEnd ?? 0)}.`]
  for (let m = 0; m < Math.ceil(S.t / 60); m++) {
    const ev = S.events.filter((e) => e.t >= m * 60 && e.t < (m + 1) * 60)
    if (!ev.length) { lines.push(` ${String(m).padStart(2)}  walking`); continue }
    const did = ev.map((e) => e.text).join('; '), last = ev.at(-1)
    const dec = ev.filter((e) => e.decided).map((e) => (e.real ? e.decided : `(${e.decided})`)).join('; ')
    lines.push(` ${String(m).padStart(2)}  ${did.length > 150 ? did.slice(0, 147) + '...' : did}  [${last.rounds} rds, ${last.men} men]${dec ? `  chose: ${dec}` : ''}`)
  }
  return lines.join('\n')
}

const rows = [], shown = []
for (const name of PARKS) {
  const W = load(name)
  for (const P of Object.values(PLAYERS)) {
    const nights = []
    for (let seed = 1; seed <= SEEDS; seed++) {
      const N = generate(W, seed), S = play(W, N, P, seed)
      const mins = Math.ceil(S.t / 60)
      const share = (f) => new Set(S.events.filter(f).map((e) => Math.floor(e.t / 60))).size / mins
      nights.push({ S, N, dec: share((e) => e.real), hard: share((e) => e.hard) })
      const pick = SHOW ? SHOW[0] === name && P.key.startsWith(SHOW[1]) && Number(SHOW[2]) === seed
        : seed === 1 && (ALL ? REFERENCE.includes(name) : `${name}:${P.key}` in { 'compact:first-timer': 1, 'sprawling:skilled': 1, 'exposed:first-timer': 1 })
      if (pick) shown.push(timeline(name, P, S, N, seed))
    }
    const out = nights.filter((n) => n.S.out)
    const causes = {}
    for (const n of nights) for (const [k, v] of Object.entries(n.S.causes)) causes[k] = (causes[k] ?? 0) + v
    rows.push({ causes, park: name, player: P.key, lost: nights.filter((n) => n.S.lost).length, min: median(out.map((n) => n.S.t / 60)), jobs: `${nights[0].N.K}/${nights[0].N.M}`,
      walk: median(nights.map((n) => n.N.tourM)), eyes: median(nights.map((n) => n.S.eyes)), supply: median(nights.map((n) => n.N.supply)),
      left: median(out.map((n) => n.S.rounds)), dry: nights.filter((n) => n.S.dryCount > 0).length, shots: median(nights.map((n) => n.S.shots)),
      kills: median(nights.map((n) => n.S.kills)), men: median(nights.map((n) => n.S.menLost)), slip: median(nights.map((n) => (n.S.faced ? n.S.slipped / n.S.faced : 0))),
      dec: median(nights.map((n) => n.dec)), hard: median(nights.map((n) => n.hard)), quiet: median(nights.map((n) => n.S.quiet)), first: median(nights.map((n) => n.S.firstShot ?? 999)), strikes: median(nights.map((n) => n.S.strikes)) })
  }
}

console.log(shown.join('\n\n'))
if (SHOW) process.exit(0)
if (argv.includes('--causes')) for (const r of rows) console.log(r.park, r.player, JSON.stringify(r.causes))
console.log(`\n${SEEDS} nights a row (medians; lost and dry count nights). jobs = lamps needed / jobs; walk = the band's tour (m);
met = raptors seen; racks = rounds on rifle and racks; min = minutes, nights got out; left = rounds at the shelter;
dry = nights the rifle clicked empty with something still coming; men = detail lost; slip = walk packs met
and passed without a shot; dec, hard = minutes with a real choice, a close one; quiet = longest stretch with nothing seen (s);
1st = seconds to the first shot.\n`)
const head = ['park', 'player', 'jobs', 'walk', 'met', 'racks', 'lost', 'min', 'left', 'dry', 'shots', 'kills', 'men', 'slip', 'dec', 'hard', 'quiet', '1st']
const cells = (r) => [r.park, r.player, r.jobs, r.walk, r.eyes, r.supply, r.lost, r.min.toFixed(1), r.left, r.dry, r.shots, r.kills, r.men, `${Math.round(r.slip * 100)}%`, `${Math.round(r.dec * 100)}%`, `${Math.round(r.hard * 100)}%`, Math.round(r.quiet), Math.round(r.first)]
const table = [head, ...rows.map(cells)]
const widths = head.map((_, i) => Math.max(...table.map((r) => String(r[i]).length)))
for (const r of table) console.log(r.map((x, i) => String(x).padEnd(widths[i])).join(' '))

// The design's tuning targets (section 9), on every row. Counts are of the SEEDS nights. Minutes split by size
// (R99: "less in a small park"): the reference parks have four pens, the six-round parks five to thirteen.
const TARGETS = {
  skilled: { lost: [0, 1], min: [7, 15], left: [0, 4], dry: [0, 0.3 * SEEDS], men: [0, 2], slip: [0.25, 0.8], dec: [0.7, 1], quiet: [0, 90], first: [0, 120] },
  'first-timer': { lost: [0, 0.2 * SEEDS], min: [9, 25], left: [0, 6], dry: [0.3 * SEEDS, SEEDS], men: [2, 5], slip: [0, 0.8], dec: [0.6, 1], quiet: [0, 90], first: [0, 120] },
}
const FULL_MIN = { skilled: [15, 25], 'first-timer': [18, 35] }
const missed = []
for (const r of rows) for (const [k, [lo, hi]] of Object.entries({ ...TARGETS[r.player], ...(REFERENCE.includes(r.park) ? {} : { min: FULL_MIN[r.player] }) })) if (!(r[k] >= lo && r[k] <= hi)) missed.push(`${r.park} ${r.player} ${k} ${k === 'slip' || k === 'dec' ? Math.round(r[k] * 100) + '%' : Math.round(r[k] * 10) / 10} (target ${k === 'slip' || k === 'dec' ? `${lo * 100}-${hi * 100}%` : `${lo}-${hi}`})`)
console.log(`\nTargets missed: ${missed.length ? '\n  ' + missed.join('\n  ') : 'none'}`)
