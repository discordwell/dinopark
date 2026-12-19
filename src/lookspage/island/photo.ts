import {
  terrains,
  tourRoute,
  walkRoute,
  zoneCentre,
  type IslandPiece,
  type Terrain,
  type IslandVariant,
} from '../../assets/looks/brochure/island/index.ts'
import { settings, settingPin, type Setting } from '../../assets/looks/brochure/island/icons.ts'
import { keep } from '../../assets/looks/brochure/island/sign.ts'
import { stageAt, type Zone } from './scene.ts'
import {
  board,
  buildRow,
  catalogue,
  header,
  label,
  pack,
  prey,
  put,
  samples,
  samplesOnPaper,
  title,
  useSwitch,
} from './paper.ts'
import type { View } from './views.ts'

// Static swatch of islandGround(2), landing 33, town 23. The proof has
// no dependency on either game lane or the simulation's random stream.
const seed = 'bsfshbbf' + 'sfsggggf' + 'sffgfggg' + 'gsfggbbf' + 'ssgsffbg' + 'ffbbshbg'
const terrain = (i: number) => terrains.find((t) => t[0] === seed[i])!
const centre = (i: number) => zoneCentre(i % 8, Math.floor(i / 8))
const middle = { x: 1440, z: 720 }
const district = [33, 34, 35, 26, 25, 27, 28, 18, 17, 19, 20, 36]
const near: Partial<Record<View, number>> = {
  grass: 19,
  forest: 18,
  scrub: 10,
  beach: 30,
  high: 45,
  landing: 33,
  unpack: 33,
  runway: 33,
  town: 23,
  hotel: 30,
  services: 15,
  stalls: 19,
  safari: 19,
  focus: 19,
}
const layouts = ['settings', 'signs', 'switches', 'bar', 'stock']
const keyFor = (view: View) => near[view.replace('-built', '') as View]
function resort(z: Zone, x: number, v: number, full = false) {
  z.reserve(x, v, 78, 64)
  z.piece('resort', x, v, { full })
}
function flight(z: Zone, big: boolean, unpack = false) {
  z.reserve(0, -56, 355, 106)
  z.reserve(109, -19, 50, 50)
  z.piece(big ? 'runway' : 'airstrip', 0, -78)
  z.piece('control', 116, -23)
  z.piece('plane', -50, -78, { runway: big }, Math.PI / 2, 0.08)
  if (!big)
    for (let i = 0; i < (unpack ? 2 : 3); i++) {
      const x = -75 + i * 36
      z.piece('crate', x, -24, { name: z.far ? undefined : ['Fig', 'Juno', 'Bramble'][i + Number(unpack)] })
    }
  resort(z, -116, 40, big)
  if (unpack) {
    z.pen(36, 47, 'velociraptor')
    const a = z.add(z.at, 'crate', 18, 36, { name: 'Fig' }, 0, 1.1, (a, t) => a.setPose('open', (t % 2.7) / 5))
    a.scale.setScalar(1.5)
  } else if (big) z.pen(-4, 44, 'velociraptor')
}
// Follow each segment in order, with a separate time offset per visitor.
function traveller(z: Zone, jeep: boolean, i: number) {
  const points = jeep ? tourRoute : walkRoute
  z.add(z.at, jeep ? 'jeep' : 'walker', 0, 0, jeep ? {} : { outfit: i % 12 }, 0, 0.4, (a, t) => {
    const max = points.length - 1
    const s = (i * 0.72 + t * (jeep ? 0.34 : 0.175)) % (jeep ? max : 2 * max)
    const u = s > max ? 2 * max - s : s,
      j = Math.min(max - 1, Math.floor(u))
    const [x, v] = points[j]!,
      [b, c] = points[j + 1]!
    a.root.position.x = z.at.x + x + (b - x) * (u - j)
    a.root.position.z = z.at.z + v + (c - v) * (u - j)
    a.root.rotation.y = Math.atan2(b - x, c - v) + (s > max ? Math.PI : 0)
    if (!jeep) a.setPose('walk', t * 0.39 + i * 0.15)
  })
}
function use(z: Zone, k: Setting, populated = false) {
  switch (k) {
    case 'locked':
      z.piece('locked', 0, 0)
      z.reserve(0, 47, 320, 22)
      z.reserve(-10, 0, 21, 170)
      z.pen(-54, 5)
      z.pen(34, 5, 'velociraptor')
      z.pen(124, -7, 'triceratops')
      break
    case 'tours':
      z.reserve(0, 0, 300, 165)
      z.piece('track', 0, 0)
      z.piece('shed', -136, -28)
      traveller(z, true, 3)
      traveller(z, true, 7)
      z.herd('gallimimus', 12, -15, populated ? 12 : 6, 23)
      if (populated) z.herd('velociraptor', 42, 37, 6, 22)
      break
    case 'roam':
      z.reserve(0, 12, 326, 90)
      z.piece('roam', 0, 0)
      for (let i = 0; i < 8; i++) traveller(z, false, i)
      z.herd('triceratops', -16, -30, 4, 42)
      break
    case 'hunt':
      z.reserve(-80, -27, 92, 58)
      z.piece('lodge', -102, -26)
      z.piece('fuel', -58, -30)
      z.herd('velociraptor', -25, 33, 6, 25)
      z.herd('gallimimus', 47, -11, 7, 25)
      break
  }
}
function pin(z: Zone, k: Setting) {
  const s = z.far ? 21 : 36
  put(z.p.x + 55 * (z.far ? 1 : 5) - s / 2, z.p.y + 7 * (z.far ? 1 : 5) - s / 2, s, s, settingPin(k), 4)
}
function busy(z: Zone, n: number) {
  const k = settings[n % 4]!
  const { x, y } = z.p
  if (n === 0) flight(z, true)
  else use(z, k, true)
  if (n === 4 || n === 8) resort(z, -136, -16, n === 4)
  if (n === 2 || n === 10) z.reserve(-100, 65, 72, 80)
  if (n === 6) z.reserve(77, 68, 55, 50)
  if (n % 4 === 3) z.reserve(100, 56, 86, 58)
  if (n === 4 || n === 8) z.reserve(0, 91, 320, 22)
  if (n === 2) z.piece('stable', -102, 54)
  if (n === 10) z.piece('guestShelter', -98, 60)
  if (n === 6) z.piece('restaurant', 77, 68)
  if (n % 4 === 3) z.piece('field', 100, 56, { grown: n === 7 })
  if (n % 4 === 1) z.piece('station', -140, 73)
  if (n === 4 || n === 8) z.piece(n === 4 ? 'fence' : 'moat', 0, 91)
  pin(z, k)
  if (k === 'locked')
    board(x, y, n ? { kind: 'triceratops', n: 1, delta: 0 } : null, n ? null : { ...pack(6), delta: 0 }, 5)
  if (k === 'tours') board(x, y, prey(12, n === 1 ? 1 : -1), pack(6, n === 5 ? 3 : 0), 3)
  if (k === 'roam') board(x, y, { kind: 'triceratops', n: 4, delta: 1 }, null, 5)
  if (k === 'hunt') board(x, y, prey(7, -1), pack(6, n === 7 ? 2 : 0), 2)
}

