/**
 * The heads art's sign shows of each kind: six to a row, four rows, each kind kept a row or two (art's sign() folds them
 * so, brochure.md: "Four rows total, reserving room for each kind, then +N"). The rules' own rows are twelve to a row
 * (core's SIGN.perRow); the brief asks for the heads in sixes as art draws them, so the "+N" counts the heads past art's
 * rows (asked of core in asks/core.md, 2026-12-19). Drawing only: the counts are the rules'. Apart from islandSigns.ts so
 * the browser check (node) can read a sign the same way without loading art.
 */
export function signShown(prey: number, pack: number): { prey: number; pack: number; more: number } {
  const p = Math.ceil(prey / 6)
  const r = Math.ceil(pack / 6)
  const a = Math.min(p, 4 - Math.min(r, 2))
  const b = Math.min(r, 4 - a)
  const shown = { prey: Math.min(prey, a * 6), pack: Math.min(pack, b * 6) }
  return { ...shown, more: prey - shown.prey + pack - shown.pack }
}
