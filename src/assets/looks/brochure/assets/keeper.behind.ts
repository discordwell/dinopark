import { Cut, define, instance } from '../kit.ts'
import { MOVES } from '../halls/behind.ts'

// What moves of the thing each keepers' hall has of its own while its siren is wound (R418; ../halls/behind.ts), a piece a variant.
export default define('keeper.behind', (press, variant) => {
  const m = new Cut(press)
  MOVES[variant]?.(m)
  return instance(m.finish(false), {}, () => {})
})
