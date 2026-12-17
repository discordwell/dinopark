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
| `src/game/fp/hud.ts:59`, `:183` | The breach map: a 2D canvas of markers | The breach, while M or Tab is held | UI overlay. Not a model. |
| `src/game/scene/night.ts:156` | A pool of point lights for lamps, a burning flare, the muzzle flash and a relay coming on (`PointLight`) | The breach | Lights, no geometry. |
| `src/game/render/instanced.ts:78` | `InstancedMesh` copies of plants, rails, benches, crates, debris and carcasses | Pen walks and the breach | Built from the geometry and materials of the asset's own instance from `getAsset` (`template`, line 43), so these are the assets, drawn once per patch. Not a placeholder. |
| `src/assets/registry.ts:64` | The labelled placeholder box for a name with no registered asset | Never in the game: every listed name is registered (test above) | The fallback the condition forbids, unreachable while the test passes. `src/game/render/entities.ts:134` dims it for effects; that path is dead for the same reason. |

**Placeholders standing in for a named asset: none.** Nothing went to `asks/browser.md` as a placeholder.

The search also finds two boxes in `src/game/fp/cull.test.ts:13`, `:15`, a Node test of the culling. The dev pages (`look.html` from `src/lookpage`, `viewer.html` from `src/viewer`, `tech.html` from `src/techdemo`) build their own geometry (22 calls); they are tools for the asset stream, not acts of the game.

## Listed assets the game never draws

Not placeholders, but models the asset stream made that the screens do not show. Found by sampling the view models over whole scripted runs of the three personas (seed 1, sampled the way `src/view-assets.test.ts` samples them). At main `4d0917d`, after the graphics lane's dressing of the breach (the rail, keepers and carcasses where packs feed, the held flare, station lockers), these are left:

| Asset | What the list says it is for | Seen in the scripted runs |
|---|---|---|
| `person.guest` | Guests on the walk in the builder and the console, panicking in an incident | Never: no guests on screen in any act |
| `person.founder` | The player seen from outside: on the test-ride deck and on the ending card | Never (the ending card is text only) |
| `fx.stun` | The stun-round burst on the console map | Never |
| `vehicle.helicopter` | The escape helicopter on the strongpoint pad | Only in the breach's last tick, on the strongpoint's deck (`firstPersonView.ts:558`); the sampling did not land on that tick |
| `animal.gallimimus` | A gallimimus pen | Not in these parks; the view models draw any species |
| `demo.crate` | The asset viewer's demo crate | Dev only |

The first three went to `asks/browser.md`. The first version of this list (lane/proof `b96f1df`) also had `fence.light`, `person.keeper`, `fp.flare`, `prop.carcass` and `station.ammo`; the graphics lane has drawn them since.
