/** Whether the zones have their names on them from over the whole island (R469): on at first, and then as he leaves it, in all his games. */
const KEY = 'dinopark.show-names'
export function showNames(): { readonly on: () => boolean; turn(): void } {
  let on = true
  try { on = window.localStorage.getItem(KEY) !== 'off' } catch { /* on, then */ }
  return {
    on: () => on,
    turn() {
      on = !on
      try { if (on) window.localStorage.removeItem(KEY); else window.localStorage.setItem(KEY, 'off') } catch { /* It holds for this page all the same. */ }
    },
  }
}
