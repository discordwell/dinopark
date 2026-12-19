/**
 * The island's first screen (07's build order step 7, "the island screen, locked only"), behind the test door only
 * (`?island=1&seed=N`, main.ts's dynamic import; islandPlainAddress.test.ts holds the plain address off it). The
 * player lands as one who finished the zoo's three rounds and moved finds the island: the 8 by 6 zones in the game's
 * fixed view, the first zone ours with the airstrip, the control room and a resort, the zoo's crates by the plane.
 * The hand opens the crates as pens in our zones, takes wild land that touches ours, and builds a resort once the beds
 * are full; the month runs on the wall clock with its bar; the council's letter counts on the top bar.
 *
 * Words: islandWords.ts, and no others. Rules: the core's (islandFrame.ts reads them; it is the stand-in for the core's
 * own screen functions until they land). Pictures: art/island's (src/assets/looks/brochure/island), placed as its
 * brochure.md's "The island" says: the edges, the heads on the crates, the resort's icon here; the pieces in islandScene.ts.
 */
import { threatMeter } from '../../assets/looks/brochure/ui/zoo.ts'
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { seal } from '../../assets/looks/brochure/ui/letters.ts'
import { zoneEdge, type Focus } from '../../assets/looks/brochure/island/edge.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { headIcon } from '../../assets/looks/brochure/island/sign.ts'
import type { SoundCue, SoundName } from '../../contract/view.ts'
import type { SoundScene } from '../sound/scene.ts'
import { BUILD } from '../../core/data/island.ts'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import { endMonth } from '../../core/island/month.ts'
import { islandStart } from '../../core/island/start.ts'
import type { Island, MonthReport, ZooAtTheMove } from '../../core/island/state.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { ADVISOR_CSS } from '../builder/advisor.ts'
import { esc } from '../builder/panels.ts'
import { mountMute, rememberedMute } from '../sound/mute.ts'
import { createSoundPlayer, type SoundPlayer } from '../sound/sound.ts'
import { islandClick, islandFrame, type IslandClick, type IslandFrame } from './islandFrame.ts'
import { away, due, linesAfter, monthEnd, noLines, type Lines } from './islandLines.ts'
import { councilSeal } from './islandPieces.ts'
import { createIslandScene, landingPlaces, penPlace, zoneBounds, type IslandLook, type IslandView } from './islandScene.ts'
import { ASSISTANT, BUILD_WORD, HOVER, ISLAND_LINES, LETTER_SHORT, REFUSAL, islandMoney, letterLine, monthWord } from './islandWords.ts'

/** Where the island starts: its seed, what the zoo hands it, and whether the move has already said his line. */
export interface IslandStart {
  readonly seed: number
  readonly zoo: ZooAtTheMove
  /** The move's last month said the owner's resorts line (the move's MOVE_LINES.resorts): the landing does not say it again. */
  readonly ownerLineSaid?: boolean
}

/** What a test or a scripted follower reads and drives (window.__island). */
export interface IslandHooks {
  state(): Island
  frame(): IslandFrame
  /** Runs the page's clock on by `s` seconds, as the frames do. */
  seconds(s: number): void
  /** Where a zone's middle is on the page, in CSS pixels. */
  zoneAt(zone: number): { x: number; y: number }
  /** The assistant's line on screen, or null. */
  line(): string | null
  /** The zone zoomed in to, or null when the whole island shows. */
  zoomed(): number | null
  /** Seconds into the month. */
  inMonth(): number
  /**
   * From now on every frame is kept: when it ended (performance.now), how long its work took, and whether it put a new
   * picture of the island on the canvas. Measuring only (tools/island-latency.ts).
   */
  timeDraws(): { at: number; ms: number; drew: boolean; work: string }[]
  /** What a frame of the island costs to draw where the view stands (islandScene's cost). */
  cost(n: number, without?: 'shadow'): { ms: number; triangles: number; calls: number }
  dispose(): void
}

