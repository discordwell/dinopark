import { cream, dot, gold, navy, path, svg } from './print.ts'

// Keep out of icons and glyph. Load this print only for the open park.
export const mammothIcon = svg(32, 32,
  path('#a94425', 'M2 25V13Q2 8 8 9Q11 2 17 3Q24 3 24 13L23 24Q24 28 28 23L30 25Q26 33 20 29Q17 27 17 21L14 22 12 27 9 24 6 28 5 24Z', 1.9) +
  path('#e27930', 'M8 9Q14 1 21 7L23 11 18 8 15 10 14 8Z') +
  path('#722f30', 'M4 16 13 17 12 24 9 21 6 25 6 21 3 23Z') +
  path('#cc6326', 'M13 11Q4 6 5 14Q6 20 11 20L14 15', 1.6) +
  dot(navy, 17.3, 12.1, 1.94, 1, gold) +
  dot(cream, 18, 12, 0.55) +
  path(cream, 'M13 18 15 15Q27 24 29 9Q33 26 17 21Z', 1.7), 'ic')
