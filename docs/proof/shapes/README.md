# A linear park and a sprawling park as levels

Made by `pnpm proof:shapes 1` (tools/proof-shapes.ts). Both parks are built on seed 1 by the scripted builder from tools/shapes/plans.ts, then played with scripted inputs from the seed act through demo day, Series A, six days of operations and the IPO into the breach and on to the ending (the careful first-timer's standing orders and the breach bot of src/core/scripted). Each frame below is the built game (`dist/`, software WebGL in headless Chromium) opened at the saved state of that moment with `?state=`.

Both parks hold the same animals behind the same fences (a stegosaurus behind wire, a dilophosaurus behind the electric fence, a triceratops behind wire), five viewing platforms (two, two and one), the same errand and the same seed act, so both raised the same money: $28M seed, $102.5M seriesA, $19.9M seriesB, $20M bridge (linear) and $28M seed, $102.5M seriesA, $28.1M seriesB, $20M bridge (sprawling). The linear park is section 4's linear park from docs/design/01-mechanics.md: one walk up from the gate and back with every exhibit beside it. The sprawling park spreads the same three pens to the north, the far south-west and the far east, joined by one loop round the map with a spoke to each platform and three stations.

## What differs, read from the generated level

| | Linear | Sprawling |
|---|---|---|
| Tour, walking distance in cells (section 4, step 9) | 44 | 67 |
| Tour, cells stepped through | 44 | 67 |
| Turns along the tour | 14 | 20 |
| Relays | 6 | 6 |
| Stations | 2 | 3 |
| Fodder packs | 4 | 4 |
| Distinct cells the tour crosses | 36 | 58 |
| Tour bounding box, cells | 15 x 9 | 25 x 9 |
| Share of the site inside that box | 23% | 38% |
| Share of the site on the tour or beside it | 16% | 23% |
| Farthest relay from the bunker door, cells | 11.4 | 15.3 |
| Public cells (walk, viewing points) | 27 | 56 |
| Public cells on the tour or beside it (R20) | 23 (85%) | 38 (68%) |
| Generator estimate, minutes | 34.5 | 45.1 |
| Guest walk, cells | 53 | 62 |
| Walk cells walked again (r27b) | 26 | 6 |
| Dead ends of the walk (R85), at no viewing point | 3, 0 | 4, 0 |
| The scripted breach, game clock | 15.2 min, escape | 13.2 min, escape |
| Beat `door` reached at | 21 s | 25 s |
| Beat `firstRelay` reached at | 329 s | 23 s |
| Beat `midRoute` reached at | 589 s | 288 s |
| Beat `strongpoint` reached at | 892 s | 779 s |

The numbers come from `levelNumbers` in tools/shapes/numbers.ts; tools/shapes/shapes.test.ts fails if the two levels stop differing in them.

## Read by eye

Read on 2026-12-17 at main 4d0917d (the graphics lane's night scene, R28). The builder frames, the level plate and the breach map tell the two parks apart at a glance: a short corridor with every relay within a few cells of the bunker, against a loop round the whole map with relays and stations at its far corners. The eye-level frames 05 to 08 now show a dark dressed park with a railed walk and red relay beacons over the trees, and there is one cue: in the linear park several beacons stand close together ahead (linear/07-mid-route.png), in the sprawling park one at a time, far apart (sprawling/07-mid-route.png). It is not enough: shown frames 05 to 08 without names, a person could not say which park is the corridor and which the loop, since nothing at eye level shows a corner, a branch or how far the route runs, and the breach map, which could, draws no walk and no pens and prints labels over each other (asks to the graphics and browser lanes).

## The two sets side by side

| | Linear | Sprawling |
|---|---|---|
| The park in the builder as built, as the player sees it | ![linear 01-builder](linear/01-builder.png) | ![sprawling 01-builder](sprawling/01-builder.png) |
| The same, zoomed out with the wheel and the panels hidden for this frame | ![linear 02-builder-clear](linear/02-builder-clear.png) | ![sprawling 02-builder-clear](sprawling/02-builder-clear.png) |
| The generated level from above (drawn by this tool from the level data) | ![linear 03-level](linear/03-level.png) | ![sprawling 03-level](sprawling/03-level.png) |
| The breach map (hold M), stepping out of the bunker | ![linear 04-map](linear/04-map.png) | ![sprawling 04-map](sprawling/04-map.png) |
| Stepping out of the bunker | ![linear 05-door](linear/05-door.png) | ![sprawling 05-door](sprawling/05-door.png) |
| Walking up to the first relay, four seconds out | ![linear 06-first-relay](linear/06-first-relay.png) | ![sprawling 06-first-relay](sprawling/06-first-relay.png) |
| Mid-route (three seconds past the relay that turns on half of them), looking along the way ahead | ![linear 07-mid-route](linear/07-mid-route.png) | ![sprawling 07-mid-route](sprawling/07-mid-route.png) |
| The approach to the strongpoint, two cells out, the camera turned to face it | ![linear 08-strongpoint](linear/08-strongpoint.png) | ![sprawling 08-strongpoint](sprawling/08-strongpoint.png) |

## The levels in characters

Pens by species letter (S stegosaurus, D dilophosaurus, C triceratops; lower case when loose), `#` walk, `:` service road, `+` tour cells off the walk, digits the relays in tour order, `$` station, `K` bunker, `X` strongpoint, `L` lab, `V` visitor center.

Linear:

```
    012345678901234567890123456789
  0 ..............................
  1 .....................~~~~~~.~~
  2 ~~...~~~........~~~~~~....~~~.
  3 .~~~~~.~~...~~~~~.............
  4 ........~~~~~.................
  5 ..............................
  6 ..............................
  7 ............ssss.....K:.......
  8 ...fff......ssss++++++1^^^^...
  9 ..fffff.....ssss+.....:.......
 10 ..fffff...+6ssss$+....:.......
 11 ..fffff...$####5########......
 12 ...fff....+.##ddd2cccc+3......
 13 ..........###fddd#cccc...f....
 14 ..........#...ddd4cccc..fff...
 15 .........X#....f..cccc.fffff..
 16 ........^^#^^^^.........fff...
 17 ..........#::............f....
 18 ..........VVLL................
 19 ..........VVLL................
```

Sprawling:

```
    012345678901234567890123456789
  0 ..............................
  1 .....................~~~~~~.~~
  2 ~~...~~~........~~~~~~....~~~.
  3 .~~~~~.~~...~~~~~.............
  4 ........~~~~~.................
  5 ..............................
  6 ..............................
  7 ..........ssss................
  8 ...fff....ssss........^^^^^...
  9 ..fffff..+ssss5++.K......cccc.
 10 ..fffff++4ssss#.+::+$+++6cccc.
 11 ..fff#############1######cccc.
 12 ...ff#+.....fffff...+...#cccc.
 13 ...3##+.....ffffff..+...#f....
 14 ..ddd#$.......fff...+...#ff...
 15 ..ddd2.........f....+..f#fff..
 16 ..ddd#..^^^^^^^.....$+++#ff...
 17 .....####################::X..
 18 ..........VVLL................
 19 ..........VVLL................
```
