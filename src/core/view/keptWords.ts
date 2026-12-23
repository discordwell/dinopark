/** What is said as a game opens in another version than it was left in (R337): one line, and only where something could not stay as it was. */
import type { Gone } from '../keep/keep.ts'
import { PART_NAME } from './fbWords.ts'

/** All of a few, and the first three of many. */
const listed = (all: readonly string[]): string => (all.length > 4 ? [...all.slice(0, 3), `${all.length - 3} more`] : all).join(', ').replace(/, ([^,]*)$/, ' and $1')
const sum = (m: number): string => `$${m < 10 ? m.toFixed(1).replace(/\.0$/, '') : Math.round(m)}M`

/** Of those that are given back, what each is called: an animal and a ride by name, a building by what it is, the garden's pieces together. */
function called(gone: readonly Gone[]): string[] {
  const pieces = gone.filter((g) => g.what === 'piece').length
  return [
    ...gone.flatMap((g) => (g.what === 'piece' ? [] : [g.what === 'building' ? `the ${(PART_NAME[g.name as keyof typeof PART_NAME] ?? 'building').toLowerCase()}` : g.name ?? `one ${g.what}`])),
    ...(pieces ? [pieces === 1 ? 'a piece of your garden' : `${pieces} pieces of your garden`] : []),
  ]
}

export function goneLine(gone: readonly Gone[]): string | null {
  const crated = gone.filter((g) => g.crated).map((g) => g.name ?? 'an animal'), rest = gone.filter((g) => !g.crated), backM = rest.reduce((m, g) => m + g.backM, 0), names = called(rest)
  if (!gone.length) return null
  return [
    'Dinopark has changed since you were last here.',
    ...(names.length ? [`${listed(names).replace(/^./, (c) => c.toUpperCase())} no longer ${names.length === 1 && !/^\d/.test(names[0]!) ? 'fits where it' : 'fit where they'} stood${backM >= 0.05 ? `, and ${sum(backM)} came back` : ''}.`] : []),
    ...(crated.length ? [`${listed(crated)} ${crated.length === 1 ? 'is in a crate by its' : 'are in crates by their'} road, for a new pen.`] : []),
  ].join(' ')
}
