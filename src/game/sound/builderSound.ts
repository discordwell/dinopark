/**
 * Unit `shell`. Round five: the builder of 04 heard. The page's builder (src/game/app/fbGame.ts) tells this
 * each frame where its flow stands and what the hand shows; this hears the change since the last frame
 * (src/core/view/sounds.ts fbSoundsFor, fbHandSounds), the park as the day's bed hears it (dayScene.ts)
 * and plays them through the page's one engine (sound.ts), with the mute button in its corner.
 */
import type { SoundCue } from '../../contract/view.ts'
import { DAY_VOICES, FB_SOUND } from '../../core/data/sound.ts'
import type { Flow } from '../../core/view/fbFlow.ts'
import type { Held } from '../../core/view/fbView.ts'
import { parkOnScreen } from '../../core/view/fbFlow.ts'
import { fbHandSounds, fbSoundsFor, type FbHand } from '../../core/view/sounds.ts'
import { fbSceneOf, framedBy, latticeCells, type Framed } from './dayScene.ts'
import { mountMute, rememberedMute } from './mute.ts'
import { createSoundPlayer } from './sound.ts'

export interface BuilderFrame {
  readonly flow: Flow
  /** What is in hand (null when nothing, or not the build), its turn, the cell under the pointer and whether the hand takes it. */
  readonly held: Held | null
  readonly turn: string
  readonly hover: number | null
  readonly ok: boolean | null
  /** A pen or building's card open. */
  readonly inspecting: number | null
  /** The advisor's line as the frame shows it. */
  readonly line: string
  /** R137: one of the lost's cards open (their sign clicked). The screen's to set; absent, none. */
  readonly lost?: boolean
  /** Where a site cell's middle is on the page, or null off the view (the screen's). */
  readonly screenAt: (cell: number) => { x: number; y: number } | null
}

const keyOf = (held: Held | null): string | null => (held === null ? null : held.kind === 'part' ? JSON.stringify(held.part) : held.kind === 'moving' ? `moving:${held.id}` : 'stake')

export interface BuilderSound {
  /** This frame: the flow and the hand as drawn. */
  frame(now: BuilderFrame): void
  /** A click the rules refused. */
  refused(): void
  dispose(): void
}

const CELLS = latticeCells(FB_SOUND.viewStride)

/** The builder's sound on the page; none headless. */
export function createBuilderSound(headless: boolean): BuilderSound | null {
  if (headless) return null
  const player = createSoundPlayer(rememberedMute())
  const mute = mountMute(player)
  let last: { flow: Flow; hand: FbHand } | null = null
  let refusedNow = false
  let framed: Framed | null = null
  let lookedAt = -Infinity
  let handAt = -Infinity
  let advisorAt = -Infinity
  const later: { cue: SoundCue; due: number }[] = []
  return {
    frame({ flow, screenAt, ...ui }) {
      const hand: FbHand = { held: keyOf(ui.held), turn: ui.turn, hover: ui.held ? ui.hover : null, ok: ui.held ? ui.ok : null, inspecting: ui.inspecting, line: ui.line, lost: ui.lost ?? false }
      const now = performance.now() / 1000
      if (now - lookedAt >= FB_SOUND.viewSeconds) {
        framed = framedBy(CELLS, screenAt, window.innerWidth, window.innerHeight) ?? framed
        lookedAt = now
      }
      const cues: SoundCue[] = []
      if (last) {
        const acted = flow.steps.length > last.flow.steps.length && flow.steps.slice(last.flow.steps.length).some((s) => s.kind === 'act')
        cues.push(...fbSoundsFor(last.flow, flow))
        for (const c of fbHandSounds(last.hand, hand, acted)) {
          if (c.sound === 'hand.ok' || c.sound === 'hand.no') {
            if (now - handAt < FB_SOUND.handSeconds) continue
            handAt = now
          }
          // The advisor speaks a moment after what made him speak, and not over himself.
          if (c.sound === 'advisor.say') {
            if (now - advisorAt < FB_SOUND.advisorSeconds) continue
            advisorAt = now
            later.push({ cue: c, due: now + DAY_VOICES.advisor.delaySeconds })
            continue
          }
          cues.push(c)
        }
        if (flow.said && flow.said !== last.flow.said && now - advisorAt >= FB_SOUND.advisorSeconds) {
          advisorAt = now
          later.push({ cue: { sound: 'advisor.say', at: null, volume: 1 }, due: now + DAY_VOICES.advisor.delaySeconds })
        }
      }
      // Round six (stranger L heard nothing at "To the morning"): the night's card put away is the morning's first sound,
      // and the park rises after it (FB_SOUND.morningRiseSeconds).
      if (!last && flow.steps.at(-1)?.kind === 'night') cues.push({ sound: 'ui.card', at: null, volume: 1 })
      if (refusedNow) cues.push({ sound: 'ui.refuse', at: null, volume: 1 })
      refusedNow = false
      while (later.length && later[0]!.due <= now) cues.push(later.shift()!.cue)
      last = { flow, hand }
      const b = flow.beat
      const scene = fbSceneOf({
        park: parkOnScreen(flow),
        dayShare: b.kind === 'day' ? b.t : b.kind === 'closing' ? 1 : null,
        card: b.kind === 'letter' || b.kind === 'verdict' || b.kind === 'last' || b.kind === 'landed',
        morning: flow.steps.at(-1)?.kind === 'night',
        framed,
      })
      player.play(cues, null, scene)
    },
    refused() {
      refusedNow = true
    },
    dispose() {
      mute.remove()
      player.dispose()
    },
  }
}
