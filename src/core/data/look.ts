/**
 * The graphics lane's numbers: how the first-person night and the dressed park look. Presentation
 * only, never a rule; the rules' numbers stay in their own tables. src/core/view reads the dressing
 * numbers (how much grows where, how wide the paved way is) and src/game reads the night's (the
 * tone mapping, the light pool, the wet ground).
 */

/**
 * The breach as the picked look prints its night (docs/art/looks/brochure.md, "Using the look in a
 * scene"), as the look panel asked: near black beyond the lamps' reach, the far distance
 * swallowed, red the only colour. The look's own stock (src/assets/looks/brochure/press.ts) is
 * handed the scene overrides below each frame. The stock and patched materials share the same
 * uniforms and shader functions (src/assets/looks/brochure/illumination.ts).
 * Colours are display values, 0 to 1.
 */
/**
 * Round eleven, the black meadow (the brief's step 6: "between lamps the lawn is a black field with a pool at your
 * feet for minutes"): wet grass at a grazing look catches the mist bank's light. On the lawn's tiles, the
 * mist's colour times `strength`, times (1 - cos of the look's angle to the ground) to the `grazing` power,
 * patterned by the lawn's blades, faded in from `from` to `by` metres (the eye's own pool is nearer).
 */
export const LAWN_SHEEN = { strength: 0.4, grazing: 2.5, from: 3, by: 10 } as const

/**
 * Look round twenty-four (R157 (2): "the park's own path lamps burn along the route to the next job and are dark
 * elsewhere"): the path lamps the lead's way passes (gameplay's Lead.lamps) burn at `power` (a walk lamp's is 11), so
 * their pools reach one to the next; every other path lamp is dark, whatever its relay. Where the way leaves the lit
 * paths (Lead.marks) a lamp post stands for the night `aside` metres to the right of the way, lit as they are.
 */
// Look round twenty-eight, step 1 (tools/look/way-gaps.ts: a walker that goes by the frame alone had nothing of the way in
// its frame for 21 s on exposed's walk to the shelter and 14 s on compact's, where the lit path ran on past cells without a
// lamp; a lamp past NIGHT_PRINT.far is a white point like every lit station's): where the way runs on more than `fill`
// metres past the pool of its last burning lamp (`pool` metres round its foot), path or not, a lamp stands for the night
// there too, as at a mark.
export const WAY_LAMPS = { power: 16, aside: 1.6, fill: 22, pool: 8 } as const

export const NIGHT_PRINT = {
  /** The frame is drawn this many rows high, its width following the window, and scaled up with hard pixels. The look keeps 180 (320 x 180); the panel's other candidate was 270. */
  rows: 180,
  /** Vertical field of view in degrees. */
  fovDegrees: 52,
  /** The eye's clip planes in metres: nothing shows beyond the fog. */
  near: 0.09,
  far: 34,
  /** Still scenery farther than this (metres, to its bounding sphere) is not drawn. */
  drawMetres: 34,
  /** R294: how much farther one sees from well over the mist (FirstPersonView.over), metres: a deck's roof, a hunter in the open, lamps, and only as shapes. */
  overMetres: 28,
  /** Optional overrides passed to the brochure's setLights. Omit fields to use the stock defaults. */
  lighting: { print: true },
  /** Where a park lamp's light sits above its base, metres: the walk lantern's diffuser. */
  lampHeight: 6.07,
  /** Lamp powers by what lights. */
  power: { walkLamp: 11, stationLamp: 6, wayLamp: WAY_LAMPS.power },
  /** Grime: a surface's grey value is scaled by base + dirt times the look's wall wear, laid every `every` metres. */
  wear: { base: 0.18, dirt: 1.05, every: 4 },
  /** Vertices farther than this many metres snap to 1 / perPixel of a frame pixel. */
  snap: { beyondMetres: 0.5, perPixel: 4 },
  /** The print: grey value is the dot with `luma`, inked as paper1 v + paper2 v^2. */
  luma: [0.29, 0.59, 0.12],
  paper: [
    [0.84, 0.89, 0.88],
    [0.16, 0.11, 0.12],
  ],
  /** The one colour that survives: a pixel whose red leads green and blue by this share of its red (smoothstep from, to) is inked signal red. */
  signal: [1, 0.083, 0.022],
  redShare: [0.5, 0.72],
  /**
   * R102 (docs/art/looks/brochure.md "Night light R102"): outside, a lit stand-in keeps its own colour
   * soured: `keep` of its chroma, then times `cast` (green up, red down), before the light multiplies it.
   */
  sour: { keep: 0.74, cast: [0.89, 0.98, 0.84] },
  /** R102: the air comes in over the fog's last part, from this share of the way from its near to its far edge. */
  veilFrom: 0.53,
  /** The frame darkens toward its edge: by `strength`, from `from` to `to` (in frame heights from the centre). */
  vignette: { strength: 0.48, from: 0.34, to: 1.1 },
  /**
   * Night sight (R45, R53: "As yourself, you are slower and your vision is blurrier"): beyond
   * `sharpMetres` the picture goes soft, fully by `softMetres`, as a blur of up to `pixels` frame
   * pixels over `taps` samples. At the frame's centre the distance blur is only `centre` of that, so
   * what you aim at stays readable; from `edgeFrom` to `edgeTo` frame heights off the centre it is
   * whole, and the edge goes `edge` soft at any distance.
   */
  sight: { sharpMetres: 7, softMetres: 22, centre: 0.35, edgeFrom: 0.22, edgeTo: 0.7, edge: 0.6, pixels: 1.1, taps: 8 },
  /** How much the rain shows against the dark, as a share of the day's rain, and its grey. */
  rain: { strength: 0.12, grey: 0.8 },
  /** Levels per channel (RGB555), stepped with a 4x4 ordered Bayer threshold. */
  levels: 31,
} as const

export const relayLens = [0, 9.76, 0] as const

/**
 * Lights seen through the dark (R57: darkness hides the world, never the way). Every lit lamp, a
 * station's lamp, the lights the scenery carries (a gate's red beacons, the hall's
 * windows), a relay's lantern and the strongpoint's deck lamps show as a small hard point, drawn
 * over the printed frame (src/game/scene/points.ts) out to `reach` metres while the geometry still
 * ends at NIGHT_PRINT.far. No glow and no halo: `sizes` frame pixels by distance (the first size
 * whose metres the light is within, else one pixel), the value full to `full` metres and falling to
 * `farShare` of it at `reach`, stepped to RGB555 with the look's Bayer threshold. Nearer than
 * `nearFrom` to `nearBy` metres the point fades out, where the lamp's own glass carries it. A point
 * is drawn `pull` metres toward the eye, so its own glass does not hide it.
 */
/**
 * Where the walk's lamps stand (moved here from firstPersonView's LOOK, unchanged, so the map's night's cut can stand its
 * all-night lamps where the view draws them, src/core/breach/wayLamps.ts): a station's own lamp `offsetShare` of a cell off
 * its centre; on a service road every `every`-th cell (by x + y parity) carries one, on the guest walk every cell.
 * `bare` (R227, the coordinating session's, 2026-12-22): prop.lamp's variant with no banner on its post, for a lamp that
 * burns where a banner would hide a place's name (firstPersonView.ts walkLamps).
 */
export const WALK_LAMP = { offsetShare: 0.3, every: 2, bare: 300, /** A hut's by a road stands so far off its edge. */ offRoadMetres: 1.8 } as const

/**
 * R374: rounds that lie about wink as brass does, within `metres` of him: for `share` of every `seconds`, and again as he goes round them (`turns` winks to a whole way round). A single one by a
 * keeper or a gate was not to be seen from three steps, and only the hand that went out to it told of it (looked at on 2026-12-25). It says nothing from farther off.
 */
export const BRASS_WINKS = { metres: [1.4, 11], seconds: 2.7, share: 0.09, turns: 14 } as const

export const FAR_LIGHTS = {
  reach: 120,
  full: 45,
  farShare: 0.42,
  nearFrom: 6,
  nearBy: 11,
  pull: 1.6,
  sizes: [
    [22, 3],
    [60, 2],
  ],
  /**
   * How each kind of light shows: red (NIGHT_PRINT.signal, else white), `pulse` as the lamp model's
   * red breathes, `blinkHz` for a hard on and off (0 steady), and `bigger` frame pixels added to its
   * size. A dead relay blinks, unlike anything else in the park, so it is the light a player looks for.
   */
  kinds: {
    lamp: { red: false, pulse: false, blinkHz: 0, bigger: 0, eye: false, sky: false },
    beacon: { red: true, pulse: true, blinkHz: 0, bigger: 0, eye: false, sky: false },
    relayDead: { red: true, pulse: false, blinkHz: 0.8, bigger: 1, eye: false, sky: false },
    relayOn: { red: false, pulse: false, blinkHz: 0, bigger: 1, eye: false, sky: false },
    // R54, R59: an animal's eyes on you (FirstPersonView.glints): one frame pixel each at any distance, and they do not fade near the eye as a lamp's point gives way to its lamp.
    look: { red: false, pulse: false, blinkHz: 0, bigger: 0, eye: true, sky: false },
    marked: { red: true, pulse: false, blinkHz: 0, bigger: 0, eye: true, sky: false },
    // Look round twenty-three (HELI_LIGHTS): the helicopter's running lights while it flies in, shown at any distance
    // (`sky`: past `reach`, at full value), where the kit's heliFar gives none and its hull is past the frame's far plane.
    heliRed: { red: true, pulse: false, blinkHz: 1, bigger: 1, eye: false, sky: true },
    heliWhite: { red: false, pulse: false, blinkHz: 0.7, bigger: 1, eye: false, sky: true },
    // Brass on the ground (BRASS_WINKS): one pixel as he comes by it, and as near him.
    brass: { red: false, pulse: false, blinkHz: 0, bigger: 0, eye: true, sky: false, tint: [1, 0.74, 0.34] },
    // R444, on a calm night: a window with somebody awake behind it, a lamp of the track he rides (LampView.warm). `clear`: the rules have looked and nothing stands before it (core/visit/life.ts), so the picture's
    // depth is not asked: out there it is not the scene's own (measured 2026-12-28: 44 m for a hotel's wall at 59), and no lit window past some 30 m showed.
    warm: { red: false, pulse: false, blinkHz: 0, bigger: 0, eye: false, sky: false, clear: true, tint: [0.98, 0.7, 0.36] },
  },
  /** A white light's colour. */
  white: [0.94, 1, 0.97],
  /** Points an asset shows by its clip, in its own frame (metres, +Z its front), and their kind. */
  carried: {
    // The beacon's lantern (marker.relay): blinking red while its relay is dead, the thing to find; white once on.
    'marker.relay': { dead: [[...relayLens, 'relayDead']], on: [[...relayLens, 'relayOn']] },
  },
} as const

/**
 * R88: a station with people in it and no power (R74) shows a hand-lamp moving behind its front
 * shutters (src/game/scene/marks.ts), drawn as warm dashes in the shutters' gaps. `at` is the shutters'
 * centre in the station's own frame (station.security's night form, its front shutters at x 0.85, z
 * 1.84, 1.1 m tall from 1.54 m), `halfWidth` how far either side the lamp walks, once across and back
 * in `sweepSeconds` with a `wander` share at `wanderRate` times the pace; it shows at full from `full`
 * metres and fades out by `reach`; `gapsNear` dashes within FAR_LIGHTS.sizes[0][0] metres, `gapsFar`
 * beyond; `value` its brightness, dimmed by up to `flicker` at `flickerHz`.
 */
/**
 * R90 and art/doors ("Doors at night"): the strongpoint's door carries a lamp per relay the way out
 * needs, red while dead and white once on, at most `lamps` of them; its variant is
 * `variantPerLamp * count + mask` (bit 0 the leftmost lamp seen from outside). The rules name at most
 * as many relays as it has lamps (STRONGPOINT.doorRelaysMax), so every lamp white is the door open.
 */
export const STRONGPOINT_DOOR = { lamps: 6, variantPerLamp: 64 } as const

/**
 * Round sixteen (the kit's night core, "Door and corner", src/assets/looks/brochure/jobs.ts socketVariant): the
 * shelter's sockets as the kit draws them on its door, in place of STRONGPOINT_DOOR's lamps: `shapes` in the kit's
 * order (a slot's number is its place here plus one, 0 a socket still needed), digits in `base` after a leading 1,
 * plus `bias` (above every lamp variant); one to `most` sockets.
 */
export const SHELTER_SOCKETS = {
  bias: 1024,
  base: 11,
  most: 6,
  shapes: ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus', 'station', 'lab', 'yard'],
  /**
   * Round eighteen (art/night-far b7b9e3ef: "Its fallback to old lamp bits loses a lever or compy"): a board with a
   * lever or a compy pulled numbers `shapes` then `extra` from 1, in `extraBase`, plus `extraBias`.
   */
  extra: ['lever', 'compy'],
  extraBase: 13,
  extraBias: 4_000_000,
} as const

/**
 * art/doors: a command center you did not sit in (R39) is `closed` until you come to its door, and
 * `open` while you stand within `openMetres` of its doorway or inside it.
 */
export const SPARE_CENTER = { openMetres: 4 } as const

/**
 * art/doors: a pen's gate at night is drawn as variant `nightVariant + penNumber` (numbered posts, open
 * with tracks leading out, shut with a locking seam), the builder's day gate as `penNumber`.
 */
export const PEN_GATE = { nightVariant: 100, /** R369: unlit, a chain round its leaves. */ chainedVariant: 400 } as const

/**
 * art/left: the station room's variants. Lit, nobody on watch (R108, R116: no member is drawn waiting): `brass` + the
 * rack's rounds, up to `brassMost`, the rack at `rack` (station-local metres, facing out through the window) (round sixteen, the kit's night core: the brass on the rack through the window, which
 * replaced the rifle `stocked` and the empty hook `taken`, R121). Round fourteen
 * (stranger J: "a SECURITY building, door open, nothing inside, and E does nothing"; eleven more minutes unarmed): a
 * station without power is dark, no lamp over its door and its door shut (clip 'empty'), and `open` (added to the
 * variant) swings the door open while you stand within `openMetres` of its doorway, so you are not drawn walking
 * through a shut door into it.
 */
export const STATION_ROOM = { open: 48, openMetres: 4, brass: 100, brassMost: 16, aid: 96, /** So much a page of the watch's log lies on its bench (LOGS in the art), told apart in the thousands; one more than there are: a bare pad. */ log: 1000, logs: 12, rack: { x: 0.85, z: 2.016 } } as const

/** Round sixteen: the kit's lever (relay.box by night): `variant` + the packs its red lenses show, up to `lenses`. */
export const LEVER = {
  variant: 10,
  lenses: 4,
} as const

/**
 * art/left at night: the belongings lie on the walk's paving (`pavingY`, the walk's top), kept
 * `clearMetres` beyond their own footprint off any fixture already standing there.
 */
export const LEFT_NIGHT = { pavingY: 0.02, clearMetres: 1.5 } as const

export const HAND_LAMP = {
  at: [0.85, 1.95, 1.9],
  /**
   * R102: the mark sits on the station's own 'torch' light (its 5 s walk behind the shutters), and fades
   * in from `nearFrom` to `nearFull` metres, so up close the lit cage and slots carry the lamp.
   */
  nearFrom: 11,
  nearFull: 22,
  /** Radians of flicker phase per metre east, so two stations' lamps never flicker in step. */
  phasePerMetre: 0.37,
  full: 30,
  reach: 60,
  gapsNear: 3,
  gapsFar: 2,
  value: 0.55,
  flicker: 0.35,
  flickerHz: 9,
  /** The lamp's colour as a LampView carries it, and as the mark's tint (warm, a torch's bulb, not the white of lit panes). */
  colour: 0xffc27a,
  tint: [1, 0.76, 0.48],
} as const

/**
 * R87: a relay is quiet while held and loud when it comes on. Its hold shows on the box's own six windows
 * (relay.box's 'hold' clip, src/game/scene/relayHold.ts) and the HUD's bar; the view's hold stands `pipsAbove`
 * metres over the box's top (round eleven: the stack of pips that hung there is gone, R126 (a)). When it comes
 * on, Astra's horn on the box is the loudest sound in the night (`hornVolume`, placed at the box), and
 * the lamps it feeds come on one after another away from you, `lampEverySeconds` apart in order of
 * their distance from you (src/game/scene/wave.ts).
 */
export const RELAY_LOOK = {
  pipsAbove: 0.35,
  /** Round eleven (R126 (d)): the windows on a relay box's cover (relay.box), lit one per whole part held, and the HUD's hold bar marked in as many parts. */
  windows: 6,
  hornVolume: 2.5,
  lampEverySeconds: 0.35,
} as const

/**
 * R39 at night: a command center the player built and did not sit in stands shut and dark (src/game/scene/night.ts):
 * none of building.bunker's own lamps, only `shelter`, the dim bar over its front door (x, y, z in its
 * own frame, +Z its front, and power), drawn as the kit's 'shelter' mark, seen from near only.
 */
export const CLOSED_CENTER = { shelter: [0, 2.9, 7.8, 0.47] } as const

/**
 * The kerb along every edge of the paving at night (src/game/scene/kerb.ts), so the walk separates
 * from the lawn within the eye light's reach (R57): metres high and wide, its inner face this far
 * inside the paving's edge, its colour (display RGB) before the night's print, and the step its
 * runs are laid in.
 */
export const KERB = { height: 0.24, width: 0.4, inset: 0.04, colour: 0xf2efe6, step: 0.5 } as const

/**
 * R57: cat's eyes along the paving's edges (src/game/scene/kerb.ts reflectorPoints, drawn in marks.ts):
 * one every `every` metres, `inset` metres inside the edge, `height` above the ground; each returns the
 * eye's light as one frame pixel, full `value` out to `full` metres and gone by `reach`, so the walk
 * reads thirty metres ahead with no lamp lit.
 */
export const REFLECTORS = { every: 3, inset: 0.3, height: 0.08, full: 12, reach: 32, value: 0.7 } as const

