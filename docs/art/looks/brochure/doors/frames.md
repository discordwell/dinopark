# Frame comparison

[Review](review.md) · [Placement](../../brochure.md#doors-at-night) · [Proof camera](../../../../../src/lookspage/doors/main.ts)

I used a clean copy of the starting commit `46a3848` and another copy with the new assets. One software browser at a time, 960 × 540. I ran the eight [packet batches](../../brochure.md#photographs) on the original, then read the same views with the same query times through one `driveBuild` on the revised kit. Both runs also took the separate `look-night.html` series with `node src/lookspage/night/shots.ts`. The old tracked packet is historical. Before editing, `node tools/diff-look.ts tracked before/shots/look` found the same 38 differences as [the previous job](../night/frames.md), excluding its untracked 480 control. I included the generated 480 control in both fresh sets.

**One of 162 packet exposures changed.** Every builder view and every split view matched. No image was added, dropped or resized. An initial gate replacement changed gates in the backgrounds of other subjects, including twelve effects frames. Giving the new gate a variant preserved all those frames.

| File compared by `node tools/diff-look.ts` | Changed pixels | Where |
|---|---:|---|
| `buildings/building.strongpoint-breach.png` | 20,475 | Oblique open vault, raised bar, white lenses, vent faces and stair |
| `lock.png` | 39,425 | Shut strongpoint, lower jamb spill, rams, striped beam, two-lamp default |
| `stairs.png` | 6,553 | Open strongpoint, raised beam, row, flight and side rails |
| `rescue-40.png` | 4,450 | Strongpoint front and reflected light seen from 40 m to its beacon, sweep unchanged |
| `landing.png` | 45,978 | Contact sheet containing lock and stairs |
| `lights.png` | 4,450 | Contact sheet containing rescue-40 |

The last five files belong to the 153-file night series (125 exposures and 28 sheets). Only three individual night exposures changed, all of the strongpoint entrance. The final fit adjustment to the unpowered station came after the packet render. I compared visible buffers and lights for default, empty and staffed against the render build. All matched. I took the station and circuit sheets again with the final fit.

## Limits

[Pose tests](../../../../../src/assets/looks/brochure/doors.test.ts) cover the new variants and the six-lamp maximum omitted from the default cost survey. All use the existing shared stock and atlas. No new point light slots or stencil geometry. Each row counts visible triangles at scale 1. The optional level cable is separate and can be merged with other static scenery.

| New breach form | Triangles | Draws | Previous packet ceiling |
|---|---:|---:|---:|
| Numbered gate open / shut | 570 / 520 | 3 / 2 | 576 |
| Displaced bay | 245 | 1 | 255 |
| Six-lamp strongpoint open / shut | 2,544 / 2,522 | 1 | 2,654 |
| Unpowered station | 799 | 1 | 860 |
| Whole command center open or shut | 1,920 | 1 | 2,090 |
| Broken guest rail | 184 | 1 | 198 |
| Low heliconia | 398 | 1 | 466 |

## Reproduce the 90 pairs

1. Copy `look-doors.html`, `src/lookspage/doors/` and `src/assets/looks/brochure/power.ts` into the starting copy. The helper is imported by the page and unused in the baseline. Run `node src/lookspage/doors/shots.ts --baseline` there. The old waiting state uses empty, the old sliding door uses closed, the old broken rail uses whole, and the old lock has no partial display.
2. Copy `shots/doors/` to this checkout and run `node src/lookspage/doors/shots.ts --publish`. One-pixel gutters surround the native photographs. I checked all 180 crops against their individual 320 × 180 RGBA buffers. In the browser I checked B against the control, wrapped from first to last and back, then advanced and rewound the hand lamp.
3. `pnpm typecheck` and `pnpm vitest run src/assets src/contract tools` passed, 261 tests in 22 files.
