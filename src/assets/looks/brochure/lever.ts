import { Cut, cream, gold, ink, instance, paper, sea, tile, type V } from './ink.ts'

const coal = '#060b10',
  plate = '#698584',
  amber = '#ffc653'

/** Centre of the illuminated part of the moving handle, looking out along +Z. */
export function leverGrip(share: number): V {
  return [0, 1.52 - 0.78 * Math.min(1, Math.max(0, share)), 0.443]
}

// Four deep ferrules pressed into one hood. Cut the lit glass short of
// the rim, leaving a full black column between neighbours at 20 m.
function lens(m: Cut, x: number, y: number, lit: boolean) {
  m.surface = tile.leaflet
  m.panel(plate, x, y, 0.224, 0.275, 0.337)
  m.panel(coal, x, y, 0.229, 0.255, 0.311)
  m.surface = tile.lens
  const points = [
    [-0.067, -0.144],
    [0.067, -0.144],
    [0.095, -0.105],
    [0.095, 0.105],
    [0.067, 0.144],
    [-0.067, 0.144],
    [-0.095, 0.105],
    [-0.095, -0.105],
  ] as const
  const p = (i: number): V => [x + points[i]![0], y + points[i]![1], 0.236]
  for (let i = 1; i < 7; i++) m.tri(lit ? '#ff1607' : '#172227', p(0), p(i), p(i + 1))
  m.panel(lit ? '#ff6942' : '#334146', x - 0.017, y + 0.099, 0.24, 0.087, 0.023)
}

export function lever(m: Cut, packs: number) {
  m.surface = tile.leaflet
  m.box(ink, 0, 0.105, 0, 1.22, 0.21, 0.88)
  m.box(sea, 0, 0.37, -0.115, 0.88, 0.47, 0.49)
  m.box(plate, 0, 1.32, -0.137, 1.34, 1.66, 0.591)
  m.box(coal, 0, 1.95, -0.113, 1.4, 0.44, 0.664)
  m.box(plate, 0, 2.16, -0.031, 1.4, 0.08, 0.824)
  m.panel(coal, 0, 1.135, 0.163, 1.12, 1.15)
  for (let i = 0; i < 4; i++) lens(m, (i - 1.5) * 0.34, 1.937, i < packs)

  // Porcelain rails and fluted boots. The crossbar slides down over
  // the two bright vee marks, uncovering the job's own lamp.
  for (const s of [-1, 1]) {
    m.surface = tile.leaflet
    m.box(plate, s * 0.367, 1.13, 0.205, 0.123, 1.044, 0.076)
    m.panel(paper, s * 0.372, 1.13, 0.246, 0.038, 0.995)
    for (const y of [0.654, 1.612]) {
      m.panel(gold, s * 0.367, y, 0.253, 0.156, 0.08)
      m.panel(coal, s * 0.611, y, 0.168, 0.046, 0.051)
    }
    m.beam(coal, [s * 0.506, 0.54, 0.031], [s * 0.456, 0.2, 0.297], 0.101)
    m.surface = tile.lens
    m.panel('#85a39b', s * 0.374, 1.132, 0.25, 0.069, 0.904)
    for (const y of [0.61, 1.663]) m.panel(amber, s * 0.594, y, 0.177, 0.106, 0.061)
  }
  // Keep the whole horn below the raised handle, even looking down at
  // the grip from inside reach. No red paint elsewhere on the box.
  m.surface = tile.leaflet
  m.panel(cream, -0.159, 1.218, 0.184, 0.076, 0.09)
  m.quad(cream, [-0.138, 1.176, 0.185], [-0.014, 1.116, 0.185], [-0.014, 1.326, 0.185], [-0.138, 1.266, 0.185])
  for (const x of [0.074, 0.158])
    for (const s of [-1, 1])
      m.at(
        [x, 1.22 + s * (x * 0.287 + 0.018), 0.184],
        0,
        () => m.panel(cream, 0, 0, 0, 0.035, x * 0.64 + 0.047),
        1,
        s * 0.41,
      )
  m.surface = tile.lens
  const arrows = m.vertexCount
  for (const s of [-1, 1])
    for (const y of [0.752, 0.952])
      m.at([s * 0.114, y, 0.17], 0, () => m.panel('#cbbf97', 0, 0, 0, 0.295, 0.071), 1, s * 0.585)
  const pilot = m.vertexCount
  m.panel('#1a2a2b', 0, 1.558, 0.192, 0.499, 0.21)
  const root = m.finish(false)
  const paint = root.geometry.getAttribute('paint')

  const grip = new Cut(m.press)
  grip.surface = tile.leaflet
  grip.box(coal, 0, 0, 0.328, 1.072, 0.249, 0.197)
  grip.surface = tile.lens
  grip.panel(amber, 0, 0, 0.429, 1.036, 0.207)
  for (const s of [-1, 1]) {
    for (const u of [0.34, 0.421])
      grip.at([s * u, 0, 0.433], 0, () => grip.panel(coal, 0, 0, 0, 0.046, 0.208), 1, -s * 0.14)
  }
  grip.panel(coal, 0, 0, 0.435, 0.361, 0.239)
  grip.panel(paper, 0, 0, 0.439, 0.31, 0.214)
  const bar = grip.finish(false)
  const handle = bar.geometry.getAttribute('paint')
  const raised = handle.array.slice()
  bar.name = 'grip'
  root.add(bar)
  bar.position.y = leverGrip(0)[1]
  let steady = false
  return instance(root, { dead: 1, on: 1, hold: 1 }, (clip, t) => {
    const on = clip === 'on'
    bar.position.y = leverGrip(on ? 1 : clip === 'hold' ? t : 0)[1]
    if (steady === on) return
    steady = on
    for (let i = arrows; i < pilot; i++)
      paint.setXYZ(i, on ? 0.12 : 203 / 255, on ? 0.17 : 191 / 255, on ? 0.17 : 151 / 255)
    for (let i = pilot; i < paint.count; i++)
      paint.setXYZ(i, on ? 1 : 26 / 255, on ? 1 : 42 / 255, on ? 0.86 : 43 / 255)
    // Extinguish the invitation when the relay catches.
    for (let i = 0; i < handle.count; i++) {
      if (handle.getW(i) !== tile.lens || handle.getX(i) < 0.2) continue
      handle.setXYZ(i, on ? 0.3 : 1, on ? 0.23 : raised[i * 4 + 1]!, on ? 0.1 : raised[i * 4 + 2]!)
    }
    paint.needsUpdate = handle.needsUpdate = true
  })
}
