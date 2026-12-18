# The night's parks, as data

Six parks for the night-core design round, one JSON file each, in metres. Every design's `sim.mjs` plays the same six:

- **compact.json, sprawling.json, exposed.json**: the three reference parks the owner opens from the test page (`?park=<name>&attack=1`). They are built exactly as the page builds them: `nightOf(referencePark(name).park, seed)` (src/game/app/testDoor.ts).
- **six-follower-1.json, six-optimiser-30.json, six-careful-60.json**: a scripted player's park at the end of a whole six-round game, when the attack came: `nightOf(playGame(seed, player).park, seed)`, the park `node tools/night-trace.ts fb:<player>:6:<seed>-<seed>` plays. The seeds asked for all worked.

Each file holds two readings of one park. The builder's park: pens, buildings, the guest path, the keeper lane, stars, scenes, what was hidden, the Ice Age's plots. Today's night on it: what today's generator (`nightOf`, then `cutAt`, then `generateBreachLevel`) made of it: who is out, relays, packs, refuges, the tour and the band. A design that replaces the night's rules should read the first and may ignore the second.

`dump.ts` writes the six files. It is the only file of this round that imports from `src/`. Rebuild them from the worktree root with `node docs/design/round-3/research/parks/dump.ts` (about 4 s, one process). The parks are built from the rules at commit 05238a27, so a change to `src/core/frontback` or to the generator changes them. Rerun the dump after one.

## The six parks

Every number in this table was measured by `dump.ts` at commit 05238a27.

| Park | Built by, when | Built extent (m) | Pens (hunters) | Out at night | Hunter packs (animals) | Stations built / at night | Armouries | Relays (errands) | Today's tour, door to way out (m) | Shortest walk, door to way out (m) | Estimate (min) | File |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | optimiser seed 13, round 2 day 2 | 288 x 288 | 4 (0) | 4 | 3 (9) | 0 / 1 | 0 | 5 (4) | 888 | 48 | 29.4 | 90 KB |
| sprawling | follower seed 33, round 2 day 2 | 384 x 384 | 4 (0) | 4 | 4 (12) | 0 / 4 | 0 | 4 (3) | 2,616 | 48 | 61.2 | 91 KB |
| exposed | optimiser seed 44, round 2 day 2 | 336 x 336 | 4 (0) | 4 | 5 (15) | 0 / 3 | 0 | 5 (4) | 2,376 | 96 | 57.9 | 91 KB |
| six-follower-1 | follower seed 1, round 5 day 12, cut by the 5th part | 696 x 480 | 13 (6) | 12 | 10 (30) | 4 / 11 | 1 | 5 (4) | 2,280 | 384 | 60.6 | 103 KB |
| six-optimiser-30 | optimiser seed 30, round 5 day 5, cut by the 4th part | 720 x 480 | 11 (5) | 9 | 9 (27) | 4 / 9 | 1 | 6 (5) | 2,088 | 288 | 58.2 | 102 KB |
| six-careful-60 | careful seed 60, round 5 day 9, cut by the bell | 696 x 480 | 13 (2) | 9 | 10 (30) | 5 / 12 | 0 | 6 (5) | 2,064 | 360 | 54.5 | 105 KB |

- The site is 720 x 480 m in every park (30 x 20 cells of 24 m). "Built extent" is the box round every pen, building, path and lane.
- "Pens (hunters)": pens, and of those the species 04 tags as hunters (dilophosaurus, velociraptor, tyrannosaurus).
- "Out at night": pens whose animal today's generator lets out, the headline's included.
- "Hunter packs": raptor and dilophosaurus packs at the night's start, three animals each. The generator adds lab raptor packs to every park (R117), so the reference parks have some with no hunter exhibited.
- "Stations built / at night": stations the player built, and every refuge today's night has (built, plus those the cut and the generator supplied; see `origin` below).
- "Today's tour": the generator's walk from the control room through the lead relay, the first rifle's station and the errands to the way out, at 24 m a cell. The band is 1,500 to 2,100 m (src/core/data/level.ts BAND). Four tours are outside it: compact is short; sprawling, exposed and six-follower-1 are long. Only six-optimiser-30 and six-careful-60 are inside.
- "Shortest walk": the fewest-seconds walk on this file's graph (`load.mjs`), with no errands.
- "Estimate": the generator's own minutes, from table 3.7's formula. No night was played to measure it.

## Choices this dump made