const CSS = `
.il [hidden]{display:none!important}
.il{position:fixed;inset:0;pointer-events:none;color:#123849;font:15px/1.35 system-ui,sans-serif;z-index:3;--ink:#123849;--stock:#fff5d5;--gold:#ffb928}
.il svg.zones{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.il svg.zones polygon{pointer-events:all;cursor:pointer;fill:transparent;stroke:none}
.il .edges,.il .focus{position:absolute;inset:0;pointer-events:none}
.il .edges>div,.il .focus>div{position:absolute}
.il .edges svg,.il .focus svg{display:block;width:100%;height:100%;overflow:visible}
.il .panel{position:absolute;background:var(--stock);border:2px solid var(--ink);border-radius:8px;box-shadow:0 3px 0 #12384980;pointer-events:auto}
.il .letter{top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:5px 16px 5px 6px;font:600 17px Georgia,serif;white-space:nowrap}
.il .letter .seal{width:42px;height:42px;flex:none}
.il .letter .seal svg{width:100%;height:100%;display:block}
.il .letter b{font-variant-numeric:tabular-nums}
.il .threat{position:absolute;top:12px;left:22px;width:150px;height:56px;pointer-events:auto}
.il .threat svg{display:block;width:100%;height:100%}
.il .cash{top:12px;right:22px;padding:5px 12px;display:flex;align-items:center;gap:14px;min-height:42px}
.il .cash .m{font:800 24px Arial,sans-serif;font-variant-numeric:tabular-nums;padding-right:14px;border-right:2px solid rgba(18,56,73,.35)}
.il .cash .mo{font:700 16px Arial,sans-serif;display:flex;flex-direction:column;gap:4px;min-width:62px}
.il .cash .bar{height:6px;border-radius:3px;background:rgba(18,56,73,.15);overflow:hidden}
.il .cash .bar i{display:block;height:100%;background:var(--gold)}
.il .bar-bottom{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto;width:max-content;max-width:calc(100% - 32px);flex-wrap:wrap;justify-content:center}
.il .bar-bottom>span{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.il .bar-bottom button{font:700 14px Arial,sans-serif;color:var(--ink);background:var(--stock);border:2px solid var(--ink);border-radius:8px;box-shadow:0 3px 0 #12384980;padding:3px 10px 3px 5px;cursor:pointer;display:flex;align-items:center;gap:7px;height:46px;white-space:nowrap}
.il .bar-bottom button.on{background:var(--gold)}
.il .bar-bottom button .pr{font-weight:600;color:rgba(18,56,73,.7)}
.il .bar-bottom button .ic{width:32px;height:32px;flex:none}
.il .bar-bottom button .ic svg{width:100%;height:100%;display:block}
.il .tag{position:absolute;transform:translate(-50%,-100%);padding:1px 7px;border:2px solid var(--ink);border-radius:5px;background:var(--stock);font:700 13px system-ui,sans-serif;white-space:nowrap;pointer-events:none;box-shadow:1px 2px 0 #03263333}
.il .tip{position:absolute;padding:2px 8px;border:2px solid var(--ink);border-radius:5px;background:var(--stock);font:800 14px Arial,sans-serif;white-space:nowrap;pointer-events:none;transform:translate(14px,-120%);box-shadow:1px 2px 0 #03263355}
.il .ticket{position:absolute;transform:translate(-50%,-50%) rotate(-4deg);padding:3px 10px;border:2px solid #7a1410;border-radius:5px;background:#ed4034;color:#fff;font:900 15px Arial,sans-serif;letter-spacing:.04em;white-space:nowrap;pointer-events:none}
.il .drop{position:absolute;transform:translate(-50%,-50%);font:900 20px Arial,sans-serif;color:#b3261e;-webkit-text-stroke:.6px #fff5d5;pointer-events:none;white-space:nowrap}
.il .held{position:absolute;pointer-events:none;transform:translate(10px,10px);padding:2px 8px;border:2px dashed var(--ink);border-radius:6px;background:rgba(255,245,213,.92);font:700 13px system-ui,sans-serif;white-space:nowrap}
${ADVISOR_CSS}
.il .dp-advisor .say{cursor:pointer}
.il .dp-advisor{bottom:74px}
`

type Held = { readonly kind: 'crate'; readonly index: number } | { readonly kind: 'resort' } | null

const QUIET: SoundScene = { kind: 'quiet', space: 'day', animals: [] }
const cue = (sound: SoundName, volume = 1): SoundCue => ({ sound, at: null, volume })

