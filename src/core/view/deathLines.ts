/**
 * What the control screen's bill says of those who died (R450): the deaths that were alike in one line, with how many they were. "4 DEAD" stood over three lines of one each, for a line that was
 * said already was left out (the strangers' picture 51, 2026-12-29). Together the lines are all who died.
 */
import type { Death } from '../control/state.ts'
import { DEATH_SAYS } from './controlWords.ts'

export function deathLines(deaths: readonly Death[], name: (pen: number) => string, team: (building: number | undefined) => string): readonly { readonly n: number; readonly text: string }[] {
  const says = (d: Death, n: number): string => DEATH_SAYS(d, name(d.pen), team(d.team), n), alike = new Map<string, Death[]>()
  for (const d of deaths) alike.set(says(d, 1), [...(alike.get(says(d, 1)) ?? []), d])
  return [...alike.values()].map((all) => ({ n: all.length, text: says(all[0]!, all.length) }))
}
