/** Whether he has "Show tunnels" on (R465): as he leaves it, for this game, and off in a new one. */
const KEY = 'dinopark.show-tunnels'
/** `game`: its seed. */
export function showTunnels(game: number): { readonly on: () => boolean; turn(): void } {
  let on = false
  try { on = window.localStorage.getItem(KEY) === `${game}` } catch { /* off, then */ }
  return {
    on: () => on,
    turn() {
      on = !on
      try { if (on) window.localStorage.setItem(KEY, `${game}`); else window.localStorage.removeItem(KEY) } catch { /* It holds for this page all the same. */ }
    },
  }
}
