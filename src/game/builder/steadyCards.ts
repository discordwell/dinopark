/**
 * Cards that are read one after the other, each put away by its button: all of them stand as tall as the tallest, so that the button is where the last one was and the next press falls on it
 * (day-7, 2026-12-27, D336: "News card buttons jump lower when the card is taller, so a second click on Go on misses").
 */

/** What follows a card without anything else between, itself first. */
export const inARead = <T extends { readonly chain?: boolean }>(first: T, queue: readonly T[]): readonly T[] => {
  const ends = queue.findIndex((n) => !n.chain)
  return first.chain ? [first, ...(ends < 0 ? queue : queue.slice(0, ends))] : [first]
}
/** The height of the tallest of these pages, each laid in `host` as it will be; what lay there is the caller's to put back. */
export function tallest(host: HTMLElement, pages: readonly string[], card: string): number {
  return pages.reduce((most, html) => { host.innerHTML = html; return Math.max(most, host.querySelector<HTMLElement>(card)?.offsetHeight ?? 0) }, 0)
}
/** The card in `host` made as tall as that. */
export function standsAt(host: HTMLElement, card: string, height: number): void {
  const el = host.querySelector<HTMLElement>(card)
  if (el && height > 0) { el.style.boxSizing = 'border-box'; el.style.minHeight = `${height}px` }
}
