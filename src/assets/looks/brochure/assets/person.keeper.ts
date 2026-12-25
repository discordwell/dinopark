import { define, cream, gold, ink, paper, red, sea, sides, staff } from '../kit.ts'

/** `variant` 1, by night: there is a dressing in the pack, red with the white cross on it; the others carry a canvas satchel with nothing in it (far-4: "it looks like the very thing I need"). */
export default define('person.keeper', (press, variant) =>
  staff(press, {
    size: [0.939, 0.97, 0.762],
    hair: '#60372e',
    skin: '#d18155',
    trousers: sea,
    shirt: gold,
    accent: cream,
    hat(m) {
      m.post('#60372e', 0, 0.031, -0.063, 0.128, 0.164, 0.134)
      m.post(cream, 0, 0.098, 0, 0.234, 0.029, 0.227, 10)
      m.post(gold, 0, 0.156, 0, 0.15, 0.109, 0.123)
      m.post(red, 0, 0.134, 0, 0.154, 0.038, 0.143)
      m.panel(ink, 0, 0.153, 0.148, 0.067, 0.047)
    },
    gear(m) {
      // Teal dungarees, crossed braces and the red field pack stay visible
      // from overhead even when the keeper's face is pressed to the ground.
      m.box(sea, 0, 0.158, 0.099, 0.276, 0.251, 0.073)
      m.panel(paper, 0, 0.192, 0.139, 0.133, 0.065)
      for (const s of sides) {
        m.beam(sea, [s * 0.131, 0.445, -0.096], [s * 0.113, 0.278, 0.147], 0.066)
        m.beam(sea, [s * 0.128, 0.462, -0.073], [-s * 0.106, 0.186, -0.129], 0.059)
        m.box(gold, s * 0.112, 0.293, 0.154, 0.048, 0.044, 0.019)
      }
      // By night only a pack with a dressing in it is the red one: a red box on a dead man's back that could not be opened was "his worst so far" (far-6, 540, R374).
      // The others' is a canvas satchel, slack and turned out, its flap hanging.
      if (press.night && variant !== 1) {
        const canvas = '#4b4a3b'
        m.box(canvas, 0, 0.128, -0.1, 0.27, 0.2, 0.06)
        m.box(ink, 0, 0.232, -0.1, 0.24, 0.012, 0.045)
        m.at([0.03, 0.226, -0.135], 0.12, () => m.box('#5a5846', 0, 0.075, -0.012, 0.26, 0.15, 0.014))
        m.beam(canvas, [-0.12, 0.05, -0.13], [-0.2, -0.05, -0.12], 0.022)
        return
      }
      m.box(red, 0, 0.161, -0.13, 0.324, 0.284, 0.128)
      m.box(ink, 0, 0.19, -0.201, 0.333, 0.126, 0.029)
      m.panel(paper, 0, 0.19, -0.218, 0.184, 0.04)
      m.panel(paper, 0, 0.19, -0.22, 0.045, 0.108)
      m.box(cream, 0, 0.103, -0.2, 0.313, 0.026, 0.018)
    },
  }),
)
