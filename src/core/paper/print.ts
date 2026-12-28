/** R437: how an arm of a road goes with its printed way (`RoadLevel.prints`): metres along the ground and metres along the paper, corner by corner, so that he comes to a corner on both at once. Pure. */
export type Print = readonly (readonly [ground: number, paper: number])[]

function between(print: Print, m: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0
  let i = 1
  while (i + 1 < print.length && print[i]![from] < m) i++
  const [a, b] = [print[i - 1]!, print[i]!]
  return a[to] + (Math.max(0, Math.min(1, (m - a[from]) / Math.max(1e-6, b[from] - a[from])))) * (b[to] - a[to])
}
/** The metres of the paper's way that a place along an arm stands for. */
export const onPaper = (print: Print, ground: number): number => between(print, ground, 0)
/** Where along an arm a place of the paper's way lies. */
export const onTheGround = (print: Print, paper: number): number => between(print, paper, 1)
