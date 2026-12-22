/**
 * The ways through the land world's zone, from the guard post to a keepers' hatch and from the room to the town's gate, as a
 * scripted hand walks them (src/core/land/ways.test.ts) and as tools/night-cover.ts measures them: world points walked
 * straight, one after another.
 */
import type { Vec2 } from '../geom/vec2.ts'

const way = (...points: readonly (readonly [number, number])[]): Vec2[] => points.map(([x, z]) => ({ x, z }))

/** Down off the terrace beside the footbridge, along the river's bed and the stream's, through the culvert, into the gallimimus's pen. */
export const BY_THE_STREAM = way([201, 112], [193, 117], [186, 124], [178, 133], [164, 132], [151, 135], [141, 144], [134, 157], [138, 172], [131, 188], [138, 204], [133, 220], [128.5, 234], [131, 244], [131.1, 250], [131.4, 263], [131.5, 268], [128, 280], [131, 290], [128, 302], [129, 316], [130.4, 323], [131, 327])

/** The guests' walk all the way: the footbridge, the lit bank, the lookout and the bridge over the keepers' road, the steps down, the yard, the pen's keepers' gate. */
export const BY_THE_WALK = way([202, 110], [200, 119], [195.6, 145], [190, 154], [181, 166], [178, 181], [181, 196], [179, 208], [175, 222], [177, 238], [181, 252], [181, 272], [180, 296], [180, 318], [179.4, 334], [180, 343], [180, 353], [181, 363], [179, 367.6], [175, 367.5], [169, 367], [150, 361], [134, 342], [132, 337.4])

/** The gardeners' track between the banks, over the culvert, and round by the west: the steps at the yard's quiet corner. */
export const BY_THE_TRACK = way([202, 110], [200, 119], [195.6, 145], [188, 150], [180, 151], [167, 155], [159, 167], [163, 182], [157, 197], [163, 211], [156, 225], [160, 239], [154, 252], [131, 256], [114, 254], [101, 249], [90, 255], [86, 270], [85, 292], [87, 314], [85, 334], [89, 347], [97, 352], [101.5, 352.9], [106, 353.7], [109, 352], [118, 341], [130, 339], [132, 337.4])

/** Straight on into the dilophosaurus's open pen: over its ha-ha from the guests' lookout, and behind its hill to its hatch. */
export const OVER_THE_WALL = way([180, 318], [181, 300], [196, 301], [214, 299], [214, 306], [214, 314], [206, 326], [201, 336], [199.6, 344])

/** From the gallimimus's hatch out by its keepers' gate, across the yard and up the ramp to the town's gate. */
export const OUT_BY_THE_RAMP = way([132, 338], [122, 352], [121, 373], [116, 384], [111, 394], [108.5, 403], [108, 415])
