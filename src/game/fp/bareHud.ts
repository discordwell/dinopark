/**
 * lane/no-screen, 2026-12-22 (R237): what stays over the picture in the night with no screen, in the place of hud.ts. The owner:
 * "You don't ever get a GUI when you're in 1st person mode as the park founder." Three things, none of them a reading:
 *
 * - his blood at the edges while you are hurt (R181 (1), hurt.ts), as every night has it;
 * - your eyes going dark after a death, where the red beat and its line stood (R80, R119);
 * - his line at the guard post that teaches the map (LESSON), from control's return until the map is first raised: the last words the
 *   night prints. Its two margin drawings, which named the ring and the fan, are gone with the rest.
 *
 * And, only when the player asks for them in the pause box (writtenLines.ts, off by default), the words of what is spoken.
 */
import type { FirstPersonView, GuardScene, SoundCue } from '../../contract/view.ts'
import { LINES, secondsOf } from '../../core/data/speech.ts'
import { LESSON } from '../../core/data/mapNight.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { createBlood } from '../../assets/looks/brochure/index.ts'
import { guardDown } from '../../core/guardScene.ts'
import { createRim } from './hurt.ts'
import type { Hud } from './hud.ts'
import { writtenLinesOn } from './writtenLines.ts'

const CSS = `
.bare-hud{position:absolute;inset:0;pointer-events:none;font:400 17px/1.4 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.02em;color:#dce4e2;text-shadow:0 0 3px #000,0 1px 0 #000}
.bare-hud .hurt,.bare-hud .dark{position:absolute;inset:0}
.bare-hud .dark{background:#000}
.bare-hud canvas{display:block;width:100%;height:100%;image-rendering:pixelated}
.bare-hud p{position:absolute;left:50%;transform:translateX(-50%);width:min(720px,calc(100% - 32px));margin:0;text-align:center}
.bare-hud .lesson{top:11vh}
.bare-hud .lesson b{display:block;margin-top:8px;font-weight:700}
.bare-hud .written{bottom:9vh}
.bare-hud [hidden]{display:none!important}
`

/** The hurt frame's blood in this night: dark, and pushed out toward the edges (CSS on its canvas). */
const HURT_IN_THE_DARK = { filter: 'saturate(.7) brightness(.4) contrast(1.1)', transform: 'scale(1.1)' } as const

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Who says a line, as the written lines name him. */
const nameOf = (line: string): string => {
  const by = LINES[line]?.by
  return by === 'you' || by === undefined ? '' : by === 'rescue' ? 'Radio' : (ROSTER[by] ?? '')
}

/** The lines being spoken, by the frame's own clock: each from its cue's `after` for as long as it lasts. */
export function createWritten(): (sounds: readonly SoundCue[], frameSeconds: number) => string | null {
  let queue: { line: string; from: number; to: number }[] = []
  let now = 0
  return (sounds, frameSeconds) => {
    now += frameSeconds
    for (const c of sounds) if (c.sound === 'voice.say' && c.line !== undefined) queue.push({ line: c.line, from: now + (c.after ?? 0), to: now + (c.after ?? 0) + secondsOf(c.line) + 0.4 })
    queue = queue.filter((q) => q.to > now)
    return queue.filter((q) => q.from <= now).at(-1)?.line ?? null
  }
}

export function createBareHud(overlay: HTMLElement): Hud {
  const root = document.createElement('div')
  root.className = 'bare-hud'
  root.innerHTML = `<style>${CSS}</style><div class="hurt" hidden></div><div class="dark" hidden></div><p class="lesson" hidden>${esc(LESSON.line)}<b>${esc(LESSON.key)}</b></p><p class="written" hidden></p>`
  overlay.append(root)
  const q = (sel: string) => root.querySelector<HTMLElement>(sel)!
  const el = { hurt: q('.hurt'), dark: q('.dark'), lesson: q('.lesson'), written: q('.written') }
  const show = (node: HTMLElement, on: boolean) => {
    if (node.hidden === on) node.hidden = !on
  }
  const rimOf = createRim()
  const written = createWritten()
  const scenes = new Map<string, GuardScene>()
  let blood: { columns: number; drawing: ReturnType<typeof createBlood>; pixels: ImageData; ctx: CanvasRenderingContext2D } | null = null
  const bloodOf = (columns: number) => {
    if (blood?.columns === columns) return blood
    const canvas = document.createElement('canvas')
    canvas.width = columns
    canvas.height = NIGHT_PRINT.rows
    // R243: his blood at the edges, near black, and less of it in the frame.
    Object.assign(canvas.style, HURT_IN_THE_DARK)
    el.hurt.replaceChildren(canvas)
    const drawing = createBlood(columns, NIGHT_PRINT.rows)
    blood = { columns, drawing, pixels: new ImageData(drawing.rgba, columns, NIGHT_PRINT.rows), ctx: canvas.getContext('2d')! }
    return blood
  }
  const still = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return {
    draw(view: FirstPersonView, frameSeconds, dark = 0) {
      show(el.dark, dark > 0)
      if (dark > 0) el.dark.style.opacity = Math.min(1, dark * 1.6).toFixed(2)
      if (view.guardSave) scenes.set(view.guardSave.member, view.guardSave.scene)
      const kept = view.intercept === undefined ? undefined : scenes.get(view.intercept.member)
      const rim = rimOf(view, frameSeconds, kept !== undefined && view.intercept !== undefined && view.intercept.seconds < guardDown(kept))
      show(el.hurt, rim !== null)
      if (rim) {
        const b = bloodOf(Math.max(1, Math.round((NIGHT_PRINT.rows * root.clientWidth) / Math.max(1, root.clientHeight))))
        if (b.drawing.step({ seconds: rim.seconds, reducedMotion: still(), ...(rim.mend === undefined ? {} : { mend: rim.mend }) })) b.ctx.putImageData(b.pixels, 0, 0)
        const opacity = rim.opacity.toFixed(2)
        if (el.hurt.style.opacity !== opacity) el.hurt.style.opacity = opacity
      }
      show(el.lesson, view.hud.map?.way?.pressM === true && dark === 0)
      const line = written(view.sounds, frameSeconds)
      const words = line !== null && writtenLinesOn() ? LINES[line] : undefined
      show(el.written, words !== undefined)
      if (line !== null && words !== undefined) {
        const who = nameOf(line)
        const text = who === '' || words.text.startsWith(who) ? words.text : `${who}: ${words.text}`
        if (el.written.textContent !== text) el.written.textContent = text
      }
    },
    dispose() {
      root.remove()
    },
  }
}
