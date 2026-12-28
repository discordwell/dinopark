import { define, animal, loft, eyes, hide, sides, gold, ink, paper, plain, tile } from '../kit.ts'

export default define('animal.gallimimus', (press) => {
  const saffron = press.night ? '#ffa719' : '#ffb813',
    bib = '#39233c',
    ochre = press.night ? '#dc6525' : '#ff5323'
  const trunk = hide(press),
    tail = hide(press),
    neck = hide(press),
    head = hide(press)
  // Two continuous pale tracks, a black saddle, and a dipped tail flash.
  const racing = (_: number, i: number) => (i === 0 || i === 7 ? plain(press, 'all', bib, saffron) : i === 2 || i === 5 ? saffron : !press.night && (i === 1 || i === 6) ? plain(press, 'all', ochre, saffron) : paper)
  loft(
    trunk,
    [
      [-0.81, 0, 0.189, 0.213],
      [-0.32, 0, 0.362, 0.418],
      [0.14, 0.013, 0.399, 0.472],
      [0.58, 0.037, 0.318, 0.402],
      [0.85, 0.18, 0.211, 0.265],
    ],
    racing,
    8,
  )
  loft(
    tail,
    [
      // Fan the last two rings into a broad, upturned brush.
      [-2.19, 0.19, press.night ? .165 : .024, press.night ? .061 : .028],
      [-1.57, 0.065, press.night ? .345 : .098, press.night ? .215 : .089],
      [-1.22, -0.005, 0.121, 0.116],
      [-0.87, -0.024, 0.163, 0.149],
      [0.08, 0, 0.246, 0.278],
    ],
    (j, i) => (j === 0 || j === 2 ? plain(press, 'tail', bib, saffron) : j === 1 ? plain(press, 'tail', paper, saffron) : press.traits ? (i > 1 && i < 6 ? paper : saffron) : racing(j, i)),
    8,
  )
  trunk.endShadow()
  for (const s of sides) {
    // Feathered elbows tucked back along the rib cage; pale fingers hang free.
    trunk.beam(ochre, [s * 0.27, 0.023, 0.56], [s * 0.425, -0.243, 0.27], 0.136)
    trunk.beam(gold, [s * 0.425, -0.243, 0.27], [s * 0.384, -0.39, 0.77], 0.107)
    for (let i = 0; i < 3; i++) {
      const z = 0.19 - i * 0.14
      const torn = press.night && s === -1 && i === 1
      trunk.tri(
        i === 1 ? paper : bib,
        [s * 0.486, -0.234, z + 0.22],
        [s * 0.465, -0.09, z],
        [s * 0.49, torn ? -0.23 : -0.44, z - (torn ? 0.19 : 0.395)],
      )
    }
    trunk.beam(bib, [s * 0.384, -0.39, 0.77], [s * 0.32, -0.594, 0.974], 0.071)
  }
  // An S at rest. The base swings forward on takeoff; the beak stays level.
  neck.lathe(
    (i, j) => {
      const front = i === 0 || i === 5
      if (press.night) neck.surface = front && j >= 2 ? tile.display : tile.hide
      return j === 2 && !press.night ? plain(press, 'all', bib, front ? paper : saffron) : front ? paper : i === 2 || i === 3 ? plain(press, 'all', bib, saffron) : saffron
    },
    [
      [-0.09, 0.238, 0.262],
      [0.21, 0.183, 0.229, 0, 0.228],
      [0.48, 0.141, 0.145, 0, 0.356],
      [0.85, 0.129, 0.128, 0, 0.32],
      [1.09, 0.139, 0.163, 0, 0.421],
    ],
    6,
  )
  loft(
    head,
    [
      [-0.18, 0, 0.11, 0.127],
      [0, 0.023, 0.216, 0.223],
      [0.187, -0.016, 0.185, 0.191],
      [0.34, -0.05, 0.144, 0.107],
    ],
    (j, i) => (i === 2 || i === 3 ? paper : j === 1 ? bib : gold),
    6,
  )
  loft(
    head,
    [
      [0.24, -0.068, 0.165, 0.113],
      [0.54, -0.093, 0.127, 0.078],
      [0.609, -0.142, 0.085, 0.042],
    ],
    (j, i) => (j || i === 2 || i === 3 ? bib : ochre),
    6,
  )
  head.endShadow()
  if (press.night) head.surface = tile.hide
  for (const s of sides) {
    head.tri(bib, [0.12 * s, 0.164, 0.113], [0.077 * s, 0.08, -0.134], [0.095 * s, 0.253, -0.317])
  }
  head.surface = press.night ? tile.enamel : tile.hide
  eyes(head, [0.188, 0.03, 0.103], 0.084)
  return animal(press, {
    kind: 'gallimimus',
    trunk,
    neck,
    head,
    tail,
    height: 1.68,
    withers: [0, 0.143, 0.715],
    poll: [0, 1.061, 0.431],
    eyes: .103,
    rump: [0, 0, -0.63],
    rear: { x: 0.259, y: 1.68, z: -0.12, width: 0.218 },
    skin: saffron,
    sock: ochre,
    periods: [0.932, 0.485, 8],
    warn: 2.4,
    pose({ clip, time, wave, pulse, phase, alert, run, moving, hit, dazed, fall, eat, trunk, neck, tail, head }) {
      if (clip === 'warn') {
        // Lock the gaze over the hips. Only the breast and the very end
        // of the counterbalance move while the flock listens.
        trunk.rotation.set(-0.45, 0, 0)
        trunk.position.set(0, 1.76 + 0.008 * wave, 0)
        neck.rotation.set(0.078, 0, 0)
        head.rotation.set(0.49 + (press.night ? 0.22 * wave : 0), 0, 0)
        tail.rotation.set(0.38, -0.98 + (press.night ? 0.31 : 0.019) * wave, 0)
        return
      }
      if (clip === 'sleep') {
        // The neck laid back along the spine, the beak to the tail.
        neck.rotation.set(-1.7 + 0.014 * wave, 0.16, 0)
        head.rotation.set(1.7, Math.PI, 0)
        tail.rotation.set(-0.12 + 0.012 * wave, 0.5, 0)
        return
      }
      const dash = run ? 1 : 0
      const pitch = 0.182 - 0.42 * alert + 0.57 * dash + 0.81 * hit + 1.423 * eat + 0.78 * dazed + 0.4 * fall
      trunk.rotation.x += 0.091 * dash + 0.08 * hit + 0.33 * eat - 0.13 * alert
      trunk.position.y -= 0.054 * dash + 0.12 * eat
      const nod = (run ? 0.19 : moving ? 0.107 : 0.069) * pulse
      neck.rotation.set(pitch + nod, wave * (run ? 0.061 : 0.254) * (1 - alert), 0.053 * wave + 0.17 * dazed)
      head.rotation.set(
        -pitch + 0.54 * eat + 0.21 * hit + 0.13 * alert - 0.54 * nod + 0.085 * Math.sin(phase * 3) * eat,
        (0.41 + 0.19 * wave) * (1 - alert) * (1 - dash) - 0.46 * hit,
        0.1 * wave + 0.17 * alert,
      )
      if (press.night && (clip === 'idle' || clip === 'walk')) {
        // Peck with the beak, lifting the tail like a feeding bird.
        trunk.rotation.x = .35 + .02 * pulse
        neck.rotation.x = 1.53 + .22 * (eat - .85) + .027 * wave
        head.rotation.x = -1.29 + .065 * pulse
        head.rotation.y = .24 * wave
        // Counter the feeding sweep. Seen end-on, a vertical brush
        // directly above the beak looks like a second, raised head.
        tail.rotation.set(.235 + .11 * pulse, .64 * wave, .24 * wave)
        return
      }
      if (press.night && run) {
        // One look over the shoulder when the flock breaks away.
        const turn = 1 - Math.min(1, Math.max(0, (time - 0.45) / 0.36))
        neck.rotation.y -= turn * 0.94
        head.rotation.y -= turn * 1.19
        neck.rotation.x -= turn * 0.4
        head.rotation.x += turn * 0.4
      }
      tail.rotation.set(0.111 * wave - 0.131 * dash + 0.143 * alert, -0.205 * Math.sin(phase - 0.34), 0)
    },
  })
})
