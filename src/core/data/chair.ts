/**
 * The chair's move (docs/design/09-zones-and-screens.md section 7.4), in tenths of a second as 09 sets them: the
 * builder fuzzes and holds, shrinks into a monitor's bezel, the view slides right across a dark room out of focus
 * with two glows and nothing else, and pushes into the second glow; back, mirrored. Owner's words (2026-12-19): "your
 * view fuzzing and zomming out", and it "acts as slight foreshadowning that you are, in fact, a person."
 */
export const CHAIR = {
  /** The ends of the four beats, in seconds: fuzz, shrink, slide, push. [09 7.4] */
  fuzzEnd: 0.3,
  shrinkEnd: 0.8,
  slideEnd: 1.4,
  pushEnd: 2,
  /** Seconds into the slide over which the builder's picture goes, leaving its glow. [desk] */
  pictureFade: 0.2,
  /** The blur at its most, in CSS pixels, held from the fuzz to the push. [desk] */
  fuzzPx: 7,
  /** The picture's size inside its bezel, a share of the window. [desk] */
  monitorScale: 0.42,
  /** How far apart the two monitors stand in the room, a share of the window's width. [desk] */
  apart: 1.15,
  /** The bezel's darkness at its most, and the room's. [desk] */
  room: 1,
  /** The cooler grade on the response screen's picture (09 7.1, "cooler"): saturation, hue turn in degrees, brightness. [desk] */
  cool: { saturate: 0.72, hueDeg: -14, brightness: 0.94 },
  /** The glows' colours: the builder's warm sky, the response screen's cooler blue. [desk] */
  glow: { builder: '#a9c8e8', response: '#7fb4cf' },
} as const
