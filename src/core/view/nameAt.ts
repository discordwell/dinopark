/** Where a name first stands in a text as a word of its own; -1 where it does not. By it a message leads to whom it names, in the zoo and on the island. */
const escaped = (name: string): string => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const nameAt = (text: string, name: string): number => (name === '' ? -1 : text.search(new RegExp(`(?<![\\p{L}\\d])${escaped(name)}(?![\\p{L}\\d])`, 'u')))
/** A tray that a line names, by its page: "New under Rides: a coaster." was one more line in the zoo that led nowhere (2026-12-30). */
const TRAYS = [[/\b(under|[Ss]ee) Rides\b/, 'rides'], [/\b(under|New in) Garden\b/, 'garden']] as const
export const trayNamed = (text: string): 'rides' | 'garden' | null => TRAYS.find(([says]) => says.test(text))?.[1] ?? null
/** "Tracker may escape soon. Click the shield for a stronger fence." went to Tracker's card in the zoo, where nothing helped (2026-12-31): a line that names the shield, or says who may escape and no more, leads to its window, which has for each what ends its danger. */
export const toShield = (text: string): boolean => /\bClick the shield\b|\bmay escape soon\b/.test(text)
/** What a line that names one of his tells him to build for it: the same as its card's own line puts in the hand. "Bruno is hungry and may escape: build a keeper yard nearby." went to Bruno, and the yard was his to find (2026-12-30). */
const BUILDS = [[/\bbuild a keeper yard\b/, 'yard'], [/\bput (a|\d+) hedges? between\b/, 'hedge'], [/\bput (a|\d+) walls? between\b/, 'wall'], [/\bput (a|\d+) trees? between\b/, 'trees'], [/\bput a gondola station\b/, 'station']] as const
export type Asked = (typeof BUILDS)[number][1]
export const toBuild = (text: string): Asked | null => BUILDS.find(([says]) => says.test(text))?.[1] ?? null
/** The end of a line that names whom it is about: "Keepers feed Daisy, not Bruno." opened Daisy's card (a newcomer of 2026-12-31). */
const NOT = /, not ([^.]+)\.?$/
/** Of these whoever is named first, or whoever goes without; undefined where nobody is. */
export const firstNamed = <T>(text: string, all: readonly T[], called: (x: T) => string): T | undefined => {
  const without = NOT.exec(text)?.[1]
  return (without === undefined ? undefined : firstIn(without, all, called)) ?? firstIn(text, all, called)
}
const firstIn = <T>(text: string, all: readonly T[], called: (x: T) => string): T | undefined =>
  all.map((x) => ({ x, on: nameAt(text, called(x)) })).filter((n) => n.on >= 0).sort((a, b) => a.on - b.on)[0]?.x
