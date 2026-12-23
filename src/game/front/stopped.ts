/** Something of the front stands over the game (the title, a page): its clock waits, whatever screen it is on, until all of it is gone. */
let over = 0

export const isStopped = (): boolean => over > 0
/** Stops it, until what this gives back is called. */
export function stop(): () => void {
  over++
  let mine = true
  return () => {
    if (mine) over--
    mine = false
  }
}
