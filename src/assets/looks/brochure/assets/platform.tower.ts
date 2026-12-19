import { define, invisiblePivot } from '../kit.ts'
import { tower } from '../tower.ts'

export default define('platform.tower', (press, variant) =>
  press.night ? invisiblePivot(press, { idle: 1 }) : tower(press, variant),
)
