/**
 * Unit `shell`. The sound's controls: a small speaker in a corner, in the look's panel style (cream stock, ink rule, the panels' hard shadow),
 * that mutes and unmutes the game, and beside it (sound fifteen, EARS_OUT) a pair of headphones, pressed when you listen on
 * headphones, each remembered in this browser. No words ("There's way too much text."), no settings screen.
 */
import { keepEars } from './out.ts'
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
const PHONES = '<path d="M3 10V8a5 5 0 0 1 10 0v2" stroke="currentColor" stroke-width="1.4" fill="none"/><rect x="2" y="9" width="3" height="5" rx="1" fill="currentColor"/><rect x="11" y="9" width="3" height="5" rx="1" fill="currentColor"/>'

const BUTTON = {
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
} as const

/** The speaker and the headphones, together in the corner; the one element the page takes off again. */
export function mountMute(player: SoundPlayer): HTMLElement {
  const corner = document.createElement('div')
  Object.assign(corner.style, {
    position: 'fixed',
    right: 'calc(8px + env(safe-area-inset-right, 0px))',
    bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
    zIndex: '6',
    display: 'flex',
    gap: '6px',
  })
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'mute'
  Object.assign(button.style, BUTTON)
  const phones = document.createElement('button')
  phones.type = 'button'
  phones.className = 'ears'
  Object.assign(phones.style, BUTTON)
  const drawPhones = (): void => {
    const on = player.ears === 'headphones'
    phones.innerHTML = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">${PHONES}</svg>`
    phones.setAttribute('aria-label', on ? 'Headphones' : 'Speakers')
    phones.setAttribute('aria-pressed', String(on))
    phones.style.background = on ? '#123849' : '#fff5d5'
    phones.style.color = on ? '#fff5d5' : '#123849'
  }
  phones.addEventListener('click', (e) => {
    e.stopPropagation()
    player.setEars(player.ears === 'headphones' ? 'speakers' : 'headphones')
    keepEars(player.ears)
    drawPhones()
  })
  phones.addEventListener('pointerdown', (e) => e.stopPropagation())
  drawPhones()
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
  corner.append(phones, button)
  document.body.append(corner)
  return corner
}
