import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { cards } from '../../assets/looks/brochure/ui/cards.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import { OPENING_PLAN } from '../../core/data/opening.ts'
import { SPECIES } from '../../core/data/species.ts'
import { penPrice } from '../../core/view/builderView.ts'
import { SET } from '../../core/view/opening.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { ADVISOR_CSS } from '../../game/builder/advisor.ts'
import { money, PANEL_CSS } from '../../game/builder/panels.ts'
import park from '../../../docs/art/looks/brochure/pens/tunnel.glass-builder.png'
import { views } from './views.ts'
import './proof.css'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'in-place'
if (!views.includes(view)) throw Error('Unknown view')
const page = document.querySelector('main')!
page.className = view

function stamp(art: string, size: number) {
  return `<div style="width:${size}px">${art}</div>`
}

const rows: (keyof typeof icons)[][] = [
  ['inspect', 'inspectPen', 'remove', 'walk'],
  ['visitorCenter', 'lab', 'bunker', 'strongpoint'],
  ['station', 'platform', 'deck', 'glass'],
  ['tunnel', 1, 2, 3],
  ['gallimimus', 'diplodocus', 'stegosaurus', 'triceratops'],
  ['dilophosaurus', 'velociraptor', 'tyrannosaurus'],
]

function prints() {
  switch (view) {
    case 'advisor':
      return '<section>' + Object.values(advisor).map(a => `<div>${stamp(a, 160)}${stamp(a, 48)}</div>`).join('') + '</section>'
    case 'icons': {
      const tiles = rows.map(row =>
        '<div>' + row.map(k => `<div>${stamp(icons[k], 56)}${stamp(icons[k], 28)}</div>`).join('') + '</div>',
      ).join('')
      return `<section>${tiles}</section><section>${tiles}</section>`
    }
    case 'cards':
      return Object.values(cards).map(group =>
        '<section>' + Object.values(group).map(c => stamp(c, 216)).join('') + '</section>',
      ).join('')
    case 'emblem':
      return stamp(emblem[96], 288) + '<section>' + ['#fff5d5', '#123849', '#ed4034'].map(color =>
        `<div style="background:${color}">${stamp(emblem[96], 96)}${stamp(emblem[24], 24)}</div>`,
      ).join('') + '</section>'
    case 'in-place': {
      const tiles = Object.values(SPECIES).map(({ id, name }) =>
        `<button class="dp-tile${id === 'tyrannosaurus' ? ' on' : ''}">${icons[id]}<span class="nm">${name}</span><span class="pr">${money(penPrice(id, null))}</span></button>`,
      ).join('')
      const groups = ['Animals', 'Walk and viewing', 'Fences', 'Security', 'Buildings', 'Tools'].map((name, i) =>
        `<div class="dp-group"><button class="gh"><span>${name}</span>${i ? '▸' : '▾'}</button>${i ? '' : `<div class="dp-tiles">${tiles}</div>`}</div>`,
      ).join('')
      return `<style>${PANEL_CSS}${ADVISOR_CSS}
        .dp-tile .ic{width:28px;height:28px}
        .dp-advisor .face{border:none;width:48px;height:48px}
        .dp-top,.dp-advisor{left:55%}
        .dp-advisor{width:max-content}
        .dp-left{width:260px}
        .dp-tile{gap:4px}
        .dp-tile .nm{font-size:13px}
        .dp-group{margin-top:3px}
        .dp-group>button.gh{padding:5px 2px}
      </style><img alt="" src="${park}">
      <div class="dp-panel dp-left"><div class="dp-head"><b>Build</b><button class="fold">◂</button></div><div class="dp-body">${groups}</div></div>
      <div class="dp-panel dp-top"><div class="row">${stamp(emblem[24], 24)}<span class="round">Series A</span><span class="fig"><b>${money(102.5)}</b></span><button class="go">Open the park</button></div></div>
      <div class="dp-panel dp-right folded"><div class="dp-head"><b>Numbers</b><button class="fold">◂</button></div></div>
      <div class="dp-advisor"><div class="face">${advisor.dry}</div><div class="say react">${OWNER_LINES.underwhelmed}</div></div>`
    }
  }
}

// Compose one still at the game's opening mark, or a catalogue view in the map camera.
function consoleShot(night: boolean) {
  const look = night ? 'breach' : 'builder'
  const shop = lookStock(look)
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  page.append(renderer.domElement)
  renderer.setSize(night ? 320 : 960, night ? 180 : 540, false)
  const scene = new T.Scene()
  function add(name: AssetName, x: number, z: number, clip = 'idle') {
    const a = getAsset(name, assetSpec(name).size, 0, look)
    a.root.position.set(x, 0, z)
    scene.add(a.root)
    a.setPose(clip, 0.32)
    return a.root
  }
  const clip = params.get('clip') === 'dead' ? 'dead' : 'idle'
  const desk = add('bunker.console', 0, night ? -SET.console.v : 0, clip)
  let triangles = 0, draws = 0
  desk.traverseVisible((node) => {
    if (!(node instanceof T.Mesh)) return
    draws++
    triangles += node.geometry.getAttribute('position').count / 3
  })
  if (night) {
    const { spawn } = OPENING_PLAN
    const camera = new T.PerspectiveCamera(52, 16 / 9, 0.09, 34)
    camera.position.set(spawn.u, 1.64, -spawn.v)
    scene.add(camera, shop.atmosphere())
    add('opening.dome', 0, -SET.domeCentre)
    add('person.detail', SET.memberStage.u, -SET.memberStage.v).rotation.y = Math.PI
    camera.add(add('fp.hands', 0, 0, 'walk'))
    const lighting = createNightLight(new T.Vector2(320, 180), [{
      key: 'opening:console', asset: 'bunker.console', at: desk.position, facing: 0, clip, clipTime: 0,
      length: null, scale: 1, tint: 'none',
    }])
    lighting.frame(SET.domeLamps.map(({ u, v }, i) => ({
      key: 'lamp:opening:' + i, at: { x: u, y: 0, z: -v }, on: true, colour: 0xffffff,
    })), [], camera.position, 0.32)
    renderer.render(scene, camera)
  } else {
    const camera = new T.OrthographicCamera(-2.56, 2.56, 1.44, -1.44, 1, 720)
    camera.position.set(220, 0.79 + Math.sqrt(2 / 3) * 220, 220)
    camera.lookAt(0, 0.79, 0)
    renderer.setClearColor(0x75d6cb)
    scene.add(shadowPass([desk]).mesh)
    shop.setLights({ sun: [-0.49, 0.55, 0.71] })
    renderer.render(scene, camera)
  }
  page.dataset.cost = JSON.stringify({ triangles, draws, clip })
}

const proof = prints()
if (proof) page.innerHTML = proof
else consoleShot(view.endsWith('-breach'))
await Promise.all([...document.images].map(image => image.decode()))
window.__viewerReady = true
