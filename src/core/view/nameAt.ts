/** Where a name first stands in a text as a word of its own; -1 where it does not. By it a message leads to whom it names, in the zoo and on the island. */
const escaped = (name: string): string => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const nameAt = (text: string, name: string): number => (name === '' ? -1 : text.search(new RegExp(`(?<![\\p{L}\\d])${escaped(name)}(?![\\p{L}\\d])`, 'u')))
/** A tray that a line names, by its page: "New under Rides: a coaster." was one more line in the zoo that led nowhere (2026-12-30). */
const TRAYS = [[/\b(under|[Ss]ee) Rides\b/, 'rides'], [/\bunder Garden\b/, 'garden']] as const
export const trayNamed = (text: string): 'rides' | 'garden' | null => TRAYS.find(([says]) => says.test(text))?.[1] ?? null
/** Of these whoever is named first; undefined where nobody is. */
export const firstNamed = <T>(text: string, all: readonly T[], called: (x: T) => string): T | undefined =>
  all.map((x) => ({ x, on: nameAt(text, called(x)) })).filter((n) => n.on >= 0).sort((a, b) => a.on - b.on)[0]?.x
