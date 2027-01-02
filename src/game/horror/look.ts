/**
 * The night's look (R242 to R244, notes/design/round-12/night-look.md): the seam between the first
 * person screen and the look (index.ts).
 *
 * It changes only what is drawn. The day's rigs stay the puppeteers: every clip, turn, blend and staged scene
 * poses them as it does without the switch (src/game/fp/actors.ts), and the look takes each animal last, once it is
 * whole, to draw it its own way. The rules, the sounds' timing and the player's hands are not its own.
 */
import type { Camera, Object3D, Vector2, WebGLRenderer } from 'three'
import type { Gaze, Light, LightControls } from '../../assets/looks/brochure/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { ParkPaper } from '../../contract/paper.ts'
import type { EntityView, FirstPersonView, SceneryView } from '../../contract/view.ts'

export interface HorrorStage {
  readonly camera: Camera
  /** The screen's own group: what the look adds to the world goes under it, and leaves with it. */
  readonly root: Object3D
  /** The print's size in pixels (NIGHT_PRINT.rows high). */
  readonly viewport: Vector2
  /** The scenery as the night draws it (exhibits, wrecks, walk life). */
  readonly still: readonly EntityView[]
  /** The ground's height and the roofs over it (earth.ts), and the signposts on it. */
  readonly scenery: Pick<SceneryView, 'land' | 'roofs' | 'signposts' | 'penSigns' | 'namesBelow' | 'smoke' | 'gateNames' | 'skyline' | 'town' | 'calm'>
  /** The park's pens as the printed map has them, with the names the player gave (R257). */
  readonly pens?: ParkPaper['pens']
  /** What the map's pictures of them are drawn with (R381); absent: the kinds' own plates hang below. */
  readonly renderer?: WebGLRenderer
}

export interface HorrorFrame {
  readonly view: FirstPersonView
  /** The screen's own clock, which only runs forward. */
  readonly seconds: number
  /** The opening's room and tunnel, or a keeper room: a lit inside. */
  readonly interior: boolean
  /** Under the ground, in a keepers' tunnel or room, which has its own lamps and its own dark (ROOM_ART.light). */
  readonly below: boolean
  /** How high the ground under your feet lies, metres. */
  readonly feet: number
  /** The muzzle's flash this frame, 0 to 1. */
  readonly flash: number
}

export interface HorrorLook {
  /** The frame's moving things as they are to be drawn: the look may leave one out (today's red spray) or add its own. */
  entities?(all: readonly EntityView[]): readonly EntityView[]
  /** Before any entity of the frame is placed. */
  begin(view: FirstPersonView, seconds: number): void
  /** An animal posed and placed by everything that poses it today, the opening's too; drawn last by this. */
  animal(e: EntityView, instance: AssetInstance): void
  /** Someone of the park, and the mark under him once he is down, placed and posed; drawn in the same rain as the animals. */
  person(e: EntityView, instance: AssetInstance): void
  /** A round has met it: true when the look shows that itself, so today's pale flash is not drawn. */
  struck(e: EntityView, instance: AssetInstance): boolean
  /** The frame's eyes, from today's pairs. */
  gazes(pairs: readonly Gaze[]): readonly Gaze[]
  /** The lamps that light the frame, nearest first or not: changed in place or replaced. */
  lamps(lights: readonly Light[], frame: HorrorFrame): readonly Light[]
  /** The light's numbers for the frame, over today's (`base`). */
  light(base: LightControls, frame: HorrorFrame): LightControls
  /** Everything is placed and lit; the last word before the frame is drawn. */
  frame(frame: HorrorFrame): void
  /** The last pass's own word on the picture (GLSL): `vec3 grade(vec3 lit, vec2 uv, vec2 spot, float metres)`, before it is stepped to the print's levels. */
  readonly grade?: { readonly glsl: string; /** What the pass works out once a frame, for all of the picture: GLSL with `void corner()`, called at each of its corners. */ readonly corner?: string; readonly uniforms: Readonly<Record<string, { value: unknown }>> }
  dispose(): void
}

export type MakeHorror = (stage: HorrorStage) => HorrorLook