- **Seeds.** The ones asked for: follower 1, optimiser 30, careful 60. On follower 1 and optimiser 30 the attack came at the Nth part of the Ice Age (04 section 8). On careful 60 it came at the bell: the project never reached N parts. That is still the park at the end of the game, so it stays.
- **One frame, one grid.** Metres, origin at the site's north-west corner, x east, z south, the frame the game's night uses. A graph node is a cell (24 m); its id is the cell index. Coordinates are rounded to 0.1 m.
- **The walk graph is the generator's own steps** (src/level/generate.ts `buildSite`): 4-connected cell centres; water is solid unless a way crosses it; the visitor center is shut; a control room, the way out and the lab are entered only through their door. Three changes, each because the park as built says so:
  1. **A building the player built is solid**, all four cells of its 2 by 2 footprint, except the one cell today's night stands its refuge or door on. Today's night leaves the other three cells open ground, and its tour on six-careful-60 crosses one of them (cell 243; the file's `notes` say so).
  2. **A held pen's fence is listed, closed.** Each step across it is an edge with `open: false`, so a design that breaks the pen can open it. Today's night opens a pen's whole fence once its animal is out, and the gate always.
  3. **Each step is named by what the builder laid there.** `path` where both cells are guest path (04's lit way), `lane` where both are path or lane and one is lane (04's unlit corridor; a step off the path onto the lane counts as the lane), `ground` elsewhere. Today's night lights path and lane alike once a relay is on (each relay's `lamps` lists the cells it lights).
- **Seconds on an edge** are half a cell at each end's night ground speed, at today's walking pace of 3 m/s: 8 s on firm ground, 11.4 s across meadow, 16 s through forest.
- **Today's night is kept as one reading.** The relays, packs, refuges, tour and band are what the generator made. They show what the strangers played, and how far a park's own shape carries.

## The schema, field by field

Every file is one JSON object. Fields in the order they appear:

