/**
 * Words for a drawing. What stands in a scene carries one number to its art (`variant`) and no text, and a number holds nine letters (view/placeName.ts). Longer ones, and several, are kept
 * here, and the number says which. No save and no rule reads such a number.
 * The number is made of the words, so that it is the same wherever they are told. Till 2027-01-01 it was their place in the list of this thread: a scene made in the night's worker had the town's name under the number that was the
 * keepers' terminal on the page, and every night stopped at its first road gate. Whoever has a number and was not told its words gets none, and never others.
 */
const said = new Map<number, string>(), known = new Map<string, number>()
/** Of 49 bits, for a name's number has room for no more (placeName.ts LONGER, and three flags): two words of a whole island fall together once in some hundred million islands. */
function numberOf(text: string): number {
  let low = 0x811c9dc5, high = 0x9dc5811c
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    low = Math.imul(low ^ c, 0x01000193)
    high = Math.imul(high ^ c, 0x01000193) ^ (high >>> 15)
  }
  return (low >>> 0) + ((high >>> 0) % 0x20000) * 0x1_0000_0000
}
export function toldAs(text: string): number {
  let n = known.get(text)
  if (n === undefined) { n = numberOf(text); known.set(text, n); said.set(n, text) }
  return n
}
export const toldBy = (n: number): string | undefined => said.get(n)
/** All that was told here: what a scene made in a worker takes along to the page. */
export const toldHere = (): readonly string[] => [...known.keys()]
/** And the page is told it too. */
export const hears = (words: readonly string[]): void => words.forEach(toldAs)
