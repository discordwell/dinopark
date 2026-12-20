/**
 * Unit `fp-view`. Look round twenty-nine (R182 (3), 08 section 10.1): a setting, off by default, that draws each animal's
 * sound as a small mark at the frame's edge on the side it came from, nearer larger; his side's answer to the
 * accessibility guidelines, and not a danger glow: paper-pale, never red, and never on unless the player turns it on (a
 * box on the sign Esc brings up, kept in this browser). Read from the frame's own sounds (FirstPersonView.sounds, each
 * placed where its animal is), the same places the play tool's `op=heard` gives a side and a nearness for.
 * Numbers in SOUND_MARKS (src/core/data/look.ts).
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { SOUND_MARKS } from '../../core/data/look.ts'

const KEY = 'dinopark.soundMarks'
/** The setting for this page: off until the box is ticked, or this browser ticked it before. */
let on = false

function stored(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Whether sounds are drawn. */
export const soundMarksOn = (): boolean => on

/** The box on the sign (beside the look speed), set to what this browser chose (when `keep`), off otherwise. */
export function soundMarksControl(keep: boolean): HTMLElement {
  const label = document.createElement('label')
  label.className = 'sounds'
  const box = document.createElement('input')
  box.type = 'checkbox'
  on = keep && stored()
  box.checked = on
  box.addEventListener('change', () => {
    on = box.checked
    if (!keep) return
    try {
      window.localStorage.setItem(KEY, on ? '1' : '0')
    } catch {
      // Unstored, it still holds for this page.
    }
  })
  label.append(box, 'Show sounds')
  return label
}

/** Whether a sound is an animal's own (its call, step, hiss, the pack's chatter), the ones the setting draws. */
const animal = (sound: string): boolean => sound.startsWith('animal.') || sound.startsWith('pack.')

/** One mark: where it stands on the frame (0 to 1 from the top left), which way it points out (degrees, 0 up), how large (print pixels). */
export interface SoundMark {
  readonly x: number
  readonly y: number
  readonly turn: number
  readonly size: number
  readonly key: string
}

/**
 * The marks of the animals' sounds heard in the last SOUND_MARKS.holdSeconds, one a sound, at the frame's edge on its
 * side: ahead at the top, behind at the bottom, beside at the side, `aspect` the frame's width over its height.
 */
export function createSoundMarks(): (view: FirstPersonView, frameSeconds: number, aspect: number) => SoundMark[] {
  let heard: { key: string; at: { x: number; z: number }; age: number }[] = []
  let n = 0
  return (view, frameSeconds, aspect) => {
    heard = heard.map((h) => ({ ...h, age: h.age + frameSeconds })).filter((h) => h.age <= SOUND_MARKS.holdSeconds)
    for (const cue of view.sounds) if (cue.at !== null && animal(cue.sound)) heard.push({ key: `${cue.sound}:${n++}`, at: { x: cue.at.x, z: cue.at.z }, age: 0 })
    const { at, yaw } = view.camera
    return heard.map((h) => {
      const [dx, dz] = [h.at.x - at.x, h.at.z - at.z]
      // The bearing from the way you face, clockwise (yaw 0 faces -z, +x to the right).
      const bearing = Math.atan2(dx, -dz) + yaw
      const [ux, uy] = [Math.sin(bearing), -Math.cos(bearing)]
      // From the frame's middle along (ux, uy) to its border, the frame `aspect` wide to 1 high.
      const k = Math.min(Math.abs(ux) > 1e-9 ? aspect / 2 / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-9 ? 0.5 / Math.abs(uy) : Infinity)
      const metres = Math.hypot(dx, dz)
      const near = Math.max(0, Math.min(1, 1 - metres / SOUND_MARKS.farMetres))
      return { key: h.key, x: 0.5 + (ux * k) / aspect, y: 0.5 + uy * k, turn: (bearing * 180) / Math.PI, size: SOUND_MARKS.least + (SOUND_MARKS.most - SOUND_MARKS.least) * near }
    })
  }
}

/** A mark's picture: three short arcs opening outward, pale on a dark rim, `size` print pixels; pointing up before turning. */
export function soundMarkSvg(size: number): string {
  const s = Math.max(3, Math.round(size))
  const arcs = [0.35, 0.65, 0.95].map((r) => {
    const rr = (r * s) / 2
    const c = s / 2
    return `M${(c - rr * 0.7).toFixed(1)} ${(s - rr * 0.7).toFixed(1)} A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 1 ${(c + rr * 0.7).toFixed(1)} ${(s - rr * 0.7).toFixed(1)}`
  }).join(' ')
  return `<svg viewBox="0 0 ${s} ${s}"><path d="${arcs}" fill="none" stroke="${SOUND_MARKS.rim}" stroke-width="2.4" stroke-linecap="round"/><path d="${arcs}" fill="none" stroke="${SOUND_MARKS.ink}" stroke-width="1.1" stroke-linecap="round"/></svg>`
}