/**
 * R79: a relay's lead (src/game/scene/cable.ts), from the box's shoe (`shoe`, in the box's own frame,
 * +Z toward the lamp) to the first lamp it powers, stopping `short` metres from the lamp's foot: a
 * black run `width` by `height` metres, with pale collars `collar` metres long every `every` metres. Round
 * eleven: it lies slack, up to `slack.amplitude` metres either side of its line in waves `wavelength` long,
 * laid in pieces `piece` long (a straight rod read as a rifle; width was 0.14).
 */
export const CABLE = { shoe: [1.2, 0.085, 0.32], inlet: [3.425, 0.379, 2.46], offStep: 1.2, ground: 0.09, short: 0.25, width: 0.09, height: 0.05, colour: 0x111111, collar: { colour: 0xf2efe6, length: 0.2, width: 0.17, every: 3 }, slack: { amplitude: 0.22, wavelength: 3.4, piece: 0.4 } } as const

/**
 * Look round twenty-six, step 1 (stranger U: "Fences at night are invisible walls"): a pale cap along what stops the walk
 * (src/core/view/railCaps.ts), `tops` metres up by the collider's kind: on the guest rail's top where a rail stands at the
 * water and the site's edge (fence.light's red rail, 1.5 m), and on the middle wire of a pen's or a ground's fence, an
 * open gate's leaves and a glass tunnel (fence.wire's 1.27 m), where the hand meets them: a strip `across` metres deep
 * and `thick` high along the collider's middle; a `post` metres wide stands from the ground to the cap at each end, so a
 * gap is dark ground between two pale posts. It is the light you carry caught by the paint (src/game/scene/railCap.ts): `value` grey near,
 * fading from `from` to `by` metres from the eye, so a rail shows within about eight metres and is nothing farther off.
 */
export const RAIL_CAP = {
  // R213 (the coordinating session's, 2026-12-21; night-step-41 frame 713: "a pale waist-high rail, too close to see until
  // I looked down"): a pen's and a ground's fence is capped at its top band (fence.wire's, 2.45 m), so it reads as the
  // fence it is and not a waist-high rail; its wire is drawn below the cap (`wire`). Undo: fence and groundFence 1.27.
  tops: { fence: 2.45, groundFence: 2.45, gate: 1.27, glass: 1.27, site: 1.5, water: 1.5 },
  across: 0.1,
  thick: 0.04,
  post: 0.1,
  value: 0.12,
  from: 3,
  by: 8,
  // Look round twenty-seven, step 6 (look r26's own frame rail-exposed-03: "a flat grey line floating along the horizon"):
  // at a bank, where nothing else stands, the cap sits on a post every `waterPosts` metres, until art draws a bank rail.
  // Round twenty-eight: art drew it (BANK_RAIL); only the night-bodies print's "old" side still lays this cap.
  waterPosts: 2,
  /**
   * R213 (the coordinating session's, 2026-12-21; night-step-41 frame 709 and -43 frame 728: open grass on the screen and
   * "a scuff against something" for minutes against a ground's fence whose cap stood below the view): the fence's own
   * wire in the light you carry, from the ground to its cap, so pressed against it (0.35 m off, the frame at that distance
   * 1.4 to 1.9 m up) you see a fence filling the view, and 10 m off a lattice under its top rail. A pen's or a ground's wire
   * fence a diamond mesh `pitch` metres between wires, an electric fence its wires `pitch` apart; each wire `width`
   * metres, never thinner than a pixel; `value` grey within `from` metres of the eye and gone by `by` (the cap's light,
   * reaching further: the mesh is the whole height of the fence). Undo: `on` false.
   */
  wire: { on: true as boolean, pitch: 0.3, width: 0.018, value: 0.1, from: 4, by: 13 },
  /**
   * R214: each post at a gap in a ground's fence (a gate) stands `height` metres, `width` square, in the cap's paint, and
   * carries a lamp `lamp` metres square at its top in `lampColour`: the way out of a ground is seen from inside it. The
   * night prints the lamp a pale white and the fog dims it, unlike a lit sign: clear at 10 m, faint by the fog's reach
   * (seen in step mode on compact and exposed; it casts no light). Undo: `height` 0 (no posts).
   */
  gatePost: { height: 3.6, width: 0.22, lamp: 0.3, lampColour: 0xffc46b },
} as const

/** Surfaces painted to send the eye's light straight back whichever way they face, by how much (a share of the eye light): the kerb, so the walk's edges show as two pale lines ahead. */
export const REFLECTIVE = { kerb: 2.4 } as const

/** How wet each stand-in ground prints under the lamps (0 dry to 1 puddled); others are dry. The look's own paving is wet by its own paint. */
export const WET_GROUND = {
  'ground.park': 0.35,
  'ground.pen': 0.3,
  'ground.forest': 0.2,
  'ground.path': 1,
  'ground.service-road': 0.85,
  'ground.water': 1,
} as const

/** The night's brief lights, in the lamp model's power (negative is red), and how long or how fast they last. */
export const NIGHT_LIGHTS = {
  flare: { power: -6 },
  muzzle: { power: 7, seconds: 0.08 },
  relayOn: { power: 12, seconds: 1.2 },
  /** A dead relay's lantern lights the top of its beacon red within `within` metres, on for `onShare` of every `blinkSeconds` with the upper lens of its mark (the kit's `fault` rhythm, signals.ts). */
  relayLantern: { power: -7, within: 40, blinkSeconds: 1.25, onShare: 0.5 },
  /**
   * Look round twenty-eight (actors' 17:25Z; stranger W at sprawling's claw, f256 to f261: "nothing draws you round to the
   * EXIT behind you"): in the dome, from `after` seconds past the grab until you are in the tunnel, the EXIT's red spills
   * from behind you over the floor and the console ahead, from `behind` metres back from the eye toward the dome's two
   * lamps (the tunnel's side) and `up` metres high, beating between `low` and full at `hz`. Within the room's lamp reach
   * (the look's interior lamp.reach, 9 m): from between the dome's lamps, 5 m behind the eye, at -9 it moved 0.6% of
   * the frame by 8 grey levels and at -30 2% (tools/look/claw-frames.ts, png-diff.ts), the console being 8.8 m off.
   */
  exitSpill: { power: -16, behind: 1.5, up: 2.6, after: 0.6, hz: 1.4, low: 0.25 },
} as const

/**
 * Look round eighteen, step 2 (the feel lane: "a raptor hit at 18 m in the dark is almost invisible"; R135 (1): a round
 * must pass the body, so its height has to be seen): the muzzle's flash lights the scene ahead for its instant
 * (NIGHT_LIGHTS.muzzle.seconds, fading), as the eye's own light (the look's `eye` term) turned up and out: `eyePower`
 * at the middle (the night's 0.72), falling off by `eyeSpread` toward the edge (the night's 7) and gone by `eyeBy`
 * metres (the night's 16), with the fog held back to start at `fogNear` metres (the night's 10), so the ground out to
 * the far plane is lit for that instant and a body standing on it, near or far, shows against it. One light for
 * everything it reaches; nothing on the animals alone (actors' 01:12Z). The first frame drawn after a shot shows at
 * least `firstShare` of it, so a slow machine's frame cannot step over it.
 */
export const MUZZLE_FLASH = { eyePower: 2.4, eyeSpread: 1.6, eyeBy: 60, fogNear: 28, firstShare: 0.6 } as const

/**
 * R226 (the coordinating session's, 2026-12-22; night-step-52 and -53: "Animals and huts far off seem to hang above the
 * ground"): the ground past the last of the drawn lawn (NIGHT_PRINT.far, 34 m), which the picture showed as bare mist under
 * whatever stood out there. It is the mist at `near` of its light to `fromMetres` out and the whole of it by `toMetres`
 * (src/assets/looks/brochure/illumination.ts `air`). Undo: near 1.
 */
export const FAR_GROUND = { near: 0.42, fromMetres: 26, toMetres: 170 } as const

/**
 * R226: a station and the shelter past the fog are flat paintings of themselves (src/assets/looks/brochure/frontage.ts). The
 * painting comes in over the building itself, pixel by pixel, from `fromMetres` to `toMetres` off, where at 26 m from its
 * middle the one replaced the other at a step ("At one step they turn into dark, different buildings"). `hutFog`: the share
 * of the fog a station's own walls take from `clearFrom` to `clearBy` metres, so that it is as bright where it goes over.
 */
export const FAR_FRONT = { fromMetres: 19, toMetres: 30, hutFog: 0.35, clearFrom: 11, clearBy: 22 } as const

/** R227 (OVERHEAD.boomClearMetres in mapNight.ts): platform.deck's variant with no feed boom, nor the lamp on it, by a place's sign. */
export const FEED_DECK = { noBoom: 2 } as const

/**
 * Metres within which a moving thing is drawn at night, by asset (a clip-dependent reach for lamps:
 * a lit lamp's glow carries through the fog, a dead one is gone with it). Unlisted assets always draw.
 */
export const MOVING_REACH = {
  'prop.lamp': { on: 220, dead: 70 },
  'relay.box': 90,
  'station.ammo': 60,
  // Round eighteen (art/night-far b7b9e3ef): its lit walls carry the window past the fog, so it is drawn out to 320 m.
  'station.security': 320,
  'fence.electric': 130,
} as const

/**
 * Round sixteen (stranger local-3 at 35 to 60 frames a second: "A crosshair I could see. There is a tiny white dot at the
 * centre and nothing else"; it was 3 screen pixels at .55): the sight is four ticks round an open middle, in the night
 * print's own pixels so it reads at 320 x 180. Each tick `tick` long and `width` wide, `gap` from the middle, paper
 * (`ink`) inside a dark rim `rim` print pixels thick (`rimInk`), so it holds on the black meadow, the lit station's
 * front, the flare's red and the map's paper alike. No dot: the middle stays open on what you aim at.
 * Round eighteen (step 2, a far animal aimed at): the gap was 1.5, and at 25 m the ticks lay over the raptor the sight
 * was held on; the open middle now takes a raptor's width at 25 m (sight.test.ts).
 */
// Look round twenty-six (actors' 13:58Z, a stegosaurus at 30 m under the ticks): over a living animal within `partMetres`
// the ticks part to either side of it, at most `partMost` print pixels out (sight.ts sightOpening).
export const SIGHT = { gap: 3, tick: 2.5, width: 1, rim: 0.5, ink: '#f2f5ee', rimInk: '#050807', partMetres: 40, partMost: 18 } as const

/**
 * The night's camera rig (src/gfx/rigs/firstPerson.ts) as src/game/fp/eye.ts makes it: the head's bob in metres. Look round
 * twenty-three (stranger Q's finding 10): 0, so the camera stands where the round leaves from; it was the rig's 0.035.
 */
export const EYE_RIG = { bob: 0 } as const

/**
 * Round sixteen (strangers local-1, -2 and -4: "Regulations requ... a security stati... located within 5... of all public
 * are...", "cut off by its frame"): the regulation sentence on its sign. `measure`: the share of the paper's width the
 * longest line takes (it was 0.95, the line's last letters against the frame, eaten from an angle). `nightWeight`: the
 * outline, in the sheet's full-size pixels, that thickens each letter of the night sheet's type (half size, sampled
 * nearest, so a bare bold stem was two texels and fell between the print's pixels from 5 m). `margin`: the least gap
 * left between the type and the paper's edge, as a share of the paper's width, which the sign's test holds.
 */
export const NOTICE_TYPE = { measure: 0.86, nightWeight: 2.5, margin: 0.05 } as const

/**
 * The breach's HUD (src/game/fp/hud.ts) and its one instruction (src/core/view/help.ts), R35: the
 * ammunition's marks show for `ammoSeconds` after it changes, the detail's for `detailSeconds` after
 * something happens to one of them, and both fade over `fadeSeconds`. The walking words show until
 * the player has walked `moveHintMetres`; the map's from `mapHintSeconds` into the breach for
 * `mapHintShowSeconds`, only while the map has never been raised (the rules' MapState.heldOnce). R129 (6): the
 * row tells each one the opening takes as it takes him (src/core/view/cuts.ts).
 * The red edge also shows an animal warning you or coming for you out of the frame (lane/actors; look round twenty-seven:
 * each its own edge, at most `tellMost`, and none for one inside the frame's width), as far as its eyes are drawn (EYES.showMetres; look round seventeen, step 4, 05 rule 4: two of
 * three pack hits that landed began their attack 32 and 35 m off, beyond round seven's 30 m, so the edge never showed
 * them; a pack a horn calls comes from 48 m, JOB.earshotMetres). The hunting headline's tell keeps `tellMetres`.
 */
/**
 * The night's HUD (src/game/fp/hud.ts). R114, round ten: at each errand's relay thrown the strongpoint's
 * board is shown under the faces row, its lamps numbered as on the door; round twelve: all night, each lamp
 * `boardLampPixels` across, a job done crossed out, and `boardBigPixels` for `boardSeconds` after the first take and
 * each job done. Round twelve (stranger H, e-133 against e-155: "HOLD E only from the
 * lever face"; on the build H played the words were up on all four faces, small and white over the box's and its
 * beacon's white leaflets a hand's breadth off): the help line sits on a dark plate of `promptPlate` opacity.
 * R132 (1) (look round seventeen): the hold never waits, so R123's dimmed waiting bar is gone. Round seventeen (05 rule
 * 3): your own face ends the row, `youGap` of a face further off than the men's are from each other.
 * Round fifteen (05): the faces row is up all night, each face `facePrint` print pixels across (13 of 180: a face reads
 * at 320 x 180), a spent man's face dark at `faceDark` brightness and outlined for `detailSeconds`.
 */
/**
 * R139 (look round eighteen): a hit whose striker told out of the frame is marked at that edge of the screen for the
 * seconds before it lands, unlike the red haze of an animal that has only seen you (BREACH_HUD.tell*), so a player who
 * has learned one cannot take it for the other: hard where the haze is soft, a claw's `slashes` slashes, `length` print
 * pixels long, `width` wide and `apart` apart, `inset` in from the border on the striker's bearing (ahead at the top,
 * behind at the bottom), struck across it and pointing out to it, in signal red on a black rim `rim` thick. One slash
 * shows at the tell and one more each `leadSeconds` / `slashes` as the hit nears, and the whole blinks, `hzFrom` times
 * a second at the tell and `hzTo` as it lands.
 * Look round twenty-four (stranger S: "three red slashes at the bottom of the screen came twice with a raptor at my
 * back ... and nothing explained them"): drawn as three straight bars they read as a sign ("///"), not as anything an
 * animal does; each is now a claw's scratch, tapered to a point at both ends and bowed `bow` print pixels, its top
 * `lean` right of its foot, the outer two `stagger` shorter at each end than the middle one.
 */
export const STRIKE_MARK = { slashes: 3, length: 17, width: 3, apart: 6, lean: 5, bow: 0.8, stagger: 3, inset: 14, rim: 1, leadSeconds: 1.5, hzFrom: 3, hzTo: 9, red: '#ff1506', onYouMetres: 1.5 } as const

/**
 * Look round nineteen (05 rule 3): while you are hurt the frame is bloodied; look round twenty-nine (R181 (1)): with the
 * artist's blood (art/blood, src/game/fp/hurt.ts), drawn on a canvas of the print's own pixels.
 */
export const HURT_EDGE = {
  /**
   * Look round twenty-three (stranger Q's finding 12: "twice I heard player.hurt with no red frame"; the rules hurt you and
   * mend you in one tick in a lit station, and a man's save can follow a tick after the hurt): the blood stands at least
   * `leastSeconds` from the hurt, through a man's scene until he is down, and then withdraws over the kit's bloodMend.
   */
  leastSeconds: 0.7,
  /**
   * Look round twenty-six (actors' round fifteen: "The hurt-player red border frames every man's scene, so the scene's own
   * colours compete with it"): through a man's scene for you the rim stands at this opacity; look round thirty-one (actors'
   * round twenty-one): from the scene's first frame, where it stood whole for its first `leastSeconds`. Undo: hurt.ts `whole`.
   */
  inScene: 0.35,
} as const

/**
 * Look round nineteen (05 rule 3, Astra's art/stun, "Look"): while you are hurt the hands and the rifle wear the kit's
 * hurt variant (`variant`, the kit's hurtVariant: blood on the moving fingers, cuffs and the receiver's near side), and
 * for `flinchSeconds` after the hit the held pieces flinch (the kit's flinchHeld on the group under the eye).
 */
/**
 * R181 (3), the coordinator's words of 2026-12-19 (dated 2026-12-19; keep as worded until he changes them; they change
 * when the zone's room replaces the station): the line the first time a player is hurt, once in a save and in play.
 */
export const HURT_TOLD = 'You are hurt. One more hit kills you. A lit station mends you.'

export const HURT_HELD = { variant: 2, flinchSeconds: 0.38 } as const

/**
 * Look round twenty-nine (art/checkpoint, "Placement and ownership"): the map's night's pistol in the hands. `hands`: fp.hands'
 * variant holding it (hurt, HURT_HELD.variant on from it: 6); `slideBack`: fp.pistol's variant with the slide held back,
 * from the last shot until refilled (0 otherwise). Look round thirty, step 3 (the packet's `lower`, ".30 once ... On subsequent
 * opens start paper immediately and play lower(clamp(t − .10, 0, .30)) in parallel. Retire the pair after .40 s"): the map
 * raised with the pistol in hand, the pistol and its hand play `lower` from `lowerFrom` seconds into the raise for
 * `lowerSeconds`, and are gone from `lowerGone`. Look round thirty, step 5 (the brief: "bright silver filling the lower right
 * quarter in the dark. Tone and place it so the eye goes to the dark first"; .audit/r30/pistol-before): the pistol and its
 * hand hang `at` (eye metres: +x right, +y up) from the kit's carry, lower and further right, and the pistol takes `tone`
 * of the light it would (LOOK_HELD_TONE in the kit's press, a marked edit). [mine] Undo: at 0, 0, 0 and tone 1.
 * `restDrop` (R218, the coordinating session's, 2026-12-21): on the long walk the pistol and its hand hang this much lower
 * than at the ready, not the rifle's HANDS.drop: lowered that far the pistol (already `at` lower and further right) left
 * the frame, and a player held it unseen until it was fired (the cold check's frames 645 to 655: the pistol drawn by
 * itself after the rifle's last round, and the pistol held from the start, showed nothing in the hands). Undo: HANDS.drop.
 */