- `schema`: `"dinopark-night-park/1"`.
- `name`: the file's name without `.json`.
- `source`: `player` and `seed` (the scripted builder and its site), `built` (the call that made it), `line` (the test page's own line for a reference park), `rulesVersion`, `mapSeed`, `round` (0 is Seed, 5 the IPO) and `day` when the night came.
- `frame`: units, origin and axes as above; `cellMetres` 24, `cols` 30, `rows` 20. A node id `c` is the cell at column `c % 30`, row `floor(c / 30)`; its `x, z` is the cell's centre.
- `site`: `widthM` 720, `depthM` 480, `builtExtent` `{x0, z0, x1, z1}`.
- `places`: node ids worth a name.
  - `start`: the cell outside the control room's door, where the night begins outside and where you restart.
  - `controlRoom`: the cell you start in.
  - `wayOut`: the staff shelter's cell (the strongpoint).
  - `wayOutStep`: the cell outside its door.
  - `firstRifle`: the station the lead relay wakes, or null.
  - `labDoor`: the cell outside the lab's door.
  - `visitorCenterDoor`: the guest path's first cell.
- `map`: 20 strings of 30 letters, north row first, one letter a cell (legend below).
- `today`: a few of today's night's numbers, for reading the park as the night is built: `walkMps` 3, `sprintMps` 6, `groundSpeed` (share of walking speed: firm 1, meadow 0.7, forest 0.5), `useReachM` 3, `hornCarryM` and `shotCarryM` 72, `stationRackRounds` 24.
- `graph.nodes[]`: every cell you can stand on.
  - `id`, `x`, `z`.
  - `ground`: the builder's terrain, `open`, `forest`, `ridge` or `water`. Water only appears with `bridge: true`. Ridge is walkable at night, at meadow speed.
  - `way`: `path`, `lane` or `both` (an underpass). Absent on bare ground.
  - `bridge`: true where a way crosses water.
  - `speed`: today's night ground speed on the cell.
  - `pen`: the pen whose fence encloses the cell.
  - `plot`: the Ice Age plot staked on the cell.
  - `inside`: `station`, `bunker` (the control room) or `strongpoint` (the way out): a refuge's own cell.
- `graph.edges[]`: `a`, `b` (node ids; every edge is two-way and 24 m long), `kind`, `s` (seconds at a walk), and `open: false` on a step that is shut at the night's start. Kinds:
  - `path`: both cells guest path (lit, in 04).
  - `lane`: keeper lane, or a step between path and lane (unlit, in 04).
  - `ground`: open ground, forest, ridge, a bridge's end onto ground.
  - `door`: into or out of a refuge's or a building's one cell.
  - `gate`: through a pen's fence at today's night's gate.
  - `fence`: through a pen's fence anywhere else; open where the animal is out, shut where it is held.
  - `pen`: between two cells of one pen.
  - `tunnel`: a keeper tunnel (none in these six parks).
- `pens[]`: every pen the player built.
  - `id`, `name` (its gate sign), `species`, `rect`, `cells`.
  - `fence`: `wire`, `electric` or `moat`.
  - `turn`: the side its front faces.
  - `viewingSpot`: `{node, x, z}`, the front's cell on the guest path where guests stand (04 3.1). Today's night puts a deck there and may put a relay on it.
  - `keeperGate`: `node` is the back's cell on the lane; `x, z` is the gate in the fence.
  - `nightGate`: `{inside, outside, x, z}`, the step through the fence today's night opens (a pen cell and the cell outside it). Today's night picks it by its own rule; it is the keeper gate on 0 to 2 pens a park (measured by dump.ts).
  - `traits`:
    - `hunter`, `large` and `tags`: 04's tags.
    - `side`: in cells.
    - `role`: today's night role, `flock`, `large`, `gentle` or `fodder`. `attack` is set for a large one: `tailSwing`, `charge` or `hunt`.
    - `packsWhenOut` and `animalsWhenOut`: a fodder hunter comes out as packs of three; anything else as one animal.
    - `strength` and `getsOutOnTie`: today's numbers against the fence.
    - `speed`: today's, in m/s.
    - `keeperReach`: lane steps a keeper walks with food (04 3.4).
  - `builder`:
    - `stars`, `seen`, `kept`, `unspoilt`, `hungry`: 04 section 3.
    - `keeperSteps`: lane steps from the back to the nearest yard, -1 if none.
    - `scenes`: the scene tags it stands in.
    - `guests`: a day.
    - `brokenBefore`: broken in an earlier night and not yet mended.
  - `night`:
    - `state`: `held`, `loose` or `headline`. The headline is the animal that breaks into the control room at the cut.
    - `cause`: `fence`, `stun` or `headline`.
    - `fenceStrength`: what the fence holds. A stronger animal gets out; an equal one is a tie, rolled from the seed.
    - `territoryCells`: a loose large animal wanders within this many cells of its pen.
- `buildings[]`: every building the player built.
  - `id`, `kind`, `rect`, `cells`. Kinds: `visitorCenter`, `lab`, `yard`, `control` (control room), `station`, `shelter`.
  - `door`: `node` is the cell outside the door, on a way; `x, z` is the doorway.
  - `doorOn`: `path`, `lane`, `both` or `ground`.
  - `armoury` and `weapons`: s.11.
  - `occupied`: the room the player sits in. That is the first control room, or the lab when there is none.
  - `fallen`: the detail named here from an earlier night.
  - `night`: `{as, node}`, what today's night makes of it.
    - `shut`: the visitor center.
    - `lab`: the lab.
    - `bunker`: the control room you start in.
    - `closedCenter`: another control room, a dark refuge.
    - `strongpoint`: the way out.
    - `station`: a station.
    - `not carried`: a yard; anything else the night leaves out.
- `night`: today's night on this park.
  - `controlRoom` and `wayOut`: `node`, `door` `{inside, outside, x, z}`, `origin`. The control room also has `spawn` `{x, z, yaw}`; yaw 0 faces north and -1.571 faces east. The way out also has `needsRelays`: the relays whose lamps the shelter's door waits for.
  - `lab.door`; `closedCenters[]` `{node, step, origin}`.
  - `stations[]`: every refuge.
    - `node`, `x`, `z`.
    - `origin`: where it came from (see below).
    - `armoury`.
    - `dark`: a refuge that saves and gives nothing. Today a station within 4 steps of the control room is dark.
    - `poweredBy`: the relay it waits for.
    - `rounds`: in its rack.
    - `waiting`: the detail waiting there.
    - `firstRifle`.
  - `origin` is `{building: id}` for one the player built. `"nightOf"` means night.ts put it on the free cell beside the walk nearest the visitor center's door, unpaid, because the park had none; this is the control room and the way out in all three reference parks. `"cut"` means the cut placed it for the old Act's 500 m rule (`cutAt`'s `supplyPark`). `"generator"` is a dark refuge the generator adds where the walk is over 80 s from one (none in these six).
  - `relays[]`:
    - `id`, `kind`, `node`, `box` (where the switch stands, in metres), `pen`.
    - `kind`: `lead` (the first switch, by the door, silent), `exhibit` or `moment`.
    - `holdSeconds`: 10 lead, 45 most, 5 a quiet one.
    - `horn`: whether coming on sounds.
    - `quiet`: no hunter in earshot at the start.
    - `board`: its lamp's number on the shelter's door, or null.
    - `wakes`: `stations` it powers, `lamps` (the cells it lights), and `packsInHorn` (packs with an animal within 72 m of the box at the start).
  - `packs[]`:
    - `id`, `species`, `count`, `behaviour` (`feeding` or `hunting`), `strength`.
    - `hunter`: true for raptor and dilophosaurus packs; compies are fodder.
    - `truce`: true when it looks and lets you pass until a loud act (R89).
    - `cause`: `fence`, `stun`, `headline`, `scatter`, or `feeding:lab`, `feeding:crowd` or `feeding:incident`.
    - `pen`: the pen it broke out of, if any.
    - `node`, `at` (the pack's middle), `members[]` (each animal's start, in metres), `speed`.
  - `alone[]`: animals not in a pack, each `{species, pen, state, mode, at}`: held ones at home, loose ones wandering.
  - `headline`:
    - `pen`, `species`, `strength`.
    - `alpha`: a raptor or dilophosaurus headline sends its pack's alpha.
    - `at` and `phase`: where it waits at the start.
    - `strikeAfterCells`: today's walk, in cells, before each of its strikes.
  - `detail`: `inRoom`, `culled`, and `waitingAtStations`, which is a count.
  - `start`: today's rounds and flares at the start, 0 and 0.
  - `suppliedByCut`: what the cut put in, in its own words.
- `band`: the night's length and danger.
  - `walkMetresBand` [1500, 2100] and `pull` 0.8: guesses, src/core/data/level.ts.
  - `tourMetres` and `inBand`.
  - `tour`: `waypoints` (relays and stations in order) and `cells` (every cell walked, the control room first).
  - `errands`: relays the way out needs. `errandsMax` is 6.
  - `relays`, `estimateMinutes`, and `coverage` (the share of public cells the tour walks or passes beside).
  - `danger`: null. No code computes 04 7.2's number.
  - `dangerInputs`: this dump's reading of 04 7.2's list, unweighted:
    - `hunterPacks` and `hunterAnimals`.
    - `hunterPacksInSomeHorn`.
    - `largeLoose`.
    - `relaysAtHunterPens`.
    - `worstTourSecondsFromRefuge`: over the tour's cells, on this graph.
    - `startSecondsToArmoury`: null with no armoury.
    - `tourShare`: the tour's steps by kind of way.
  - `directWalk` `{metres, seconds}`: start to way out, no errands.
- `builderFacts`: what 04 section 7 binds the night to.
  - `guests`, `demand`, `cashM`.
  - `actBreaches`: Act sections breached.
  - `scenes[]` `{tag, pens}`.
  - `hidden`: built stations, and of them armouries, whose door is off the guest path (04's "Station, hidden").
  - `yards`: the yards' building ids.
  - `plots[]`: the Ice Age's staked parts, `{id, part, rect}`.
  - `attack`: when the cut came. It holds `by` (`part`, `pickUp` or `bell`), `round`, `day`, `parts` staked, `wait` (N, the parts the animals waited), the `security` that earned the wait, and `pens`. It is null for a reference park.
  - `breakouts`: how many the days sounded.
- `notes`: where today's night and this graph disagree on this park.

### The map's letters

| Letter | Cell |
|---|---|
| `0`-`9` | a relay, by id (`*` past 9) |
| `C` | the control room (where you start) |
| `X` | the way out (the shelter's cell) |
| `L` | the lab's entry |
| `S` / `s` | a station the player built / one the night supplied |
| `#` | solid: a building, the shut visitor center |
| `~` | water with no way over it |
| `H` / `o` | a pen whose animal is held / is out |
| `=` / `-` / `+` | guest path / keeper lane / both |
| `p` | a staked Ice Age plot |
| `f` / `^` / `.` | forest / ridge / open ground |

## Reading a park: load.mjs

`load.mjs` reads a park and walks between two places by the fewest seconds (Dijkstra over the open edges). Run it with `node load.mjs` beside the files, or pass park files.

```js
// node load.mjs [park.json ...]: the fewest-seconds walk from the night's start to the way out, and to the first rifle.
import { readFileSync } from 'node:fs'
const names = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
const files = process.argv.length > 2 ? process.argv.slice(2) : names.map((n) => new URL(`${n}.json`, import.meta.url))
for (const file of files) {
  const park = JSON.parse(readFileSync(file, 'utf8'))
  const next = new Map(park.graph.nodes.map((n) => [n.id, []]))
  for (const e of park.graph.edges) if (e.open !== false) next.get(e.a).push([e.b, e.s, e.kind]), next.get(e.b).push([e.a, e.s, e.kind])
  const walk = (from, to) => {
    const best = new Map([[from, 0]]), back = new Map(), todo = new Set([from])
    while (todo.size) {
      const at = [...todo].reduce((a, b) => (best.get(a) <= best.get(b) ? a : b))
      todo.delete(at)
      if (at === to) break
      for (const [n, s, kind] of next.get(at)) if (best.get(at) + s < (best.get(n) ?? Infinity)) best.set(n, best.get(at) + s), back.set(n, [at, kind]), todo.add(n)
    }
    const kinds = {}
    let steps = 0
    for (let at = to; back.has(at); at = back.get(at)[0], steps++) kinds[back.get(at)[1]] = (kinds[back.get(at)[1]] ?? 0) + 1
    return best.has(to) ? `${steps * park.frame.cellMetres} m, ${Math.round(best.get(to))} s (${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')})` : 'no walk'
  }
  const { start, wayOut, firstRifle } = park.places
  console.log(`${park.name}: to the way out ${walk(start, wayOut)}; to the first rifle ${firstRifle === null ? 'none' : walk(start, firstRifle)}`)
}
```

Its output on the six, measured at commit 05238a27 (the counts are steps by kind of edge):

```
compact: to the way out 48 m, 16 s (door 1, path 1); to the first rifle 168 m, 56 s (door 1, lane 1, path 5)
sprawling: to the way out 48 m, 16 s (door 1, path 1); to the first rifle 192 m, 74 s (door 1, ground 1, lane 2, fence 2, pen 2)
exposed: to the way out 96 m, 32 s (door 1, path 3); to the first rifle 192 m, 64 s (door 1, lane 4, path 3)
six-follower-1: to the way out 384 m, 128 s (door 2, lane 14); to the first rifle 240 m, 80 s (door 2, lane 8)
six-optimiser-30: to the way out 288 m, 96 s (door 1, lane 11); to the first rifle 360 m, 120 s (door 1, lane 14)
six-careful-60: to the way out 360 m, 120 s (door 1, lane 14); to the first rifle 216 m, 72 s (door 1, lane 8)
```

## What the data cannot say

- **The drawn world.** The graph is cell centres 24 m apart, four ways only. It has no heights, no colliders, no sight lines and no lamp radius. A real walk cuts corners: across one cell diagonally the graph walks 48 m and a person about 34 m. Anything about seeing (a hunter seeing a relay, a threat seen coming) needs a design's own rule on these positions.
- **The reference parks hold few of the player's decisions.** They are Series A parks: four plant-eaters each, and no hunter, control room, shelter, station or armoury. Everything the night needed there was supplied. The control room and the way out are side by side by the visitor center (`origin: "nightOf"`), so the way out is 48 to 96 m from the start. The 1 to 4 stations are the old Act's (`origin: "cut"`). The lab's raptor packs are the only hunters. On these three parks a design's "what the park does" can read only the pens, path, lane, yards and stars.
- **The six-round parks hold refuges nobody built.** The cut adds 5 to 7 stations by the old Act's 500 m rule, which counts the lanes as main paths. On six-follower-1 three of them stand inside a yard, the shelter and the control room the player built (`notes`). Read `origin` before counting a park's stations.
- **Who is out is today's rule.** `night.state` comes from fence against strength, a tie rolled from the seed, and hunger by the old rules. Most of the scripted players' fences are wire, so 9 to 12 of 11 to 13 pens are out in the six-round parks and every pen is out in the reference parks. A design that decides otherwise should use `traits`, `fence`, `builder.kept` and `builder.hungry`, and open or shut the `fence` edges itself.
- **Armouries, weapons and yards are recorded and play no part tonight.** Today's night carries neither armouries nor yards (night.ts), and has no heavy weapon.
- **Lit and unlit are the builder's.** Edge kinds follow 04's table. Today's relays light lane cells as well as path cells (`wakes.lamps`).
- **There is no danger number.** 04 7.2 names one; nothing in `src/` computes it. `dangerInputs` are this dump's unweighted readings of 04's list.
- **The band's target is not kept.** The generator pulls the park's own walk 0.8 of the way to the band's middle and keeps only the tour it chose. The park's own walk and the target are not in the level.
- **One night per park.** The seed fixes the tie rolls, the cull and the strikes. Animal positions are at the cut's first tick, before the opening scene. What animals do after that is set by rules.
- **"Hidden" is a reading.** It means a built station whose door is off the guest path. Whether a player found one is a fact of play.
- **Scenes share tags.** Two scenes with one tag in one park would be listed as one tag. The pens' viewing spots tell them apart.
- **Edges are 24 m.** A design that wants finer ground (a pen's inside, the 8 m paving) has only the cell.
