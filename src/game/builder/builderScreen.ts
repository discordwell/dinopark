/**
 * Unit `park-screens`. The builder: the park from above (topDownScene.ts) with as few words over it
 * as will do (R35). The advisor at the bottom says the one instruction (R36); the top bar holds the
 * round, a number only once the player has moved it, and the main button; the palette on the left
 * shows only what the round has introduced; the numbers and the walk's order are one click away on
 * the right, closed until asked for. Beside the pointer, the price, or why not, in a few words.
 */
import type { BuilderCommand, Refusal } from '../../contract/builder.ts'
import type { PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { BuilderCursor, BuilderTool, BuilderView, PaletteEntry, PenPlan } from '../../contract/view.ts'
import { ADVISOR_TIMING, ARRIVAL_LINES, OWNER_LINES, REACTION_LINES } from '../../core/data/advisor.ts'
import { PLAN_COLOUR, PLAN_LOOK, SPECIES_COLOUR } from '../../core/data/planLook.ts'
import { SPECIES } from '../../core/data/species.ts'
import { cellCentreWorld, cellX, cellY } from '../../core/ids.ts'
import { keepers, walkers } from '../../core/view/guests.ts'
import { describeRefusal } from '../../core/park/commands.ts'
import { expectLineOn, isLargePredator } from '../../core/view/advisor.ts'
import { ghostCommand, resultLine } from '../../core/view/builderView.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import type { MountBuilder } from '../screens.ts'
import { ADVISOR_CSS, createAdvisor } from './advisor.ts'
import { glyph } from './glyphs.ts'
import { createPanel, esc, money, moneyDelta, mountOverlay } from './panels.ts'
import { createPick } from './pick.ts'
import { createTopDownScene, type CellMark, type MarkLine, type PlanFrame, type TopDownScene } from './topDownScene.ts'

const ROUND_NAME = { seed: 'Seed round', seriesA: 'Series A', bridge: 'Bridge round', betweenDays: 'Rebuild' } as const

const GROUPS: readonly { readonly key: PaletteEntry['group']; readonly name: string }[] = [
  { key: 'pens', name: 'Animals' },
  { key: 'walk', name: 'Walk and viewing' },
  { key: 'fences', name: 'Fences' },
  { key: 'security', name: 'Security' },
  { key: 'buildings', name: 'Buildings' },
  { key: 'tools', name: 'Tools' },
]

/** The palette group the advisor's instruction points at: its header glows (no words needed). */
const HINT: Readonly<Record<string, PaletteEntry['group']>> = {
  demoPen: 'pens',
  demoView: 'walk',
  bunker: 'buildings',
  strongpoint: 'buildings',
  walk: 'walk',
  view: 'walk',
  walkLoop: 'walk',
  regulation: 'security',
}

/** How the held part is placed, in a few words. */
const HOW: Readonly<Record<BuilderTool['tool'], string>> = {
  inspect: '',
  building: 'Click open ground.',
  pen: 'Click open ground.',
  tier: 'Click a pen.',
  walk: 'Click in line with the walk’s end.',
  view: 'Click right beside a pen.',
  glass: 'Click a pen in line with the walk.',
  station: 'Click near the walk.',
  tunnel: 'Click a pen.',
  remove: 'Click what to take away.',
  inspectPen: 'Click a pen.',
}

/** Why a part will not go here, in a few words. */
function shortWhy(r: Refusal): string {
  switch (r.code) {
    case 'notNow':
      return 'Not this round'
    case 'outsideSite':
      return 'Off the site'
    case 'onWater':
      return 'On water'
    case 'occupied':
      return 'Something’s there'
    case 'penTouches':
      return r.what === 'water' ? 'Touches water' : r.what === 'pen' ? 'Touches a pen' : 'Touches a building'
    case 'cannotAfford':
      return `Costs ${money(r.costM)}`
    case 'notOnWalk':
      return 'Must be on the walk'
    case 'walkNotJoined':
      return 'Must join the walk'
    case 'walkNotClosed':
      return 'The walk must loop back'
    case 'cannotSeePen':
      return 'Too far from the pen'
    case 'deckNotAtFence':
      return 'Must be at a fence'
    case 'glassNotThroughPen':
      return 'Must cross a pen'
    case 'notSouthEdge':
      return 'South edge only'
    case 'strongpointTooCloseToBunker':
      return `${r.min} cells from the command center`
    case 'strongpointTooFarFromWalk':
      return `Within ${r.max} cells of the walk`
    case 'alreadyPlaced':
      return 'Already placed'
    case 'notStarter':
      return 'Not a starter'
    case 'demoPenTaken':
      return 'One demo pen only'
    default:
      return describeRefusal(r)
  }
}

/** The palette entry's short name: the label without its unit. */
const shortName = (e: PaletteEntry) => e.label.replace(/ \(per (fence )?cell\)$/, '').replace(/ fence$/, '').replace(/ pen \((\d)x\d\)$/, '')

/** A key for the entry that stays put as its member or price change (the scripted by-hand player finds tiles by it). */
export function entryKey(tool: BuilderTool): string {
  switch (tool.tool) {
    case 'building':
      return `building:${tool.building}`
    case 'pen':
      return `pen:${tool.species}`
    case 'tier':
      return `tier:${tool.tier}`
    case 'view':
      return `view:${tool.kind}`
    default:
      return tool.tool
  }
}

const sameEntry = (a: BuilderTool, b: BuilderTool) => entryKey(a) === entryKey(b)

/** Parts placed once: after one lands the pointer goes back to looking. */
const ONE_OFF: ReadonlySet<BuilderTool['tool']> = new Set(['building', 'pen', 'tunnel', 'inspectPen'])

/** What moved a number, in a word or two: the part the player placed. */
function causeOf(command: BuilderCommand): string {
  switch (command.kind) {
    case 'placePen':
      return SPECIES[command.species].name.toLowerCase()
    case 'placeView':
      return command.view === 'deck' ? 'deck' : 'platform'
    case 'extendWalk':
    case 'trimWalk':
      return 'walk'
    case 'setTier':
      return 'fence'
    case 'placeStation':
      return 'station'
    case 'placeTunnel':
      return 'tunnel'
    case 'placeGlass':
      return 'glass'
    case 'placeBuilding':
      return 'building'
    case 'orderStops':
      return 'new order'
    case 'remove':
      return 'removed'
    default:
      return ''
  }
}

const centre = (cell: SiteCell, M: number) => {
  const c = cellCentreWorld(cell, M)
  return { x: c.x, z: c.z }
}

const TAG = { reveal: 'reveal', finale: 'finale', hungry: 'hungry', deck: 'deck', glass: 'glass', ridge: 'ridge', sweetSpot: 'sweet spot' } as const
const tagText = (tags: readonly (keyof typeof TAG)[]) => tags.map((t) => TAG[t]).join(', ')

const signed = (n: number, digits = 1) => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(digits)}`

/** A small window: the drawers start shut and close once a part is in hand. */
const small = () => window.innerWidth < 1100 || window.innerHeight < 620

/** A number on the top bar: hidden until the player moves it, then shown with what moved it for a moment. */
interface Figure {
  value: number
  shown: boolean
  delta: number
  cause: string
  until: number
}

/** Lines said once in a session, so a remount (a new act) does not repeat them. */
const said = new Set<string>()

export const mountBuilder: MountBuilder = (host) => {
  let cursor: BuilderCursor = IDLE_UI.cursor
  /** The cursor the current view was built with: as it stood when the last draw ended. */
  let viewCursor: BuilderCursor = cursor
  const pick = createPick()
  let time = 0
  let scene: TopDownScene | null = null
  let last: BuilderView | null = null
  let openGroup: PaletteEntry['group'] | null = null
  const folded = { left: small(), right: true }
  let cause = ''
  const figures: { cash: Figure | null; score: Figure | null } = { cash: null, score: null }
  let previousPens: Map<PenId, string> | null = null
  let previous: BuilderView | null = null

  const setCursor = (next: BuilderCursor) => {
    cursor = next
    host.setUi({ cursor })
  }
  const pickTool = (tool: BuilderTool) => setCursor({ ...cursor, tool, drag: [] })

  const unmountOverlay = mountOverlay(host.overlay)
  const style = document.createElement('style')
  style.textContent = ADVISOR_CSS
  host.overlay.append(style)
  const advisor = createAdvisor(host.overlay)
  /** A line said once a session. */
  const once = (key: string, text: string, seconds: number, delay = 0) => {
    if (said.has(key)) return
    said.add(key)
    advisor.react(text, seconds, delay)
  }

  const send = (view: BuilderView, command: BuilderCommand) => {
    if (view.round === 'betweenDays') {
      cause = causeOf(command)
      host.console({ kind: 'rebuild', command })
      return
    }
    if (view.act !== 'seed' && view.act !== 'build') return
    const result = host.act({ act: view.act, input: { kind: 'command', command } })
    if (result.ok) {
      cause = causeOf(command)
      if (command.kind === 'placeView') advisor.react(REACTION_LINES.viewPlaced, ADVISOR_TIMING.reactionSeconds)
      if (command.kind === 'placeStation') once('station', REACTION_LINES.stationPlaced, ADVISOR_TIMING.reactionSeconds)
      if (command.kind === 'remove') advisor.react(REACTION_LINES.removed, ADVISOR_TIMING.reactionSeconds)
      // R33: a risky act resolves at once and the advisor says what came of it, long enough to read.
      const answer = resultLine(result.events)
      if (answer) advisor.react(answer, ADVISOR_TIMING.ownerLineSeconds)
      if (ONE_OFF.has(cursor.tool.tool) && ghostCommand(view.ghost) === command) pickTool({ tool: 'inspect' })
    } else {
      const why = view.ghost && !view.ghost.ok && ghostCommand(view.ghost) === command && view.ghost.refusals[0] ? shortWhy(view.ghost.refusals[0]) : 'Not now'
      advisor.react(REACTION_LINES.refused.replace('{why}', `${why.replace(/\.$/, '')}.`), ADVISOR_TIMING.refusalSeconds)
    }
  }

  const tip = document.createElement('div')
  tip.className = 'dp-tip'
  tip.hidden = true
  host.overlay.append(tip)

  const onAction = (action: string, data: DOMStringMap) => {
    const view = last
    if (!view) return
    switch (action) {
      case 'tool': {
        const entry = view.palette.find((e) => entryKey(e.tool) === data.key)
        pickTool(entry ? entry.tool : { tool: 'inspect' })
        // On a small window the drawer closes once a part is in hand, so the site shows; a pen keeps
        // it open for its escort.
        if (entry && (entry.tool.tool !== 'pen' || view.round === 'seed') && small()) folded.left = true
        break
      }
      case 'group': {
        const group = data.group as PaletteEntry['group']
        openGroup = openGroup === group ? null : group
        if (openGroup === 'pens') once('clone', OWNER_LINES.clone, ADVISOR_TIMING.ownerLineSeconds)
        break
      }
      case 'fold': {
        const key = data.fold as keyof typeof folded
        folded[key] = !folded[key]
        break
      }
      case 'escort':
        if (cursor.tool.tool === 'pen') pickTool({ ...cursor.tool, errand: cursor.tool.errand === null ? view.escort : null })
        break
      case 'regulation':
        setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
        break
      case 'advance':
        if (view.round === 'betweenDays') host.setUi({ rebuilding: false })
        else send(view, view.round === 'seed' ? { kind: 'presentDemo' } : { kind: 'openPark' })
        break
      case 'trim':
        send(view, { kind: 'trimWalk', count: 1 })
        break
      case 'putDown':
        pickTool({ tool: 'inspect' })
        break
      case 'stop': {
        const order = view.stops.map((s) => s.view)
        const i = Number(data.i)
        const j = i + Number(data.by)
        if (j < 0 || j >= order.length) break
        ;[order[i], order[j]] = [order[j] as ViewId, order[i] as ViewId]
        send(view, { kind: 'orderStops', stops: order })
        break
      }
    }
    redraw()
  }
  const top = createPanel(host.overlay, 'dp-top', onAction)
  const left = createPanel(host.overlay, 'dp-left', onAction)
  const right = createPanel(host.overlay, 'dp-right', onAction)

  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code === 'Escape') pickTool({ tool: 'inspect' })
    if (e.code === 'KeyR' && !e.repeat) setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
  }
  window.addEventListener('keydown', onKey)
  // A right click puts the part down, as Esc does.
  const onMenu = () => pickTool({ tool: 'inspect' })
  host.stage.renderer.domElement.addEventListener('contextmenu', onMenu)

  // ------------------------------------------------------------ the numbers that move

  const track = (figure: Figure | null, value: number, shownAtStart: boolean, startCause: string): Figure => {
    if (!figure) return { value, shown: shownAtStart, delta: 0, cause: startCause, until: shownAtStart && startCause ? time + 6 : 0 }
    if (Math.abs(value - figure.value) < 0.005) return figure
    const fresh = time < figure.until && figure.cause === cause
    return { value, shown: true, delta: (fresh ? figure.delta : 0) + value - figure.value, cause, until: time + ADVISOR_TIMING.reactionSeconds }
  }

  const figureHtml = (figure: Figure | null, text: string, delta: (d: number) => string) => {
    if (!figure?.shown) return ''
    const note = time < figure.until && (figure.delta !== 0 || figure.cause) ? ` <small class="${figure.delta < 0 ? 'down' : 'up'}">${figure.delta !== 0 ? delta(figure.delta) : ''} ${esc(figure.cause)}</small>` : ''
    return `<span class="fig">${text}${note}</span>`
  }

  // ------------------------------------------------------------ top: the round, its numbers, its button

  const topHtml = (v: BuilderView) => {
    const blocked = v.advance.refusals.length > 0
    const cash = figureHtml(figures.cash, `<b>${money(v.cashM)}</b>`, moneyDelta)
    const score = v.demo
      ? figureHtml(figures.score, `Thrill <b>${v.demo.thrill.toFixed(1)}</b><span class="dim"> / ${v.demo.needed.toFixed(1)}</span>`, (d) => signed(d))
      : figureHtml(figures.score, `Value <b>${money(v.ratings.valuationM)}</b><span class="dim"> / ${money(v.ratings.gate.targetM)}</span>`, moneyDelta)
    return [
      '<div class="row">',
      `<span class="round">${ROUND_NAME[v.round]}</span>`,
      cash,
      score,
      `<button data-action="advance" class="go" ${blocked ? 'disabled' : ''} title="${esc(v.advance.refusals[0] ?? '')}">${esc(v.advance.label)}</button>`,
      '</div>',
    ].join('')
  }

  // ------------------------------------------------------------ left: the palette

  const tileHtml = (e: PaletteEntry) => {
    const on = sameEntry(e.tool, cursor.tool)
    const cls = ['dp-tile', on ? 'on' : '', e.affordable ? '' : 'poor'].join(' ')
    const price = e.costM > 0 ? money(e.costM) : ''
    return `<button data-action="tool" data-key="${entryKey(e.tool)}" class="${cls}" title="${esc(e.label)}">${glyph(e.tool)}<span class="nm">${esc(shortName(e))}</span><span class="pr">${price}</span></button>`
  }

  const toolCardHtml = (v: BuilderView) => {
    const tool = cursor.tool
    const entry = v.palette.find((e) => sameEntry(e.tool, tool))
    if (!entry || tool.tool === 'inspect') return ''
    const parts = [`<div class="dp-tool"><p>${esc(HOW[tool.tool])}</p>`]
    if (tool.tool === 'pen' && v.round !== 'seed') {
      // r10, r11: an escort waives the delivery; the act is risky (R2), said without naming anyone (R37).
      const on = tool.errand !== null
      parts.push(`<button data-action="escort" class="${on ? 'on' : ''}" aria-pressed="${on}">${on ? '&#10003; ' : ''}Send a guard with it: no delivery fee, some risk</button>`)
    }
    if (tool.tool === 'walk' && v.route.length > 0) parts.push('<button data-action="trim">Undo last walk cell</button>')
    if (tool.tool === 'station') parts.push(`<button data-action="regulation" class="${cursor.showRegulation ? 'on' : ''}">Show coverage (R)</button>`)
    parts.push('<button data-action="putDown" class="ghost">Put down (Esc)</button></div>')
    return parts.join('')
  }

  const leftHtml = (v: BuilderView) => {
    const held = v.palette.find((e) => sameEntry(e.tool, cursor.tool))
    const open = openGroup ?? held?.group ?? null
    const head = `<div class="dp-head"><b>Build</b><button class="fold" data-action="fold" data-fold="left" aria-label="${folded.left ? 'Open' : 'Close'} the palette">${folded.left ? '&#9656;' : '&#9666;'}</button></div>`
    const groups = GROUPS.map((g) => {
      const entries = v.palette.filter((e) => e.group === g.key && e.shown)
      if (entries.length === 0) return ''
      const isOpen = open === g.key
      const hint = HINT[v.advice.key] === g.key && !isOpen && held?.group !== g.key
      return `<div class="dp-group${hint ? ' hint' : ''}"><button class="gh" data-action="group" data-group="${g.key}" aria-expanded="${isOpen}"><span>${g.name}</span>${isOpen ? '&#9662;' : '&#9656;'}</button>${isOpen ? `<div class="dp-tiles">${entries.map(tileHtml).join('')}</div>` : ''}</div>`
    }).join('')
    return head + `<div class="dp-body">${groups}${toolCardHtml(v)}</div>`
  }

  // ------------------------------------------------------------ right: the numbers, one click away

  const rightHtml = (v: BuilderView) => {
    const r = v.ratings
    const g = r.gate
    const head = `<div class="dp-head"><b>Numbers</b><button class="fold" data-action="fold" data-fold="right" aria-label="${folded.right ? 'Open' : 'Close'} the numbers">${folded.right ? '&#9666;' : '&#9656;'}</button></div>`
    if (folded.right) return head
    const parts: string[] = [head, '<div class="dp-body">']
    if (v.demo) {
      const d = v.demo
      const share = Math.min(1, d.thrill / Math.max(0.01, d.needed * 1.5))
      parts.push(`<div class="dp-big">${d.thrill.toFixed(1)} <span class="dim" style="font-size:13px;font-weight:400">thrill of ${d.needed.toFixed(1)} needed</span></div>`)
      parts.push(`<div class="dp-gauge ${d.thrill >= d.needed ? 'ok' : ''}"><div style="width:${(share * 100).toFixed(0)}%"></div></div>`)
      parts.push(d.thrill >= d.needed ? `<div class="ok">Raises ${money(d.raiseM)}.</div>` : '<div class="bad">Investors would pass.</div>')
    } else {
      const share = Math.max(0, Math.min(1, g.valuationM / g.targetM))
      parts.push(`<div class="dp-big">${money(g.valuationM)} <span class="dim" style="font-size:13px;font-weight:400">of ${money(g.targetM)}</span></div>`)
      parts.push(`<div class="dp-gauge ${g.reached ? 'ok' : ''}"><div style="width:${(share * 100).toFixed(0)}%"></div></div>`)
      const causes = g.gaps.filter((gap) => gap.worthM >= 0.05)
      if (causes.length) parts.push('<h3>Would add most</h3>', causes.map((gap) => `<div class="dp-cause"><span>${esc(gap.sentence || gap.lever)}</span><b>+${money(gap.worthM)}</b></div>`).join(''))
    }
    parts.push(`<div class="dp-chips"><div><small>Thrill</small><b>${r.thrill.toFixed(1)}</b></div><div title="Guests want fear from 4 to 7"><small>Fear</small><b>${r.fear.toFixed(1)}</b></div><div><small>Guests</small><b>${Math.round(r.guestsPerDay)}</b></div></div>`)
    if (r.guestQuote) parts.push(`<div class="dim"><i>"${esc(r.guestQuote)}"</i></div>`)
    // The walk's order is the puzzle: each stop with its thrill and fear, to move up or down.
    if (v.stops.length > 0) {
      const stopRows = v.stops
        .map(
          (s, i) =>
            `<tr><td><b>${s.order + 1}</b></td><td class="n">${s.thrill.toFixed(1)}</td><td class="n">${s.fear.toFixed(1)}</td><td class="tags" title="${tagText(s.tags)}">${tagText(s.tags)}</td>` +
            `<td><button data-action="stop" data-i="${i}" data-by="-1" ${i === 0 ? 'disabled' : ''} aria-label="Earlier">&#9650;</button></td>` +
            `<td><button data-action="stop" data-i="${i}" data-by="1" ${i === v.stops.length - 1 ? 'disabled' : ''} aria-label="Later">&#9660;</button></td></tr>`,
        )
        .join('')
      parts.push('<h3>Walk order</h3>', `<table class="dp-stops"><tr class="dim"><td></td><td class="n">thrill</td><td class="n">fear</td><td></td><td colspan="2"></td></tr>${stopRows}</table>`)
    }
    const rows: [string, string][] = [
      ['Appeal', r.appeal.toFixed(1)],
      ['Ticket', `$${r.ticketDollars.toFixed(0)}`],
      ['Revenue a year', money(r.revenueM)],
      ['Multiple', `${r.multiple.toFixed(2)}x`],
      ['Valuation', money(r.valuationM)],
    ]
    parts.push('<h3>All of it</h3>', `<table>${rows.map(([k, val]) => `<tr><td>${k}</td><td class="n">${esc(val)}</td></tr>`).join('')}</table>`)
    parts.push(`<table style="margin-top:6px">${r.lines.map((l) => `<tr><td>${esc(l.label)}</td><td class="n">${esc(lineValue(l.value, l.unit))}</td></tr>`).join('')}</table>`)
    parts.push('</div>')
    return parts.join('')
  }

  // ------------------------------------------------------------ beside the pointer

  const tipHtml = (v: BuilderView): { html: string; ok: boolean } | null => {
    const g = v.ghost
    if (!g) return v.hoverName ? { html: esc(v.hoverName), ok: true } : null
    if (!g.ok) return { html: `<span class="bad">${esc(g.refusals[0] ? shortWhy(g.refusals[0]) : 'Not here')}</span>`, ok: false }
    const lines = [g.costM > 0 ? money(g.costM) : 'Free']
    const after = g.after
    if (after) {
      if (v.demo) {
        const d = after.thrill - v.demo.thrill
        if (Math.abs(d) >= 0.05) lines.push(`<span class="${d >= 0 ? 'up' : 'down'}">Thrill ${signed(d)}</span>`)
      } else {
        const d = after.valuationM - v.ratings.valuationM
        if (Math.abs(d) >= 0.05) lines.push(`<span class="${d >= 0 ? 'up' : 'down'}">Value ${moneyDelta(d)}</span>`)
      }
    }
    return { html: lines.join(' '), ok: true }
  }

  const drawTip = (v: BuilderView) => {
    const content = tipHtml(v)
    const cell = cursor.hover
    const at = content && cell !== null && scene ? scene.toScreen(centre(cell, v.site.cellWorldMetres).x, centre(cell, v.site.cellWorldMetres).z) : null
    tip.hidden = !content || !at
    if (!content || !at) return
    if (tip.innerHTML !== content.html) tip.innerHTML = content.html
    tip.classList.toggle('bad', !content.ok)
    // Beside the cell, kept inside the window.
    const x = Math.min(at.x + 24, window.innerWidth - tip.offsetWidth - 8)
    const y = Math.min(Math.max(8, at.y - tip.offsetHeight - 16), window.innerHeight - tip.offsetHeight - 80)
    tip.style.transform = `translate(${x}px, ${y}px)`
  }

  const marksOf = (v: BuilderView): { marks: CellMark[]; lines: MarkLine[] } => {
    const marks: CellMark[] = []
    if (v.regulation) for (const c of v.regulation.cells) marks.push({ cell: c.cell, colour: c.covered ? PLAN_COLOUR.covered : PLAN_COLOUR.uncovered, opacity: c.covered ? 0.35 : 0.6 })
    if (v.ghost) for (const cell of v.ghost.cells) marks.push({ cell, colour: v.ghost.ok ? PLAN_COLOUR.ghostOk : PLAN_COLOUR.ghostBad, opacity: 0.6 })
    const penCell = new Map(v.pens.map((p) => [p.pen as number, { x: p.x + p.span / 2, z: p.z + p.span / 2 }]))
    const M = v.site.cellWorldMetres
    const lines = v.hungryLinks.flatMap((l) => {
      const from = penCell.get(l.from)
      const to = penCell.get(l.to)
      if (!from || !to) return []
      const a = Math.floor(from.z / M) * v.site.width + Math.floor(from.x / M)
      const b = Math.floor(to.z / M) * v.site.width + Math.floor(to.x / M)
      return [{ from: a as SiteCell, to: b as SiteCell, colour: PLAN_COLOUR.hungry }]
    })
    return { marks, lines }
  }

  /**
   * R36: the first large predator's arrival. The view glides to its pen, the panels step aside, and
   * the animal stands doing nothing much, turning its head slowly round; a pause, then the owner's
   * line. A few seconds, once a run; any click skips straight to the line.
   */
  let beat: { pen: PenPlan; t: number } | null = null
  const beatLength = () => PLAN_LOOK.arrival.glideSeconds + ADVISOR_TIMING.beatSeconds
  const endBeat = () => {
    if (!beat) return
    beat = null
    host.overlay.classList.remove('dp-beat')
    window.removeEventListener('pointerdown', skipBeat, true)
    advisor.react(OWNER_LINES.underwhelmed, ADVISOR_TIMING.ownerLineSeconds)
  }
  const skipBeat = (e: Event) => {
    // A click on the park only ends the beat (it places nothing); a click on a panel also does what it says.
    if (e.target === host.stage.renderer.domElement) {
      e.stopPropagation()
      e.preventDefault()
    }
    endBeat()
  }
  const startBeat = (pen: PenPlan) => {
    beat = { pen, t: 0 }
    host.overlay.classList.add('dp-beat')
    // In the capture phase, before the park's pointer sees the press.
    window.addEventListener('pointerdown', skipBeat, true)
    if (!scene) return
    const at = scene.animalAt(pen)
    scene.glide(at.x, at.z, PLAN_LOOK.arrival.step, PLAN_LOOK.arrival.glideSeconds)
  }
  /** The animal in its pen while the beat lasts: standing, its head (the whole animal, from above) turning slowly. */
  const beatPose = (): NonNullable<PlanFrame['posed']> => {
    if (!beat) return []
    const { turnRadians, facing } = PLAN_LOOK.arrival
    const k = Math.min(1, beat.t / beatLength())
    return [{ key: beat.pen.animal, facing: facing - turnRadians / 2 + turnRadians * (k * k * (3 - 2 * k)), clip: 'idle', clipTime: beat.t * 0.6 }]
  }

  /** The advisor's reactions to what changed since the last view. */
  const react = (v: BuilderView) => {
    const pens = new Map(v.pens.map((p) => [p.pen, p.species] as const))
    if (previousPens) {
      for (const p of v.pens) {
        if (previousPens.has(p.pen)) continue
        if (isLargePredator(p.species)) {
          // The first large predator: a beat with the animal in view, then the owner's line.
          if (!said.has('underwhelmed')) {
            said.add('underwhelmed')
            startBeat(p)
          }
        } else advisor.react(ARRIVAL_LINES[p.species], ADVISOR_TIMING.reactionSeconds)
      }
    }
    previousPens = pens
    if (previous) {
      if (v.demo && previous.demo && previous.demo.thrill < previous.demo.needed && v.demo.thrill >= v.demo.needed) advisor.react(REACTION_LINES.demoReached, ADVISOR_TIMING.reactionSeconds)
      if (!v.demo && !previous.ratings.gate.reached && v.ratings.gate.reached) advisor.react(REACTION_LINES.gateReached, ADVISOR_TIMING.reactionSeconds)
      // R50: the owner's line naming a diplodocus waits until the park has one.
      if (expectLineOn() && previous.pensOnWalk <= 1 && v.pensOnWalk > 1) once('expect', OWNER_LINES.expect, ADVISOR_TIMING.ownerLineSeconds)
    }
    previous = v
  }

  const redraw = () => {
    const v = last
    if (!v) return
    top.set(topHtml(v))
    left.set(leftHtml(v))
    left.el.classList.toggle('folded', folded.left)
    right.set(rightHtml(v))
    right.el.classList.toggle('folded', folded.right)
  }

  return {
    draw(view, frameSeconds) {
      time += frameSeconds
      last = view
      scene ??= createTopDownScene(host, view.site, (cell) => pick.click(cell, cursor.tool))
      const taken = pick.take(viewCursor.hover, viewCursor.tool)
      if (taken !== null) {
        const command = ghostCommand(view.ghost)
        if (command) send(view, command)
      }
      const hover = pick.waiting() ?? scene.hover()
      if (hover !== cursor.hover) setCursor({ ...cursor, hover })
      viewCursor = cursor
      // A part the palette no longer shows (the seed's one viewing point once placed) goes out of hand.
      if (cursor.tool.tool !== 'inspect' && !view.palette.some((e) => e.shown && sameEntry(e.tool, cursor.tool))) pickTool({ tool: 'inspect' })
      // The round's name heads the bar, so the money it brought needs no second label.
      figures.cash = track(figures.cash, view.cashM, view.round !== 'seed', '')
      figures.score = track(figures.score, view.demo ? view.demo.thrill : view.ratings.valuationM, false, '')
      react(view)
      if (beat) {
        beat.t += frameSeconds
        if (beat.t >= beatLength()) endBeat()
      }
      advisor.instruct(view.advice)
      advisor.frame(frameSeconds)
      const { marks, lines } = marksOf(view)
      const M = view.site.cellWorldMetres
      const labels = [
        ...view.pens.map((p) => ({ x: p.x + p.span / 2, z: p.z, text: SPECIES[p.species].name, kind: 'pen', colour: SPECIES_COLOUR[p.species] })),
        ...view.stops.map((s) => ({ ...centre(s.cell, M), text: `${s.order + 1}`, kind: 'stop' })),
      ]
      // R38: people about the park. The keepers always; guests once the walk comes back to where it left the visitor center.
      const route = view.route
      const looped = route.length > 3 && Math.abs(cellX(route[0]!) - cellX(route[route.length - 1]!)) + Math.abs(cellY(route[0]!) - cellY(route[route.length - 1]!)) <= 1
      const guests = looped ? walkers(route, M, time) : []
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks, lines, labels, opening: view.opening, commandCenters: view.commandCenters, posed: beatPose(), guests, keepers: keepers(view.plaza, M, time) })
      redraw()
      drawTip(view)
    },
    dispose() {
      window.removeEventListener('pointerdown', skipBeat, true)
      host.overlay.classList.remove('dp-beat')
      window.removeEventListener('keydown', onKey)
      host.stage.renderer.domElement.removeEventListener('contextmenu', onMenu)
      scene?.dispose()
      for (const p of [top, left, right]) p.dispose()
      tip.remove()
      advisor.dispose()
      style.remove()
      unmountOverlay()
    },
  }
}

const UNIT = { points: '', guests: ' guests', dollars: '$', millions: 'M', times: 'x', percent: '%' } as const

function lineValue(value: number, unit: keyof typeof UNIT): string {
  if (unit === 'dollars') return `$${value.toFixed(0)}`
  if (unit === 'millions') return money(value)
  if (unit === 'guests') return `${Math.round(value)} guests`
  return `${value.toFixed(unit === 'times' ? 2 : 1)}${UNIT[unit]}`
}
