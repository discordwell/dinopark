import { define, Cut, badge, blue, gold, ink, instance, lemon, paper, PI, red, tau, tile } from '../kit.ts'
import { guestOutfits } from '../guests.ts'
import * as T from 'three'

const shirts = [
  red, lemon, blue, '#ff3583',
  '#02c9c6', '#ff4f2c', '#e22f67', '#397dfc',
  '#ff9625', '#339dff', '#765bdb', '#ffbf12',
]

// Night print reserves scarlet for alarms. Keep the values of the cloth
// without triggering the signal ink, even on the red cap.
function fabric(hex: string, night: boolean) {
  if (!night) return hex
  const n = parseInt(hex.slice(1), 16)
  const value = Math.round(.3 * (n >> 16) + .59 * ((n >> 8) & 255) + .11 * (n & 255))
  return '#' + value.toString(16).padStart(2, '0').repeat(3)
}

export default define('person.guest', (press, variant) => {
  const outfit = Math.abs(variant % guestOutfits)
  const v = outfit % 4
  const skin = ['#fcac71', '#98583f', '#ffd099', '#c87749'][v]!
  const shirt = fabric(shirts[outfit]!, press.night)
  const trim = fabric([lemon, '#ff6042', gold, blue][v]!, press.night)
  const hair = ['#743924', '#342639', '#965028', '#422039'][v]!
  const root = new T.Group(), figure = new T.Group()
  root.add(figure)
  const m = new Cut(press)
  // Same per-instance ink channel as bare limbs. Only the coloured panels
  // pick it up, so faces, hat ribbons and bags stay separate in the batch.
  m.surface = tile.skin
  m.lathe(shirt, [[.68, .277, .204], [1.13, .31, .218], [1.3, .245, .165]], 6)
  for (const s of [-1, 1]) m.box(shirt, s * .26, 1.127, 0, .196, .28, .293)
  m.surface = tile.enamel
  m.post(skin, 0, 1.46, .004, .195, .41, .213, 6)
  m.box(hair, 0, 1.552, -.118, .359, .294, .198)
  for (const s of [-1, 1]) {
    m.panel(ink, s * .072, 1.51, .18, .043, .052)
    m.panel(paper, s * .299, 1.041, .148, .11, .045)
  }
  if (v === 1) {
    // A high knot, terry headband and a sun visor.
    m.post(hair, 0, 1.67, -.025, .225, .18, .186, 6)
    m.post(hair, 0, 1.788, -.1, .141, .17, .093, 6)
    m.surface = tile.skin
    m.box(shirt, 0, 1.627, .107, .485, .092, .282)
    m.surface = tile.enamel
    m.panel(paper, 0, 1.623, .249, .47, .033)
  } else {
    // Peaked cap, broad straw sun hat (the one on the bench), bucket hat.
    const w = v === 2 ? .365 : v === 3 ? .346 : .29
    const sectors = v === 0 ? 6 : 8
    m.surface = v === 2 ? tile.enamel : tile.skin
    const crown = v === 2 ? trim : shirt
    m.lathe(crown, [[1.628, w, v ? .249 : .161, 0, v ? 0 : .1],
      [1.717, .253, .227], [1.865, v === 3 ? .244 : .163, .17]], sectors)
    m.surface = tile.enamel
    m.lathe(v === 2 ? ink : paper, [[1.718, .26, .235], [1.772, .254, .228]], sectors, false)
    if (v === 2) m.label(badge, 0, 1.75, .237, .121, .114)
  }
  if (v === 0 || v === 2) {
    m.box(trim, 0, 1.015, -.198, .346, .393, .109)
    m.panel(paper, 0, 1.077, -.254, .33, .078)
  } else {
    m.lathe(paper, [[.831, .297, .218], [.925, .303, .222]], 6, false)
  }
  m.shadowShape((c) => {
    c.box(ink, 0, 1.05, 0, 0.54, 0.74, 0.29)
    c.box(ink, 0, 1.6, 0, 0.36, 0.46, 0.31)
  })
  const torso = m.finish()
  torso.name = 'shirt' + v
  torso.userData.skin = parseInt(shirt.slice(1), 16)
  figure.add(torso)
  const a = new Cut(press),
    b = new Cut(press)
  a.surface = b.surface = tile.skin
  a.box(skin, 0, -0.275, 0.012, 0.137, 0.51, 0.148)
  b.box(skin, 0, -0.525, 0, 0.146, 0.33, 0.152)
  b.surface = tile.enamel
  b.box('#176e98', 0, -0.18, 0, 0.217, 0.365, 0.307)
  b.box(paper, 0, -0.699, 0.041, 0.181, 0.151, 0.283)
  a.shadowShape((c) => c.panel(ink, 0, -0.26, 0, 0.16, 0.52))
  b.shadowShape((c) => c.panel(ink, 0, -0.39, 0, 0.23, 0.78))
  const armPart = a.finish(),
    legPart = b.finish()
  const limbs = [-1, 1].map((s) => {
    const arm = s === 1 ? armPart : armPart.clone(),
      leg = s === 1 ? legPart : legPart.clone()
    arm.name = 'arm'
    leg.name = 'leg'
    arm.userData.skin = leg.userData.skin = parseInt(skin.slice(1), 16)
    figure.add(arm, leg)
    arm.position.set(s * 0.246, 1.17, 0)
    leg.position.set(s * 0.118, 0.779, 0)
    return { s, arm, leg }
  })
  figure.scale.set(0.91, 0.9, 0.76)
  return instance(root, { idle: 2, walk: 0.92, run: 0.58, death: 1, wave: 1.4, panic: 0.62, flee: 0.48, sit: 2, hold: 1 }, (clip, t) => {
    const flee = clip === 'flee'
    // Enlarge only the flight pose on the day plan. Same silhouette,
    // six shared draws, no change to the batch key or walking scale.
    const rush = flee && !press.night ? 1.3 : 1
    figure.scale.set(.91*rush,.9*rush,.76*rush)
    const running = flee || clip === 'run' || clip === 'panic'
    const walking = running || clip === 'walk'
    const stride = walking ? Math.sin((tau * t) / (flee ? 0.48 : clip === 'panic' ? 0.62 : running ? 0.58 : 0.92)) : 0
    const fall = clip === 'death' ? Math.min(1, Math.max(0, t)) : 0
    figure.rotation.x = fall * PI * 0.5 + (flee ? 0.32 : running ? 0.14 : 0)
    figure.position.y = flee ? rush * (0.06 + 0.09 * stride * stride) : fall * 0.22
    torso.position.y = -0.06 * stride * stride
    torso.rotation.y = 0.14 * stride
    torso.rotation.z = press.night ? 0.012 : 0.018 * (1 - fall) * Math.sin(PI * t)
    for (const { s, arm, leg } of limbs) {
      // One hand up to keep the hat, the other flung out for balance.
      // Counter-rotate the legs under the forward lean.
      if (flee) {
        leg.rotation.x = -0.32 + s * stride * 1.01
        leg.position.y = 0.78 - 0.16 * stride * stride
        arm.rotation.x = s === 1 ? -0.39 : 0.68 + 0.53 * stride
        arm.rotation.z = s === 1 ? 2.72 + 0.18 * stride : -1.32 + 0.41 * stride
        continue
      }
      // R439: a child on a seat, its legs before it; on a swing they are drawn in as it goes back and stretched as it goes forward, and its hands are on the ropes.
      if (clip === 'sit' || clip === 'hold') {
        leg.position.y = 0.78
        leg.rotation.x = clip === 'sit' ? -1.32 + 0.05 * s * Math.sin(PI * t) : -1.02 - 0.58 * t
        arm.rotation.x = clip === 'sit' ? -0.62 : -0.2
        arm.rotation.z = s * (clip === 'sit' ? 0.05 : 2.78)
        continue
      }
      leg.rotation.x = s * (running ? 0.76 : 0.44) * stride
      leg.position.y = 0.78 - 0.063 * stride * stride
      arm.rotation.x = -s * (running ? 0.94 : 0.54) * stride - 0.13
      const raised = clip === 'panic' || (clip === 'wave' && s > 0)
      arm.rotation.z =
        s * (raised ? 2.49 + 0.37 * Math.sin((tau * t) / (clip === 'wave' ? 0.7 : 0.31)) : 0.09)
    }
  })
})
