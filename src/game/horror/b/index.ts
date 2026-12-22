import type { MakeHorror } from '../look.ts'

export const makeB: MakeHorror = () => ({
  begin() {},
  animal() {},
  struck: () => false,
  gazes: (pairs) => pairs,
  lamps: (lights) => lights,
  light: (base) => base,
  frame() {},
  dispose() {},
})
