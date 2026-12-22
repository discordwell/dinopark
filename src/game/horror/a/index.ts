import type { MakeHorror } from '../look.ts'
import { storm } from './storm.ts'

export const makeA: MakeHorror = stage => ({
  ...storm(stage),
  begin() {},
  animal() {},
  struck: () => true,
  gazes: () => [],
})
