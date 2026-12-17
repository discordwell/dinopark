# Every model the player sees is an asset

Exit condition: "Every model the player sees is an asset from the asset stream, no placeholder boxes in shipped acts."

**Met at the commit that added this file.** No code under `src/game`, or anything it calls outside `src/assets`, draws a model of its own: everything with an asset name is drawn through `getAsset`, and every name a view model can emit is registered, so the registry's placeholder box is never built in the game. What the game draws itself is overlay and weather, listed below.

## How this was checked

1. A search of `src/game`, `src/gfx` and `src/core/view` (everything `src/game` imports apart from `src/contract`, `src/core` rules and `src/assets`) for geometry made in code: `BoxGeometry`, `SphereGeometry`, `PlaneGeometry`, `CylinderGeometry`, `ConeGeometry`, `CircleGeometry`, `RingGeometry`, `TorusGeometry`, `CapsuleGeometry`, `ExtrudeGeometry`, `ShapeGeometry`, `LatheGeometry`, `TubeGeometry`, raw `BufferGeometry`, `Mesh`, `Line`, `LineSegments`, `Points`, `Sprite`, `InstancedMesh` and the three.js helpers:

   ```
   grep -rnE "new (THREE\.|T\.)?((Box|Sphere|Plane|Cylinder|Cone|Circle|Ring|Torus|Capsule|Tube|Extrude|Lathe|Shape|Edges|Wireframe|Octahedron|Icosahedron|Dodecahedron|Tetrahedron)(Buffer)?Geometry|BufferGeometry|Sprite|Points|Line|LineSegments|InstancedMesh|Mesh)\b|(Box|Grid|Arrow)Helper" src/game src/gfx src/core/view
   ```

2. `src/view-assets.test.ts` (new): every name on the list in `src/contract/asset-names.ts` is registered in `src/assets/registry.ts`, and every `asset` the view models emit over whole scripted runs of the three personas (every act, every builder tool with its ghost, the regulation overlay, the pen walks, the breach and its scenery, the ending) is registered. With one name taken out of the registry the test fails and names where it was first asked for (`prop.lamp (first at careful breach input 9896)`).

## Geometry the game makes itself

| File and line | What it draws | Where the player sees it | Verdict |
|---|---|---|---|
| `src/game/builder/topDownScene.ts:69`, `:93` | A flat square (`PlaneGeometry`, 0.9 of a cell) per marked cell: the regulation overlay (covered and uncovered walk cells), the stops, the placement ghost (green or red), and on the console a live alarm's cell | Seed round, Series A, the bridge round, the rebuild between days (builder); operations (console) | UI overlay. The alarm also gets its model, `marker.incident`, from `consoleView` (`src/core/view/consoleView.ts:99`). Not a placeholder. |
| `src/game/builder/topDownScene.ts:102`, `:103` | A line (`BufferGeometry`, `Line`) between two pens: the "hungry" link from a herbivore to the predator it makes hungry | Builder | UI overlay. Not a placeholder. |
| `src/game/tech/builderPointer.ts:75`, `:76` | The yellow square under the pointer (`PlaneGeometry`, 0.94 of a cell) | Builder and console | UI cursor. Not a placeholder. |
| `src/gfx/lighting.ts:26` | The sky dome (`SphereGeometry` with a sky shader) | Every 3D screen | Sky. Not a model. |
| `src/gfx/lighting.ts:39`, `:58` | Rain (`BufferGeometry`, `LineSegments` with a rain shader) | The breach at night | Rain. Not a model. |
| `src/game/fp/hud.ts:59`, `:177` | The breach map: a 2D canvas of markers | The breach, while M or Tab is held | UI overlay. Not a model. |
| `src/game/fp/fpScreen.ts:52`, `:135` | Point lights for lamps (`PointLight`) | The breach | Lights, no geometry. |
| `src/assets/registry.ts:64` | The labelled placeholder box for a name with no registered asset | Never in the game: every listed name is registered (test above) | The fallback the condition forbids, unreachable while the test passes. `src/game/render/entities.ts:106` dims it for effects; that path is dead for the same reason. |

**Placeholders standing in for a named asset: none.** Nothing went to `asks/browser.md` as a placeholder.

The search also finds two boxes in `src/game/fp/cull.test.ts:13`, `:15`, a Node test of the culling. The dev pages (`look.html` from `src/lookpage`, `viewer.html` from `src/viewer`, `tech.html` from `src/techdemo`) build their own geometry (22 calls); they are tools for the asset stream, not acts of the game.

## Listed assets the game never draws

Not placeholders, but models the asset stream made for a job the screens do not give them. Found by sampling the view models over the same three scripted runs (seed 1). Some depend on the park (no persona builds a gallimimus pen or a keeper tunnel). The rest are missing from what the player sees:

| Asset | What the list says it is for | Seen in the scripted runs |
|---|---|---|
| `fence.light` | The guest rail along the walk and viewing points | Never: the walk is drawn as paving with no rail, in the builder and in first person |
| `person.guest` | Guests on the walk in the builder and the console, panicking in an incident | Never: the park has no guests on screen |
| `person.keeper` | Keepers at the lab and the pens; bodies at feeding sites in the breach | Never |
| `person.founder` | The player seen from outside: on the test-ride deck and on the ending card | Never (the ending card is text only) |
| `fp.flare` | The flare held in first person before it is thrown | Never: a throw shows only the burning `prop.flare` |
| `prop.carcass` | A feed carcass where a pack eats | Never |
| `fx.stun` | The stun-round burst on the console map | Never |
| `station.ammo` | The ammunition locker inside a station | Never |
| `vehicle.helicopter` | The escape helicopter on the strongpoint pad | Only in the breach's last tick (`firstPersonView.ts:551`), at ground height inside the strongpoint's walls (the coordinator's ask of 03:49Z) |
| `plant.rosette` | Rosettes over meadow and pen ground | Never |
| `animal.gallimimus`, `tunnel.keeper`, `tunnel.keeper.hatch` | A gallimimus pen; keeper tunnels | Not in these parks; the view models do draw them (`builderView.ts:162`, `:167`; `firstPersonView.ts:337`) |
| `demo.crate` | The asset viewer's demo crate | Dev only |

These went to `asks/browser.md` as one ask (the rail, the guests and keepers, the held flare, carcasses, the stun burst, the ammo locker), since `src/core/view` and `src/game` are theirs.
