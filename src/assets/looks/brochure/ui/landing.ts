import { wax } from './letters.ts'
import { cream, dot, gold, path } from './print.ts'

// Last impression on the open park's letter. The two raised trunks
// meet just below the tusk, as on the steppe.
const blue = '#116678'
export const mammothSeal = wax(blue,
  dot(gold, 54, 26, 6) +
  path(cream, 'M14 42Q14 32 23 32Q30 17 40 25Q44 28 44 37L43 46Q43 50 48 47L49 50Q38 56 38 45L37 42 34 55H28L27 48 24 51 22 48 21 55H16Z') +
  path(blue, 'M30 32Q21 29 26 40L31 37Z') +
  dot(blue, 37, 32, 2) +
  path(gold, 'M34 38Q47 44 50 32Q51 47 35 42Z', 1.2, blue) +
  path(gold, 'M48 50L47 47Q51 49 51 44Q51 36 57 38L60 40Q67 39 65 49L63 55H60V51L57 56H53L54 47Q52 52 48 50Z') +
  dot(blue, 54.5, 43, 1.25) +
  path(blue, 'M58 42Q64 39 61 47L58 46Z') +
  path(cream, 'M21 59H59L42 61H28ZM33 64H48L41 66Z'))
