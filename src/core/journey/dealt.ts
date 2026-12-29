/**
 * What there is once in a whole night and no more often (the finds by its ways, the pages of the watch's log), dealt out evenly over it: which of `of` such things the `nth` of its `n` legs has, from 0. A night of more legs than
 * there are things has legs with none, and none of them is come by twice (R449: his night may lead through twenty zones).
 */
export const dealt = (of: number, n: number, nth: number): readonly number[] => Array.from({ length: of }, (_, i) => i).filter((i) => Math.floor((i * n) / of) === nth)
