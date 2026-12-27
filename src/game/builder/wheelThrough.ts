/**
 * The wheel over a name or a ride's board is the land's, which they lie on: a playtester zoomed in on the board of the pen he wanted to see, nothing
 * came of it, and he took it for a rule of the tool in his hand (day-3, D70). So it is over a star that points to gold ground (day-6, D280). Panels keep theirs.
 */
export function wheelThrough(overlay: HTMLElement, canvas: HTMLElement): void {
  overlay.addEventListener('wheel', (e) => {
    if (!(e.target as Element).closest('.fb-marks,.line-marks,.dp-edge')) return
    e.preventDefault()
    canvas.dispatchEvent(new WheelEvent('wheel', e))
  }, { passive: false })
}
