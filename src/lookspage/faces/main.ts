import * as T from 'three'
import model from '../../assets/looks/brochure/assets/person.detail.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { detail, stationFrame } from '../../assets/looks/brochure/ui/detail.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { money, PANEL_CSS } from '../../game/builder/panels.ts'
import station from '../../../docs/art/looks/brochure/buildings/station.security-builder.png'
import grab from '../../../docs/art/looks/brochure/opening/scene-grab.png'
import { views } from './views.ts'
import './proof.css'

const page = document.querySelector('main')!
const view = new URLSearchParams(location.search).get('view') ?? 'day'
if (!views.includes(view)) throw Error('Unknown view')
page.className = view

function stamp(art: string, size = 96) {
  return `<div class="face" style="width:${size}px">${art}</div>`
}

// One orthographic exposure for all six. Crop the strip into pairs without
// changing focal length, relative build, the uniform or the idle pose.
function lineup() {
  const renderer = new T.WebGLRenderer({ antialias: true })
  const w = 156, h = 192, scale = 270
  const stride = w + 36
  const width = stride * ROSTER.length
  renderer.setSize(width, h, false)
  renderer.setClearColor(0xffda94)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(0, width / scale, h / scale, 0, 1, 8)
  camera.position.z = 4
  lookStock('builder').setLights({ sun: [-0.49, 0.55, 0.71] })
  ROSTER.forEach((_, i) => {
    const guard = model.make(i, 'builder')
    const left = i === 2 || i === 4
    guard.setPose('idle', left ? 1.28 : 0)
    guard.root.position.set((i + .5) * stride / scale, -1.10, 0)
    scene.add(guard.root)
  })
  renderer.render(scene, camera)
  page.innerHTML = ROSTER.map((name, i) =>
    `<section><div>${stamp(detail[i]!.day)}${name}</div><canvas width="${w}" height="${h}"></canvas></section>`,
  ).join('')
  page.querySelectorAll('canvas').forEach((crop, i) =>
    crop.getContext('2d')!.drawImage(renderer.domElement, stride * i + 18, 0, w, h, 0, 0, w, h),
  )
  renderer.dispose()
}

function builder() {
  // The live panel styles, existing controls and roster copy. The game
  // supplies the name separately so the same frame fits every assignment.
  page.innerHTML = `<style>${PANEL_CSS}</style><img alt="" src="${station}">
    <div class="dp-panel dp-left folded"><div class="dp-head"><b>Build</b><button class="fold">▸</button></div></div>
    <div class="dp-panel dp-top"><div class="row"><div style="width:24px">${emblem[24]}</div><span class="round">Series A</span><span class="fig"><b>${money(102.5)}</b></span><button class="go">Open the park</button></div></div>
    <div class="dp-panel dp-right folded"><div class="dp-head"><b>Numbers</b><button class="fold">◂</button></div></div>
    <aside>${stationFrame}${stamp(detail.Okafor.day)}<strong>${ROSTER[0]}</strong></aside>`
}

// The opening photograph was taken at 320 × 180 and stored at 3×.
// Stamp the HUD into that same low-resolution frame before enlargement.
async function breach() {
  const frame = document.createElement('canvas')
  frame.width = 320
  frame.height = 180
  page.append(frame)
  const ctx = frame.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const scene = new Image(), guard = new Image()
  scene.src = grab
  guard.src = 'data:image/svg+xml,' + encodeURIComponent(detail.Okafor.hit)
  await Promise.all([scene.decode(), guard.decode()])
  ctx.drawImage(scene, 0, 0, 320, 180)
  ctx.drawImage(guard, 7, 133, 40, 40)
}

switch (view) {
  case 'day':
    page.innerHTML = '<section>' + ROSTER.map((name, i) =>
      `<div>${stamp(detail[i]!.day)}<div class="row">${stamp(detail[i]!.day, 40)}${name}</div></div>`,
    ).join('') + '</section>'
    break
  case 'night':
    for (const state of ['night', 'hit', 'lost'] as const) {
      page.insertAdjacentHTML('beforeend', '<section>' + ROSTER.map((_, i) => {
        const art = detail[i]![state]
        return '<div>' + stamp(art) + stamp(art, 40) + '</div>'
      }).join('') + '</section>')
    }
    break
  case 'lineup': lineup(); break
  case 'in-place-day': builder(); break
  case 'in-place-night': await breach(); break
}
await Promise.all([...document.images].map(image => image.decode()))
window.__viewerReady = true