export const PISTOL_HELD = { hands: 4, slideBack: 1, lowerFrom: 0.1, lowerSeconds: 0.3, lowerGone: 0.4, at: { x: 0.035, y: -0.04, z: 0 }, tone: 0.3, restDrop: 0.06 } as const

/**
 * Actors round twenty (R179 (2), 08 section 3.2; art/checkpoint, "One eye through both pickups": "Walk out, turn back
 * towards the counter and crouch to that first eye ... Ease the player's camera into place before starting the clock.
 * Keep the same camera."): the checkpoint's scene in first person, the view never cut (src/game/fp/checkpoint.ts).
 * `approachSeconds`: the least time the eye takes from where the scene finds it to the counter's first eye, taken from
 * the walk the rules give before the pistol's grip (CHECKPOINT.pistolAt less the kit's pistolGrip) and, while that walk
 * is shorter, from the clip's own reach before its grip (never past it, so the hand meets the gun on its grip frame).
 * `returnSeconds`: from the scene's last eye to the rules' eye once control is back, where the rules leave you elsewhere.
 * `standOff`: metres in front of the counter the approach curves out to, so the eye never passes through the booth.
 * `mapIdleFrom`: the kit's hand-over, "Frame 45 hands off to map idle(.50)": the held paper's idle clock as the scene
 * ends, so the map in the hands goes on up rather than dropping out of the frame to lift again.
 * [mine] Undo: approachSeconds 0 and returnSeconds 0 (the eye jumps to the counter and back); mapIdleFrom 0.
 * Actors round twenty-one, step 2 (art/post-scene, "Actors · from the door to the map"): through the walk before the pistol's
 * grip the empty hands play the kit's `approach` (`handsApproach`, its length, 2.00 s once), timed to end on its last frame
 * as `takePistol` begins, so the hands swing and reach into the pickup in place of standing in its first pose.
 * Step 5 (round twenty's cold read, row 1: "nothing in the frame says guard post"; the booth came into the frame only as the
 * eye crouched to the counter): over the walk's first `lookLead` the eye turns to the booth's middle and keeps it in the frame,
 * coming onto the counter's look over the walk from `lookSettle` on. [mine] Undo: lookLead 1, lookSettle 0 (round twenty's
 * even turn).
 */
export const CHECKPOINT_EYE = { approachSeconds: 0.5, returnSeconds: 0.8, standOff: 1.8, mapIdleFrom: 0.5, handsApproach: 2, lookLead: 0.35, lookSettle: 0.7 } as const

/**
 * Look round twenty-nine (08 sections 2.3 and 2.4; art/checkpoint's pencil marks, src/assets/looks/brochure/pencil.ts):
 * on the final paper (MAP_FACE.sheet, its pixels) a rack's mark is `rackPixels` across (the packet's 21). Look round
 * thirty, step 4 (art/post-scene's packet: "I used .55 s per mark"): a ring or a cross goes on over `drawSeconds`. The
 * least circle is now the kit's own (4 sheet pixels each way). [art's] Undo: drawSeconds 0 draws each mark whole.
 */
export const PENCIL = {
  rackPixels: 21,
  drawSeconds: 0.55,
  /**
   * Look round thirty-one, step 5 (way's hand, frames 003 and 006: the two rings told apart only by the paper's tiny
   * drawing inside each): beside the airfield's ring a pencil aeroplane and beside the town's a pencil house, `pixels`
   * sheet pixels across, `above` sheet pixels over the ring's middle (under it near the paper's top). [mine] Undo: drop
   * the pencilSign call in mapFace.ts drawPencil.
   */
  sign: { pixels: 11, above: 13 },
  /**
   * Look round thirty-two (R194, ruling A: "the map prints the names of the two places it rings at the start, as a park's
   * own map would"; three step-mode players read `sign`'s aeroplane as first aid and its house as a padlock,
   * docs/play/night-step-21 to -23): a ring that carries its place's name (MapNightView.rings[].name) has the name printed
   * over it, in the map's own ink on a paper plate `height` sheet pixels tall with `pad` pixels each side of the words, in
   * `font` (the HUD's face), where `sign`'s drawing stood (or under, left or right of its ring, whichever covers least of
   * the other rings, each taken as a square `ringHalf` sheet pixels each side of its middle), which it replaces. Printed,
   * not pencilled: it is on the paper from the first raise, as the park printed it. [mine] Undo: PLACE_SIGNS.names null
   * (no names; the drawings come back).
   * Map night round three (the coordinating session's ruling K, R204, which replaces ruling H's names that stepped aside
   * from your mark, R201): a plate's place hangs on the rings alone (and the names printed before it), so a name stays put
   * while the rings stand; your mark is drawn over a plate where they meet. A plate stands `clear` sheet pixels off its
   * own ring as drawn at the ground's size (R203) and `apart` off every other ring, over it, under it, beside it or at a
   * corner; `ringHalf` is a ring's reach where the rules give no size; and off the paper's two `grips` (left, top, width,
   * height in sheet pixels), where the hands holding it up hide it (look-shots base/176: a name at the sheet's right edge
   * under the right hand). A ring within `same` sheet pixels of a name's own is the same place and does not move it (at
   * the lockdown compact's first sensor is ringed on the airfield's apron, and "Airfield" went from over its ring to under
   * it; round five draws two such rings side by side, `side`). [mine] Undo: mapFace.ts drawPencil passes printName the
   * mark's lead again (R201's way).
   */
  // Map night round four (the coordinating session's ruling R, R211: a name placed once for the night against every ring the
  // night will draw, each plate plainly its own ring's): a plate that cannot touch its own ring clear of the others stands
  // `tie` sheet pixels further out at a time, up to `ties` times, tied to its ring by a stroke `tieWidth` wide, and touches
  // it otherwise (`clear` 0 off the outer edge of its lead: a pixel's gap and the halo read as beside it). [mine] Undo:
  // the code before R210 and R211. Map night round five (the cold check of round four, frame 534: compact's airfield ring
  // at 0.6 inside its first sensor's read as one thick ring): rings whose middles stand nearer than `side` of a ring's half
  // width are drawn side by side that far apart, each its full size (mapFace.ts sideBySide); `grips` where the hands
  // stand on the 186 by 118 sheet (MAP_FACE.sheet), as they stood on the 192 by 122 one; a plate never on another plate
  // nor under a grip (on 10 to 22 of the way parks' plates it was, namesOnTheParks.test.ts), further out up to
  // `farTies` steps where no nearer place is clear of them. Undo: R211's nesting; `farTies` as `ties`.
  name: { font: 'bold 9px "DejaVu Sans", Verdana, sans-serif', height: 11, pad: 2, ringHalf: 9, clear: 0, apart: 2, tie: 3, ties: 3, farTies: 8, tieWidth: 1, side: 1.6, grips: [[0, 53, 10, 65], [175, 53, 11, 65]] as readonly (readonly [number, number, number, number])[] },
} as const

/**
 * Look round thirty (art/post-scene's handoff, "Lesson"): the lesson's two wordless margin drawings (the kit's
 * pencilMargin), `size` print pixels square, their tops at print row `top`, the circle's left edge at `circle` and the
 * fan's at `fan` print pixels from the screen's middle; the two labels stand between them. [art's] Undo: any numbers.
 */
export const LESSON_MARGIN = {
  size: 22,
  top: 50,
  circle: -80,
  fan: 58,
  /**
   * Look round thirty-two (night-step-21: "The 'about here' sticker shows a plain circle, but no plain circle was drawn on
   * the map"; the paper's mark is the pencil's ring with its fan, near black with a pale halo, the sticker's a blue
   * loop): each drawing is the paper's own mark (the kit's pencilBearing, at the paper's projection and pressure), the
   * ring alone by "about here" and the ring with its fan by "facing about so", the fan's drawing `fanSize` print pixels
   * (wide, tall), the ring `ringPixels` print pixels across its half width, its fan `fanDegrees` each side and running
   * `fanReach` print pixels past the ring (the paper's runs 26, which no drawing this size holds).
   * `printed`: the pencil's lead and its halo as the held paper prints them (measured on look-shots/base 016, the paper's
   * mark at the night's print: lead #334f86 prints #081134, the chalk halo #fffbed prints #f8f8dd), so the margin, which
   * the print does not pass through, shows the same inks. [mine] Undo: the kit's pencilMargin scraps (lesson.ts).
   * Map night round three (the coordinating session's ruling L, R205: "the key in the margin shows that same look"): the
   * drawings are the paper's new mark, a filled circle and its fan's band `fanReach` print pixels deep, as deep as the
   * paper's narrowest band against its least circle. [mine]
   */
  fanSize: [32, 26],
  ringPixels: 6,
  fanDegrees: 25,
  fanReach: 6,
  // Map night round three (R205): your mark's ballpoint blue as the paper prints it.
  printed: { lead: '#2050d0', chalk: '#f8f8dd' },
} as const

/**
 * Look round thirty-two (R196, ruling C: his radio lines "are shown as coming from the radio, so a player who never touched
 * the radio still knows who spoke"; R197, ruling D: the rings come with the character's own line; night-step-23: "The
 * storm is just too nasty." appeared "with no speaker"): what the lesson's plate writes before a said line, by who says
 * it (WayView.answer.by, WayView.lockdown.by): the radio, or you, the character. [mine] Undo: empty strings.
 */
export const SAID_BY = { radio: 'Radio:', you: 'You:' } as const

/**
 * Look round twenty-nine (08 section 2.1; the owner, 2026-12-19: "It should indicate that you need to look at the map."):
 * under the map's night the one prompt is the artist's folded map and its M key (art/checkpoint `foldedMap`, `size`
 * print pixels, drawn at native size), `inset` print pixels from the top and right (the packet's "width − 42, 5"),
 * while an objective is new and the map not raised since (WayView.prompt). Undo: no picture.
 */
export const FOLDED_MAP = { size: [37, 20], inset: 5 } as const

/**
 * Look round twenty-nine (R177 (3), Addendum 23: the red wash at the screen's edge for an animal out of the frame leaves
 * both nights once gameplay's check of the growl is green on main). Under the map's night it is never drawn; on today's
 * night it is drawn while `today` is true. The one constant that takes it off today's night: false.
 * Look round thirty-one, step 3: off today's night too, in the publish after gameplay's unseen-animal rules with the
 * sound lane's growl (frames .audit/r31/red-before and red-after). Undo: true.
 */
export const RED_WASH = { today: false } as const

/**
 * Look round twenty-nine (R182 (3)): the setting, off by default, that marks each animal's sound at the frame's edge on its
 * side (src/game/fp/soundMarks.ts): a mark stays `holdSeconds`, `least` print pixels at `farMetres` and beyond, `most`
 * close by, `inset` print pixels in from the border, in the paper's `ink` on a dark `rim`; never red. [mine] Undo: the
 * box never shown (the setting stays off).
 */
export const SOUND_MARKS = { holdSeconds: 1.2, least: 6, most: 12, farMetres: 40, inset: 9, ink: '#dce4e2', rim: '#050808' } as const

/**
 * Look round twenty-nine, R181 (3) (`hurtToldSeconds`, the first-hurt line's seconds on the screen from the rules'
 * `hurtTold`, [guess]: long enough to read eleven words twice). The line itself is HURT_TOLD. `saidBelowSight` (R218, the
 * coordinating session's, 2026-12-21): a line said with the map down stands this many pixels under the frame's middle,
 * under the sight's hold bar, clear of the places' names standing high (hud.ts `.lesson.low`). Undo: the class never set.
 */
export const BREACH_HUD = { saidBelowSight: 64, promptPlate: 0.78, youGap: 0.5, boardSeconds: 3.5, boardLampPixels: 10, boardBigPixels: 20, ammoSeconds: 3, detailSeconds: 4, moveHintMetres: 3, mapHintSeconds: 120, mapHintShowSeconds: 10, facePrint: 13, faceDark: 0.45, deathRed: 0.75, tellClear: 62, tellRed: 0.55, tellMetres: 30, tellMost: 3, hurtToldSeconds: 6 } as const

/**
 * Round fifteen (05 sections 1 and 10, "the brass row"): the rifle's rounds as a row of cartridges under the sight
 * (src/game/fp/brass.ts), the only ammunition display, up in full while armed. Drawn in the night print's own pixels
 * (NIGHT_PRINT.rows high) so it reads at 320 x 180. Round sixteen: each place is the kit's rifleRound, `width` by
 * `height` (pointed brass for a round, a hollow spent case for one gone), `gap` apart, in groups of `group` set
 * `groupGap` apart as the kit's proof and the rack's shelf count them, fours; a row holds `perRow` and a rifle that
 * holds more stacks rows `rowGap` apart. The row lies on a dark plate (`plate` opacity, `pad` pixels round) so it
 * reads in the dark and under the torch, its bottom `bottom` print pixels above the frame's. A dry trigger rings the
 * spent cases red (`dry`) for BREACH_HUD.ammoSeconds; `case` is the kit's dark case behind every round, left dark.
 *
 * Look round eighteen (the feel lane: the row "covers the rifle and the bottom of the view in every shot frame"): the plate
 * stands in the bottom left corner, `left` and `bottom` print pixels in, clear of the rifle and its muzzle.
 *
 * The owner, 2026-12-19 (Addendum 14, "the rifle at the door"; HELD_05.rifleAtDoor): the rifle found at the door holds
 * AMMO.doorRifle.holds, 12, so the row is one row of `perRow` and never stacks (firstPersonView.test.ts r67/r83).
 */
export const BRASS = {
  perRow: 12, group: 4, width: 5, height: 13, gap: 1, groupGap: 3, rowGap: 2, pad: 2, plate: 0.72, bottom: 5, left: 5,
  dry: '#ff1506', case: '#091217',
  /**
   * Look round twenty-three (stranger Q's finding 8: "the cross kiosk mended me and gave rounds as I ran past, and nothing on
   * screen had said it would"): rounds taken at a rack come into the row one at a time, `fillSeconds` apart; a shot spends
   * its round at once.
   */
  fillSeconds: 0.14,
  /**
   * R207 (the coordinating session's, 2026-12-21: "The rounds display shows both weapons' rounds at all times"): the slung
   * gun's row stands above the row of the gun in hand at this opacity, so the gun in hand is the brighter. [guess] Undo: 1.
   */
  slungOpacity: 0.6,
} as const

/**
 * Round fifteen (05 section 2, src/core/view/jobs.ts): a relay not at a pen takes the shape of a station or the lab
 * standing within `nearCells` site cells of its box. The shelter's door (src/game/fp/sockets.ts) in the top right
 * corner, in print pixels: each socket `socket` square, `gap` apart, `columns` to a row, in a door `frame` thick with
 * a header `header` tall for its H; a socket just filled is outlined for BREACH_HUD.boardSeconds. Empty sockets glow
 * the world door's dead-lamp red, a filled one is lit white with its job's shape.
 */
export const JOB_PLACE = { nearCells: 1.5 } as const

/**
 * Round fifteen (05 section 6): where a keycap stands on what it works, metres above the ground: the tunnel's mouth at
 * eye height, the map where it lies, a relay's lever over its box's top, a pen's gate. In the
 * frame (src/game/fp/keycaps.ts) each key is `key` print pixels square (Shift `shift` wide), `gap` apart, a held key
 * with a bar under it; one with no place in the world stands `above` print rows over the frame's bottom; one out of
 * the frame stands at its edge, `edge` print pixels in, on the side it lies.
 */
/**
 * Look round thirty: the map's night's radio at the airstrip (R178), the kit's prop.radio (0.3 by 0.4 m, made for the
 * bunker's door) drawn `scale` times its size on the ground there, a field set a player can find. [mine] Undo: 1.
 */
/*
 * Look round thirty-one, step 5 (.audit/r30/keys-after2-way/compact-radio.png: at 2.5 times on the ground, in reach the
 * radio rose dark and tall out of the bottom middle of the frame like a gun held up, and its E floated over it): the
 * radio at `scale` stands on the kit's prop.crate at `crate` times its size (0.9 m), a set on a box at the chest, and
 * its E (KEYCAP_AT.radio) just over the set (at 1.9 m it stood on the shelter's door behind). [mine] Undo: scale 2.5, crate 0,
 * KEYCAP_AT.radio 1.3.
 */
export const WAY_RADIO = { scale: 1.5, crate: 0.75 } as const

// Look round twenty-eight: `rack`, E on a station's rack (station.ammo's locker) where it gives rounds. Look round thirty:
// `radio`, E over the map's night's radio at the airstrip (prop.radio on the ground, 1 m tall at WAY_RADIO.scale). [mine] Undo: none.
export const KEYCAP_AT = { tunnel: 1.6, map: 1.0, lever: 1.5, gate: 1.4, rack: 1.3, radio: 1.65 } as const

/**
 * The bunker door's wheel, where its E stands, as src/assets/looks/brochure/assets/opening.door.ts builds it, in the
 * door's own metres (x to the right seen from outside, z out of the doorway): on the leaf at `onLeaf` from the leaf's
 * hinge pin, the pin at `hinge`, the leaf swung `openDegrees` about it while the door stands open and back to 0 as use
 * is held (the clip's smoothstep). The round's first frames had the E floating in the empty doorway.
 */
export const DOOR_WHEEL = { onLeaf: { x: -0.676, y: 1.181, z: 0.098 }, hinge: { x: 1.2, z: 0.32 }, openDegrees: 100 } as const
/**
 * Look round twenty-two (local-7: "I tapped E, but E has to be held"), round thirty: a key to be held carries the word HOLD
 * on a plate after it (src/game/fp/keycaps.ts), the plate lit from the left in `fill` as the hold goes on.
 */
export const KEYCAP = { key: 11, shift: 19, gap: 2, above: 40, edge: 6, plate: 0.85, rim: 1, fill: '#6f8f86' } as const

/**
 * Round fifteen (05 sections 3 and 7.6): a pack is in a job's earshot with a living animal within `earshotMetres` (05's
 * 48 m) of its box, counted in the view from where the packs stand (src/core/view/jobs.ts packsInEarshot) until
 * gameplay's rule gives its own count. Round sixteen: the count lights the kit's lever's lenses (LEVER); the red
 * lamps over the box and the brass ticks through a station's glass that stood in for the kit went with it.
 */
