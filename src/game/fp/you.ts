/**
 * Look round seventeen (05 rule 3, "With no man left, the next one that lands ends the night"; night-local-1, "0/6
 * ALIVE" and still playing; the owner's side: "the row of faces and the last life must agree"). The faces row ends in
 * one more face, yours: a figure with no features, in the kit's inks, lit as the men's are while any of them stands
 * between you and a raptor, and ringed in signal red, the colour of your own death's beat, once none does. Six
 * crossed faces then end in one lit one, the life left.
 */
import { cream, dot, mint, path, svg } from '../../assets/looks/brochure/ui/print.ts'

const ground = '#13454d'
const signal = '#ff1506'
const figure = dot(cream, 50, 38, 15) + path(cream, 'M20 86Q22 62 50 60Q78 62 80 86A44 44 0 0 1 20 86Z')
const rim = (ink: string, weight: number) => dot('none', 50, 50, 50 - weight / 2, weight, ink)

/** Your face at the row's end: `last` when no man is left to step in. */
export const youFace = (last: boolean): string => svg(100, 100, dot(ground, 50, 50, 49) + figure + (last ? rim(signal, 8) : rim(mint, 5)))