export function openIsland(stage: Stage, start: IslandStart, headless = false): IslandHooks {
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)
  const el = document.createElement('div')
  el.className = 'il'
  document.body.append(el)
  el.innerHTML = `<div class="edges"></div><div class="focus" hidden></div><svg class="zones"></svg><div class="tags"></div>` +
    `<div class="threat" role="img" aria-label="${esc(THREAT_NAME)}" title="${esc(THREAT_NAME)}">${threatMeter(ISLAND_LOOK.threatStandIn)}</div>` +
    `<div class="panel letter" role="status"></div><div class="panel cash"></div>` +
    `<div class="bar-bottom"><span class="crates"></span><span class="build" hidden></span></div><div class="tip" hidden></div><div class="fx"></div><div class="held" hidden></div>` +
    `<div class="dp-advisor"><div class="face" title="${esc(ASSISTANT)}">${advisor.neutral}</div><div class="say" hidden></div></div>`
  const $ = <T extends Element>(s: string): T => el.querySelector(s) as T
  const svg = $<SVGSVGElement>('svg.zones')
  const edgesEl = $<HTMLDivElement>('.edges')
  const focusEl = $<HTMLDivElement>('.focus')
  const tags = $<HTMLDivElement>('.tags')
  const letterEl = $<HTMLDivElement>('.letter')
  const cashEl = $<HTMLDivElement>('.cash')
  const buildEl = $<HTMLDivElement>('.build')
  const cratesEl = $<HTMLDivElement>('.crates')
  const tip = $<HTMLDivElement>('.tip')
  const fx = $<HTMLDivElement>('.fx')
  const heldEl = $<HTMLDivElement>('.held')
  const say = $<HTMLDivElement>('.dp-advisor .say')

  const scene = createIslandScene(stage)
  const player: SoundPlayer | null = headless ? null : createSoundPlayer(rememberedMute())
  const mute = player ? mountMute(player) : null
  const cues: SoundCue[] = []

  let island = islandStart(start.seed, start.zoo)
  let frame = islandFrame(island)
  let lines: Lines = noLines
  if (!start.ownerLineSaid) lines = due(lines, { id: 'landing', text: ISLAND_LINES.landing })
  let inMonth = 0
  let held: Held = null
  let hover: number | null = null
  let hoverStrip = false
  /** The zone a click was refused on, edged red while its ticket shows. */
  let refused: { zone: number; left: number } | null = null
  /** The resort's piece is on the build bar once the beds were first full (07 section 2: "the build bar lights the resort"). */
  let resortLit = false
  /** The newest pen and how long its name stays up while zoomed out. */
  let newPen: { key: string; left: number } | null = null
  const effects: { el: HTMLElement; left: number; total: number; rise: boolean }[] = []

  // The view: the whole island, or one zone; it glides between them.
  const aspect = () => innerWidth / innerHeight
  let zoomed: number | null = null
  const targetView = (): IslandView => {
    if (zoomed === null) return scene.outView(aspect())
    const z = frame.zones[zoomed]!
    return scene.inView(z.x, z.y, aspect())
  }
  let view = targetView()
  scene.look(view, view)
  /** The view as it stands now, glide and window size included; the camera stands there before anything reads it. */
  const lookNow = (): void => {
    view = viewNow()
    scene.look(view, targetView())
  }
  let glide: { from: IslandView; t: number } | null = null
  const viewNow = (): IslandView => {
    const to = targetView()
    if (!glide) return to
    const k = Math.min(1, glide.t / ISLAND_LOOK.glideSeconds)
    const e = k * k * (3 - 2 * k)
    return {
      centre: { x: glide.from.centre.x + (to.centre.x - glide.from.centre.x) * e, z: glide.from.centre.z + (to.centre.z - glide.from.centre.z) * e },
      half: Math.exp(Math.log(glide.from.half) + (Math.log(to.half) - Math.log(glide.from.half)) * e),
    }
  }
  const zoomTo = (zone: number | null): void => {
    if (zone === zoomed) return
    glide = { from: view, t: 0 }
    zoomed = zone
  }

  // ---------------------------------------------------------------- what the click does

  const play = (sound: SoundName, volume = 1): void => void cues.push(cue(sound, volume))
  const at = (zone: number) => {
    const z = frame.zones[zone]!
    const b = zoneBounds(z.x, z.y)
    return scene.toScreen((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2)
  }
  const effect = (cls: string, text: string, p: { x: number; y: number }, seconds: number, rise: boolean): void => {
    const e = document.createElement('div')
    e.className = cls
    e.textContent = text
    e.style.left = `${p.x}px`
    e.style.top = `${p.y}px`
    fx.append(e)
    effects.push({ el: e, left: seconds, total: seconds, rise })
  }
  const refuse = (text: string | null, zone: number): void => {
    play('ui.refuse')
    // Under the zone's middle, clear of the hover's price at the pointer.
    if (text) {
      const p = at(zone)
      effect('ticket', text, { x: p.x, y: p.y + ISLAND_LOOK.ticketDrop }, ISLAND_LOOK.ticketSeconds, false)
    }
    refused = { zone, left: ISLAND_LOOK.ticketSeconds }
  }

  const click = (c: IslandClick): boolean => {
    const out = islandClick(island, c)
    if (!out.ok) {
      refuse(REFUSAL(out.refusal), c.zone)
      return false
    }
    island = out.island
    frame = islandFrame(island)
    if (out.priceM > 0) effect('drop', islandMoney(-out.priceM), at(c.zone), ISLAND_LOOK.dropSeconds, true)
    if (c.do === 'take') play('park.plot')
    if (c.do === 'pen') {
      play('build.pen')
      const pens = frame.pens.filter((p) => p.zone === c.zone)
      const p = pens[pens.length - 1]
      if (p) newPen = { key: `${p.zone}:${p.pen}`, left: ISLAND_LOOK.newPenNameSeconds }
      // The crates' line is done with once the last crate is open.
      if (frame.crates.length === 0 && lines.up?.line.id === 'crates') lines = away(lines)
    }
    if (c.do === 'resort') play('build.control')
    return true
  }

  const onZone = (zone: number): void => {
    const z = frame.zones[zone]!
    if (held?.kind === 'crate') {
      const crate = held.index
      if (click({ do: 'pen', zone, crate }) || !frame.crates.some((c) => c.index === crate)) held = null
    } else if (held?.kind === 'resort') {
      if (click({ do: 'resort', zone })) held = null
    } else if (z.land !== 'ours') click({ do: 'take', zone })
    draw()
  }

  // ---------------------------------------------------------------- the pointer

  let polys: SVGPolygonElement[] = []
  let stripPoly: SVGPolygonElement | null = null
  const buildPolys = (): void => {
    const ns = 'http://www.w3.org/2000/svg'
    polys = frame.zones.map((z) => {
      const p = document.createElementNS(ns, 'polygon')
      p.dataset.zone = String(z.index)
      svg.append(p)
      return p
    })
    stripPoly = document.createElementNS(ns, 'polygon')
    stripPoly.classList.add('strip')
    svg.append(stripPoly)
  }
  buildPolys()

  const pointerAt = { x: 0, y: 0 }
  el.addEventListener('pointermove', (e) => {
    pointerAt.x = e.clientX
    pointerAt.y = e.clientY
    const t = e.target as Element
    const zone = t instanceof SVGPolygonElement && t.dataset.zone !== undefined ? Number(t.dataset.zone) : null
    hoverStrip = t === stripPoly
    hover = hoverStrip ? frame.landing : zone
    if (hover !== null && !hoverStrip && frame.zones[hover]!.land === 'wild') lines = due(lines, { id: 'zone', text: ISLAND_LINES.zone })
    drawHover()
  })
  el.addEventListener('pointerleave', () => {
    hover = null
    drawHover()
  })
  svg.addEventListener('pointerup', (e) => {
    if (e.button !== 0) return
    const t = e.target as Element
    if (t === stripPoly) return onZone(frame.landing)
    if (t instanceof SVGPolygonElement && t.dataset.zone !== undefined) onZone(Number(t.dataset.zone))
  })
  // A click on the sea puts the hand down (07 section 21, frame 7: "A click on the sea, or Escape, closes").
  stage.renderer.domElement.addEventListener('pointerup', () => {
    held = null
    draw()
  })
  const onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    if (e.deltaY > 0) return zoomTo(null)
    const g = scene.groundAt(e.clientX, e.clientY)
    const z = g && frame.zones.find((q) => {
      const b = zoneBounds(q.x, q.y)
      return g.x >= b.min.x && g.x < b.max.x && g.z >= b.min.z && g.z < b.max.z
    })
    if (z) zoomTo(z.index)
  }
  addEventListener('wheel', onWheel, { passive: false })
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return
    if (held) held = null
    else zoomTo(null)
    draw()
  }
  addEventListener('keydown', onKey)

  cratesEl.addEventListener('pointerdown', (e) => {
    const b = (e.target as Element).closest('button')
    if (!b) return
    const index = Number(b.dataset.crate)
    held = held?.kind === 'crate' && held.index === index ? null : { kind: 'crate', index }
    if (held) {
      play('ui.pick')
      lines = due(lines, { id: 'crates', text: ISLAND_LINES.crates })
    }
    draw()
  })
  buildEl.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('button')) return
    held = held?.kind === 'resort' ? null : { kind: 'resort' }
    if (held) play('ui.pick')
    draw()
  })
  say.addEventListener('click', () => {
    lines = away(lines)
    drawLine()
  })

  // ---------------------------------------------------------------- the month

  const monthEnds = (): void => {
    const before = island
    const { island: next, report } = endMonth(island)
    island = next
    frame = islandFrame(island)
    play('park.month', 0.6)
    lines = monthEnd(lines)
    said(report, before)
    if (frame.bedsFull && !resortLit) {
      resortLit = true
      lines = due(lines, { id: 'bedsFull', text: ISLAND_LINES.bedsFull })
    }
  }
  /** What the month's end decided, said: the bridge's and a miss's lines (the zoo's, days read as months). */
  const said = (report: MonthReport, before: Island): void => {
    const L = report.letter
    if (!L) return
    const open = islandFrame(before).letter
    if (!open) return
    if (L.how === 'bridged') lines = due(lines, { id: `bridge:${L.id}`, text: LETTER_SHORT.bridge(report.month, report.filled, open.ask) })
    else if (L.how === 'missed') lines = due(lines, { id: `missed:${L.id}`, text: LETTER_SHORT.missed(report.month, report.filled, open.ask) })
  }

  const seconds = (s: number): void => {
    let left = s
    while (left > 0) {
      const step = Math.min(left, ISLAND_LOOK.monthSeconds - inMonth)
      inMonth += step
      left -= step
      lines = linesAfter(lines, step)
      if (inMonth >= ISLAND_LOOK.monthSeconds - 1e-9) {
        inMonth = 0
        if (!island.cut) monthEnds()
        else left = 0
      }
    }
    if (newPen && (newPen.left -= s) <= 0) newPen = null
    for (let i = effects.length - 1; i >= 0; i--) {
      const f = effects[i]!
      f.left -= s
      if (f.left <= 0) {
        f.el.remove()
        effects.splice(i, 1)
      }
    }
    if (glide && (glide.t += s) >= ISLAND_LOOK.glideSeconds) glide = null
    if (refused && (refused.left -= s) <= 0) refused = null
  }

  // ---------------------------------------------------------------- drawing

  let letterKey = ''
  const drawLetter = (): void => {
    const L = frame.letter
    const key = L ? `${L.id}:${L.count}:${L.by}` : ''
    if (key === letterKey) return
    letterKey = key
    letterEl.hidden = !L
    if (!L) return
    const mark = L.id === 'tourism' ? seal('tourism') : councilSeal()
    letterEl.style.borderLeftColor = L.id === 'tourism' ? '#1f68ab' : '#2f8f6b'
    letterEl.innerHTML = `<span class="seal">${mark}</span><span>${esc(letterLine(L.id, L.count, L.ask, L.by))}</span>`
  }
  let cashKey = ''
  const drawCash = (): void => {
    const key = `${frame.cashM.toFixed(1)}:${frame.month}`
    if (key !== cashKey) {
      cashKey = key
      cashEl.innerHTML = `<div class="m">${esc(islandMoney(frame.cashM))}</div><div class="mo"><span>${esc(monthWord(frame.month))}</span><div class="bar"><i></i></div></div>`
    }
    const bar = cashEl.querySelector('.bar i') as HTMLElement | null
    if (bar) bar.style.width = `${((inMonth / ISLAND_LOOK.monthSeconds) * 100).toFixed(1)}%`
  }
  let buildKey = ''
  const drawBuild = (): void => {
    buildEl.hidden = !resortLit
    const key = `${resortLit}:${held?.kind === 'resort'}`
    if (key === buildKey) return
    buildKey = key
    buildEl.innerHTML = `<button class="${held?.kind === 'resort' ? 'on' : ''}" data-what="resort"><span class="ic">${buildIcon('resort')}</span>${esc(BUILD_WORD.resort)} <span class="pr">${esc(islandMoney(BUILD.resort.priceM))}</span></button>`
  }
  let crateKey = ''
  const drawCrates = (): void => {
    const key = `${frame.crates.map((c) => c.index).join(',')}:${held?.kind === 'crate' ? held.index : ''}`
    if (key === crateKey) return
    crateKey = key
    // The crates by name in the bar below, each with its animal's head (art/island's arrival frame).
    cratesEl.innerHTML = frame.crates.map((c) => `<button data-crate="${c.index}" class="${held?.kind === 'crate' && held.index === c.index ? 'on' : ''}"><span class="ic">${headIcon(c.species)}</span>${esc(c.name)}</button>`).join('')
    cratesEl.hidden = frame.crates.length === 0
  }
  let polyKey = ''
  /** Every zone's edge as art draws it (brochure.md, Signs: "Boundary"), centred on its middle; ours over the wild. */
  const pxPerM = (): number => innerHeight / (2 * view.half)
  const edgeAt = (zone: number, land: 'wild' | 'ours' | 'town', focus?: Focus): string => {
    const z = frame.zones[zone]!
    const p = at(z.index)
    const e = zoneEdge(pxPerM(), land, focus)
    return `<div style="left:${(p.x - e.w / 2).toFixed(1)}px;top:${(p.y - e.h / 2).toFixed(1)}px;width:${e.w.toFixed(1)}px;height:${e.h.toFixed(1)}px">${e.art}</div>`
  }
  const drawPolys = (): void => {
    const key = `${view.centre.x.toFixed(1)}:${view.centre.z.toFixed(1)}:${view.half.toFixed(2)}:${innerWidth}:${innerHeight}:${frame.zones.map((z) => z.land[0]).join('')}`
    if (key === polyKey) return
    polyKey = key
    for (const z of frame.zones) {
      const b = zoneBounds(z.x, z.y)
      const pts = [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, zz]) => scene.toScreen(x!, zz!))
      polys[z.index]!.setAttribute('points', pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '))
    }
    const s = landingPlaces(frame.zones[frame.landing]!).strip
    const sp = [[s.min.x, s.min.z], [s.max.x, s.min.z], [s.max.x, s.max.z], [s.min.x, s.max.z]].map(([x, zz]) => scene.toScreen(x!, zz!))
    stripPoly!.setAttribute('points', sp.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '))
    const wild = frame.zones.filter((z) => z.land === 'wild').map((z) => edgeAt(z.index, 'wild'))
    const ours = frame.zones.filter((z) => z.land === 'ours').map((z) => edgeAt(z.index, 'ours'))
    edgesEl.innerHTML = location.search.includes('noedges') ? '' : wild.join('') + ours.join('')
    focusKey = ''
  }
  let focusKey = ''
  /** The hovered zone edged white, or the refused one red with its cross (art's focus), over every other edge. */
  const drawFocus = (): void => {
    const zone = refused?.zone ?? (hoverStrip ? null : hover)
    const focus: Focus = refused ? 'refused' : 'hover'
    const z = zone === null ? null : frame.zones[zone]!
    const key = z ? `${z.index}:${focus}:${polyKey}` : ''
    if (key === focusKey) return
    focusKey = key
    focusEl.hidden = !z
    if (!z) return
    focusEl.innerHTML = edgeAt(z.index, z.land, focus)
  }
  const drawHover = (): void => {
    drawFocus()
    const z = hover === null ? null : frame.zones[hover]!
    const text = !z ? null : hoverStrip ? HOVER.airstrip : z.land === 'ours' ? HOVER.ours : z.land === 'town' ? HOVER.town : HOVER.wild(z.terrain, z.priceM)
    tip.hidden = text === null
    if (text !== null) {
      tip.textContent = text
      tip.style.left = `${pointerAt.x}px`
      tip.style.top = `${pointerAt.y}px`
    }
    heldEl.hidden = held === null
    if (held) {
      heldEl.style.left = `${pointerAt.x}px`
      heldEl.style.top = `${pointerAt.y}px`
    }
  }
  const drawHeld = (): void => {
    const name = held?.kind === 'crate' ? island.crates[held.index]?.name ?? '' : held?.kind === 'resort' ? BUILD_WORD.resort : ''
    if (heldEl.textContent !== name) heldEl.textContent = name
  }
  const drawTags = (): void => {
    const shown = frame.pens.filter((p) => zoomed === p.zone || newPen?.key === `${p.zone}:${p.pen}`)
    const html = shown.map((p) => {
      const at = penPlace(frame.zones[p.zone]!, p.zone === frame.landing, p.pen)
      const s = scene.toScreen(at.x, at.z, 0)
      return `<div class="tag" style="left:${s.x.toFixed(0)}px;top:${(s.y - 6).toFixed(0)}px">${esc(p.name)}</div>`
    }).join('')
    if (tags.innerHTML !== html) tags.innerHTML = html
  }
  let lineShown: string | null = null
  const drawLine = (): void => {
    const text = lines.up?.line.text ?? null
    if (text === lineShown) return
    if (text && text !== lineShown) play('advisor.say', 0.7)
    lineShown = text
    say.hidden = text === null
    say.textContent = text ?? ''
    say.classList.toggle('long', (text?.length ?? 0) > 90)
  }

  const draw = (): void => {
    drawLetter()
    drawCash()
    drawBuild()
    drawCrates()
    drawPolys()
    drawHover()
    drawFocus()
    drawHeld()
    drawTags()
    drawLine()
    for (const f of effects) if (f.rise) f.el.style.marginTop = `${-((f.total - f.left) / f.total) * 40}px`
  }

  /** What the scene draws, made again only when the island changed. */
  let looked: { frame: IslandFrame; look: IslandLook } | null = null
  const lookOf = (f: IslandFrame): IslandLook => {
    if (looked?.frame === f) return looked.look
    const look: IslandLook = {
      zones: f.zones.map((z) => ({
        zone: z.index, x: z.x, y: z.y, terrain: z.terrain, town: z.land === 'town', resorts: z.resorts,
        pens: f.pens.filter((p) => p.zone === z.index).map((p) => ({ species: p.species, name: p.name })),
      })),
      landing: f.landing,
      bedsFull: f.bedsFull,
      crates: f.crates.map((c) => ({ crate: c.index, name: c.name })),
    }
    looked = { frame: f, look }
    return look
  }
  let draws: { at: number; ms: number; drew: boolean; work: string }[] | null = null
  let last = performance.now()
  let alive = true
  const tick = (now: number): void => {
    if (!alive) return
    const s = Math.min(ISLAND_LOOK.stepMostSeconds, (now - last) / 1000)
    last = now
    if (!headless) seconds(s)
    lookNow()
    const t0 = performance.now()
    const drew = scene.frame(lookOf(frame), s)
    draw()
    draws?.push({ at: performance.now(), ms: performance.now() - t0, drew, work: Object.entries(scene.work).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') })
    player?.play(cues.splice(0), null, QUIET)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  const hooks: IslandHooks = {
    state: () => island,
    frame: () => frame,
    seconds: (s) => {
      seconds(s)
      lookNow()
      draw()
    },
    zoneAt: (zone) => at(zone),
    line: () => lines.up?.line.text ?? null,
    zoomed: () => zoomed,
    inMonth: () => inMonth,
    timeDraws: () => (draws ??= []),
    cost: (n, without) => scene.cost(n, without),
    dispose() {
      alive = false
      removeEventListener('wheel', onWheel)
      removeEventListener('keydown', onKey)
      scene.dispose()
      mute?.remove()
      player?.dispose()
      el.remove()
      style.remove()
    },
  }
  return hooks
}