export const JOB_LAMPS = { earshotMetres: 48 } as const
export const SOCKETS = {
  /**
   * Look round twenty-two (art/wayout): the corner is the kit's way-out sign (`wayOutPicture`), whose lamp `i` stands at
   * (`lamp.x` + `lamp.step` i, `lamp.y`), `lamp.size` print pixels a side; a lamp paired with its job on the map is ringed
   * in `fresh`, `ring` print pixels out (SOCKET_PAIR).
   */
  lamp: { x: 28, step: 14, y: 5, size: 12 },
  ring: 1.5,
  fresh: '#ff1506',
  /**
   * Look round seventeen (stranger K's first change: "When the player lights the first relay, they see the H gate's lamp
   * board with that lamp turning white, so they know in minute one what the six are for"): for BREACH_HUD.boardSeconds
   * after a job lights a lamp the sign is drawn `bigScale` times its size, never taller than `bigHeight` of the frame.
   * Look round twenty-two (the kit's sign, 84 print pixels wide for four lamps, at 2.5 covered the top right third of the
   * frame: .audit/r22/fr5/pullA-0.50.png): nor wider than `bigWidth` of it.
   */
  bigScale: 2.5, bigHeight: 0.46, bigWidth: 0.4,
  /**
   * Look round twenty-three (the coordinator: "the corner sign is a third of the frame's width: make it as small as still
   * reads its lamps at 1280x800 and at a phone's landscape"): at rest in the corner the sign is drawn at `corner` print
   * pixels to its own pixel, 50 print pixels wide for four lamps (17% of 1280x800's width, 13% of 844x390's), each lamp
   * 7.2 print pixels: 32 screen pixels at 1280x800 and 16 at 844x390, where amber and red and the bolt still read; at 0.5
   * the bolt went at 844x390 (.audit/r23/sign). Shown large it keeps bigScale of a print pixel.
   */
  corner: 0.6,
} as const

/**
 * Look round twenty-two (R152: "The night shows what it asks before it asks it"; local-5: "I still did not know what 'H'
 * meant or what happens when the four squares are full."): the first time the map is up and no socket is filled, `from`
 * seconds into it, each of the door's K sockets in turn pulses together with one job on the map (the board's numbers 1 to
 * K, the order the lead takes them), `step` seconds each, once: these K things, then that door. No word.
 */
export const SOCKET_PAIR = { from: 0.5, step: 0.55 } as const

/**
 * Look round twenty-two (R152: "a job done is seen to fill a socket"): the job's shape flies from the frame's middle,
 * where you stand at the job, to its socket in the corner over `seconds`, eased; `print` print pixels a side as it
 * leaves, the socket's own size as it lands. The socket fills when it arrives.
 */
export const SOCKET_FLY = { seconds: 0.7, print: 26 } as const

/**
 * Look round twenty-two (R152: "the way out is one picture"): the lead home carries the shelter's door small beside the
 * arrow (marks.ts WAY_OUT), its sockets `socket` print pixels a side `gap` apart and its beacon `beacon` wide, until the
 * kit's way-out sign lands. Over the shelter, once the lead is home, the helicopter's lights stand `height` metres up
 * and `aside` metres off, its red lamp blinking `hz` times a second: the way out is seen before any card.
 */
/**
 * Look round twenty-two (local-5: "NOBODY LEFT", then "three people I had watched die were alive again."): when the night
 * begins again at the door, the faces that come back light again one at a time in the row's order, the first `from`
 * seconds after the red beat's view returns and the next `step` seconds after it: the row filling again, as at the start.
 */
export const AGAIN_FILL = { from: 0.8, step: 0.45 } as const

/**
 * Look round twenty-two (R152): the way-out sign beside the lead's arrow home, the kit's helicopter (`wayOutPicture`) on
 * its plate `plate` print pixels (its 24 by 18 and a pixel round), and until the helicopter flies (art/wayout's heliFar,
 * not yet in the world) its lights `height` metres over the shelter, `aside` metres east, the red blinking at `hz`.
 */
/**
 * Look round twenty-two (R152; art/wayout's "Flight"): the helicopter flies in to the shelter once the last job is
 * pulled (src/game/fp/flight.ts): from `from` metres out and `up` metres higher, over `seconds`, slowing as it comes,
 * its far clip until `near` metres from the pad (the kit's proof begins 49 m ahead); it lands at `pad` (shelter
 * metres x, z; the kit's [1.55, 8.01, -1.20], its deck height the view's), facing `yaw` past the shelter.
 * Look round twenty-three: the line in starts `aside` radians (25 degrees) off the look you had at the last pull, on the
 * side away from the pad, inside the frame's half width at 4:3 (33 degrees) and wider, so it crosses your view to the pad.
 */
export const HELI_FLIGHT = { from: 420, up: 70, seconds: 40, near: 49, pad: [1.55, -1.2], yaw: Math.PI / 2, aside: (25 * Math.PI) / 180 } as const

/**
 * Look round twenty-three (the coordinator: "the helicopter comes from where the player can see it"): its hull is past
 * NIGHT_PRINT.far for most of the flight in, and the kit's heliFar has no lights to mark, so the screen draws its running
 * lights as far points (FAR_LIGHTS.kinds heliRed and heliWhite) while it is farther than `beyond` metres from the eye: a
 * red under the hull and a white strobe on its tail, in the helicopter's own metres (+z its nose).
 */
export const HELI_LIGHTS = { beyond: 30, red: [0, 0.6, 1.2], white: [0.33, 2.6, -5.8] } as const

/**
 * Look round thirty, step 3 (way's 23:02Z (c), frames 010-011: "the shelter's world sign still shows the five job sockets"):
 * building.strongpoint's variant under the map's night: no sockets and no lit board. It is the kit's own `mapShelter`
 * (art/post-scene 60e157ba, accepted 2026-12-20 01:44Z: 1024 + 1, outside the door masks). Undo: strongpointDoor([]) under way.
 */
export const SHELTER_PLAIN = 1025

/**
 * Look round thirty-one (R191 (1) and (3), R182 (5); the gate's wayLamps.test at 89d62181: a job with nothing tall beside
 * it once round thirty took the beacon away): under the map's night each job keeps its beacon's mast and lamp, without the
 * relay's lightning badge: marker.relay's variant from this (the kit's semaphore without relayPanel). Undo: no beacon.
 */
export const BEACON_PLAIN = 1024

/**
 * Look round twenty-three (the coordinator: "art gave no number; choose its near width so it reads from 40 m and does
 * not fill the frame from 10 m"): the way-out board on the shelter's front (building.strongpoint.ts) is at most
 * `nearWidth` metres wide. From 10 m it was 10.2 m, 62% of a 1280x800 frame's width (.audit/r23/board/board-0-10.png);
 * at 6 m it is 111 print pixels, 38%. Past 36 m the kit draws its far board at its least size, 84 print pixels for four
 * lamps (29%), whatever this width, so it reads from 40 m as before.
 */
export const WAY_OUT_BOARD = { nearWidth: 6 } as const

export const WAY_OUT_SIGN = { plate: [26, 20], height: 34, aside: 12, hz: 1.2 } as const

/**
 * Look round twenty-four, step 3 (the held hands and rifle cost 14 to 23 ms a frame at the door, each fragment lit through
 * the kit's 16 lamp slots, look r23's door-parts.ts): a held piece is lit by the `lamps` nearest the eye of the frame's
 * lamps, the eye's light and the muzzle's flash; the world keeps all sixteen. Measured on the same frames from the two
 * builds (tools/look/held-pairs.ts, .audit/r24/held4, the door and under a lit lamp of each test park): with 4, no pixel
 * differs from sixteen; with 3, sprawling's door darkened the hands by up to 58 of 255 (8% of the frame). Undo: 16.
 */
export const HELD_LIGHT = { lamps: 4 } as const

/**
 * Look round twenty-four (R157 (1): "Each job not yet done stands under a light of its own, high enough to be seen over
 * fences and sheds from anywhere outside; the next one in the night's order is the one that pulses"): over each job's
 * lever, `height` metres up (on the beacon's 11.2 m mast top, over the fences' 4.7 m, the sheds' 5 m and the trees' 7.5 m), the sign's own job lamp
 * (art/wayout's bezel and bolt, JOB_LAMP_INK) `pixels` print pixels square at any distance, drawn over the print like the
 * helicopter's lights and hidden only by what the frame draws in front of its middle, so it shows past the 34 m far
 * plane. The next job's pulses between `next` of full at `hz`; the others not done burn at `todo`; a pulled job's is
 * amber at `done`, as its socket; with the shelter's door open the jobs left go dark. What the frame draws within
 * `farFormMetres` of its far plane does not hide it (look round twenty-four, frames .audit/r24/jl3: from 153 m in compact
 * the shelter's board, drawn there at its least size, hid the light across five headings; at the door the backdrop hid it).
 */
// Look round twenty-six (stranger U's unexplained list: "teal, gold and beige bolts"): a done job's light goes out (`done`
// 0), so a bolt in the world is only ever a job to do, teal; its socket in the corner fills gold as it goes out.
// Look round twenty-seven (look r26's compact-1-fault-30: the relay's own bolt and its light's in one frame): a job in plain
// sight within `nearMetres` (a straight walk to it) shows no light; its own sign on its mast is its mark.
export const JOB_LIGHT = { height: 12, pixels: 12, hz: 1, next: [0.5, 1], todo: 0.38, done: 0, farFormMetres: 1.5, nearMetres: 30 } as const

/**
 * Look round twenty-seven, step 1 (stranger W: "Six and a half minutes circling the way out while the heli pointer swung
 * round me, until I saw a staircase"): once the shelter's door is open the way out stands under a light of its own, as a
 * job did: the helicopter (marks.ts WAY_OUT, the corner's and the arrow's picture) `height` metres over the doorway,
 * `out` metres in front of its wall, pulsing as the next job's light, with its mast dotted down to the stair's foot. At
 * 14 m it stands clear of the roof's 8.7 m parapet from 40 m behind the shelter (tools/look/way-out.ts measures where).
 */
// Look round twenty-eight, step 2: it stands over the stair's foot inside the door (gameplay's stairFootOf), not `out` in front.
export const WAY_LIGHT = { height: 14 } as const

/**
 * Look round twenty-seven, step 1 (round nineteen's FirstPersonView.boarding, HELI_BOARD's four seconds; stranger W: "the
 * screen cut straight to a card ... I never saw the helicopter, the roof"): while you board, the eye leaves your hands. In
 * the shelter's metres (building.strongpoint.ts, +Z out of its door): it walks from where you stood to the stair's foot
 * (`foot`, x z) over the first `shares[0]` of the climb, up the flight to its landing (`top`; the treads rise from `rise[0]`
 * to `rise[1]` metres) to `shares[1]`, pitched `pitch` up the flight, and then stands on the deck at its front (`deck`)
 * and walks to `door` metres short of the helicopter's open cabin door (its -X side, which the pad turns to the front),
 * level, the rotor turning. Then the card.
 */
export const BOARDING = { foot: [0, 7.6], top: [0, 2.9], rise: [0.26, 3.46], shares: [0.15, 0.6], pitch: 0.3, deck: [1.55, 8.6], door: 3.2 } as const

/**
 * Look round twenty-six, step 2 (stranger U: "A relay 30 m off and one 3 m off look the same", "I held E at ones I could
 * not reach"; three green crosses "that never came closer"): under each job's light and each first-aid sign its mast,
 * dotted (a pixel every `every` rows) straight down to its foot on the ground, a dash `foot` pixels wide, in its rim's
 * colour at `value` of the light's. Drawn in the world's perspective, a near light's mast is long and its foot low in the
 * frame, a far one's short and on the horizon; each pixel is hidden by what stands more than `pull` metres in front of
 * it, so a foot behind a rail is cut by the rail. Only under a light in the frame: one above the frame's top stands over
 * a job near enough to be seen as itself, and a mast drawn there ran through the relay's own sign (frames r26 stem-frames).
 */
export const JOB_STEM = { value: 0.55, every: 2, foot: 3, pull: 0.3 } as const

/**
 * Look round twenty-four (stranger S: "Mending takes 60 to 140 s, silently"; the brief: "a station that mends shows it at
 * the station"): while you are hurt, each lit station (05 rule 3: hurt mends in a lit station at once) carries over its
 * doorway, `above` metres over its roof, the first-aid sign: a `white` cross `cross` print pixels across, its arms `arm`
 * thick, on a `green` plate `pixels` square, drawn as the jobs' lights are (over the print, hidden only by what stands in
 * front of its middle), pulsing between `value` of full at `hz`. Green and white, as first aid is the world over, so it
 * is not the danger's red nor the jobs' teal.
 */
export const MEND_SIGN = { above: 0.8, pixels: 11, cross: 7, arm: 3, green: '#16a34a', white: '#f4fff6', hz: 0.75, value: [0.6, 1] } as const

/**
 * R119 (2026-12-18, the coordinator's ruling for the owner): through the red beat, and only then, one line of
 * at most six words naming where you wake; the same for the tunnel's catch. The map does not number the
 * stations, so a station is "the station".
 *
 * Look round thirty-one (Addendum 33 item 7, R191; step-12 693.jpg, step-13 333.jpg: "NOBODY LEFT" over all four faces back
 * and starred, "I still don't know if I lost"): `again` names what the row then shows, the night begun again whole, so the
 * faces filling under it (AGAIN_FILL) agree with the words. Undo: 'Nobody left'.
 */
export const WAKE_LINES = { door: 'You wake at the door', station: 'You wake at the station', caught: 'Caught. Back at the exit sign', again: 'Nobody left. The night begins again' } as const

/**
 * Look, round fourteen (stranger J, twice: "back at the bunker door, every relay red, with no word on screen"; the line
 * stood through the red beat alone, WAKE.redSeconds, two frames at J's four a second). A waking's line (WAKE_LINES:
 * at the station, at the door, or `again` for R129 (2)'s night begun again) stands from the red beat until the player
 * has moved for `movedSeconds` or `seconds` have passed, whichever is later; through it a plain waking keeps the row
 * of faces up with the man just lost crossed and named (hud.ts). Moving is the eye's ground position changing by more
 * than `stillMetres` from one frame to the next. The tunnel's catch keeps R119's red beat alone.
 */
/**
 * Look round twenty (stranger O: "NOBODY LEFT. THE NIGHT BEGINS AGAIN" stood 30 s and more while he aimed without walking;
 * "CAUGHT. BACK AT THE EXIT SIGN" was never on a frame he took): every line, the catch's included, stands at least
 * `seconds` and goes by `mostSeconds` whether or not the player has walked.
 */
export const WAKE_READ = { seconds: 4, movedSeconds: 2, mostSeconds: 7, stillMetres: 0.001 } as const

/** How the breach level is dressed (src/core/view/dressing.ts). Metres unless named otherwise. */
export const DRESSING = {
  /** The guest walk's paving, drawn inside its 24 m cell; the rest of the cell is verge and meadow. */
  walkWidth: 8,
  /** A service road's paving. */
  roadWidth: 6,
  /** The guest rail stands this far beyond the paving's edge where the walk faces a pen or the river. */
  railBeyondEdge: 0.6,
  /** Round nineteen: the step, metres, at which a guest rail's run is tested against a lever's reach (dressing.ts inLeversWay). */
  railLeverStep: 0.25,
  /** A walk lamp stands this far beyond the paving's edge. */
  lampBeyondEdge: 1.4,
  /** Verge planting starts this far beyond the edge and runs this deep. */
  vergeBeyondEdge: 1.2,
  vergeDepth: 3,
  vergePlants: 4,
  vergeScale: [0.6, 1.05],
  /** A palm on each open verge of a walk cell, so the walk is an avenue whose turns hide what is ahead. */
  vergePalms: 1,
  // art/ingame: trees at the look's own size (one scale for trees, docs/art/looks/brochure.md).
  palmScale: [1, 1],
  /** Canopy trees stand on the level's trunks (its colliders); the understorey fills between. */
  treeScale: [1, 1],
  forestUnderstorey: 7,
  understoreyScale: [0.6, 1.1],
  rosetteScale: [0.5, 0.95],
  meadowPlants: 3,
  /** Chance a meadow cell has a clump of heliconia or a lone palm. */
  meadowClumpChance: 0.3,
  penTreeChance: 0.22,
  penPlants: 2,
  bankPlants: 2,
  /** Chance a meadow cell inside a loose animal's territory (r70) has wreckage lying on it. */
  wreckageChance: 0.35,
  /**
   * R102 (docs/art/looks/brochure.md "Night light R102", level and dressing): a battery-lit banner on a
   * dead post (`prop.lamp` in `dead`) wherever the walk would otherwise run more than `gap` metres
   * between visible pools at the night's start (every relay off), with one within `turn` metres of every
   * turn, junction and tunnel mouth. A pool counts within `lateral` metres of the walk's line; a gate
   * or a station that is not dark is one. Posts stand `offset` metres off the centreline, alternating
   * sides, never on paving, within `clearOfLamp` of the cell's own walk lamp, nor within `clearOfPool` of a
   * gate or station (where it would stand before the gate); the walk is surveyed
   * every `sample` metres. `light` is the post's warm torch under the banner, in the post's frame (+Z
   * to the walk): x, y, z, power. It dips for `dipSeconds` every `everySeconds`, post i `staggerSeconds` × i later.
   * Look round twenty-five (sprawling's door: a post 5.4 m out hid the next job's light from every heading, 0 of 36): no
   * post within `clearOfSight` metres of the sight from where the night starts outside the door (the door, and the map's
   * place) to a job's light, where that sight passes lower than the post's top.
   */
  banner: {
    clearOfSight: 1.5,
    gap: 16,
    turn: 8,
    lateral: 6,
    offset: 5.4,
    clearOfLamp: 2,
    clearOfPool: 9,
    sample: 2,
    light: [0, 3.0, 0.46, 1.45],
    dipSeconds: 0.12,
    everySeconds: 5,
    staggerSeconds: 0.7,
  },
} as const

