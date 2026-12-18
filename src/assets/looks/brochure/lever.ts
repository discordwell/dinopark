import { Cut, cream, gold, ink, instance, paper, sea, tile, type V } from './ink.ts'

const coal = '#060b10', plate = '#698584', amber = '#ffc653'

/** Centre of the illuminated part of the moving handle, looking out along +Z. */
export function leverGrip(share: number): V {
  return [0, 1.52 - .78 * Math.min(1, Math.max(0, share)), .443]
}

// Four deep ferrules pressed into one hood. Cut the lit glass short of
// the rim, leaving a full black column between neighbours at 20 m.
function lens(m: Cut, x: number, y: number, lit: boolean) {
  m.surface = tile.leaflet
  m.panel(plate, x, y, .224, .275, .337)
  m.panel(coal, x, y, .229, .255, .311)
  m.surface = tile.lens
  const points = [[-.067,-.144],[.067,-.144],[.095,-.105],[.095,.105],
    [.067,.144],[-.067,.144],[-.095,.105],[-.095,-.105]] as const
  const p = (i: number): V => [x + points[i]![0], y + points[i]![1], .236]
  for (let i = 1; i < 7; i++) m.tri(lit ? '#ff1607' : '#172227',p(0),p(i),p(i+1))
  m.panel(lit ? '#ff6942' : '#334146', x-.017, y+.099, .24, .087, .023)
}

export function lever(m: Cut, packs: number) {
  m.surface = tile.leaflet
  m.box(ink, 0, .105, 0, 1.22, .21, .88)
  m.box(sea, 0, .37, -.115, .88, .47, .49)
  m.box(plate, 0, 1.32, -.137, 1.34, 1.66, .591)
  m.box(coal, 0, 1.95, -.113, 1.4, .44, .664)
  m.box(plate, 0, 2.16, -.031, 1.4, .08, .824)
  m.panel(coal, 0, 1.135, .163, 1.12, 1.15)
  for (let i = 0; i < 4; i++) lens(m, (i-1.5)*.34, 1.937, i < packs)

  // Porcelain rails and fluted boots. The crossbar slides down over
  // the two bright vee marks, uncovering the job's own lamp.
  for (const s of [-1,1]) {
    m.surface = tile.leaflet
    m.box(plate, s*.367, 1.13, .205, .123, 1.044, .076)
    m.panel(paper, s*.372, 1.13, .246, .038, .995)
    for (const y of [.654,1.612]) {
      m.panel(gold, s*.367, y, .253, .156, .08)
      m.panel(coal, s*.611, y, .168, .046, .051)
    }
    m.beam(coal, [s*.506,.54,.031], [s*.456,.2,.297], .101)
    m.surface = tile.lens
    m.panel('#85a39b',s*.374,1.132,.25,.069,.904)
    for (const y of [.61,1.663]) m.panel(amber, s*.594, y, .177, .106, .061)
  }
  // Small horn below the row. No red paint elsewhere on the box.
  m.surface = tile.leaflet
  m.panel(cream,-.159,1.302,.184,.076,.09)
  m.quad(cream,[-.138,1.26,.185],[-.014,1.2,.185],[-.014,1.41,.185],[-.138,1.35,.185])
  for (const x of [.074,.158]) for (const s of [-1,1])
    m.at([x,1.304+s*(x*.287+.018),.184],0,()=>m.panel(cream,0,0,0,.035,x*.64+.047),1,s*.41)
  m.surface = tile.lens
  const arrows = m.vertexCount
  for (const s of [-1,1]) for (const y of [.83,1.03]) m.at([s*.114,y,.17], 0, () =>
    m.panel('#cbbf97',0,0,0,.295,.071),1,s*.585)
  const pilot = m.vertexCount
  m.panel('#1a2a2b',0,1.558,.192,.499,.21)
  const root = m.finish(false)
  const paint = root.geometry.getAttribute('paint')

  const grip = new Cut(m.press)
  grip.surface = tile.leaflet
  grip.box(coal,0,0,.328,1.072,.249,.197)
  grip.surface = tile.lens
  grip.panel(amber,0,0,.429,1.036,.207)
  for (const s of [-1,1]) {
    for (const u of [.34,.421]) grip.at([s*u,0,.433],0,() =>
      grip.panel(coal,0,0,0,.046,.208),1,-s*.14)
  }
  grip.panel(coal,0,0,.435,.361,.239)
  grip.panel(paper,0,0,.439,.31,.214)
  const bar = grip.finish(false)
  const handle = bar.geometry.getAttribute('paint')
  const raised = handle.array.slice()
  bar.name = 'grip'
  root.add(bar)
  bar.position.y = leverGrip(0)[1]
  let steady = false
  return instance(root, { dead: 1, on: 1, hold: 1 }, (clip,t) => {
    const on = clip === 'on'
    bar.position.y = leverGrip(on ? 1 : clip === 'hold' ? t : 0)[1]
    if (steady === on) return
    steady = on
    for (let i = arrows; i < pilot; i++)
      paint.setXYZ(i, on ? .12 : 203/255, on ? .17 : 191/255, on ? .17 : 151/255)
    for (let i = pilot; i < paint.count; i++)
      paint.setXYZ(i, on ? 1 : 26/255, on ? 1 : 42/255, on ? .86 : 43/255)
    // Extinguish the invitation when the relay catches.
    for (let i = 0; i < handle.count; i++) {
      if (handle.getW(i) !== tile.lens || handle.getX(i) < .2) continue
      handle.setXYZ(i, on ? .3 : 1, on ? .23 : raised[i*4+1]!, on ? .1 : raised[i*4+2]!)
    }
    paint.needsUpdate = handle.needsUpdate = true
  })
}
