# Four neighbours on the walk

Run `pnpm shots:look:herd` for the prints. Open `look-herd.html?view=triceratops-charge` to step the pose with the arrow keys. The filename without the extension selects a view. Append `&clip=roar&t=0.6` to check a different clip or time. The camera stays put. The page moves the root at the nominal gait speed while stepping. Step left to advance a countdown. The game supplies its own route, heading and clock.

**Two scales.** The four `animal.*-builder` prints use PLAN_LOOK step 7 (400 m high), and [herd-far](herd-far.png) and [set-overview](set-overview.png) use step 8 (546 m high). At 960 px that's roughly a pixel per metre at the far end. The extra prints without the prefix use the packet's 103 m lens, and [set-builder](set-builder.png) its 184 m lens. Use these to inspect the cutouts. The close pens are two cells square. At the live zooms the existing species use their game pen sizes. The hall, lamps and visitors are scale references. The diplodocus needs its own map scale in a two-cell pen. The current global 3.4× would put 82 m of animal in 48 m.

**Silhouette and motion.** A plum back carries alternating vermilion fans, saffron birds have long white tracks, jade shoulders lead to a coral sunburst, and a blue neck carries gold diamonds. Those broad shapes have to work before eyes and feet resolve. Keep the eyes lateral and the mouths closed. On the first-person clock, rest, wander and feeding ignore you. Alert sets the gaze and braces the shoulders. Swing and charge count down, so the strike lands at zero and the running feet track backwards as the actor advances. The flock flees. Only the charge, swing and death use the actor timer in the relevant game modes. The rest loop on absolute time. The proof passes eight separate gallimimus to `flock`. It combines the four rigid body parts by type and flattens both instances of each leg part, preserving individual phases in seven calls. Call `update()` after posing. Use standalone instances for the larger animals, especially the diplodocus whose neck and tail vertices move independently.

| Animal | Close | Opening zoom | On foot | Day triangles | Night triangles | Shared stencil triangles |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Stegosaurus | [Fans](stegosaurus-builder.png) | [Pen](animal.stegosaurus-builder.png) | [Swing](animal.stegosaurus-breach.png) | 1,956 | 1,938 | 1,028 |
| Gallimimus | [Tracks](gallimimus-builder.png) | [Pen](animal.gallimimus-builder.png) | [Scatter](animal.gallimimus-breach.png) | 868 | 836 | 356 |
| Triceratops | [Shield](triceratops-builder.png) | [Pen](animal.triceratops-builder.png) | [Warning](animal.triceratops-breach.png) | 1,878 | 1,843 | 952 |
| Diplodocus | [Neck](diplodocus-builder.png) | [Pen](animal.diplodocus-builder.png) | [Crossing](animal.diplodocus-breach.png) | 2,008 | 1,970 | 900 |

Each row costs seven opaque draws in either look and adds zero texture bytes. The birds cost 6,944 triangles together by day and 6,688 together at night. The builder currently supplies one animal entity per pen. The eight-bird arrangement demonstrates the batch for a scene that supplies all eight.

## First print notes

| Print | What needs work |
| --- | --- |
| stegosaurus-builder | Front and rear knees nearly meet. The pose reads too much like a lunge. |
| animal.stegosaurus-breach | Belly disappears between bright legs, pennant and spikes lost against the shrubs. |
| gallimimus-builder | Two straight ranks. Last bird wades into a palm. |
| animal.gallimimus-breach | Horizontal grey shapes run into one another at one height. |
| triceratops-builder | Horns run into water, body too square behind the head. |
| animal.triceratops-breach | The warning reads like grazing. Only one horn shows. |
| diplodocus-builder | Little face lost in an orange tree. |
| animal.diplodocus-breach | Foreleg looks folded, toes off frame, far leg invisible. |
| triceratops-charge | Eyes absent, frill almost black and no sense of proximity to the gate. |
| diplodocus-feeding | The small mouth and raised hand merge with the rail. |
| set-builder | Even rows of trees bury two faces. Repeated spacing looks mechanical. |
| set-pair | Right horn cropped, both heads fall right of centre. |
| animal.stegosaurus-builder | Hall disconnected, outer trees unnaturally regular. |
| animal.gallimimus-builder | Water merges with the striped runners. |
| animal.triceratops-builder | Teal on teal swallows the horns and head. |
| animal.diplodocus-builder | Hard to separate the small animal from the pool. |
| herd-far | Two guest lawns empty, blue neck barely resolves. |
| set-overview | Hall sits on the flock pen. |

## Reprints

- **Second pass.** Moved the warning and the [10 m charge](triceratops-charge.png) to the open gate. The first-person camera is 10 m from the base on its facing axis. Changed the low surfaces to the worn monochrome stock because the apex hide loses nearly all its light below 2.45 m. Kept the plate tips, frill band, neck diamonds and eye glints. The two lamps still obscured parts of the swing and crossing. One eye vanished against the brow at an oblique angle.
- **Third pass.** Changed the leg timing, offset the runners, turned the long neck away from the bank, shifted the hall outside the walk and brought the horns together in the [split](set-pair.png). Moved a lamp off the arc of the tail. The head-on print now catches both eyes. A palm lined up with the other lamp and the blue feet overlapped on the map.
- **Final pass.** Separated the lamp and palm and picked a longer stride for the blue animal. For [feeding](diplodocus-feeding.png), kept both animal and visitors at life size and used the existing viewing platform with the builder's sky and sun. Its floor is at 4.77 m. The muzzle reaches the waving hand at 2.6 s and tucks clear of the roof on the approach. The far camera still reduces the runners to dashes. Keeping their group direction and alternating tail flashes is more useful there than adding small details.

**Integration.** The 3.7 × 9.6 × 24 m base-pivot diplodocus uses the triceratops list, including charge. A 1.51× map animal fits across the centred 48 m paddock in the prints. The game's generic figure eight also needs enough clearance at turns. No species catalogue, steering, screen or game renderer changes are included. The platform is the current registry version. A replacement with a different rail height or canopy overhang will need a new contact check.
