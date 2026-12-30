/** Where a name first stands in a text as a word of its own; -1 where it does not. By it a message leads to whom it names, in the zoo and on the island. */
const escaped = (name: string): string => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const nameAt = (text: string, name: string): number => (name === '' ? -1 : text.search(new RegExp(`(?<![\\p{L}\\d])${escaped(name)}(?![\\p{L}\\d])`, 'u')))
/** Of these whoever is named first; undefined where nobody is. */
export const firstNamed = <T>(text: string, all: readonly T[], called: (x: T) => string): T | undefined =>
  all.map((x) => ({ x, on: nameAt(text, called(x)) })).filter((n) => n.on >= 0).sort((a, b) => a.on - b.on)[0]?.x
