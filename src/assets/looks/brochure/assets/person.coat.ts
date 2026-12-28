import { define, ink, paper, staff } from '../kit.ts'

/** The man outside as the night begins (R446), in the park's rain coat, its hood up, so that at thirty metres and by one lamp he is seen for a man: 0 a guard, the bands of his coat white; 1 a last visitor. */
export default define('person.coat', (press, variant) => {
  const guard = variant === 0, coat = guard ? '#efc94a' : '#e9dcb4', under = guard ? '#c9a63c' : '#8f9aa0'
  return staff(press, {
    size: [1.02, 1, 0.94],
    skin: '#d39a75',
    hair: coat,
    trousers: under,
    shirt: coat,
    accent: coat,
    waves: true,
    hat(m) {
      m.post(coat, 0, 0.03, -0.035, 0.17, 0.24, 0.165)
      m.box(coat, 0, 0.2, 0.09, 0.24, 0.05, 0.12)
    },
    gear(m) {
      // To the knee, wider below.
      m.box(coat, 0, -0.08, 0, 0.46, 0.32, 0.34)
      m.box(coat, 0, -0.24, 0, 0.5, 0.1, 0.38)
      m.box(ink, 0, 0.22, 0.15, 0.02, 0.44, 0.02)
      if (guard) for (const y of [0.1, 0.34]) m.box(paper, 0, y, 0, 0.49, 0.06, 0.34)
    },
  })
})
