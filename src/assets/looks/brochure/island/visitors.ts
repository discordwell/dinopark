import { brick, cream, dot, gold, lemon, line, mint, navy, path, red, svg, teal } from '../ui/print.ts'
import { profile } from './portraits.ts'

// Keep the speaker's rim and sunburst. Give the visitor his own holiday
// shirt, broad brim, waxed whiskers and a sporting rifle at rest.
const hair = '#653127', shadow = '#bf5a38', sun = '#ffad69'
export const hunterFace = svg(
  100, 100,
  dot(mint, 50, 50, 49) +
  path(teal, 'M50 60 4 34 10 24ZM50 60 22 10 35 4ZM50 60 61 3 74 8ZM50 60 90 23 96 34ZM50 60 98 52 96 65ZM50 60 3 62 2 48Z') +
  // The rifle points out of the frame, well clear of his cheek.
  line(navy, 5, 'M86 22 77 72') +
  line(cream, 1.3, 'M85 23 80 50') +
  path('#b8582c', 'M78 64 80 43 86 44 83 65 87 78 75 90 70 82Z', 2.3) +
  line(navy, 4.5, 'M91 39 87 60') +
  line(navy, 7, 'M91 39 90 43 M88 57 87 60') +
  line(gold, 2, 'M80 50 85 51') +
  // Open collar and big yellow flowers.
  path(red, 'M10 78Q13 69 30 66H62L76 72 83 86Q46 115 10 78Z', 2.5) +
  path(brick, 'M24 69 37 65 52 90 62 65 74 72 66 76 70 82 51 97 24 79 30 74Z') +
  path(sun, 'M31 60 59 62 61 75 51 89 31 72Z', 2) +
  path(shadow, 'M31 63 59 60 59 74 54 81Q36 78 31 69') +
  path(lemon, 'M20 72 23 77 29 75 26 81 31 86 24 85 22 89 18 83 13 82 18 78Z M71 73 75 79 80 78 77 84 79 87 73 87 69 92 67 85 61 84 68 80Z') +
  line(cream, 2.4, 'M28 67 31 74 51 91 64 72 63 66') +
  // Cheek, ears, sideburns.
  path(sun, 'M23 34H69L67 46C77 41 76 58 66 58Q63 79 40 75Q24 72 22 55C11 56 12 39 22 45Z', 2.4) +
  path(shadow, 'M24 37H67L66 45 33 43Q21 62 43 74Q26 74 23 55L17 51 16 46 23 48Z') +
  path(hair, 'M19 35 27 38 24 51 20 46ZM58 37H69L65 53 61 50Z') +
  path(cream, 'M27 48Q33 42 40 47Q35 54 27 48M47 47Q53 42 60 48Q54 54 47 47') +
  dot(navy, 34, 48, 3) + dot(navy, 53, 48, 3) +
  line(cream, 1.6, 'M35 47h.1M54 47h.1') +
  line(hair, 3, 'M28 43Q33 39 38 42M49 42Q54 39 59 43') +
  path(hair, 'M31 60H59Q46 82 31 60') +
  path(cream, 'M36 63H54Q47 71 36 63') +
  path(hair, 'M44 55C53 48 59 63 66 54Q65 68 44 61Q24 68 21 54C29 63 34 48 44 55Z') +
  path('#ef8050', 'M40 47 46 48 49 54Q44 59 37 54Z') +
  line(hair, 1.8, 'M37 54Q43 58 48 54') +
  // Folded crown and rolled brim.
  path(gold, 'M20 30 27 12Q29 8 39 12L53 8Q62 6 66 16L70 30Z', 2.5) +
  path(cream, 'M27 24 31 13 42 15 56 11 61 16 47 16 38 20 34 26Z') +
  path(brick, 'M22 24Q43 28 68 21L70 30 21 32Z', 2) +
  path(gold, 'M10 24Q43 36 78 23Q75 39 50 38L25 38Q11 37 10 24Z', 2.5) +
  line(lemon, 2, 'M14 28Q37 38 72 28') +
  dot('none', 50, 50, 48.5, 3),
)

// A thought leading back towards the letter. Use the exact lot silhouette.
export const rexWish = svg(
  40, 40,
  dot(navy, 3.5, 36.5, 2.2) + dot(cream, 9, 31, 3.4, 2) +
  path('#fff', 'M9 26Q1 23 5 15Q2 7 12 6Q16 -2 24 4Q35 0 35 11Q43 17 35 24Q33 33 24 30Q15 35 9 26Z', 2.5) +
  `<g transform="translate(9 4) scale(.75)">${profile('tyrannosaurus')}</g>`,
)