/** The builder and the console from above (src/core/view/builderView.ts, src/game/builder). */
export const TOP_DOWN = {
  /** How much larger than life the looks page's herd draws a live animal (src/lookspage/herd). The builder draws its animals life size and grows them with the view as it does its people (PLAN_LOOK.guestScale). */
  animalScale: 3.4,
  /** Trees on each forest cell: a forest is its trees on the lawn (no dark floor), so it needs enough of them to read as woods. */
  treesPerForestCell: 3,
  /** Below this window size (a phone held sideways) the side panels start folded. */
  foldPanelsBelow: { width: 760, height: 440 },
} as const

/**
 * The map in your hands (R42, R56; src/game/fp/mapFace.ts): the builder's picture of the park on
 * map paper, blue ink for what has changed, and the circle that closes on you. `pixels` is the face's
 * canvas (the sheet's printed face is 0.476 by 0.302 m), `margin` the paper round the site, in
 * canvas pixels; the circle is `circleShare` of the face's height in radius once grown, over
 * `circleGrowSeconds` from when the rules first show it.
 */
export const MAP_FACE = {
  /** R81: metres the map and the hands drop while a warning has knocked the map down (the rules' MapState.knocked) and the key is still held. */
  knockedDrop: 0.3,
  /**
   * Look round twenty-four (stranger S, docs/play/breach-s frame 171, "held M, and my hands came up empty, with no map in
   * them"): seconds into the sheet's `idle` clip at which it is all the way up (fp.map rises over its first half second).
   * Knocked down, the sheet keeps that pose and drops with the hands; drawn at the clip's start it sank 0.58 m under the
   * eye, out of the frame, and left the hands' open palm holding nothing.
   */
  upClipSeconds: 0.5,
  /** Metres the held map is lifted above the sheet's own pose, so the whole park is in the frame. */
  lift: 0.1,
  /**
   * Look round twenty-nine (08 section 2.2: "The map fills the lower two thirds of the view. The top third still shows the
   * world"): under the map's night the raised map is art/checkpoint's night sheet (fp.map variant 1, its two grips part of
   * the sheet, no fp.hands), at the eye lifted `lift` and brought `toward` metres nearer than the art's own pose, so its
   * face spans 33.3% to 99.2% of the frame's height at 16:9 (heldMap.test.ts). Undo: lift 0, toward 0 (the art's pose:
   * 40.8% to 96.5%). `knockedDrop` (lane/mapfix, 2026-12-20): metres the night sheet drops below that while knocked down
   * (R81) or hung for a man's scene (R123), so its face's top edge stands where today's knocked map's does (about 89% down
   * the frame) and it hangs in the bottom of the frame; at today's 0.3 the face sank to 98.6% and nothing of it showed,
   * with no gun in hand either (heldMap.test.ts). Undo: none that leaves the sheet in the frame.
   */
  way: { variant: 1, lift: 0.027, toward: 0.085, knockedDrop: 0.25 },
  pixels: [512, 325],
  /**
   * R102: the face is drawn at `pixels` and copied once, with no smoothing, to this coarser sheet, the
   * texture the held map shows with nearest filtering, so the circle's lens sits on the same grid as
   * the rest of the paper and is never a smooth blur.
   * Map night round five (the cold check of round four, frames 278 and 538: on sprawling the westernmost "Sensor" printed
   * "Sanenr" in every raise after the lockdown): raised under the map's night the face spans 186.9 by 118.6 of the night
   * print's pixels (`way`'s pose, at any shape of the window), and the sheet was 192 by 122, so four of its rows and six
   * of its columns fell between the print's pixels and never showed, a name's letters among them. The sheet is no larger
   * than the face as printed, so each of its pixels prints at least once (heldMap.test.ts). Undo: [192, 122].
   */
  sheet: [186, 118],
  /** The builder's picture of the park, rendered once at this size and drawn into the face inside the margin. */
  picture: [976, 602],
  margin: 12,
  /** R42: the paper shows the park as built, this many site cells round it, not the whole site's field. */
  fitCells: 1.5,
  /**
   * A blue-ink note is this many site cells across on the paper, and no fewer than `noteMin` pixels;
   * its strokes are `noteLine` pixels of the face, about two pixels of the night's print as the map is held.
   */
  noteCells: 1.1,
  noteMin: 8,
  noteLine: 6,

  /**
   * A job's stroke is `routeLine` of a note's stroke, on a paper halo `routeHalo` stroke widths wide each side, so it reads over red roofs.
   */
  routeLine: 1,
  routeHalo: 0.5,
  /** R95(d): what a refused press waits for pulses once when the map is next up: a ring growing `pulseGrow` notes past a blot over `pulseSeconds`. */
  pulseSeconds: 1.2,
  /** R126 (b): the line inked from a dead station asked at to the relay that wakes it, dashes and gaps this many notes long. */
  linkDash: 0.6,
  pulseGrow: 2.5,
  /** R88: the blot at the relay the man's route throws first, its radius in notes: the strongest mark on the paper, twice the route's width and more (it was 0.45, lost among roofs and then in the route's own line). */
  relayMark: 1.3,
  /** Round fifteen (05 section 2): a job is inked as its place's shape (src/assets/firstperson/places.ts), `shapeCells` notes wide, no number. */
  shapeCells: 2.6,
  /** Two jobs' shapes stand at least `shapeApart` of a shape's width apart on the paper, stepping aside if nearer. */
  shapeApart: 1.4,
  /**
   * Round seventeen: the shelter is its door with its sockets (now the kit's way-out ink, mapFace.ts), `doorShapes` of a job's shape
   * wide. Round eighteen (round seventeen's finding: about 10 px sockets at playing size, "the first socket filling reads
   * only if you look for it"): 1.3 became 2.2.
   * Round nineteen (stranger M: the larger door "covers the east of the island"): 1.4. The corner's door, large for a
   * while after each socket fills (SOCKETS.bigScale), is where a filling is seen; the map's says where the door is.
   */
  doorShapes: 1.4,
  /** Look round twenty-two (art/wayout): the kit's way-out ink with its halo is 30 by 24 of its 24 wide (wayOutInk). */
  wayOutHalo: [1.25, 1],
  /**
   * Look round twenty (stranger O: the door "covers the place I stand and the line I was meant to follow"): the door
   * stands aside until you and the next job are `doorKeep` of a job's shape clear of it (mapFace.ts doorAside), and the
   * next job carries the lead's chevron `leadMark` of a job's shape wide.
   */
  doorKeep: 0.5,
  leadMark: 0.9,
  /**
   * Round fifteen (05 section 7.8, the big one's call): the station it lights on the map, a gold lamp `refugeCells`
   * notes across edged in the line's ink, with `refugeRays` rays out to `refugeReach` of its half-width, over everything else.
   */
  refugeCells: 4.5,
  refugeRays: 8,
  refugeReach: 1,
  circleShare: 0.3,
  circleGrowSeconds: 0.35,
  /**
   * R56, the second stranger's night: the circle always shows this many site cells round you, one
   * zoom every time it opens; the rules' closing circle says only when it shows.
   */
  circleCells: 1.5,
  /**
   * Round eight: in the circle the relay's blot is the use range (PLAYER.useRangeMetres) at the circle's
   * scale, so your dot reaches it when the relay is in reach; at the whole map's size it spanned 30 m
   * of the circle and the dot sat on it 42 m out (round seven).
   */
  circleBlotMetres: 3,
  /**
   * 2026-12-17, the owner's words: "pick up a map that looks a lot like a zoomed out isometric view of
   * your park". The paper is the builder's isometric picture, the diamond the player built the park
   * on, not north up (parkPicture's `northUp` stays an option, unused): with a wedge that is true on
   * the paper a person turns until the wedge lies along the man's blue line.
   */
  northUp: false,
  /**
   * You: an arrow the way you face as the paper's own projection draws it (round nine: a dot, a shaft and a head;
   * round fourteen: one arrowhead, below). Round nine: both strangers through the test door read
   * round eight's needle (wide at the dot, pointed at its far end) the wrong way at first, its fat end as
   * the head; an arrow's head is its widest part. Its length is `wedgeShare` of the circle's radius;
   * before the circle it is `wedgeOpenPixels` long on the whole map.
   */
  wedgeShare: 0.5,
  /** Before the circle: 46 (was 30, lost under the plan on the whole park at a glance, the fourth night). */
  wedgeOpenPixels: 46,
  /**
   * Round fourteen (stranger J read round nine's dot, shaft and head backwards for minutes, breach-j s12): you are one
   * arrowhead, its point `arrowTip` of its length ahead of where you stand, its back `arrowWidth` of its length
   * across, with a notch cut `arrowNotch` of its length into the back's middle.
   */
  arrowTip: 0.55,
  arrowWidth: 0.8,
  arrowNotch: 0.35,
  /** The arrow's fill lets this much of its red over the paper; its outline is `wedgeLine` pixels of the face. */
  wedgeAlpha: 0.85,
  wedgeLine: 3,
  /**
   * Look round thirty-one, step 5 (way's hand on exposed, .audit/w2/hand2 frames 012, 014, 017: the straight line to a ring
   * ran into water three times; "the paper draws that water, but small, beside the circle"): under the map's night every
   * edge between water, which stops you (src/level/geometry.ts), and land is printed on the sheet in `shore`, `shoreWidth`
   * sheet pixels wide, as a printed map draws a shoreline. [mine] Undo: shoreWidth 0.
   */
  shore: '#0d4d6e',
  shoreWidth: 1.25,
  /**
   * Look round thirty-two (R199, ruling F: "What blocks walking ... is drawn on the paper"; night-step-22: "caught on walls
   * among the buildings by the start", "did not know which way the railing ran"): under the map's night every line that
   * stops a walk as the park was built (MapNightView.blocks: fences and their gates, glass, buildings' walls, the site's
   * edge, the booth, the town's gate) is printed on the sheet in `block`, `blockWidth` sheet pixels wide, as a printed map
   * draws a fence. [mine] Undo: blockWidth 0.
   */
  block: '#1d2a33',
  blockWidth: 1,
  paper: '#f4e9c8',
  line: '#123849',
  gold: '#ffb928',
  red: '#ed4034',
  blue: '#2347b5',
  ground: {
    meadow: '#d5e2a6',
    forest: '#7ba363',
    water: '#6fb3d6',
    pen: '#c4d99a',
    building: '#3d5a66',
    walk: '#f2cf8d',
    road: '#bdb4a0',
  },
} as const

/**
 * Step 4 of the look's seventh round: the man's route as a careful person walks it
 * (src/core/view/firstPersonView.ts `routeLeg`): the cost of a step onto each kind of cell, a walk the
 * cheapest, and what lying near a pack adds: `packNear` on its cell and the ring round it, `packRing`
 * out to `packReach` cells (a feeding party of compys counts for nothing). Crossing a pack's ring costs
 * about 40 cells of walk, so the line bends round a pack where the way round is not a lap of the park.
 */
export const MAN_ROUTE = {
  walk: 1,
  open: 2.5,
  forest: 4,
  packNear: 12,
  packRing: 3,
  packReach: 2,
  /** The way round a pack is drawn only while it is at most this many times as long as the plain way. */
  detourMax: 1.6,
} as const

/**
 * R126 (a), one lead (2026-12-18, strangers E and F could not read "red and white ◆⚡, red and white ∨, a red
 * bracket, a lamp with a beam, red and white edge chevrons"): the night's one mark in the air is the lead's
 * chevron, in one `colour` (the paper's white: red is for what can hurt you), over the next place to go or at the
 * frame's edge, gone once something happens where you stand (round twelve: E's prompt, a door). The kinds of light in `unmarked` draw no mark at
 * night: their places cannot be used (a relay already on, the command center, the shut visitor center, the
 * strongpoint's searchlight, which was read as a station and as the way out); round twelve (stranger H: "red
 * diamonds over relays", read as animals' marks): nor a dead relay's diamond on its beacon's mast top, 11 m over
 * the box, red where red is what hurts you. The lead's V stands over the relay to wake; the beacon's own lamps
 * still light round it. Round eighteen (art/night-far b7b9e3ef, "suppress `staffed`"): nor a staffed station's
 * window: the kit's lit walls carry it past the fog (MOVING_REACH's station.security).
 */
export const ONE_LEAD = {
  colour: [0.94, 1, 0.97],
  unmarked: ['live', 'fault', 'holding', 'command', 'visitor', 'rescue', 'staffed'],
} as const

/**
 * Round nine, both strangers through the test door (2026-12-18): the fence's breathing red dashes at
 * the horizon, in every direction and often in pairs, read as eyes watching ("first read: eyes"; one
 * shot at them). A fence's mark now shows only within `fenceMetres`, near enough that the wire's own
 * posts are seen with it; beyond, only animals' eyes are points in pairs.
 */
export const MARK_REACH = { fenceMetres: 30 } as const

/**
 * Round twelve (R126 (c)): the site's edge at night (firstPersonView.ts siteEdge) is the guest rail `asset`, one bay a
 * cell, its inner face `gap` metres inside the site wall's face.
 */
export const SITE_EDGE = { asset: 'fence.light', gap: 0.05 } as const

/**
 * Look round twenty-eight, step 5 (art/night-bodies, docs/art/looks/brochure.md "Look lane · water"): the water's bank at
 * night is the timber bank rail `asset` at grade on the dry side of every blocking water box (railCaps.ts bankRails), its
 * centreline `out` metres from the box's face, bays `bay` along each run, a `end` sleeve on an open end and a `turn`
 * sleeve on a right angle, in place of round twenty-seven's cap on posts and the guest rail dressing laid on the bank.
 * Look round thirty-two (R199, ruling F: "Water you cannot enter has an edge you can see"; night-step-21 frame 061, "Water
 * you can't enter. Your feet keep stepping ... Nothing says it's a wall"): at 0.4 the rail's middle stood where a walker
 * stops (PLAYER.radius 0.35 out from the water), so the player stood in the rail and saw open water; at 0.16 its water face
 * is the water's edge and the walk stops at its near face (look-shots r1: before, base/028; after, the frames of water-*).
 * Undo: 0.4.
 * R213 as amended (the coordinating session's, 2026-12-22; the cold check's frame 893: a whole timber rail 10 m off, and
 * pressed against it "the rail is below the frame: open water and mud, 'a splash'"): it stands 0.3 m past the water's edge,
 * 0.65 m before the eye of a walker stopped there, and by night as tall as the park's edge (prop.rail.bank), so its top
 * plank crosses the frame. Undo: 0.16.
 */
export const BANK_RAIL = { asset: 'prop.rail.bank', out: -0.3, bay: 0, end: 1, turn: 2 } as const

/**
 * Round nine, stranger B through the test door: "the red diamond is the only guide on the night and it
 * vanishes between switches for minutes; keep a marker for the next switch on screen at any distance".
 * R126 (a): the lead (lead.ts) is one chevron of `arm` squares of `pixels` frame pixels a side, `step` apart:
 * in the frame `above` (device coordinates) over the point `height` metres above its place, pointing down,
 * no higher than `edgeY` of the half-frame. Behind you (stranger C: "it did not move when I turned 400 px, so for the
 * next 8 min I took it for decoration") the arrow beats `behindHz` times a second, down to `behindDim` of full between
 * beats. Round fourteen: the arrow (marks.ts arrowPixels) is a filled head `headPixels` long and `headHalf` either side at
 * its back, then a shaft `shaftPixels` long and `shaftHalf` either side, in print pixels (round twenty-two: larger, as
 * the one lead in its one place). Look round twenty-two (stranger Q, finding 3: "Every chevron I found was half hidden
 * behind the portraits or the H panel"): `edgeY` was 0.82; at 0.5 the V's point, its arms LEAD_GROWS.armNear steps up
 * and the way-out sign beside it end below the faces row and the corner sign (device y 0.7).
 */
/**
 * Round seventeen (stranger K, s-273: "its chevron hardly grows in 28 s of sprinting"): the V over the lead's place has
 * `armFar` steps an arm at `farMetres` or more and grows to `armNear` at `nearMetres`, so walking at it is seen to close.
 */
export const LEAD_GROWS = { armNear: 7, armFar: 3, nearMetres: 15, farMetres: 160 } as const

/**
 * Look round twenty-two (three players at full speed, docs/play/night-local-5 to -7: "The guiding arrow takes three
 * forms."; "The floor arrow sitting right under the rifle and the flare, so 'straight on' looked like 'no arrow'."; "It
 * kept switching sides. When I turned toward it, it moved away."): the lead is one arrow standing at (`x`, `y`) in the
 * frame's device coordinates (the top's middle, clear of the faces, the shelter's door, the rifle, the hands and the brass
 * row), turning there to the way: up straight on, down behind. It is flattened to `squash` of its height, as if it lay on
 * the ground, so up reads as "on" and not "look up" (round seventeen's finding with the arrow at the top's middle). The
 * way it aims turns at most `swingDegrees` a second in the world, so it cannot swap sides inside a second as the walk's
 * next point moves (your own turning turns it at once). For the last stretch it goes to over the place at `glide` print
 * pixels a second, still pointing the way, and is the V there. A frame more than `gapSeconds` after the last starts it afresh where it belongs.
 * Look round twenty-four (R157 (4), stranger S: "I read it as 'above' for the first 2.6 minutes"): with the way lit in
 * the world, the arrow stands down while a lamp of the lit way or the next job's light (FirstPersonView.litAhead) is
 * within `litInset` of the frame's edges, in device units; it shows when nothing lit is in view to walk to. false
 * keeps it up all the time, and false it stays: R157 (4), the owner's, "The arrow stays as it is, second to these."
 * Tried (tools/look/way-seen.ts, tools/look/step5-frames.ts): it would stand up for 29 to 38% of a walk by the lit way.
 * True is the trial, for the owner to take or leave.
 */
export const LEAD_ONE = { x: 0, y: 0.64, squash: 0.7, swingDegrees: 60, glide: 400, gapSeconds: 0.5, downWhileLit: false as boolean, litInset: 0.1 } as const

