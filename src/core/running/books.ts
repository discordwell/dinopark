/**
 * What a month's money was for (R442, the books): each sum that comes in or goes out as the clock runs is written under one line beside the sums of the month
 * (state.ts DayTally, areas/state.ts Night). The rules read none of it. What he builds and buys, and what a letter or a wish pays, is not in it, as it is not in those
 * sums: the books are of what the park earns and costs by running.
 */
export const LINES_IN = ['rooms', 'gate', 'visits', 'rides', 'stalls', 'sold'] as const
export const LINES_OUT = ['wages', 'lease', 'bank', 'upkeep', 'guards', 'escapes'] as const
export type InLine = (typeof LINES_IN)[number]
export type OutLine = (typeof LINES_OUT)[number]
export type BookLine = InLine | OutLine
/** $M by line. */
export type Books = Partial<Record<BookLine, number>>

/** Every line, for whatever keeps them. */
export const BOOK_LINES: Readonly<Record<BookLine, 1>> = { rooms: 1, gate: 1, visits: 1, rides: 1, stalls: 1, sold: 1, wages: 1, lease: 1, bank: 1, upkeep: 1, guards: 1, escapes: 1 }

/** Writes so much under a line of `of`'s month. */
export function book(of: { by?: Books }, line: BookLine, m: number): void {
  if (m <= 0) return
  const by = (of.by ??= {})
  by[line] = (by[line] ?? 0) + m
}
/** Several books in one; none where none of them has a line. */
export function together(all: readonly (Books | undefined)[]): Books | undefined {
  const sum: { by?: Books } = {}
  for (const by of all) for (const [line, m] of Object.entries(by ?? {}) as [BookLine, number][]) book(sum, line, m)
  return sum.by
}
/** All of these lines. */
export const sumOf = (by: Books | undefined, lines: readonly BookLine[]): number => lines.reduce((n, l) => n + (by?.[l] ?? 0), 0)
