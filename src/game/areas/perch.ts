/** A place of his to look from, once his night has been: a car of a ride of his (rideSeat.ts, R405), or under the lid of a pen's hatch (underLid.ts, R429). Who sees to the rest of it is frontSeat.ts. */
import type { Quaternion, Vector3 } from 'three'
import type { SoundCue } from '../../contract/view.ts'

export interface Perch {
  /** Where the view goes while he waits, in the area's metres, half its height there, and the clock's pace till he is in, in times the first speed. */
  readonly at: { readonly x: number; readonly z: number }
  readonly half: number
  readonly waits: number
  /** Which way he looks as he comes to it, and how far his head turns up and down, radians. */
  readonly ahead: { readonly yaw: number; readonly pitch: number }
  readonly up: number
  readonly down: number
  /** Whether he can be in it now, stays in it, or its round has ended; null: it is gone from under him. Called once a frame, `seconds` on. */
  now(seconds: number): 'waits' | 'open' | 'over' | null
  /** He is in it. */
  sits(): void
  /** How far the island has slowed to a person's pace, 0 to 1. */
  slow(): number
  /** On his own feet (onFoot.ts): the people round him go at the pace of people, and the animals at theirs. */
  readonly afoot?: true
  /** Where his eyes are, in the area's metres, and the way the place itself looks (its +Z ahead); gives back what shakes his look, radians. `pitch`: how far up he looks. */
  eyes(yaw: number, pitch: number, seconds: number, eye: Vector3, turn: Quaternion): number
  /** What is heard of it from in it. */
  hears(sound: (name: SoundCue['sound'], volume: number, more?: Partial<SoundCue>) => void): void
  /** Up again, and whenever he is no longer to be in it. */
  out(): void
}
/** What carries one who is on his feet (R444), from where he got on until he gets off: a ride of his at any of its stations, an animal of the riding loop, a jeep. */
export interface Carries extends Perch {
  /** Where he would stand if he got off now, in the area's metres; null while it goes. */
  off(): Spot | null
  /** He can get off it anywhere: he is told so as he gets on, and where its way ends. */
  readonly anywhere?: true
}
export interface Spot { readonly x: number; readonly z: number; readonly feet: number }
export const eased =(x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
