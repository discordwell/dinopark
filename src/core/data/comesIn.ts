/**
 * 2026-12-31: a small hunter comes after him into his keepers' tunnels, by an arch whose bars he has wound up or a round door that stands open (breach/animals/comesIn.ts). [mine], every number.
 * - `lost`: it follows who went in there so many seconds ago at the most, so near the way in; and goes in so long after it set out to look for one it `heard` in there; `far`: no way of more metres to it.
 * - `waits`: the seconds from his going in to its first foot in there, by which pair it is: it stands at the head of the ramp or in the door, noses, and is heard.
 * - `pace`: metres a second, on its way to the door, on the scent, and at a run once it has him; he walks 3 and runs 6 for some seconds.
 * - `drops`: the same as it leaps in by a hole in the ceiling, over the ground.
 * - What it has of him down there: `sees` metres, a foot set down upright or at a run so many metres along the tunnel, and its nose.
 * - `growls`: so near, with nothing between, it growls, and comes on at `pace.growls`: who walks on is come up with, who runs is not. When the growl has had its seconds (ANIMAL_UNSEEN) and it is within `springs`, it coils for `coils` seconds and leaps; `leaps`:
 *   the seconds of that, and he farther off than `reaches` by then, it comes on.
 * - `noses`: it looks about where it last had him, seconds; `most`: longer than this it stays down there for nothing.
 * - `mate`: the other of the two stands so far from the way in.
 */
export const COMES_IN = {
  lost: { seconds: 8, metres: 14, heard: 20 }, far: 70,
  waits: [2.4, 4.2],
  pace: { there: 5, scents: 2.7, runs: 4.7, growls: 3.9, leaves: 3.6 }, drops: 4.6,
  sees: 17, hears: { step: 24, run: 45 }, nose: 4.5,
  growls: 8, springs: 4.6, coils: 0.45, reaches: 6.2, leaps: 0.5,
  noses: 3.5, most: 32,
  mate: 2.6,
} as const
