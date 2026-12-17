# Caldera Reserve · Wish you were here

## The map

Pip, the smiling tyrant, greets you from a sunrise above the ticket windows. The whole resort wears his colours, down to the triangles of bunting across the promenade. Give every attraction one shape a child could find again on a folded map.

## The copy

The map is on the wet ground, open at your feet. The copier has taken out every colour except the red of the signs, and the only person on the path has stopped moving. Pip is still smiling above the broken glass.

[Compare the entrances](brochure/pair.png) · [Map](brochure/builder.png) · [Near](brochure/builder-near.png) · [Far](brochure/builder-far.png) · [Gate](brochure/breach-gate.png) · [Hall](brochure/breach-center.png) · [Walk](brochure/breach-path.png)

## Colour separations

| Role | Map | Copy |
|---|---|---|
| Deep outline, socket | `#123849` | `#030606` |
| Structure and glass | `#136372` `#107e96` `#2ec4c7` | `#28302c` |
| Roof, warning, crest | `#ed4034` `#ff793a` | signal `#ff1506` |
| Trim, sun, tooth | `#ffb928` `#ffe467` `#fff5d5` | `#a6b0a6` to `#fafff6` |
| Grass, trees, water | `#addb5b` `#148363` `#10adc0` | `#0f1413` to `#28302c` |
| Paving, sand | `#ffe2ad` `#eedd89` | wet highlights `#d1ffe3` |
| Hide, bands, belly | `#f27526` `#3f293d` `#ffe399` | `#030606` to `#5f6a63` |
| Air | clear | zenith `#0f1413`, horizon `#5f6a63` |

Use cream interface stock `#fff5d5`, navy text `#123849`, gold selection `#ffb928` and red alerts `#ed4034`. Set one verb per tab in bold 16 px system sans, 14 px tabular numerals and 22 px heavy slanted headings. Leave the picture free of captions, particularly anything that would give away the cut.

## Making another attraction

Work in `src/assets/looks/brochure`. Each file takes a shared `Press`. Draw one elevation in metres with +Y up, +Z front, pivot under the centre. Use `Cut.at` for local assemblies, `lathe` for stepped sections, `quad` for painted faces and `finish` once per rigid part. Join static scenery before drawing. Keep pivots, door intervals, lettering bounds, body sections and colour assignments in that one construction. Branch on `press.night` only for changes to relief, surface or state. The hall keeps its 11.46 m canopy and 6.36 m mascot. One pane goes missing. Gate 07 swings out from the same hinges on the 36 m square enclosure.

**Map.** Start with a strong roof plan, round the public corners and bring the sign round to face the reader. Repeat two features at smaller scales, like the marquee stripes on awnings and parasols. Use light tops, two values on sides and separate contact shapes. Give eyes, hats and teeth enough area to survive at 12 px/m. Never airbrush a gradient or draw a perspective skyline.

**Copy.** Let the underside, side return and back of the sign take real space. Keep planes broad and joints angular. Use hard sockets, one pin of reflected light and an uneven tooth line. Preserve the printed expression exactly. Expose wear where water runs down walls or shoes cross joints. Never scatter screen noise, tear the frame, add another accent hue or light the whole enclosure.

## Printing and projection

Canvas paths in `plates.ts` draw the emblem, type, direction marks and three scalloped tree crowns. Day uses a 1024² RGBA8 sheet and two 256² repeating tiles, linear magnification and trilinear minification. Index paving by world XZ / 6 and lawn by XZ / 12 so edges agree. Use a depth-tested cutout for the distant canopy and solid geometry for the trunk, buildings and walkers. Instance each outfit by joint so guests disappear behind walls.

Use orthographic azimuth 45°, elevation 30°, clips 1–410 m. Widths are 39, 79 and 158 m, split 29 m. MSAA on, device pixel ratio capped at 1.5. In display RGB, keep tops with normal Y above 0.77 at full ink. For other faces, dot against (−0.26, 0.55, 0.77). Above 0.24 multiply by (0.99, 0.98, 0.95), otherwise (0.77, 0.84, 0.89). Project shadows onto Y 0.074 at XZ offset (0.66, −0.31) per metre high. Stencil once at 34% `#063c44`.

Night uses a 512² version of the sheet with cracks replacing foliage. Four seeded 128² RGBA8 tiles cover grass, paving, drip marks and overlapping scales. Project wear every 4 m and scales every 1.7 m. Nearest sampling, zero mip levels beyond base. Render 480×270, CSS pixelated 2× at capture, 240×270 on the split side. Keep 270 rows on resize. No MSAA. Snap vertices beyond 0.5 m to ¼ pixel. Mix 68% perspective and 32% affine on labels, perspective elsewhere. Quantise to RGB555 with a 4×4 ordered Bayer threshold.

Eyes 1.6 m above paving, vertical FOV 54° (70° split), clips 0.09–40 m. Blend to green-grey fog with smoothstep from 6 to 36 m, dome radius 38 m. Desaturate with RGB weights (0.29, 0.59, 0.12). Start at 0.08 ambient plus 0.19 Lambert toward normalised (0.5, 0.8, −0.3). Use 16 per-fragment lamp slots, two off. At distance r below 8 m, multiply power by (1−r/8)²/(1+0.14r²), cap at 2.2, then multiply by 0.13 + 0.87 Lambert. Use power 8 at 4.88 m along paths, 3–6 at the marquee and 5 red at gates. Add 0.67 eye light fading by 17 m. Wet highlights use exponent 63.

## Motion and limits

Pose only from clip and absolute seconds. Give the tyrant a 4 s breathing cycle, 1.72 s stride with planted two-link legs and counter-swinging tail, and a 3 s night roar led by the head. Guests walk at 1.26 m/s on a 0.92 s cycle. Leave the lone red cap motionless.

Per-asset ceilings include projected shadows. Texture ceilings are **additional** KiB per instance. Share the entire stock once per look, including signs.

| Asset | Map triangles / calls / KiB | Copy triangles / calls / KiB |
|---|---:|---:|
| Building | 18,000 / 2 / 0 | 9,000 / 1 / 0 |
| Large animal | 6,400 / 20 / 0 | 3,200 / 10 / 0 |
| Person | 1,000 / 10 / 0 | 500 / 5 / 0 |
| Ground tile | 2 / 1 / 0 | 2 / 1 / 0 |

`pnpm shots:look:brochure` captures 960×540 at 1.14 s. `window.__stats` counts submitted geometry and shared texture bytes including mip chains, excluding framebuffers. Pair sums both canvases.

| View | Triangles | Calls | Texture bytes |
|---|---:|---:|---:|
| builder | 174,730 | 67 | 6,291,452 |
| builder-near | 168,834 | 47 | 6,291,452 |
| builder-far | 174,730 | 67 | 6,291,452 |
| breach-gate | 86,577 | 15 | 1,310,720 |
| breach-center | 83,629 | 5 | 1,310,720 |
| breach-path | 78,017 | 18 | 1,310,720 |
| pair | 252,463 | 52 | 7,602,172 |

## Repeating the compositions

Put the pen at the origin, gate at (0, 0, 18), hall at (−33.4, 0, 18.6) yawed 45°. Aim the map at (−10.65, 0, 10.65), or the hall pivot for near and split. Night eyes sit at world Y 1.644. From gate XZ (1.59, 26.1) aim at (0.04, 2.83, 18.71). From path XZ (−14.5, 23.85) aim at (4, 2.04, 24). In hall coordinates use XZ (4.1, 20.2), split (0.75, 20.27), aiming at (0, 5.69, 5.68). This keeps the grin above the doors and leaves the ground emblem visible.
