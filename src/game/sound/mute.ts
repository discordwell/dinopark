/**
 * Unit `shell`. The one sound control: a small speaker in a corner, in the look's panel style (cream stock, ink rule, the panels' hard shadow),
 * that mutes and unmutes the game and is remembered in this browser. No words ("There's way too much
 * text."), no settings screen.
 */
import type { SoundPlayer } from './sound.ts'

const KEY = 'dinopark.muted'

/** Whether this browser muted the game last time; false when it cannot say. */
export function rememberedMute(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

const SPEAKER = '<path d="M3 6h3l4-3v10l-4-3H3z" fill="currentColor"/>'
const WAVES = '<path d="M12 5.5a3.5 3.5 0 0 1 0 5M13.8 3.6a6 6 0 0 1 0 8.8" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
const CROSS = '<path d="M12 6l3.5 4M15.5 6L12 10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'

export function mountMute(player: SoundPlayer): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'mute'
  Object.assign(button.style, {
    position: 'fixed',
    right: 'calc(8px + env(safe-area-inset-right, 0px))',
    bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
    zIndex: '6',
    width: '30px',
    height: '30px',
    padding: '4px',
    border: '2px solid #123849',
    borderRadius: '8px',
    boxSizing: 'border-box',
    background: '#fff5d5',
    color: '#123849',
    boxShadow: '2px 3px 0 rgba(6, 60, 68, 0.34)',
    cursor: 'pointer',
    lineHeight: '0',
  })
  const draw = (): void => {
    button.innerHTML = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">${SPEAKER}${player.muted ? CROSS : WAVES}</svg>`
    button.setAttribute('aria-label', player.muted ? 'Sound off' : 'Sound on')
    button.setAttribute('aria-pressed', String(player.muted))
  }
  button.addEventListener('click', (e) => {
    e.stopPropagation()
    player.setMuted(!player.muted)
    try {
      localStorage.setItem(KEY, player.muted ? '1' : '0')
    } catch {
      // A browser that keeps nothing still mutes for this visit.
    }
    draw()
  })
  // A click on the speaker is not a click on the view (the first-person half takes the mouse on one).
  button.addEventListener('pointerdown', (e) => e.stopPropagation())
  draw()
  document.body.append(button)
  return button
}