/**
 * Look round twenty-five, step 1 (stranger T, docs/play/breach-t: "near a target the sky arrow swings about 90 degrees
 * per few metres; in compact I circled a relay 95 s and never found its sign"; "the sky arrow sits behind walls,
 * banners and poles"). Within `metres` of its place the arrow hands over to the place itself: the V over it wherever it
 * is in the frame (a straight walk away or not), and out of the frame an arrow at the frame's edge on its side,
 * `inset` print pixels in, `y` up the frame (0 bottom, 1 top), pointing out. Past `metres` + `back` the arrow takes it
 * back, so it does not flicker at the line. The side holds while the place is within `keepDegrees` of straight behind,
 * so it does not swap sides as you turn your back on it. `metres` is where the arrow's aim turns faster per metre walked
 * than it may turn (LEAD_ONE.swingDegrees a second at the walk's 3 m a second, 20 degrees a metre) on the scripted walks
 * to every job and shelter of the three parks (tools/look/handover.ts). Every mark of the lead is written over the frame
 * as it is, not added to it, with a dark ring `outline` one print pixel round it, so no wall, banner, pole or lit sign
 * is ever drawn over it or shows through it.
 */
export const LEAD_HANDOVER = { metres: 6, back: 2, inset: 12, y: 0.5, keepDegrees: 30, outline: [0.03, 0.04, 0.05] } as const

/**
 * Look round twenty-one (gameplay's Lead.kind 'rack'; 05 rule 6, the lead to the nearest rack while the rifle holds four
 * or fewer): the V or the arrow to a rack carries the brass row's live round `gap` print pixels beside it.
 */
export const LEAD_RACK = { gap: 2 } as const

/**
 * Look round twenty-one (R149, src/core/view/groundFence.ts): where a ground's packs came out its fence is the broken
 * bay unnumbered (`fence.broken` variant `variant`), and from the break's middle bay the drag of what left it leads out
 * (`prop.spoor` variant `spoor`, the kit's raptor drag) `spoorOut` metres beyond the fence line.
 */
export const GROUND_BREAK = { variant: 0, spoor: 1, spoorOut: 0.5 } as const

// Look round twenty-six: `behindDim` 0, the arrow behind you blinks out and back rather than turning grey (stranger U).
export const LEAD_POINTER = { headPixels: 10, headHalf: 7, shaftPixels: 10, shaftHalf: 2, pixels: 2, step: 2, edgeY: 0.5, height: 3, above: 0.08, behindHz: 1.5, behindDim: 0 } as const

/**
 * R90, R95: the strongpoint's door lamps as marks over the print, so a stranger on the walk sees
 * that the door is shut and waiting for lights: each lens a red (dead relay) or white (live) mark of
 * `pixels` frame pixels to `nearMetres`, one pixel beyond, full to `full` metres and gone by `reach`;
 * under `meshMetres` the lens itself is the mark.
 */
export const DOOR_LAMPS = {
  reach: 60,
  full: 40,
  nearMetres: 24,
  pixels: 2,
  meshMetres: 3,
  value: 0.95,
  /** Where Astra's first lens sits on `building.strongpoint` (local metres, +Z out of the door), and the step to the next. */
  lens: [3.02, 2.08, 9.97],
  pitch: 0.64,
} as const

/**
 * Round eight, "the rifle and flare fill the lower third of the view on the long walk": the hands, the
 * rifle and the flare hang `drop` metres lower (camera space) while nothing is near, so the frame is
 * the park; they come up when an animal pays you attention or one that could hurt you is within
 * `nearMetres`, when you fire, throw, hold E or the headline comes. They move there over about
 * `seconds` (the screen eases them). Lane/actors round two ("the rifle and flare cover the bottom middle
 * of the frame, where the bite and the hit play"): while the opening's grab and bite play and a member
 * takes a hit for you, they sink `stagedDrop` metres, out of the frame. Round eleven (R121, R122; three
 * strangers did not notice they were armed): the first rifle is seen taken. Look round twenty-two (R151, local-7:
 * "Nothing told me I had picked it up."; art/wayout afd4d3ca): the hands and rifle play the kit's `armAtDoor`,
 * `armSeconds` long, and the brass row rises into its corner over the same seconds (it had them rise from `armFrom`
 * metres below over 1.64 s, then 1 s, in the ready carry; the kit's clip replaced that).
 */
export const HANDS = { drop: 0.17, nearMetres: 25, seconds: 0.35, stagedDrop: 0.5, armSeconds: 1.5 } as const

/**
 * R224 (src/game/fp/heave.ts): out of breath, what is in your hands says so with the sound of it (BREATH_LEFT, one clock): from the last seconds
 * of a run it rides up with each breath in and down with each breath out, `rise` metres at the heaviest, and sinks as the breath goes,
 * `sag` metres and `tip` radians nose down with none left. Your eye does not move: the sight is the round's line. Undo: all 0.
 */
export const HEAVE = { rise: 0.026, sag: 0.03, tip: 0.13 } as const

/** R95(d): a station without power blinks its dead lamp on a refused E: lit and dark `hz` times a second for `seconds`. */
export const BLINK = { seconds: 0.9, hz: 2.5 } as const

/** art/doors: a night heliconia off the forest is the lowered bed, this plus its day variant (0 to 2). */
export const NIGHT_PLANTS = { heliconiaLow: 3 } as const

/** art/doors: the guest rail torn through where a loose animal got out: this variant, on the rail nearest its gate within `nearGateCells` site cells. */
export const NIGHT_RAIL = { torn: 2, nearGateCells: 1.5 } as const

/**
 * R213 (the coordinating session's, 2026-12-21; night-step-41: "Pale rails sometimes let me walk through and sometimes
 * stopped me. I could not tell which kind was which"): the walk's guest rail has no body (R212) and the park's edge is the
 * same rail with one (SITE_EDGE); by their records the three players walked through a standing guest rail 53 times. Under
 * the map's night the walk's rails are `lying`: each bay torn down between its posts (NIGHT_RAIL.torn's art), a gap you
 * step through, `gone`: not drawn but where an animal got out, or `standing`, as before R213 (the undo).
 */
export const WALK_RAIL = { mapNight: 'lying' as 'lying' | 'gone' | 'standing' } as const

/**
 * What you hold (the hands, the rifle, the map) is drawn in front of the world: its depth is pressed
 * into this share of the depth range nearest the eye, so a plant you walk into or a wall you face
 * never cuts through your hands or hides the map.
 */
export const HELD_DEPTH = {
  /**
   * 0.001 (was 0.02): the fourth night, standing against a building, a dark band ran down the held
   * map where the wall crossed the eye's near plane. A surface cut by the near plane has depths from
   * the very front, and at 0.02 everything within 1.5 mm of the near plane drew over the map; at
   * 0.001 only what is within a tenth of a millimetre does, less than a pixel of the night's print.
   */
  share: 0.001,
} as const

/**
 * Round twelve, step 4 (R150; the owner, 2026-12-19: "they're not eager to get into a fight and would prefer easy prey"):
 * a warned animal with your rifle on it (you armed, it within `aimDegrees` of your aim) does not hold its display at the
 * gun: standing, it turns `sideDegrees` off you (its eyes still on you, inside EYES.facingDegrees) and stands quiet, ready
 * to go. Moving as it shadows you, or off the gun, it warns as before. [guess] both numbers, actors' own.
 */
export const WARY = {
  aimDegrees: 10,
  sideDegrees: 50,
  /** A shadowing animal this near its spot stands (the rules' shadow in step.ts stops it there: a literal 0.5 in the rules). */
  stoppedMetres: 0.5,
} as const

/**
 * R55, R59, R61: how a warned animal shows it, with no meter: it plays its `warn` (art/truce) from the
 * moment it warns, standing or shadowing you, and its feet plant when it stops.
 */
export const WARNING = {
  /** Seconds a shadowing animal's lifted foot takes to come down when it stops (docs/art/looks/brochure.md, Feet). */
  footDownSeconds: 0.12,
  /**
   * The night's second stranger heard the hiss at a third of the death's loudness and took it for the
   * night's noise: a warning hiss within reach is among the loudest things in the night (the horn is 2.5).
   */
  hissVolume: 2,
  /** R55, R59: a warned animal hisses every this many seconds while it shadows you, each at its own moment. */
  hissEverySeconds: 2.4,
  /** A pack hisses as one, its warned animals in turn, once every this many seconds (the sound lane, 2026-12-17). */
  packHissEverySeconds: 1.2,
  /** Seconds between one animal's hiss and the next one's in the same warning, so a pack hisses round you, not in chorus. */
  hissStagger: 0.53,
  /**
   * The sound lane, round ten: every pack hissed on one clock. Each warning's beat is its own, the every
   * above times a share in `beatShare` drawn from its pack (or lone animal) by a hash, so it keeps it; and
   * each hiss lands up to `hissJitterSeconds` late, drawn per hiss.
   */
  beatShare: [0.75, 1.3],
  hissJitterSeconds: 0.3,
  /** Seconds a keyed sound stays listed in the view, so a slow frame still plays it (FirstPersonView.moments). */
  momentWindow: 0.5,
  /** When animals turn on you together, each one's call follows the one before by this many seconds. */
  callStagger: 0.09,
  /** Calls of one turn heard at most: the nearest ones. */
  callsAtMost: 6,
} as const

/**
 * R50: footfalls heard from an animal walking near you (FirstPersonView.moments): one every this many
 * seconds of its walk, out to this many metres, at this volume before distance. The diplodocus is the
 * one thing in the night not hunting you, and the ground says where it is; the other walkers are
 * heard as themselves (the sound lane's `animal.step` takes the animal's kind from where it stands).
 */
export const FOOTFALLS = {
  'animal.diplodocus': { everySeconds: 0.6, metres: 45, volume: 1 },
  // R89, a night never empty, with the sound lane's footfalls (23:32Z): the big walkers carry, a raptor only close.
  'animal.stegosaurus': { everySeconds: 0.7, metres: 30, volume: 0.9 },
  'animal.triceratops': { everySeconds: 0.65, metres: 30, volume: 0.9 },
  'animal.apex': { everySeconds: 0.8, metres: 40, volume: 1 },
  'animal.velociraptor': { everySeconds: 0.32, metres: 12, volume: 0.7 },
  'animal.dilophosaurus': { everySeconds: 0.36, metres: 12, volume: 0.7 },
} as const

/**
 * R50: the diplodocus' `attack` (art/truce) is its stamp, this many seconds from rest to the foot
 * landing; the rules' swing, however long, is played across it, landing as the swing ends.
 */
export const STAMP = { clipSeconds: 0.6 } as const

/**
 * R82, art/night-life (docs/art/looks/brochure.md, "Opening view and renderer" 4): the bite is staged
 * on a ground mark fixed `markMetres` out along the door's outward axis from where you stand outside
 * (`compyMarkMetres` for compy prey, so the little body clears the jaws in the print), facing back at
 * the door; one walk lamp lights it, `postAcross` to its right of the door's line and `postBack`
 * toward the door. The drawn look-up ends `lookEndsAfterSeconds` after the rules' (the kit turns the
 * head back over 0.41 s; the apex's seize runs 0.6 s past it): the map's words wait for it.
 *
 * 446 (2026-12-27): what he saw there stays there (breach/biteStage.ts). `falls`: where the small one lies when it is let go of, metres to the right of the mark
 * and toward the door, and how far it lies turned; `ground`: what is kept free of cover, ditches and stalls, so many metres round points so far across from the
 * mark, the large one's side the farther; `left`: how the post creaks in the wind afterwards (radians, seconds a swing), and how far off the prints are drawn.
 */
export const BITE_STAGE = {
  markMetres: 10, compyMarkMetres: 5.6, postAcross: 3.2, postBack: 1.35, lookEndsAfterSeconds: 0.7,
  falls: { bird: [-0.64, 0.31], small: [-0.13, 0.31], turn: 0.38 },
  ground: [{ across: 0, radius: 7 }, { across: 6, radius: 6.5 }],
  left: { swing: 0.022, seconds: 3.7, seen: 30 },
} as const

/**
 * Look round twenty-six, step 3 (R162 (2); pack's 13:19Z, the follower at 24 m "a black shape beside a lit sign, with no
 * eyes"): a turned pair keeping you in view (Actor.turned 'keep', 'rise', 'in') shows its eyes while you stand within
 * `facingDegrees` of its heading: it walks abreast of you with its head on you, and its eyes close once it turns away.
 */
export const WATCHING = { facingDegrees: 120 } as const

/**
 * Look round twenty-eight (pack's 16:39Z and 17:38Z, a wound at 60 m: "a faint hurt sound, a small square icon over the rifle,
 * two specks; nothing that tells a wound from a miss or that the pair ran"; actors: the one thing at that distance is the
 * eyes): a pair that turns and runs (Actor.turned 'run') keeps its eyes on the screen for `holdSeconds` of the run, as it
 * turns away and makes off, so the points are seen to move off and go out after the shot's flash rather than in it.
 */
export const RUN_EYES = { holdSeconds: 1.2 } as const

/**
 * R54, R55, R59: where an animal's eyes are, metres in its own frame (+Z its front) at scale 1, with its
 * head up watching you (`watch`, the idle clip) and as it moves (`moving`): height, ahead of its
 * centre, and half the gap between them (`half`). Measured from the look's heads (the head mesh's box
 * in each clip, src/assets/looks/brochure/runners.ts and animal.apex.ts). In its `warn` the skull is
 * raised: `warn` is across, height, ahead and half the gap, from Astra's table (docs/art/looks/brochure.md,
 * Warning eyes); the diplodocus lowers its head into place over `settleSeconds`, and shows no eyes before.
 * An eye shows only while the animal faces you within `facingDegrees`.
 */
export const EYES = {
  facingDegrees: 70,
  /**
   * Lane/actors round two (the coordinator: a flare's light turned the dilophosaurus' amber warning into a
   * hunter's red): a warning pair takes at most this share of the red of signal light. Round seven (a risen pack
   * under a station's red signal showed red eyes, not teal): every pair, whatever its tone.
   */
  markedRedMax: 0.3,
  /** An eye is one frame pixel, and this many within `nearMetres`, so a compy's at ten metres reads in a red-lit frame. */
  nearPixels: 2,
  nearMetres: 12,
  /**
   * Lane/actors round seven (05 rule 4: "eyes show at 48 m"; the player counts pairs of eyes against the brass, so
   * every lit pair is one raptor a round can drop): no pair is drawn farther than `showMetres`. A raptor (`still`'s
   * kinds) that faces you asleep or feeding shows a dim pair in `stillTone` (pale toward `stillLit` under your
   * torch); one risen and watching shows teal, one coming amber. Compies and gallimimus are dressing and show none.
   */
  showMetres: 48,
  still: ['animal.velociraptor', 'animal.dilophosaurus'] as const,
  stillTone: [0.3, 0.46, 0.4] as const,
  stillLit: [0.5, 0.64, 0.58] as const,
  /** Round seven (a pack at 15 m under your torch showed cream eyes, not teal): a watching pair pales toward this teal-white. */
  lookLit: [0.84, 1, 0.92] as const,
  dressing: ['animal.compy', 'animal.gallimimus'] as const,
  /**
   * Lane/actors round seven: a pair whose eyes stand truly under this many print pixels from its middle (a raptor's past
   * about 18 m) is drawn an eye a pixel at each eye's own place, so two raptors of a pack at 24 to 48 m are two pairs
   * as far apart as their heads, not a smear of drawn eyes; nearer, the drawn eye of three pixels or more.
   */
  smallBelowPixels: 2.5,
  assets: {
    'animal.compy': { watch: [0.43, 0.34], moving: [0.38, 0.36], half: 0.05, warn: [0, 0.63, 0.06, 0.05] },
    'animal.gallimimus': { warn: [0, 3.38, 0.74, 0.22] },
    'animal.stegosaurus': { warn: [1.93, 1.44, 2.21, 0.39] },
    'animal.triceratops': { warn: [0, 1.33, 2.69, 0.7] },
    'animal.diplodocus': { warn: [-0.04, 1.65, 6.27, 0.54], settleSeconds: 0.85 },
    'animal.velociraptor': { watch: [1.33, 0.95], moving: [1.19, 1.03], half: 0.24, warn: [0, 1.98, 0.34, 0.19] },
    'animal.dilophosaurus': { watch: [2.18, 1.85], moving: [1.93, 1.97], half: 0.28, warn: [0, 2.62, 1.64, 0.31] },
    'animal.apex': { watch: [4.48, 4.1], moving: [4.48, 4.1], half: 0.75, warn: [0, 4.58, 3.48, 0.92] },
  },
} as const

/**
 * R102 ("an animal near the player can be seen as an outline"), lane/actors round two: the rules keep
 * most animals 50 to 150 m off the route, past the night eye's far plane, so the print showed one in a
 * night's seconds only now and then (tools/actors/seen.ts). From `fromMetres` (where the fog starts to
 * eat a shape) to `toMetres` an animal is drawn as a flat `colour` shape against the fog's lit band; past
 * `depthMetres` it is scaled about the eye to stand there, on its own line of sight, so it covers just
 * what it would where it stands. It fades to `farOpacity` at `toMetres`. Compys are too small to count.
 * A lit pool does not change it: there the fog would eat its colours, and a shape crossing the pool reads.
 */
/*
 * Lane/actors round fifteen, step 6 (R150; round fourteen: "past 24 m any coat is gone"): a painted animal's far shape is
 * its flat `colour` taken `coatShare` of the way to its coat's ink (Astra's coatInk), so it stays a dark shape against
 * the band but a dark of its coat's colour, the one in the herd not like the others. [guess]
 */
export const FAR_SHAPES = { fromMetres: 24, depthMetres: 33, toMetres: 110, colour: 0x040605, farOpacity: 0.3, flashColour: 0x2c2c26, flashByMetres: 60, coatShare: 0.22 } as const

/**
 * Lane/actors round sixteen, step 5 (the owner: "if you spent forever painting a dinosaur, then that painted dinosaur should
 * show up a lot"; round fifteen's frames: a coat read at 12 m and past 24 m and not between): out of a lamp's reach a painted
 * animal from `fromMetres` to FAR_SHAPES.fromMetres is drawn no darker than its far shape (FAR_SHAPES.colour taken coatShare
 * toward its coat, Astra's inks and markings kept), reached by `fullMetres`, shaded `shade` to 1 by how much it faces the sky
 * and turns its edge to you, so it keeps its form. Before (tools/actors/coat-read.ts, the three test parks): 0 to 2% of its
 * print pixels in its coat's colour from 16 to 22 m on the two unlit ones (compact's stegosaurus, sprawling's triceratops),
 * 40% at 14 m, 98% and more at 24 m; after, 63 to 89% from 12 to 22 m. [guess]
 */