function services(z: Zone) {
  z.reserve(0, 0, 328, 212)
  z.piece('fence', 0, 105)
  z.piece('moat', 0, 82)
  z.piece('station', -114, -45)
  z.piece('armoury', -35, -45)
  z.piece('guestShelter', 47, -45)
  z.piece('guestEscape', 150, -45, { boat: true }, Math.PI / 2)
  z.piece('guestEscape', -115, 30)
  z.piece('field', 0, 24)
  z.piece('field', 98, 24, { grown: true })
}
function detail(z: Zone, v: View) {
  if (v === 'landing' || v === 'unpack' || v === 'runway') flight(z, v === 'runway', v === 'unpack')
  if (v === 'hotel') {
    resort(z, -80, 0)
    resort(z, 80, 0, true)
  }
  if (v === 'services') services(z)
  if (v === 'stalls') {
    z.reserve(0, 0, 318, 167)
    z.piece('stable', -103, 0)
    z.piece('restaurant', 0, 0)
    z.piece('lodge', 89, 0)
    z.piece('fuel', 132, 0)
  }
  if (v === 'safari') {
    z.herd('gallimimus', -79, -33, 12, 27)
    z.herd('velociraptor', 79, -39, 6, 25)
    z.herd('triceratops', 34, 50, 5, 50)
  }
  if (v === 'focus') {
    use(z, 'tours', true)
    const { x, y } = z.p
    board(x - 151, y - 85, prey(12, -1), pack(6, 3), 3, 1.7)
    put(x - 235, y - 29, 156, 28, keep(null, 8))
    useSwitch(x + 103, y + 41, 'tours')
  }
  if (!v.endsWith('-built')) return
  const k = ({ grass: 'tours', forest: 'hunt', scrub: 'locked', beach: 'locked', high: 'roam' } as const)[z.terrain]
  use(z, k, true)
  if (k === 'locked') {
    resort(z, -136, -28, true)
    z.piece('fence', 0, 97)
    z.reserve(0, 97, 330, 12)
  } else {
    z.pen(z.terrain === 'high' ? 119 : -138, 60)
  }
  if (k === 'hunt') z.reserve(102, 57, 86, 58)
  if (k === 'roam') z.reserve(-94, 64, 72, 80)
  if (k === 'hunt') z.piece('field', 102, 57, { grown: true })
  if (k === 'roam') z.piece('stable', -94, 45)
}
function swatches(stage: ReturnType<typeof stageAt>, v: View) {
  if (v === 'signs') {
    samplesOnPaper()
    samples.forEach(([t], i) =>
      stage.zone(stage.toWorld(250 + 390 * (i % 3), 166 + 209 * Math.floor(i / 3)), t, i, 'ours').finish(),
    )
  }
  if (v === 'settings') {
    title(640, 51, 'On the land', true)
    settings.forEach((k, i) => {
      const x = 223 + i * 278,
        y = 142
      const z = stage.zone(stage.toWorld(x, y), 'grass', 12, 'ours')
      use(z, k)
      pin(z, k)
      z.finish()
      label(x, y + 78, ['Locked', 'Tours', 'Roam', 'Hunt'][i]!)
    })
    title(640, 290, 'Loose animals')
    for (const [i, kind] of (['gallimimus', 'velociraptor', 'triceratops'] as const).entries()) {
      const x = 310 + 330 * i,
        y = 381
      const z = stage.zone(stage.toWorld(x, y), 'grass', 19, 'ours')
      z.reserve(0, 0, 360, 240)
      z.herd(kind, 0, 0, [12, 6, 4][i]!, kind === 'triceratops' ? 49 : 37)
      z.finish()
      label(x, y + 70, ['Twelve gallimimus', 'Six raptors', 'Four triceratops'][i]!)
    }
    title(640, 535, 'At the boundary')
    const states = ['wild', 'ours', 'hover', 'selected', 'refused', 'glow'] as const
    states.forEach((k, i) => {
      const x = 125 + 206 * i,
        y = 633
      const z = stage.zone(
        stage.toWorld(x, y),
        terrains[Math.min(4, i)]!,
        i,
        k === 'ours' || k === 'selected' ? 'ours' : 'wild',
        k === 'wild' || k === 'ours' ? undefined : k,
      )
      z.finish()
      label(x, y + 87, ['Wild', 'Ours', 'Under the pointer', 'Selected', 'Not next to ours', 'High land'][i]!)
    })
  }
  if (v === 'switches') {
    title(640, 94, 'Settings', true)
    settings.forEach((k, i) => useSwitch(353 + 574 * (i % 2), 265 + Math.floor(i / 2) * 274, k))
    label(640, 708, 'Pay once. Earn each month.')
  }
  if (v === 'bar') {
    title(640, 82, 'Build', true)
    for (let i = 0; i < 3; i++)
      buildRow(
        151 + i * 92,
        Array.from({ length: i === 2 ? 4 : 5 }, (_, j) => 5 * i + j),
        204,
      )
    title(640, 485, 'Themed pens')
    terrains.forEach((t, i) => {
      const x = 166 + 237 * i,
        y = 609
      const z = stage.zone(stage.toWorld(x, y), t, i, 'ours')
      z.pen(0, 0)
      z.finish()
      label(x, 703, ['Grass', 'Forest', 'Scrub', 'Beach', 'High land'][i]!)
    })
  }
  if (v === 'stock') {
    const stock: [IslandPiece, string, IslandVariant?][] = catalogue.map(([key, word], i) => [
      key,
      word,
      i === 5 ? { boat: true } : {},
    ])
    stock.push(
      ['field', 'After two months', { grown: true }],
      ['resort', 'Full', { full: true }],
      ['lodge', 'Lodge'],
      ['fuel', 'Fuel'],
      ['shed', 'Jeep shed'],
      ['jeep', 'Jeep'],
    )
    title(640, 58, 'At island scale', true)
    for (const [i, [k, word, o]] of stock.entries()) {
      const x = 150 + 245 * (i % 5),
        y = 150 + 168 * Math.floor(i / 5)
      const z = stage.zone(stage.toWorld(x, y), 'grass', 12, 'ours')
      z.reserve(0, 0, 360, 240)
      z.piece(k, 0, k === 'fence' || k === 'moat' ? 92 : 0, o)
      z.finish()
      label(x, y + 67, word)
    }
  }
}
export function photograph(view: View, live: boolean) {
  const whole = view === 'arrival' || view === 'settled'
  const key = keyFor(view)
  const half = whole || layouts.includes(view) ? 1000 : ['hotel', 'stalls', 'unpack'].includes(view) ? 118 : 200
  const stage = stageAt(key === undefined ? middle : centre(key), half)
  if (layouts.includes(view)) swatches(stage, view)
  else {
    stage.add(middle, 'sea', 0, 0, {}, 0, -0.04)
    for (let i = 0; i < 48; i++) {
      const q = centre(i),
        p = stage.toScreen(q)
      const extent = 87000 / half
      if (p.x < -extent || p.x > 1280 + extent || p.y < -extent * 0.5 || p.y > 800 + extent * 0.67) continue
      const n = district.indexOf(i),
        land =
          i === 23
            ? 'town'
            : whole
              ? (view === 'arrival' ? i === 33 : n >= 0)
                ? 'ours'
                : 'wild'
              : i === key && !(terrains as readonly string[]).includes(view)
                ? 'ours'
                : 'wild'
      const z = stage.zone(q, terrain(i), i, land)
      if (i === 23) {
        z.reserve(0, 0, 325, 214)
        z.piece('town', 0, 0)
      } else if (view === 'arrival' && i === 33) flight(z, false)
      else if (view === 'settled' && n >= 0) busy(z, n)
      else if (i === key) detail(z, view)
      z.finish()
    }
    if (whole) header(view === 'arrival')
  }
  return stage.render(live)
}
