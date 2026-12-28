import { Cut, define, instance } from '../kit.ts'
import { moves } from '../halls/behind.ts'

// What moves of the thing each keepers' hall has of its own while he is at the wires (R418; ../halls/behind.ts), a piece a variant. The lantern of the old woods and the lamp of the time clock burn.
export default define('keeper.behind', (press, variant) => {
  const m = new Cut(press)
  moves(m, variant)
  return instance(m.finish(false), {}, () => {})
}, (_clip, _t, variant) => (variant === 2 ? [[0, -0.66, 0, 2.3, undefined, 'hall']] : variant === 3 ? [[0, 0, 0.12, 1.1, undefined, 'ember']] : []))