export const PAINTED_NEAR = { fromMetres: 10, fullMetres: 15, shade: 0.7 } as const

/**
 * Lane/actors round ten, step 2 (feel: "a raptor hit at 18 m in the dark is almost invisible; only a pale splash at the
 * sight shows"; R135 (1): a round must pass the body, so its height has to be seen): from 15 m a hunter that has risen
 * or is on the move (`assets`, in a clip of `clips` or looking at you) is readable, not lit. Past 24 m it is already the
 * far shape (FAR_SHAPES), dark against the mist's band, and reads (tools/actors/body-frames.ts: 99 to 100% of its pixels
 * off the ground at 25 and 40 m); nearer, in the kit's colours (src/assets/looks/brochure/press.ts, NIGHT_BODY), it was
 * fogged to the band's own grey (67 to 81% at 15 m in the dark). So from `fromMetres` to `fullMetres` its unlit parts
 * darken by up to `dim` and it cuts up to `clear` of the fog, becoming the same shape on the way out. A pale back and rim
 * were tried first and measured worse (the pale faces met the band's grey: 99% to 68 to 83% at 25 m), as round four's
 * rim was. One still asleep or feeding stays hidden as it is, and nothing lights the ground.
 */
export const NIGHT_BODY = {
  assets: ['animal.velociraptor', 'animal.dilophosaurus', 'animal.apex'] as const,
  clips: ['warn', 'walk', 'run', 'attack', 'leap', 'charge', 'roar'] as const,
  fromMetres: 9,
  fullMetres: 15,
  dim: 0.7,
  clear: 0.85,
} as const

/**
 * R140, R141 (the owner, 2026-12-19: "there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him
 * instead. Both die"; "Larger threats are stunned and damaged but not killed"): Astra's man's scene (art/guard, art/stun),
 * timed and measured here so the rules, the ear and the screen read one table (sound's ask, asks/actors.md 03:40Z (2));
 * src/assets/looks/brochure/save.ts and stun.ts read it, and src/core/guardScene.ts chooses by it.
 * `windUp`: seconds from the hit to his first shot. `beats`: seconds from that shot (his second shot `again`, both `down`).
 * `riseSeconds`: a large animal's rise after its stun. `clearance`: metres [entry side, opposite side, ahead, behind] of the
 * ground under your eye that the scene sweeps, unmirrored entering from your left (Astra's swept boxes); `stunClearance`
 * the large animals' (their fifth number the headroom). `stunDown`: where each large animal lies stunned, [right, ahead,
 * turn] from your eye as you looked, unmirrored (the last key of its track in stun.ts).
 */
export const GUARD_SCENE = {
  windUp: 0.5,
  beats: {
    saveSide: { plant: 0.81, leap: 0.68, meet: 1.06, down: 2.25, again: 0.53 },
    saveShoulder: { plant: 0.65, leap: 0.61, meet: 0.92, down: 2.1, again: null },
    saveAhead: { plant: 0.96, leap: 1.23, meet: 1.62, down: 2.85, again: 1.02 },
    saveApex: { plant: 0.94, leap: 1.07, meet: 1.36, down: 2.65, again: 0.8 },
  },
  riseSeconds: 3.8,
  /**
   * His side's guess (Addendum 15), moved here from the rules' SAVE in round twelve so the rules, the ear and the screen read
   * one clock: a large animal or the big one his shot stuns lies down this long from the hit, then rises in `riseSeconds`. [guess]
   */
  stunSeconds: 20,
  clearance: {
    'animal.velociraptor': { saveSide: [6.1, 2.7, 5.9, 0], saveShoulder: [2.6, 2.6, 5.5, 3], saveAhead: [8.9, 2.5, 8.2, 0] },
    'animal.dilophosaurus': { saveSide: [6.1, 5.9, 8, 0], saveShoulder: [2.6, 5.1, 8, 3], saveAhead: [8.9, 5.5, 8.2, 0] },
    'animal.apex': { saveApex: [7.3, 7.8, 16.2, 0] },
  },
  stunClearance: {
    'animal.triceratops': [7.3, 5.6, 12.8, 0, 4.1],
    'animal.stegosaurus': [7.6, 5.5, 11.5, 0, 4.8],
    'animal.diplodocus': [7.6, 6.5, 22, 0, 8],
    'animal.apex': [7.3, 7.9, 16.4, 0, 6.4],
  },
  /**
   * Lane/actors round fifteen, step 5 (the bodies at the cut: framed.ts measured the rules' Hit.fell 4.0 to 8.8 m from where
   * the scene lays the man, the raptor 3.9 to 7.1 m): where each pack sequence lays both, as Astra's last keys
   * (src/assets/looks/brochure/save.ts `paths`), [right, ahead, turn] from the scene's mark, unmirrored: the man (`guard`),
   * a raptor (`runner`), a dilophosaurus (`sail`). src/core/guardScene.ts `saveDownAt` places them, so the rules can lay
   * the bodies where the screen leaves them; save.test.ts holds these to her tracks.
   */
  saveDown: {
    saveSide: { guard: [-1.02, 4.38, 1.61], runner: [1.03, 4.86, -1.21], sail: [1.97, 5.13, -1.36] },
    saveShoulder: { guard: [-0.96, 4.25, 4.51], runner: [1.16, 4.49, -1.91], sail: [2.25, 4.94, -1.76] },
    saveAhead: { guard: [-1.64, 7.2, 2.08], runner: [0.76, 6.44, -1.47], sail: [1.86, 6.17, -1.72] },
  },
  stunDown: {
    'animal.triceratops': [2.12, 7.31, -0.93],
    'animal.stegosaurus': [0.46, 7.17, 1.48],
    'animal.diplodocus': [0.96, 7.98, -0.14],
    'animal.apex': [3.32, 9.28, -0.4],
  },
  /**
   * Lane/actors round twelve (stranger P: "only once did I see the guard arrive before he died"): where each scene stands
   * in your frame. `lean`: degrees the whole scene is turned about your eye toward the side he comes from (`left`, `right`),
   * so his run starts inside the frame's edge rather than outside it, and both fall left of your rifle (held on the right,
   * it hides the ground right of the middle); `ahead`: metres it stands further from your eye than Astra's mark (the animal
   * on you a step further off, the bodies above your hands). Measured by tools/actors/arrive.ts: his chest in the frame half
   * a second or more before the animal turns to him. `stun` for all four large animals.
   * Round fifteen (stranger T, docs/play/breach-t p1-02: "the man stands right on my dot: did my round hit him?"): turned in,
   * he ran onto your sight's line before the animal turned to him and stood there while it fell on him, so the raptor left
   * your dot and a man took its place as you fired. A side sequence is not turned at all now: he runs in and stays on his
   * side of your look, 14 degrees or more off it, the animal leaving your dot to go for him; from behind, past your shoulder,
   * the scene is turned 10 degrees out to his side. Measured by tools/actors/framed.ts (his least metres to the sight's line).
   */
  frame: {
    saveSide: { lean: { left: 0, right: 0 }, ahead: 2.5 },
    saveAhead: { lean: { left: 0, right: 0 }, ahead: 2.5 },
    saveShoulder: { lean: { left: -10, right: -10 }, ahead: 1 },
    stun: { lean: { left: 8, right: 24 }, ahead: 2 },
  },
  /**
   * Seconds from the hit the scene keeps to where you stand and look, before it stays where it is on the ground: the animal
   * on you turns and runs with you as you turn or run, until his first shot, so he comes in where you look then.
   */
  followSeconds: 0.5,
  /**
   * Lane/actors round fifteen (stranger T: "did my round hit him?"): until the animal leaves the ground for him (its clip's
   * `leap` after his shot) his middle stays at least this many metres to the side of your look's line and of the line from
   * your eye to the animal, so no round you fire at it passes him (save.test.ts holds every pack sequence to it). The side
   * sequences keep 1.35 m or more; past your shoulder, an animal on you 26 degrees to his side, 1.3 m off, he passes 0.35 m
   * from it.
   */
  offSight: 0.3,
  /**
   * Lane/actors round thirteen (R154: the striker stands in your frame when it strikes; the brief: "the scene starts there"):
   * the animal of a scene begins where it was drawn when it struck, not on Astra's mark, and comes to her track between
   * `fromShot` seconds from his shot and the clip's `leap` (it turns from you and goes for him), so it never jumps.
   * Round nineteen, step 5 (round eighteen's kill frames: the striker a metre from the eye, mouth open, for several frames,
   * read as the next hit): from the hit it steps back until every drawn point of its head, turned any way, stands `standMetres` from your
   * eye (its skull bone that much plus the head's own reach) over `backSeconds` and turns its head
   * to him, as far as `headDegrees` off its body, over `turnSeconds` (src/game/fp/save.ts fromStruck) [guess].
   * Actors round twenty (art/night-reads moved saveSide's start): its way onto her track eases in and out with `steady` of it
   * at an even pace, so it starts at his shot and is no faster at its fastest than the rules' leap (FODDER.leapSpeed 12 m/s;
   * the eased way alone reached 12.2). [mine] Undo: steady 0.
   * Actors round twenty-one, step 3 (.audit/r21 exposed-0, frames 012 to 017): one that struck from behind you has the longer
   * way round to her track, so it sets off at the hit (`fromShotBehind`, his shot less the wind-up), comes at an even pace
   * (`steadyBehind` of it) and joins her track by the meet, not the leap, under the leap's 12 m/s where you see it; and it does
   * not step back off your eye (it is not in your frame); its way curves out round your side, the side he is on, through a
   * point `asideBehind` metres beside your eye (5 left a dilophosaurus' frill 0.6 m from the lens 1.9 m ahead of you; 8 keeps
   * all of it 1.4 m off). [mine] Undo: fromShotBehind 0, steadyBehind 0.4, asideBehind 0.
   * Addendum 33 item 4 (three step-mode nights: nobody saw the man come; "the raptor gone or turning on him, then his body"):
   * its head comes round to him from `turnAfterShot` seconds after his shot, not from the hit, so the order on the screen is
   * the owner's: the gunshot, the man, the turn. [mine] Undo: turnAfterShot -0.5 (from the hit, round nineteen's).
   * Round twenty-one's frames at 20 fps (.audit/r21/framed-compact-0-s5.png, compact saveSide in front): his shot comes
   * with him still outside the frame's left edge (heard, not seen), his chest enters about 0.2 s later (046), and a turn
   * from the shot was half done by then. 0.25 still had the head moving two frames before he showed (framed-compact-0-s6.png
   * 044 to 047); 0.35 starts it as he comes in and ends it before the earliest leap (saveShoulder's 0.61). [mine]
   * Undo: turnAfterShot 0.
   */
  struck: { fromShot: 0, fromShotBehind: -0.5, steady: 0.4, steadyBehind: 1, asideBehind: 8, standMetres: 2.4, backSeconds: 0.35, headDegrees: 110, turnAfterShot: 0.35, turnSeconds: 0.25 },
} as const

/**
 * Lane/actors round two and three (src/game/fp/witness.ts; R123, "the moment holds long enough to see who
 * he was and what took him, about two seconds"): a member spent for you is his scene until `holdUntilSeconds`
 * and `outSeconds` after it, his face in the row drawn living until `holdUntilSeconds` (hud.ts). His death clip
 * is played to `fall`, [scene seconds, share of the clip] in order: he steps in and the blow lands, he
 * stands under it with the animal on him, then goes down by `holdUntilSeconds`.
 * The owner, 2026-12-19 (Addendum 14: "Game should not cut to each guard"): round eight's turn of your look to him
 * (`inViewDegrees`, `inViewPitchDegrees`, `turnDegreesPerSecond`, `turnMinSeconds`, `aimHeight`) is deleted; the view
 * is never turned to a man.
 */
export const WITNESS = {
  holdUntilSeconds: 2.8,
  outSeconds: 0.45,
  fall: [[0, 0], [0.45, 0.3], [1.25, 0.37], [2, 1]],
} as const

/**
 * Lane/actors round three, step 5 (src/game/fp/actors.ts; the brief: "the head that turns to follow
 * you"): a large plant-eater standing, walking or warning within `metres` of you turns its neck and
 * head to you, `neckShare` of the turn at the withers and the rest at the poll, at most `maxDegrees`
 * either side of its body. The turn comes in over the last `fadeMetres` as you close, so it never snaps.
 * Actors round twenty-one (R186 (2): nothing marks an animal as dangerous or harmless; the night browse is now drawn only
 * when asked for, and the game never asks): one standing, walking or warning turns to you again, as round three had it.
 */
export const WATCH = {
  metres: 30,
  fadeMetres: 8,
  neckShare: 0.7,
  maxDegrees: 70,
  assets: ['animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus'],
  clips: ['idle', 'walk', 'warn'],
} as const

/**
 * Lane/actors round four, step 1 (src/assets/looks/brochure/motion.ts `life`; stranger F: "the raptors I
 * could see stood still like statues"): nothing alive stands still. An animal standing, eating or warning
 * looks round in quick turns of the head (`lookSeconds` apart, each snapped over `snapSeconds`, at most
 * `glance` radians either side, `warnGlance` while it warns, when it cocks its head instead), shifts its
 * weight over `shiftSeconds` (`shift` radians of roll at the trunk), flicks its tail every
 * `flickSeconds` (`flick` radians), and while it warns breathes deeper (`warnBreath` radians at the
 * trunk) and feints at you every `feintSeconds` (`feint` radians of the breast thrown forward). A large animal does the same at `largeShare` of the angles, more slowly (`largeSlow`).
 */
export const LIFE = {
  lookSeconds: 1.45,
  snapSeconds: 0.16,
  glance: 0.5,
  warnGlance: 0.22,
  shiftSeconds: 5.3,
  shift: 0.07,
  flickSeconds: 3.7,
  flick: 0.42,
  warnBreath: 0.045,
  feintSeconds: 2.3,
  feint: 0.17,
  largeShare: 0.6,
  largeSlow: 1.8,
  /** Each animal looks round on its own beat, offset up to this many seconds (src/game/fp/actors.ts seeds it by key). */
  seedSeconds: 37,
} as const

/**
 * Lane/actors round fourteen, step 2 (src/game/fp/actors.ts `holding`, `headOn`; art/answers, "Waiting pack"): a pack hunter
 * the view stands in its idle plays Astra's `watch`, each from its own place in the loop, `phaseStep` of it on per id (the
 * golden ratio's fraction, so ids in a row land far apart however many there are), its head kept on you as its body shifts
 * under it, at most `headDegrees` off the body's line, with `searchShare` of the clip's own looking round on top. [guess]
 */
export const HOLD = { phaseStep: 0.618034, headDegrees: 60, searchShare: 0.3 } as const

/**
 * Lane/actors round thirteen, step 4 (src/game/fp/actors.ts `gait`; R154, a pack's others hold at the frame's edge): a pack
 * hunter of `assets` the view draws walking steps by the ground it covers, and stands in its idle once it has not moved
 * for `stillSeconds` (the rules move it once a tick, 1/30 s; a frame at 60 a second may fall between two).
 */
/**
 * Lane/actors round fifteen, step 3 (round fourteen's frames: "From behind at 30 m in the dark, the hurt stegosaurus is a
 * black blob ... Its limp does not read"): a large animal or the big one limping (Astra's `limp`, src/game/fp/actors.ts
 * `lurch`) sags on its weak hip harder the further off it is, so the lurch outlives the far shape: from `fromMetres`,
 * growing to all of it by `fullMetres`, it rolls `roll` radians more onto that side and drops `drop` of its height more on
 * each weak beat (her `breakdown` buckle, the hip giving at 12% of the stride). At 30 m a 12 to 15 pixel shape then rocks
 * by about four print pixels a stride; near, it is her clip alone. [guess]
 */
export const HURT_GAIT = { fromMetres: 10, fullMetres: 24, roll: 0.22, drop: 0.07 } as const

export const GAIT = { assets: ['animal.velociraptor', 'animal.dilophosaurus'] as readonly string[], stillSeconds: 0.1 } as const

/**
 * Lane/actors round four, step 2 (R125, "what jumps at you is seen jumping"; src/assets/looks/brochure/
 * runners.ts): at night a raptor's or dilophosaur's crouch begins as its warning, reared up with its eyes on
 * you, for `rearShare` of the windup, and coils over the next `coilShare`; a raptor's leap rises `lift`
 * metres higher at its top than by day, so the top shows over the hands.
 */
export const LEAP_READ = { rearShare: 0.55, coilShare: 0.2, lift: 0.45 } as const

/**
 * Lane/actors round ten, step 4 (R139: "a hit lands only if ... its striker gave its tell at least a second and a half
 * before: a sound placed where it is, the mark at that edge of the screen, and time to turn and see it"): what the
 * player sees on turning. At night a raptor's or dilophosaur's crouch, in its last `seconds` before the leap (gameplay
 * holds an unseen striker's crouch for its tell, STRIKE_WARNING.tellSeconds), is not its warning: it sinks into a
 * crouch already `coil` of the way loaded, over `inSeconds`, its head held `head` radians lower, its tail raised
 * `tail` radians and lashing `lash` radians either side `lashHz` times a second. Reared up and hissing is a watcher; low,
 * coiled and lashing is one about to strike. A longer crouch (in a lamp's light) rears first as before (LEAP_READ).
 */
export const TELL = { seconds: 1.5, inSeconds: 0.25, coil: 0.55, head: 0.22, tail: 0.75, lash: 0.4, lashHz: 2.4 } as const

/**
 * Actors round twenty (R182 (1); 08 section 10.1: an animal that growls turns to you and growls from where it is, 2 s out of
 * view, 1 s in view, then bites): a hunter crouched on its growl is drawn calling (art/night-reads' `turnCall`, its call
 * open 0.37 s in) until its last `coilSeconds`, which play the end of the tell's coil at its own speed, so the call fills
 * the growl (held 0.38 s even in view) and the coil says the leap is now. [mine] Undo: coilSeconds 0 (the packet's hold
 * straight into the leap); TELL.seconds (the crouch as round ten drew it).
 */
export const GROWL_BODY = { coilSeconds: 0.25 } as const

