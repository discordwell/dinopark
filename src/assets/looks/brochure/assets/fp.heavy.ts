import { Group } from 'three'
import { fpLengths } from '../../../firstperson/pose.ts'
import { Cut, define, equipment, gold, ink, loft, muzzleLight, nightOnly, paper, red, tile } from '../kit.ts'
import { carryHeavy, loadShell } from '../heavy.ts'

const iron = '#18232b',
  nickel = '#b3b8aa',
  steel = '#5b7277',
  walnut = '#84482e'
const { idle, walk, run, aim, fire, reload } = fpLengths
const lengths = { idle, walk, run, aim, fire, reload }

export default define(
  'fp.heavy',
  (press) => {
    if (!press.night) return nightOnly(press, lengths)
    const gun = new Group()
    const m = new Cut(press)
    m.surface = tile.leaflet
    // Deep, cut-away walnut stock with a rubber heel.
    loft(
      m,
      [
        [-0.046, 0.026, 0.047, 0.052],
        [0.041, 0.035, 0.041, 0.038],
        [0.11, 0.008, 0.031, 0.029],
        [0.171, 0.013, 0.049, 0.073],
        [0.307, 0.001, 0.054, 0.087],
        [0.338, 0.001, 0.054, 0.087],
      ],
      (j, i) => (j === 4 ? iron : i === 0 ? '#bf8657' : i === 6 ? '#572e24' : walnut),
    )
    m.box(walnut, 0, -0.026, 0.014, 0.047, 0.12, 0.057)
    m.box(steel, 0, -0.046, -0.072, 0.011, 0.015, 0.125)
    m.box(steel, 0, -0.019, -0.125, 0.012, 0.069, 0.014)
    // Broad flat top and twin cheeks around the single loading trough.
    m.box(iron, 0, 0.013, -0.139, 0.133, 0.076, 0.281)
    m.box('#03080e', 0, 0.053, -0.142, 0.095, 0.009, 0.197)
    for (const s of [-1, 1]) {
      m.box(steel, s * 0.057, 0.074, -0.141, 0.031, 0.069, 0.265)
      m.box(nickel, s * 0.066, 0.11, -0.125, 0.009, 0.006, 0.22)
      m.box(iron, s * 0.065, 0.059, -0.054, 0.026, 0.074, 0.046)
      m.box(steel, s * 0.051, 0.117, -0.02, 0.036, 0.058, 0.044)
      // Scraped cheek rails and three narrow vents deep in the block.
      m.at([s * 0.073, 0.072, -0.151], (s * Math.PI) / 2, () => {
        m.panel(iron, 0, 0, 0, 0.134, 0.051)
        m.panel(nickel, 0, 0.022, 0.001, 0.134, 0.007)
        for (let j = -1; j <= 1; j++) m.panel(steel, j * 0.033, -0.002, 0.002, 0.019, 0.027)
      })
      m.surface = tile.lens
      m.panel('#e5d297', s * 0.051, 0.13, 0.004, 0.014, 0.024)
      m.surface = tile.leaflet
    }
    // Thumb latch, and the mortise ahead of it.
    m.box(iron, 0, 0.075, -0.012, 0.086, 0.043, 0.061)
    m.box(nickel, 0, 0.093, 0.023, 0.033, 0.018, 0.075)
    for (let i = 0; i < 3; i++) m.box(iron, 0, 0.104, 0.02 + i * 0.013, 0.031, 0.006, 0.006)
    // A flared muzzle, two vermilion hoops and a reinforced collar.
    loft(
      m,
      [
        [-0.863, 0.06, 0.081, 0.079],
        [-0.831, 0.06, 0.083, 0.081],
        [-0.72, 0.06, 0.083, 0.081],
        [-0.699, 0.06, 0.058, 0.057],
        [-0.649, 0.06, 0.058, 0.057],
        [-0.62, 0.06, 0.058, 0.057],
        [-0.59, 0.06, 0.058, 0.057],
        [-0.56, 0.06, 0.058, 0.057],
        [-0.342, 0.06, 0.058, 0.057],
        [-0.327, 0.06, 0.07, 0.066],
        [-0.245, 0.06, 0.07, 0.066],
        [-0.221, 0.06, 0.065, 0.06],
      ],
      (j, i) => {
        m.surface = j === 4 || j === 6 ? tile.lens : tile.leaflet
        if (j === 4 || j === 6) return i === 0 ? red : i === 7 ? '#fa6639' : '#992b17'
        if (j === 0 || j === 8) return nickel
        if (j === 2 || j === 5 || j === 10) return iron
        return [steel, ink, iron, iron, iron, ink, steel, nickel][i]!
      },
    )
    m.box(iron, 0, 0.128, -0.742, 0.023, 0.082, 0.035)
    m.surface = tile.lens
    m.panel('#ff6521', 0, 0.161, -0.722, 0.018, 0.022)
    m.surface = tile.leaflet
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) m.box(iron, s * 0.068, 0.084, -0.81 + i * 0.036, 0.023, 0.076, 0.016)
      m.box(iron, 0, 0.126, -0.315 + i * 0.025, 0.053, 0.013, 0.012)
    }
    loft(
      m,
      [
        [-0.534, 0.008, 0.044, 0.019],
        [-0.497, -0.004, 0.055, 0.033],
        [-0.272, -0.003, 0.055, 0.036],
      ],
      walnut,
    )
    m.box(iron, 0, -0.058, -0.39, 0.052, 0.089, 0.078)
    m.box(steel, 0, -0.101, -0.39, 0.061, 0.016, 0.092)
    const muzzle = new Group()
    muzzle.name = 'muzzle'
    muzzle.position.set(0, 0.06, -0.864)
    muzzle.rotation.y = Math.PI
    gun.add(m.finish(false), muzzle)

    const round = new Cut(press)
    round.surface = tile.lens
    loft(
      round,
      [
        [-0.077, 0, 0.023, 0.023],
        [-0.069, 0, 0.031, 0.031],
        [0.032, 0, 0.031, 0.031],
        [0.062, 0, 0.031, 0.031],
        [0.063, 0, 0.035, 0.035],
        [0.072, 0, 0.035, 0.035],
      ],
      (j, i) => (j === 0 ? iron : j === 1 ? (i === 7 ? '#ff8050' : '#ca2714') : i === 0 ? paper : gold),
    )
    round.panel(iron, 0, 0, 0.073, 0.025, 0.025)
    round.panel(nickel, 0, 0, 0.074, 0.014, 0.014)
    const shell = round.finish(false)
    shell.name = 'shell'
    gun.add(shell)
    return equipment(gun, lengths, (clip, t) => {
      carryHeavy(gun, clip, t)
      const u = t / reload
      shell.visible = clip === 'reload' && u >= 0.19 && u < 0.84
      loadShell(shell.position, shell.visible ? t : reload)
    })
  },
  (clip, t) => (clip === 'fire' ? muzzleLight(t) : []),
)
