/**
 * Words for a drawing. What stands in a scene carries one number to its art (`variant`) and no text, and a number holds nine letters (view/placeName.ts). Longer ones, and several, are kept
 * here, and the number says which: by the order in which they were first told, on this page and for as long as it is open. No save and no rule reads such a number.
 */
const said: string[] = [], known = new Map<string, number>()
export function toldAs(text: string): number {
  let n = known.get(text)
  if (n === undefined) { n = said.push(text) - 1; known.set(text, n) }
  return n
}
export const toldBy = (n: number): string | undefined => said[n]
/** All that was told here, in its order: what a scene made in the worker takes along to the page, which counts for itself (view/placeName.ts `heardHere`). */
export const toldHere = (): readonly string[] => [...said]