/**
 * Actors round twenty, step 4 (the coordinator: the man a raptor turns to at the frame's edge "stands where the frame's light
 * reaches him", so a stranger sees who the animal turned to): while his scene runs (to both down and WITNESS.outSeconds) a man
 * carries a light of `power` (NIGHT_PRINT.power's scale: a walk lamp is 11) `height` metres over his feet. [mine] Undo: power 0.
 */
export const SAVE_LIGHT = { power: 5, height: 1.4 } as const

/**
 * Actors round twenty-one, step 2 (art/post-scene, "Actors · when the guard is first seen"): a man whose fall you have not
 * seen (FirstPersonView.falls held at the meet) is drawn fighting, both rigs in the kit's struggle loop for the seconds held;
 * on the first frame his scene plays on (his body stood in your frame) the held seconds stay latched for `latchSeconds` while
 * the kit eases the rest of the effort into his fall, then are cleared. The packet's ".15 s (4½ frames)".
 */
export const STRUGGLE = { latchSeconds: 0.15 } as const

/**
 * Lane/actors round seventeen, step 2 (stranger W, sprawling's claw opening, f256: it "stands at your face and never bites or
 * moves"): the raptor the rules hold at bay in the opening (stood still, OPENING.stillHoldMetres off) does not stand idle; it
 * waits as one about to: its warning, rearing with its eyes on you, for `warnSeconds`, then the tell's coil sinking to the
 * edge of its spring (TELL) over `coilSeconds`, and up into its warning again, round and round until the rules let it come.
 * Round eighteen (art/night-bodies): a velociraptor plays Astra's `feint` (half a lunge, the jaw snapping 1.04 m short of your
 * eye, back into its warning) over `feintSeconds`, her clip's length, in place of the coil. Undo: `warnSeconds` 0 and
 * `coilSeconds` 0 (it stands idle); the feint, `feintSeconds` read as the coil.
 */
export const CLAW_WAIT = { warnSeconds: 1.3, coilSeconds: 1.1, feintSeconds: 0.5 } as const

/** Lane/actors round seventeen, step 3: art/second-fight's watcher blink comes every `blinkSeconds` (watcherGaze); each watcher's clock is offset by its key within it. */
export const WATCHER = { blinkSeconds: 5.3 } as const

/**
 * Lane/actors round four, step 3 (R123: "the animal that struck is busy with him: time to shoot it, or run"): a
 * raptor or dilophosaur eating within `metres` of a fallen member mantles over him, its wings and crest spread
 * `spread` and flushed in its warning's colours, its tail raised `tail` radians, so it reads as feeding and as
 * the target.
 */
export const MANTLE = { metres: 2.2, spread: 1.15, tail: 0.35 } as const

/**
 * Lane/actors round four, step 1 (src/game/fp/actors.ts `notice`): a fodder animal standing (its idle clip)
 * turns its body to you when you come within `metres`, over `turnSeconds`; the first of those near it
 * turns at once and each other within `packMetres` of one already turning follows `followSeconds` after
 * the one before. It turns back to the rules' heading when you are `metres` + `leaveMetres` off.
 */
export const NOTICE = { metres: 10, leaveMetres: 2, packMetres: 8, turnSeconds: 0.35, followSeconds: 0.55 } as const

/**
 * Lane/actors round seven, step 2 (05 rule 4: "Stay in a raptor's sight a moment and it rises, shadows you and hisses;
 * back off and it settles"; src/game/fp/actors.ts `riseAndSettle`): a pack animal going between feeding, watching (idle)
 * and its warning does not jump from pose to pose. Into its warning it rises over `riseSeconds`; out of it, and between
 * feeding and watching, it eases over `settleSeconds`. Standing, feeding or warning, its body comes round to its heading
 * at `turnDegreesPerSecond` and its head leads by up to `headDegrees`, so it is seen to follow you and, settling, to
 * turn back to its food.
 */
export const RISE = { riseSeconds: 0.3, settleSeconds: 0.8, turnDegreesPerSecond: 150, headDegrees: 45, staleSeconds: 0.25 } as const

/**
 * Lane/actors round eight, step 3 (src/game/fp/actors.ts `giveWay`; brief: "whatever else is on screen gives way for
 * that second"): while a member's scene runs, any other animal drawn between the eye and him (nearer than he is plus
 * `beyondMetres`) steps out of the line to him until it stands `degrees` (his and his leaper's half width at 3.5 m,
 * with room) past its own half width off it, coming over `inSeconds` from the hit and going back over the scene's last
 * `outSeconds`.
 */
/*
 * Round sixteen, step 4 (a second dilophosaurus "stands in your face on the right for the whole scene"): any other animal
 * nearer than him also stands back and leaves the middle of your look, and turns to him. Round eighteen: as far and to the
 * side the rules hold it (SCENE_HOLD in src/core/data/breach.ts, gameplay round twenty); this eases it there. [guess]
 */
export const GIVE_WAY = { degrees: 12, beyondMetres: 1, inSeconds: 0.3, outSeconds: 0.45 } as const

/**
 * Lane/actors round four, step 1 (src/game/fp/actors.ts `giveGround`; stranger F: "I walked into one's
 * head"): until the rules give an animal's body room, the drawn animal gives ground: its box, widened by
 * `marginMetres`, is moved straight away from the eye until the eye stands outside it.
 */
export const BODY_ROOM = { marginMetres: 0.45 } as const

/**
 * Lane/actors round five, step 2 (src/game/fp/actors.ts `fallen`; docs/art/looks/brochure.md "The morning after"): a
 * member dead for you is the prone release cut, person.detail variant `releaseVariant` + his roster index, and his
 * fall has settled `settleSeconds` into his death clip (the kit's person.detail death length; a test holds them equal).
 */
export const FALLEN = { releaseVariant: 12, settleSeconds: 1.14 } as const

/**
 * Lane/actors round five, step 4 (stranger H: "the same trio of raptors standing in a row under the waypoint ... the
 * same in both parks"): at night a raptor or dilophosaur standing or warning holds one of `kinds` stances of its own,
 * chosen where it is first drawn (its place and its id, so a pack's members differ and the same pack differs by park
 * and place): as the kit draws it; `low`, hunched forward over its feet by that many radians with its head kept level
 * on you; or `tall`, reared back by that many radians, head level. The lit eyes stay where the head is.
 * Round ten, step 3 (round nine's frames: "two heads overlap in every frame here", three raptors risen at 12 m, 0.42 to
 * 0.50 m apart across your line): in its warning a raptor is reared near upright, so leaning the tall one further back
 * raised its eyes 5 cm over the plain one's (1.95 and 2.00 m), one print pixel at 12 m. Warning, each stance leans by
 * its own `warn` radians (plain, low, tall), so the three pairs stand at about 1.3 to 1.45, 1.7 to 1.85 and 2.0 m, three
 * pixels and more apart at 12 m; and in a stance of its own, standing or warning, each head turns `headDegrees` off
 * you, so neighbours do not look one way.
 */
export const STANCE = { kinds: 3, low: 0.4, tall: 0.42, placeMetres: 6, warn: [0.35, 0.85, -0.42] as readonly number[], headDegrees: [0, 14, -14] as readonly number[] } as const

/**
 * Lane/actors round five, step 1 (src/game/fp/actors.ts `hitRead`; stranger H: "Targets vanished from the next
 * frame"; "I could not tell what the rifle was for"): a round that lands is seen to land. The animal the shot
 * hit flashes flat `colour` until `flashSeconds` after the rifle's fire pose (AMMO.fireSeconds,
 * which stands over the line of the shot) and on at least the first frame drawn once that pose is over, at any frame
 * rate; it staggers in the kit's own stunned clip for `flinchShare` of it, rocked back along
 * the shot by up to `knockMetres`. The rules lay a killed one down at once; drawn, it falls over `fallSeconds`
 * from the frame it was last seen standing (if that was within `aliveWithinSeconds`) and comes to rest `throwMetres`
 * further along the shot, so it goes down where the shot sends it rather than vanishing under the hands.
 * Round six, step 2 (stranger J: "nothing shows a hit or a miss until something dies", at four to five frames a
 * second, the flare's red light in hand): the flash is white-hot, not red, which the flare lit every animal in already,
 * and lasts at least half a second from the shot (`fireSeconds` + `flashSeconds`), so at 4 frames a second it is in the
 * first two frames after the shot; the stagger (the stunned clip's 1.54 s times `flinchShare`) outlasts it. Until round
 * thirteen the animal was found by the blood, within 3 m of where it stood in the frame drawn or the one before.
 */
/**
 * Lane/actors round sixteen (the second fight behind `&fight=wound`, docs/design/round-6/pack.md; the owner: "The problem with
 * smart enemies is that if the player doesn't see it it doesn't matter."): how a pack hunter the second fight has turned is
 * drawn (FirstPersonView.turned, src/game/fp/actors.ts), in Astra's art/second-fight clips (docs/art/looks/brochure.md, "The
 * second fight"). `hurt` (pack's cold read: "nothing says it was hurt rather than missed"): a round that wounds one flashes it
 * `flashSeconds` only, over the start of her `struck`, played where the round met it; it turns out toward its run from
 * `turnOutSeconds` (her frame 10) [guess]; the rules stand it there for WOUND.staggerSeconds (round eighteen: the catch-up gone).
 * Round eighteen (art/night-bodies; round sixteen's own frames: at 15 m the stagger is "a dark smear inside the sight's ticks"
 * and a stranger may still say missed): met `knockFromMetres` or farther off, it plays her `knockdown` in place of struck,
 * flashed no longer, so the fall and the kick are seen (round seventeen's longer far flash is gone with it) [guess].
 * Round sixteen to eighteen: each of a running pair turned its skull back to you, to 120 degrees, both of the pair (round
 * seventeen's twelve staged wounds: which was hurt read in 0 of 12), so the eyes counted two from the round on; round
 * nineteen turns the whole fore body instead (`travel`).
 * `pace`: a follower walks in Astra's `pace` (her head turned square to its side) only while you stand across its way,
 * `acrossDegrees` or more off its heading either side and as far from its tail; walking at you or from you it walks with
 * its head on you (`travel`), so its eyes are on you (round seventeen's frames: followers walking back at you looked
 * square aside, no eyes, for more than six seconds) [guess].
 * `mate` (round eighteen, art/night-bodies' watch with watchYaw; "which of a pair is hurt" read in 0 of 12 staged wounds): the
 * whole one of a following pair standing in its watch looks over its shoulder at its hurt mate (within `withinMetres`) for
 * `forSeconds` of every `everySeconds`, eased over `easeSeconds` [guess].
 * Round nineteen, step 2 (round eighteen's frames: the wounded one drawn pale through its stagger, unexplained): it was the
 * night body left off (`struck`, `knockdown` and the hurt gaits are not among NIGHT_BODY.clips), so the fog greyed its own
 * colours pale beside its darkened mate. Removed: art/night-turns asks every turned pair hunter drawn in its night body, and
 * carries the hurt one's read itself (its dipped breast, hanging tail and one dim eye, `watch`, `limp` and `limpRun`).
 * `rise`: coming in, the riser's drawn step (her riseAdvance) goes back to where the rules stand it over `inSeconds` [guess].
 * `leave` (round nineteen, R167 (1): "The player sees it go: the pair stands in the frame, turns, and its eyes go out";
 * art/night-turns' `giveUp` and `lookBack`, src/game/fp/actors.ts `doorClips`): one that has given you up turns from you in
 * Astra's give-up from where it stood, then goes home, and after `lookBackMetres` of the walk (velociraptor, dilophosaurus, at
 * scale 1: her proof's two whole steps) looks back at you once [guess].
 * `travel` (art/night-turns' `travelYaw`, replacing round eighteen's skull-only turn): a turned pair hunter on the move with its
 * head on you comes round to its bearing at up to `degreesPerSecond` [guess].
 */
export const TURNED_READ = {
  leave: { lookBackMetres: [3, 5.6] as readonly number[] },
  travel: { degreesPerSecond: 360 },
  mate: { withinMetres: 20, everySeconds: 3.5, forSeconds: 1.4, easeSeconds: 0.3 },
  hurt: { flashSeconds: 0.12, turnOutSeconds: 10 / 30, knockFromMetres: 10 },
  pace: { acrossDegrees: 50 },
  rise: { inSeconds: 0.5 },
} as const

export const HIT_READ = {
  colour: 0xfff4e0,
  flashSeconds: 0.25,
  flinchShare: 0.5,
  knockMetres: 0.4,
  fallSeconds: 0.62,
  /** So much of the death clip's beginning is left out: it stands upright through it, and one shot as it ran low rose and stood for half a second before it fell (playtest far-5, 1873, 2131). */
  fallsFrom: 0.42,
  throwMetres: 1.2,
  /** 523: and no nearer than `bodyHalf` to a wall behind it, felt for at `bodyHigh` over its feet: what lies is about so far from its middle to its back. */
  bodyHalf: 0.6,
  bodyHigh: 0.5,
  aliveWithinSeconds: 0.6,
  /**
   * Lane/actors round thirteen (stranger S, compact 633, frame 120: a triceratops shot "showed nothing", "so I could not tell
   * whether to fight it or run"): the view names the animal a round hit (FirstPersonView.struck; the blood was matched within
   * 3 m of an animal's middle, and a large one's hide is 4 m from it, and the big one has no blood). Every animal hit and
   * still standing turns its head to you for `lookSeconds`, coming round over `lookInSeconds` and back over
   * `lookOutSeconds`, its neck and head as WATCH turns them, at most WATCH.maxDegrees. [guess] Round fourteen: a rig with
   * Astra's `flinch` (art/answers: the four large ones) plays it through instead of the stunned sag, with no knock (its breast
   * recoils over planted feet), and turns its head only once the flinch is over.
   */
  lookSeconds: 2.5,
  lookInSeconds: 0.15,
  lookOutSeconds: 0.6,
  /**
   * Lane/actors round fifteen (round fourteen's frames: the flash, fireSeconds and flashSeconds, about 0.65 s at 20 frames a
   * second, covered the whole 0.4 s flinch, so it was seen only as a flat white shape): a rig with Astra's `flinch` flashes
   * for this long from the round (and on the first frame drawn after it, at any frame rate), then recoils in her clip, then
   * turns its head to you: the round lands, the animal recoils, it looks at you, in that order. [guess]
   */
  recoilFlashSeconds: 0.12,
} as const

/**
 * The way in at night (art/arrival; src/game/scene/arrival.ts): the verge's south row is drawn
 * within `borderMetres` of the hall's middle, and `roadRuns` runs of road (240 m each) lead off south.
 */
export const ARRIVAL_NIGHT = { borderMetres: 72, roadRuns: 1 } as const

/**
 * Round eleven, R126 (c): "whatever blocks a walk is drawn and lit by the torch at arm's length" (strangers E and
 * F: hands up against a fence nothing named, exposed-042, breach-f 190; slid inside a dome wall, breach-f 175).
 * The check (tools/look/blocks.ts): stand the walker against every collider that blocks a walk, every
 * `stepMetres` of its outline, wherever the rules let it stand there (clear of every collider by PLAYER.radius);
 * at each of `heights` metres a ray toward the collider must meet a drawn front face within `reachMetres` of
 * the collider's face. A ray that meets nothing, or meets it beyond, is a block nothing draws; a ray that
 * starts inside drawn geometry meets only back faces, so a collider inside a drawn wall fails too. Water is
 * left out: it stops a walk on the cells its tiles are drawn on, and is seen, not met. Round twelve: and at 1.3 m,
 * a guest rail's top bar (fence.light at night, 1.25 to 1.5 m), which the three lower heights pass between its posts.
 */
export const BLOCKS = { stepMetres: 1, heights: [0.3, 0.9, 1.3, 1.5], reachMetres: 0.4 } as const

/**
 * Round fourteen (stranger J at compact's relay 2: "it went left, right, left as I worked round the barriers"): within
 * `nearMetres` of the place the lead stands over the place itself, whatever stands between, and does not follow the
 * way's bends, which swung it from side to side among the barriers. Ten, not twenty: at twenty the V over the
 * strongpoint's doorway stood across its wall from sprawling's follower (tools/look/follow.ts), which walked into it.
 * Round seventeen: the way itself is the rules' (gameplay's leadOf); the view's own (src/core/view/way.ts) is gone.
 * Round eighteen (stranger M, exposed 5:05-5:50: "'Left' for 45 s. The target was a SECURITY station 3 m to my left";
 * "when the arrow's target is within about 15 m, stop swinging the arrow and mark the target itself"): fifteen.
 */
export const WAY = { nearMetres: 15 } as const

/**
 * Look, round fourteen (stranger J: "I fired ten rounds at three raptors walking at me and hit none ... the muzzle flash
 * showed well to the right of the small centre dot, and nothing marked a hit or a miss"). A shot is drawn going where
 * the dot is (firstPersonView.ts shotLine): the tracer runs from the muzzle to the point of the line of sight at the
 * round's distance (the rules' ray, which reads the yaw alone), or to where that line meets the ground at
 * `groundMetres` up when you look down; a round that ends on a wall or the ground, hitting nothing, strikes a spark
 * there at `sparkScale` (fx.spark is a metre high, lit by its own light). A hit's mark is the animal's, drawn by the
 * actors lane (HIT_READ). The muzzle flash is drawn at `flashScale` of the asset: at full size its star stood as wide as a
 * raptor at 15 m beside the dot and hid the tracer's first metres (tools/actors/shot-frames.ts --shots at 4 fps).
 * Round seventeen: a hit ends on the animal, at the sight's height kept between `bodyShare` of its drawn height, where
 * its mark (fx.blood) is drawn too.
 */
export const SHOT_READ = { groundMetres: 0.05, sparkScale: 0.6, flashScale: 0.55, bodyShare: [0.35, 0.85] } as const

/**
 * Look round twenty (the coordinator, 04:55Z: "leave a test or a tool row that fails when the door's frame costs half
 * again as much"): the compact park's door three seconds into the night, as tools/look/door-gpu.ts --budget opens it,
 * measured at main ead705ab: the renderer's draw calls and triangles. The tool fails when either is `over` times these.
 */
export const DOOR_FRAME = { calls: 104, triangles: 37841, over: 1.5 } as const
