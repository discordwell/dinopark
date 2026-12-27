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
import { KEY } from '../../core/view/keyNames.ts'
import type { FirstPersonView, GuardScene, SoundCue } from '../../contract/view.ts'
import { LINES, secondsOf } from '../../core/data/speech.ts'
import { LESSON } from '../../core/data/mapNight.ts'
import { LOW_ASKS, bindSays, doorSays, lampSays, lowSays } from '../../core/data/ownHands.ts'
import { pushSays } from '../../core/data/trolley.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { guardDown } from '../../core/guardScene.ts'
import { createRim } from './hurt.ts'
import { createHurtVeins } from './hurtVeins.ts'
import type { Hud } from './hud.ts'
import { hasNowLamp, settings } from '../front/settings.ts'

const CSS = `
.bare-hud{position:absolute;inset:0;pointer-events:none;font:400 17px/1.4 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.02em;color:#dce4e2;text-shadow:0 0 3px #000,0 1px 0 #000}
.bare-hud .hurt,.bare-hud .dark{position:absolute;inset:0}
.bare-hud .dark{background:#000}
.bare-hud canvas{display:block;width:100%;height:100%;image-rendering:pixelated}
.bare-hud p{position:absolute;left:50%;transform:translateX(-50%);width:min(720px,calc(100% - 32px));margin:0;text-align:center}
.bare-hud .lesson{top:11cqh}
.bare-hud .lesson b{display:block;margin-top:8px;font-weight:700}
.bare-hud .written{bottom:9cqh}
.bare-hud [hidden]{display:none!important}
`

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

/** R426: whether the key for getting down is named now: from his own first "Get down" on, till he is down or it has stood there long enough; once, and not if he has been down before. */
export function createLowAsks(): (sounds: readonly SoundCue[], frameSeconds: number) => boolean {
  let knows = false
  let wait = 0
  let left = 0
  return (sounds, frameSeconds) => {
    if (knows) return false
    if (wait > 0) wait = Math.max(0, wait - frameSeconds)
    else if (left > 0 && (left -= frameSeconds) <= 0) knows = true
    for (const c of sounds) {
      if (c.sound === 'step.down') knows = true
      else if (c.sound === 'voice.say' && c.line === 'you.low' && left <= 0) { wait = c.after ?? 0; left = LOW_ASKS }
    }
    return !knows && left > 0 && wait === 0
  }
}

export function createBareHud(overlay: HTMLElement): Hud {
  const root = document.createElement('div')
  root.className = 'bare-hud'
  root.innerHTML = `<style>${CSS}</style><div class="hurt" hidden></div><div class="dark" hidden></div><p class="lesson" hidden>${esc(LESSON.line)}<b>${esc(LESSON.key.replace(/\bM\b/, KEY.map))}</b></p><p class="lesson lamp" hidden></p><p class="lesson push" hidden></p><p class="lesson bind" hidden></p><p class="lesson shut" hidden></p><p class="lesson low" hidden></p><p class="written" hidden></p>`
  overlay.append(root)
  const q = (sel: string) => root.querySelector<HTMLElement>(sel)!
  const el = { hurt: q('.hurt'), dark: q('.dark'), lesson: q('.lesson'), lamp: q('.lamp'), push: q('.push'), bind: q('.bind'), shut: q('.shut'), low: q('.low'), written: q('.written') }
  const show = (node: HTMLElement, on: boolean) => {
    if (node.hidden === on) node.hidden = !on
  }
  const rimOf = createRim()
  const written = createWritten(), asksLow = createLowAsks()
  const scenes = new Map<string, GuardScene>()
  let blood: { columns: number; drawing: ReturnType<typeof createHurtVeins>; pixels: ImageData; ctx: CanvasRenderingContext2D } | null = null
  const bloodOf = (columns: number) => {
    if (blood?.columns === columns) return blood
    const canvas = document.createElement('canvas')
    canvas.width = columns
    canvas.height = NIGHT_PRINT.rows
    el.hurt.replaceChildren(canvas)
    const drawing = createHurtVeins(columns, NIGHT_PRINT.rows)
    blood = { columns, drawing, pixels: new ImageData(drawing.rgba, columns, NIGHT_PRINT.rows), ctx: canvas.getContext('2d')! }
    return blood
  }
  const still = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return {
    draw(view: FirstPersonView, frameSeconds, waking = 0) {
      // R335: out, the picture goes to black before the card.
      const dark = Math.max(waking, (view.way?.leaving?.fade ?? 0) / 1.6)
      show(el.dark, dark > 0)
      if (dark > 0) el.dark.style.opacity = Math.min(1, dark * 1.6).toFixed(2)
      if (view.guardSave) scenes.set(view.guardSave.member, view.guardSave.scene)
      const kept = view.intercept === undefined ? undefined : scenes.get(view.intercept.member)
      const rim = rimOf(view, frameSeconds, kept !== undefined && view.intercept !== undefined && view.intercept.seconds < guardDown(kept))
      show(el.hurt, rim !== null)
      if (rim) {
        const b = bloodOf(Math.max(1, Math.round((NIGHT_PRINT.rows * root.clientWidth) / Math.max(1, root.clientHeight))))
        if (b.drawing.step({ seconds: rim.seconds, near: view.hurt?.near === true, passed: frameSeconds, reducedMotion: still(), ...(rim.mend === undefined ? {} : { mend: rim.mend }) })) b.ctx.putImageData(b.pixels, 0, 0)
        const opacity = rim.opacity.toFixed(2)
        if (el.hurt.style.opacity !== opacity) el.hurt.style.opacity = opacity
      }
      show(el.lesson, view.hud.map?.way?.pressM === true && dark === 0)
      // R381: once he has found a hand lamp, its key, once, as the map's.
      const lamp = view.hands?.lamp
      if (lamp !== undefined) hasNowLamp()
      show(el.lamp, lamp?.asks === true && dark === 0)
      if (lamp?.asks === true && el.lamp.textContent === '') el.lamp.innerHTML = `<b>${esc(lampSays(KEY.lamp))}</b>`
      // R404: and the key that binds a wound, the first time he has one and what binds it.
      const bind = view.hands?.asks === true && dark === 0
      show(el.bind, bind)
      if (bind && el.bind.textContent === '') el.bind.innerHTML = `<b>${esc(bindSays(KEY.use))}</b>`
      // 461: the first of them all, at the tunnel's door.
      const shut = view.opening?.asks === true && dark === 0
      show(el.shut, shut)
      if (shut && el.shut.textContent === '') el.shut.innerHTML = `<b>${esc(doorSays(KEY.use))}</b>`
      // R384: and the trolley's, once, while he stands on it and has not pushed.
      const push = view.room?.pushes === true && dark === 0
      show(el.push, push)
      if (push && el.push.textContent === '') el.push.innerHTML = `<b>${esc(pushSays(KEY.ahead, KEY.back, KEY.use))}</b>`
      // R426: and the one that gets him down, as his own voice asks it of him.
      const low = asksLow(view.sounds, frameSeconds) && dark === 0
      show(el.low, low)
      if (low && el.low.textContent === '') el.low.innerHTML = `<b>${esc(lowSays(KEY.low))}</b>`
      const line = written(view.sounds, frameSeconds)
      const words = line !== null && settings().written ? LINES[line] : undefined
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
