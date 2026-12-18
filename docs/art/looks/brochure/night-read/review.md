# Five wrong turns at night

[Proof page](../../../../../look-night-read.html) · [Game handoff](../../brochure.md#reading-the-night) · [Camera](../../../../../src/lookspage/night-read/photo.ts) · [Before costs](before.csv) · [After costs](after.csv)

I used the [accounts](../../../../play/second-night/README.md) and the frames linked below to stage the comparisons. I photographed 222 controls under R102 and Night life at `32212b6` and eight more of the separate pen garden at `17f25e63`, each before changing the subject. Each has a matched revision. Select subject, metres and light. Press T to shrink both to 160 × 90.

## What changed

1. **Verge** · [Flowers](../../../../play/second-night/12-figure-is-flowers.jpg) · [Red pool](../../../../play/second-night/28-A4-plants-read-as-people.jpg) · [20 m before](palms-20-pool-before.png) / [after](palms-20-pool-after.png)

   R102 dulled the red but left upright clumps. The heliconias fan sideways, the rosettes fold low, the balloon sits at its tie and the exhibit sign has a low triangular foot. The pen floor had its own [spikes at standing height](garden-20-pool-before.png). I [laid them across the leaves](garden-20-pool-after.png) even at 1.4×. The wreck has two low lamps across a bumper. The alarm lost its hanging sign. Against a detail member at 8–30 m the regulation board, bins and flowerbed already read as rectangles or a continuous bed. The remaining trees, posts and canopies stand well above a person. At 30 m unlit leaves almost disappear. Only the person rises above them.

2. **Pen** · [Post](../../../../play/second-night/08-red-post-cannot-tell.jpg) · [Return](../../../../play/second-night/11-the-same-post-again.jpg) · [Inside](../../../../play/second-night/33-B4-inside-the-gate-arm.jpg) · [25 m before](open-25-mist-before.png) / [open](open-25-mist-after.png) / [shut](closed-25-mist-after.png) / [broken](break-25-mist-after.png)

   The old pair still lost its inner edges. Cream uprights and braces frame the gap. A red latch spans a shut gate. Sheared rails and one tilted number mark a break. At 50° the leaves still overlap in projection, so the two mint catches and the stripes on the paving show where to walk. The broken comparison replaces the game's unnumbered 0 with 105. The fallback row keeps 1 throughout.

3. **Relay** · [Mast](../../../../play/second-night/09-mast-cannot-tell.jpg) · [Inlet](../../../../play/fifth-night/21-barred-station-member-b.jpg) · [Try](../../../../play/fifth-night/22-e-at-station-barred-b.jpg) · [40 m before](on-40-mist-before.png) / [dead](dead-40-mist-after.png) / [held](held-40-mist-after.png) / [live](on-40-mist-after.png)

   The old cap shared the walk light's shape. A diamond on a tall fork goes from red through half white to white with a contact across it. Only the switch carries lightning. The inlet has a lock and the vault pilots have numbers. The original hold had only overhead pips. The new handle and six case windows follow the same share. At 1 m the row is near the top of the frame.

4. **Strongpoint** · [Wall](../../../../play/second-night/30-A4-strongpoint-wall-no-door.jpg) · [Approach](../../../../play/second-night/15-strongpoint.jpg) · [Door](../../../../play/second-night/16-strongpoint-door-nothing.jpg) · [60 m before](east-60-mist-before.png) / [after](east-60-mist-after.png)

   The sweep floated alone beyond the 34 m cut. The lit cab, roof edge and H now locate the building. Gold arrows lead to the door jambs, with both routes marked on the back. Nearby scenery can hide them. Objects wholly beyond the cut have no depth to mask them.

5. **Station** · [Two panes](../../../../play/fifth-night/08-two-lit-panes-a.jpg) · [15 m before](watch-15-mist-before.png) / [after](watch-15-mist-after.png)

   The sill hid the sentry and the rack faced inward. Lower glass now frames the cap and a rifle on pegs separately. Side and rear glass repeat their shadows. Empty pegs remain after pickup. The two independent states use 13 and 19 here, both formerly ordinary staffed rooms. At 26 m the panes give a bearing. Read their contents at 15 m.

## Second pass and limits

I shrank every pair and checked the upright figure, the lamp beside each diamond and the walkable gap. The first cut left the exhibit edge tall, joined the panes at 26 m and lost some corner arrows at 30 m. I lowered the board again, widened the divider and recessed the sign backing. I also marked the 1.70 m strip and tipped the fallen plate above the hand at 6 m. These are my screen checks. The five players have yet to try the revisions.

The camera uses the game's eye, hands, sight filter and marks at 320 × 180, 52°, time .5 s. Distances are horizontal to the subject plane. The verge compares isolated props at their pivots. Mist keeps their own fixtures. Pool adds a walk spill, red under the palm, and a second walk spill by the eye from 20 m. The far comparisons keep the normal draw distance. These are controlled stills, without route enlargement or a running park simulation.

The [20 m hold](held-20-pool-after.png) peaked at **5,655 → 5,493 triangles, 15 → 15 calls**. Verge and signs peaked separately at **20 calls** in both passes. No day change. Hashes matched for the builder matrices, vertex attributes and stencil positions of 32 assets across 13 sample variants and every pre-existing clip. The packet lists the measured asset maxima. The exhibit tests require identical survey vertices, so the night shader lowers the pen flowers before they bend underfoot.

Run `node src/lookspage/night-read/shots.ts` for the revised stills in one browser. The archived control driver at `32212b6` accepts `--before`. The additional garden controls used `shots.ts garden` at `17f25e63` with the output filed under `before`.
