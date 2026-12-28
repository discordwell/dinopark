import { cream, define, ink, paper, staff } from '../kit.ts'

/** The two at the screens of the command center as the night begins (R446): 0 a man in his shirt sleeves, a tie, a headset pushed off one ear; 1 a woman, her hair up, a grey cardigan. Nobody's names. */
export default define('person.desk', (press, variant) => {
  const she = variant === 1, hair = she ? '#2b1d1a' : '#8a6a45', wool = '#6f7b80'
  return staff(press, {
    size: she ? [0.84, 0.94, 0.72] : [0.94, 0.99, 0.78],
    skin: she ? '#8f5a3e' : '#d9a07c',
    hair,
    trousers: she ? '#2c3038' : '#4a4c46',
    shirt: she ? wool : paper,
    accent: she ? wool : cream,
    hat(m) {
      if (she) {
        m.post(hair, 0, 0.12, -0.03, 0.15, 0.13, 0.14)
        m.post(hair, 0, 0.2, -0.13, 0.075, 0.12, 0.07)
        return
      }
      m.post(hair, 0, 0.1, -0.035, 0.143, 0.13, 0.138)
      m.beam(ink, [0.142, 0.03, 0], [0.05, 0.19, -0.02], 0.026)
      m.beam(ink, [0.05, 0.19, -0.02], [-0.13, 0.1, -0.05], 0.026)
      m.box(ink, 0.15, 0, 0, 0.045, 0.09, 0.08)
    },
    gear(m) {
      if (she) {
        // The cardigan stands open on a pale blouse; a card on a ribbon.
        m.box(paper, 0, 0.28, 0.135, 0.12, 0.34, 0.02)
        m.beam('#a33a2c', [-0.08, 0.47, 0.1], [0, 0.22, 0.156], 0.018)
        m.beam('#a33a2c', [0.08, 0.47, 0.1], [0, 0.22, 0.156], 0.018)
        m.box(cream, 0, 0.185, 0.158, 0.07, 0.09, 0.012)
        return
      }
      m.beam('#5c2620', [0, 0.46, 0.12], [0.012, 0.13, 0.158], 0.05, 0.016)
      m.box(ink, 0.12, 0.3, 0.13, 0.05, 0.1, 0.02)
    },
  })
})
