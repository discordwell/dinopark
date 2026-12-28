/** Something of the front stands over the game (the title, a page): its clock waits, whatever screen it is on, until all of it is gone. */
let over = 0
/** How many of them stop all of it, and not its clock alone. */
let still = 0

export const isStopped = (): boolean => over > 0
/** Nothing stands over it any more, and he has not pressed anything yet: he looks, everybody may speak, and no time goes by. */
let waits = 0
export const isWaiting = (): boolean => waits > 0
/** So it is until what this gives back is called. */
export function wait(): () => void {
  waits++
  let mine = true
  return () => { if (mine) { mine = false; waits-- } }
}
/** Stopped, but the water runs and the animals are about: the title's own way. */
export const isAlive = (): boolean => over > 0 && still === 0
/** Stops it, until what this gives back is called. `alive`: what has no clock goes on. */
export function stop(alive = false): () => void {
  over++
  if (!alive) still++
  let mine = true
  return () => {
    if (!mine) return
    mine = false
    over--
    if (!alive) still--
  }
}
