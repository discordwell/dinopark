/**
 * A name typed while its card is open and its box not clicked goes into the box all the same. Its letters had been keys: "TIGER S STRIPES" turned a guard station
 * and started the clock (day-3, 2026-12-26, D192).
 */

/** Milliseconds between two letters of one word, and how many letters are a word begun. */
const WITHIN = 700, BEGUN = 3
/** Letters that are keys of the game: a word of these alone is somebody who slides the map and turns what he holds. */
const KEYS = new Set([...'wasdqerzg'])

/** What has been typed in one go so far, once it can only be a word; null until then. */
export function createWord(): { typed(key: string, at: number): string | null; over(): void } {
  let word = '', last = -Infinity
  return {
    typed(key, at) {
      if (at - last > WITHIN) word = ''
      last = at
      if (key.length !== 1 || (word === '' && !/\p{L}/u.test(key))) { word = ''; return null }
      word += key
      return word.length >= BEGUN && new Set(word.toLowerCase()).size >= 2 && [...word.toLowerCase()].some((c) => /\p{L}/u.test(c) && !KEYS.has(c)) ? word : null
    },
    over() { word = '' },
  }
}

/** Listens before every other key of the page. What the game does with the first two letters it does. */
export function takesNames(overlay: HTMLElement): () => void {
  const word = createWord()
  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.activeElement instanceof HTMLInputElement) return word.over()
    const boxes = [...overlay.querySelectorAll<HTMLInputElement>('input[maxlength]')].filter((b) => b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden')
    // One card, one name; and words he has written on a plate are not written over.
    if (boxes.length !== 1 || (boxes[0]!.classList.contains('gd-plate') && boxes[0]!.value !== '')) return word.over()
    const text = word.typed(e.key, e.timeStamp)
    if (text === null) return
    const [box] = boxes as [HTMLInputElement]
    word.over()
    e.preventDefault()
    e.stopImmediatePropagation()
    box.focus()
    box.value = text.slice(0, box.maxLength)
    box.setSelectionRange(box.value.length, box.value.length)
    box.dispatchEvent(new InputEvent('input', { bubbles: true }))
  }
  window.addEventListener('keydown', onKey, { capture: true })
  return () => window.removeEventListener('keydown', onKey, { capture: true })
}
