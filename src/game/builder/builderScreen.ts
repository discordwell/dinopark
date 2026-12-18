/**
 * Unit `park-screens`. The builder: the park from above (topDownScene.ts) with as few words over it
 * as will do (R35). The advisor at the bottom says the one instruction (R36); the top bar holds the
 * round, a number only once the player has moved it, and the main button; the palette on the left
 * shows only what the round has introduced; the numbers and the walk's order are one click away on
 * the right, closed until asked for. Beside the pointer, the price, or why not, in a few words.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { BuilderCursor, BuilderTool, BuilderView, PaletteEntry, PenPlan, SeatReach } from '../../contract/view.ts'
import { ADVISOR_TIMING, ARRIVAL_LINES, OWNER_LINES, REACTION_LINES } from '../../core/data/advisor.ts'
import { PLAN_COLOUR, PLAN_LOOK, SPECIES_COLOUR } from '../../core/data/planLook.ts'
import { VALUE_CAUSES } from '../../core/data/economy.ts'
import { PARTS } from '../../core/data/parts.ts'
import { SPECIES } from '../../core/data/species.ts'
import { cellCentreWorld, cellX, cellY } from '../../core/ids.ts'
import { entranceStaff, keepers, walkers } from '../../core/view/guests.ts'
import { expectLineOn, isLargePredator, seatLines } from '../../core/view/advisor.ts'
import { drawnWalk, ghostCommand, penLabel } from '../../core/view/builderView.ts'
import { HOW, shortWhy } from '../../core/view/why.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import type { MountBuilder } from '../screens.ts'
import { ADVISOR_CSS, createAdvisor, type Face } from './advisor.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { createPanel, esc, money, moneyDelta, mountOverlay, staffCard } from './panels.ts'
import { riskNote } from './danger.ts'
import { barLegend, mendAt, penCard, penLine } from './penLines.ts'
import { ANIMAL_BARS } from '../../core/data/advisor.ts'
import { barNotes, track, type Figure, type noteOf } from './figures.ts'
import { createPick } from './pick.ts'
import { tipAt } from './tipAt.ts'
import { createTopDownScene, type CellMark, type PlanFrame, type TopDownScene } from './topDownScene.ts'

/**
 * The palette's groups, each named in a word with Astra's icon of what it holds (blind judge, round seven: six
 * text-only rows, and "Walk and viewing" unclear: since R78 the walk lays itself, and the group is where guests see from).
 */
const GROUPS: readonly { readonly key: PaletteEntry['group']; readonly name: string; readonly icon: BuilderTool }[] = [
  { key: 'pens', name: 'Animals', icon: { tool: 'pen', species: 'stegosaurus' } },
  { key: 'walk', name: 'Viewing', icon: { tool: 'view', kind: 'platform' } },
  { key: 'fences', name: 'Fences', icon: { tool: 'tier', tier: 2 } },
  { key: 'security', name: 'Security', icon: { tool: 'station' } },
  { key: 'buildings', name: 'Buildings', icon: { tool: 'building', building: 'bunker' } },
  { key: 'tools', name: 'Tools', icon: { tool: 'remove' } },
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
  // R67's asks, keyed by kind before the colon: an animal, a deck or another look, a lighter fence.
  animal: 'pens',
  short: 'pens',
  deck: 'walk',
  look: 'walk',
  lighter: 'fences',
}

/** The palette entry's short name: the label without its unit. */
/** The width of a pen tile's pip at 10. */
const PIP_PX = 36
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
const ONE_OFF: ReadonlySet<BuilderTool['tool']> = new Set(['building', 'pen', 'tunnel'])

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

/** How tall, in metres, the pen's animal stands as drawn: its asset's height at its scale. */
function standsTall(v: BuilderView, pen: PenPlan): number {
  const animal = v.entities.find((e) => e.key === pen.animal)
  return animal ? assetSpec(animal.asset).size[1] * animal.scale : 0
}

/** The pen whose ground holds `cell`, as the plan draws it. */
function penOn(v: BuilderView, cell: SiteCell): PenPlan | undefined {
  const c = centre(cell, v.site.cellWorldMetres)
  return v.pens.find((p) => c.x > p.x && c.x < p.x + p.span && c.z > p.z && c.z < p.z + p.span)
}

/** R76: while the walk is re-routed the value holds, with what finishing would make it beside it. */
function pendingHtml(v: BuilderView): string {
  const pending = v.gauge.pendingM
  return pending === null || pending === undefined ? '' : `<span class="dim"> → ${money(pending)}</span>`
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
  // The Numbers panel shows three numbers and what would add most; the tables wait for a click (round five: words).
  let allNumbers = false
  let cause = ''
  const figures: { cash: Figure | null; score: Figure | null } = { cash: null, score: null }
  let previousPens: Map<PenId, string> | null = null
  let previous: BuilderView | null = null

  const setCursor = (next: BuilderCursor) => {
    cursor = next
    host.setUi({ cursor })
  }
  /** The cell whose card is open: a station's (R37) or a pen's, by a click with nothing in hand; or null. */
  let pinned: SiteCell | null = null
  const pickTool = (tool: BuilderTool) => {
    pinned = null
    setCursor({ ...cursor, tool, drag: [] })
  }

  const unmountOverlay = mountOverlay(host.overlay)
  const style = document.createElement('style')
  style.textContent = ADVISOR_CSS
  host.overlay.append(style)
  const advisor = createAdvisor(host.overlay)
  /** A line said once a session. */
  const once = (key: string, text: string, seconds: number, delay = 0, face: Face = 'neutral') => {
    if (said.has(key)) return
    said.add(key)
    advisor.react(text, seconds, delay, face)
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
      if (command.kind === 'placeView') advisor.react(REACTION_LINES.viewPlaced, ADVISOR_TIMING.reactionSeconds, 0, 'pleased')
      if (command.kind === 'placeStation') once('station', REACTION_LINES.stationPlaced, ADVISOR_TIMING.reactionSeconds, 0, 'dry')
      if (command.kind === 'remove') advisor.react(REACTION_LINES.removed, ADVISOR_TIMING.reactionSeconds, 0, 'dry')
      if (ONE_OFF.has(cursor.tool.tool) && ghostCommand(view.ghost) === command) pickTool({ tool: 'inspect' })
    } else {
      const why = view.ghost && !view.ghost.ok && ghostCommand(view.ghost) === command && view.ghost.refusals[0] ? shortWhy(view.ghost.refusals[0], view.walkState, cursor.tool) : 'Not now'
      advisor.react(REACTION_LINES.refused.replace('{why}', `${why.replace(/\.$/, '')}.`), ADVISOR_TIMING.refusalSeconds)
    }
  }

  const tip = document.createElement('div')
  tip.className = 'dp-tip'
  tip.hidden = true
  host.overlay.append(tip)
  // The card a click opens, docked beside what was clicked: a station's (R37) or a pen's; a click on it closes it.
  const card = document.createElement('div')
  card.style.cssText = 'position:absolute;left:0;top:0'
  card.hidden = true
  card.addEventListener('click', () => {
    pinned = null
  })
  host.overlay.append(card)

  const onAction = (action: string, data: DOMStringMap) => {
    const view = last
    if (!view) return
    switch (action) {
      case 'tool': {
        const entry = view.palette.find((e) => entryKey(e.tool) === data.key)
        pickTool(entry ? entry.tool : { tool: 'inspect' })
        // On a small window the drawer closes once a part is in hand, so the site shows.
        if (entry && small()) folded.left = true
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
      case 'allNumbers':
        allNumbers = !allNumbers
        break
      case 'regulation':
        setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
        break
      case 'advance':
        if (view.round === 'betweenDays') host.setUi({ rebuilding: false })
        // R78: a shut button answers a click with its reason, naming the pen when a pen is why.
        else if (view.advance.refusals.length > 0) advisor.react(view.advance.refusals[0] ?? '', ADVISOR_TIMING.refusalSeconds, 0, 'concerned')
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

  /** The part goes out of hand; a click made with it that waits for the next view is placed first (round five: Esc straight after a click lost the click). */
  const putDown = () => {
    if (pick.putDown()) pickTool({ tool: 'inspect' })
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code === 'Escape') putDown()
    if (e.code === 'KeyR' && !e.repeat) setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
  }
  window.addEventListener('keydown', onKey)
  // A right click puts the part down, as Esc does.
  const onMenu = () => putDown()
  host.stage.renderer.domElement.addEventListener('contextmenu', onMenu)

  // ------------------------------------------------------------ the numbers that move

  const figureHtml = (figure: Figure | null, note: ReturnType<typeof noteOf>, text: string, delta: (d: number) => string) => {
    // A number not shown yet keeps its place, so the bar's button never moves under the pointer (second first-timer, 2026-12-17).
    if (!figure?.shown) return `<span class="fig" style="visibility:hidden" aria-hidden="true">${text}</span>`
    const small = note ? ` <small class="${note.delta < 0 ? 'down' : 'up'}">${note.delta !== 0 ? delta(note.delta) : ''} ${esc(note.cause)}</small>` : ''
    return `<span class="fig">${text}${small}</span>`
  }

  // ------------------------------------------------------------ top: the round, its numbers, its button

  const topHtml = (v: BuilderView) => {
    const blocked = v.advance.refusals.length > 0
    const notes = barNotes(figures.cash, figures.score, time)
    // Each figure named where it first appears (round seven's blind judge: two unnamed dollar figures and a bare '/ $355.0M').
    const cash = figureHtml(figures.cash, notes.cash, `<span class="dim">Cash</span> <b class="m">${money(v.cashM)}</b>`, moneyDelta)
    const score = v.demo
      ? figureHtml(figures.score, notes.score, `Thrill <b>${v.demo.thrill.toFixed(1)}</b><span class="dim"> / ${v.demo.needed.toFixed(1)} goal</span>`, (d) => signed(d))
      : figureHtml(figures.score, notes.score, `Value <b class="m">${money(v.gauge.valueM)}</b>${pendingHtml(v)}<span class="dim"> / ${money(v.gauge.targetM)} goal</span>`, moneyDelta)
    return [
      '<div class="row">',
      // Astra's emblem, the park's mark, heads the bar (ui/emblem.ts at 24 px).
      `<span class="emblem" aria-hidden="true">${emblem[24]}</span>`,
      `<span class="round">${esc(v.roundName)}</span>`,
      cash,
      score,
      // R98: the next thing the player can do is the brightest thing on the bar. Shut, it is neither the next
      // action nor dead: it shows what it waits for as a small picture, still takes a click and says why (R78).
      // Open or shut it keeps one width (the picture's place is always there, a go mark when open), so it
      // never moves under the pointer as it opens (the second first-timer; tools/first-half-check.ts).
      `<button data-action="advance" class="go${blocked ? ' shut' : ''}" aria-disabled="${blocked}" title="${esc(v.advance.refusals[0] ?? '')}"><span class="lacks" aria-hidden="true">${blocked ? (v.advance.lacks ? glyph(v.advance.lacks) : '') : '&#9654;'}</span>${esc(v.advance.label)}</button>`,
      '</div>',
    ].join('')
  }

  // ------------------------------------------------------------ left: the palette

  const tileHtml = (e: PaletteEntry, lacks: BuilderTool | null) => {
    const on = sameEntry(e.tool, cursor.tool)
    // R98: the part the main button waits for is the lit row until it is in hand.
    const wanted = !on && lacks !== null && sameEntry(e.tool, lacks)
    const cls = ['dp-tile', on ? 'on' : '', wanted ? 'wanted' : '', e.affordable ? '' : 'poor'].join(' ')
    const price = e.costM > 0 ? money(e.costM) : ''
    // An animal says what it is for without words: two pips, wonder and fear (first-timer, 2026-12-17: "which one is the right one?").
    const s = e.tool.tool === 'pen' ? SPECIES[e.tool.species] : null
    const pip = (cls: string, of: number) => `<i class="${cls}" style="width:${PIP_PX}px"><b style="width:${Math.round((Math.min(10, of) / 10) * PIP_PX)}px"></b></i>`
    // The price under the name, so a long name is never cut ("Velocirapt...", "Security s...": round eight).
    const bars = s ? `<span class="mt">${pip('aw', s.builder.awe)}${pip('me', s.builder.menace)}</span>` : ''
    const name = `<span class="nm"><b>${esc(shortName(e))}</b><span class="sub">${bars}<span class="pr">${price}</span></span></span>`
    const title = s ? `${e.label}. ${s.builder.meaning} ${ANIMAL_BARS.awe} ${s.builder.awe}, ${ANIMAL_BARS.menace.toLowerCase()} ${s.builder.menace}.` : e.label
    return `<button data-action="tool" data-key="${entryKey(e.tool)}" class="${cls}" title="${esc(title)}">${glyph(e.tool)}${name}</button>`
  }

  const toolCardHtml = (v: BuilderView) => {
    const tool = cursor.tool
    const entry = v.palette.find((e) => sameEntry(e.tool, tool))
    if (!entry || tool.tool === 'inspect') return ''
    const parts = [`<div class="dp-tool"><p>${esc(HOW[tool.tool])}</p>`]
    if (tool.tool === 'station') parts.push(`<button data-action="regulation" class="${cursor.showRegulation ? '' : 'on'}">${cursor.showRegulation ? 'Show' : 'Hide'} coverage (R)</button>`)
    parts.push('<button data-action="putDown" class="ghost">Put down (Esc)</button></div>')
    return parts.join('')
  }

  const leftHtml = (v: BuilderView) => {
    const held = v.palette.find((e) => sameEntry(e.tool, cursor.tool))
    const open = openGroup ?? held?.group ?? null
    const lacks = v.advance.lacks
    const head = `<div class="dp-head" data-action="fold" data-fold="left"><b>Build</b><button class="fold" data-action="fold" data-fold="left" aria-label="${folded.left ? 'Open' : 'Close'} the palette">${folded.left ? '&#9656;' : '&#9666;'}</button></div>`
    const groups = GROUPS.map((g) => {
      const entries = v.palette.filter((e) => e.group === g.key && e.shown)
      if (entries.length === 0) return ''
      const isOpen = open === g.key
      // R98: the group of what the main button waits for carries the light, as does the advisor's.
      const hint = (HINT[v.advice.key.split(':')[0] ?? ''] === g.key || entries.some((e) => lacks !== null && sameEntry(e.tool, lacks))) && !isOpen && held?.group !== g.key
      // The animals' two bars say what they are the first time they are seen, before any pen stands (fourth stranger, R94).
      const legend = g.key === 'pens' && v.pens.length === 0 ? barLegend() : ''
      return `<div class="dp-group${hint ? ' hint' : ''}"><button class="gh" data-action="group" data-group="${g.key}" aria-expanded="${isOpen}">${glyph(g.icon)}<span>${g.name}</span>${isOpen ? '&#9662;' : '&#9656;'}</button>${isOpen ? `<div class="dp-tiles">${legend}${entries.map((e) => tileHtml(e, lacks)).join('')}</div>` : ''}</div>`
    }).join('')
    return head + `<div class="dp-body">${groups}${toolCardHtml(v)}</div>`
  }

  // ------------------------------------------------------------ right: the numbers, one click away

  const rightHtml = (v: BuilderView) => {
    const r = v.ratings
    const g = r.gate
    const head = `<div class="dp-head" data-action="fold" data-fold="right"><b>Numbers</b><button class="fold" data-action="fold" data-fold="right" aria-label="${folded.right ? 'Open' : 'Close'} the numbers">${folded.right ? '&#9666;' : '&#9656;'}</button></div>`
    if (folded.right) return head
    const parts: string[] = [head, '<div class="dp-body">']
    if (v.demo) {
      const d = v.demo
      const share = Math.min(1, d.thrill / Math.max(0.01, d.needed * 1.5))
      parts.push(`<div class="dp-big">${d.thrill.toFixed(1)} <span class="dim" style="font-size:13px;font-weight:400">thrill of ${d.needed.toFixed(1)} needed</span></div>`)
      parts.push(`<div class="dp-gauge ${d.thrill >= d.needed ? 'ok' : ''}"><div style="width:${(share * 100).toFixed(0)}%"></div></div>`)
      parts.push(d.thrill >= d.needed ? `<div class="ok">Raises ${money(d.raiseM)}.</div>` : '<div class="bad">Investors would pass.</div>')
    } else {
      // The same value as the top bar (R76's gauge), so the two never disagree.
      const share = Math.max(0, Math.min(1, v.gauge.valueM / v.gauge.targetM))
      parts.push(`<div class="dp-big">${money(v.gauge.valueM)} <span class="dim" style="font-size:13px;font-weight:400">of ${money(v.gauge.targetM)}</span></div>`)
      parts.push(`<div class="dp-gauge ${g.reached ? 'ok' : ''}"><div style="width:${(share * 100).toFixed(0)}%"></div></div>`)
      const most = g.gaps.find((gap) => gap.worthM >= 0.05)
      if (most) parts.push('<h3>Would add most</h3>', `<div class="dp-cause"><span>${esc(most.sentence || most.lever)}</span><b>+${money(most.worthM)}</b></div>`)
      const unseen = v.gauge.outOfSightM ?? 0
      if (unseen >= 0.05) parts.push(`<div class="dim">${money(unseen)} of it is animals nobody sees</div>`)
    }
    parts.push(`<div class="dp-chips"><div title="Guests want fear from 4 to 7"><small>Fear</small><b>${r.fear.toFixed(1)}</b></div><div><small>Guests</small><b>${Math.round(r.guestsPerDay)}</b></div></div>`)
    parts.push(`<button class="more" data-action="allNumbers">${allNumbers ? 'Fewer' : 'All the numbers'}</button>`)
    if (!allNumbers) {
      parts.push('</div>')
      return parts.join('')
    }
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
    // R37: a station says a click shows who works there.
    const staffed = v.staff.some((s) => s.station === cursor.hover && s.station !== pinned)
    if (!g) {
      // A part in hand with nothing to act on here says how it is placed (second first-timer: the glass tunnel's silent click).
      if (cursor.tool.tool !== 'inspect') return cursor.hover !== null && HOW[cursor.tool.tool] ? { html: `<span class="bad">${esc(HOW[cursor.tool.tool])}</span>`, ok: false } : null
      const pen = cursor.hover === null ? undefined : penOn(v, cursor.hover)
      if (pen && cursor.hover !== pinned) return { html: penLine(v, pen), ok: true }
      return v.hoverName && cursor.hover !== pinned ? { html: esc(v.hoverName) + (staffed ? ' <span class="dim">click to see who works here</span>' : ''), ok: true } : null
    }
    if (!g.ok) return { html: `<span class="bad">${esc(g.refusals[0] ? shortWhy(g.refusals[0], v.walkState, cursor.tool) : 'Not here')}</span>`, ok: false }
    // R39: the look tool over another command center moves in.
    const command = ghostCommand(g)
    const lines = [command?.kind === 'occupy' ? 'Move in' : g.costM > 0 ? money(g.costM) : 'Free']
    // A viewing point says which pen it faces (second first-timer, and again by play: one between two pens went to the other).
    const faces = command?.kind === 'placeView' || command?.kind === 'placeGlass' ? v.pens.find((p) => p.pen === command.pen) : undefined
    if (faces) lines.push(`<b>${esc(SPECIES[faces.species].name)}</b> ${penLabel(faces.pen)}`)
    const after = g.after
    if (after) {
      if (v.demo) {
        const d = after.thrill - v.demo.thrill
        if (Math.abs(d) >= 0.05) lines.push(`<span class="${d >= 0 ? 'up' : 'down'}">Thrill ${signed(d)}</span>`)
      }
    }
    // R66: the honest change in value and its cause; a pen nobody sees yet says what it adds once seen.
    const value = !v.demo ? g.value : null
    if (value) {
      if (Math.abs(value.deltaM) >= 0.05) lines.push(`<span class="${value.deltaM >= 0 ? 'up' : 'down'}">Value ${moneyDelta(value.deltaM)}</span> <span class="dim">${esc(VALUE_CAUSES[value.cause])}</span>`)
      // R75: what seeing it would add: one number and one cause (the fourth stranger could not read "for $12.6M").
      if (value.seenDeltaM !== null && Math.abs(value.seenDeltaM) >= 0.05) lines.push(`<span class="${value.seenDeltaM >= 0 ? 'up' : 'down'}">${moneyDelta(value.seenDeltaM)} once seen</span>`)
    }
    // R94: what the part risks, beside what it adds.
    const risk = !v.demo ? riskNote(g.risk) : ''
    if (risk) lines.push(risk)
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
    const placed = tipAt(at, { w: tip.offsetWidth, h: tip.offsetHeight }, { w: window.innerWidth, h: window.innerHeight }, top.el.getBoundingClientRect())
    tip.style.transform = `translate(${placed.x}px, ${placed.y}px)`
  }

  /** The command center the player occupies, when `cell` is under it. */
  const seatOn = (v: BuilderView, cell: SiteCell) => v.commandCenters.find((c) => c.occupied && Math.abs(cellCentreWorld(cell, v.site.cellWorldMetres).x - c.x) < c.span / 2 && Math.abs(cellCentreWorld(cell, v.site.cellWorldMetres).z - c.z) < c.span / 2)
  /** R39: the occupied command center's reach while it is selected (art/exhibits: shown only while placing or inspecting). */
  const seatReach = (v: BuilderView, cell: SiteCell | null): SeatReach | null => {
    const seat = cell === null ? undefined : seatOn(v, cell)
    return seat ? { center: seat, watched: v.pens.filter((p) => p.watched) } : null
  }

  /** The open card: a station's member (R37), or a pen's animal and number; beside what was clicked. */
  const drawCard = (v: BuilderView) => {
    const station = v.staff.find((s) => s.station === pinned)
    const pen = station || pinned === null ? undefined : penOn(v, pinned)
    const M = v.site.cellWorldMetres
    const point = station ? centre(station.station, M) : pen && scene ? scene.animalAt(pen) : null
    const at = point && scene ? scene.toScreen(point.x, point.z) : null
    card.hidden = !at
    if (!at) return
    const html = station ? staffCard(station.staff) : pen ? penCard(v, pen) : ''
    if (card.innerHTML !== html) card.innerHTML = html
    // The card's pointer at what was clicked, the card kept inside the window.
    const box = card.firstElementChild as HTMLElement | null
    const x = Math.min(at.x + 30, window.innerWidth - (box?.offsetWidth ?? 264) - 8)
    const y = Math.min(Math.max(8, at.y - 82), window.innerHeight - (box?.offsetHeight ?? 116) - 80)
    card.style.transform = `translate(${x}px, ${y}px)`
  }

  const marksOf = (v: BuilderView): CellMark[] => {
    const marks: CellMark[] = []
    // R78: the path a viewing point brings, cell by cell, under its ghost.
    for (const cell of v.fits) marks.push({ cell, colour: PLAN_COLOUR.ghostOk, opacity: PLAN_LOOK.fitsOpacity })
    if (v.ghost?.ok) for (const cell of v.ghost.spur ?? []) marks.push({ cell, colour: PLAN_COLOUR.ghostPath, opacity: PLAN_LOOK.ghostPathOpacity })
    if (v.ghost) for (const cell of v.ghost.cells) marks.push({ cell, colour: v.ghost.ok ? PLAN_COLOUR.ghostOk : PLAN_COLOUR.ghostBad, opacity: v.ghost.ok ? PLAN_LOOK.ghostOkOpacity : PLAN_LOOK.ghostBadOpacity })
    return marks
  }

  /**
   * R36: the first large predator's arrival. The view glides to its pen, the panels step aside, and
   * the animal stands doing nothing much, turning its head slowly round; a pause, then the owner's
   * line. A few seconds, once a run; any click skips straight to the line. The first animal fed by
   * hand (R50) has the same beat at its deck, and the owner's third line (`fed`).
   */
  let beat: { pen: PenPlan; t: number; kind: 'arrival' | 'fed' } | null = null
  const beatLength = () => PLAN_LOOK.arrival.glideSeconds + ADVISOR_TIMING.beatSeconds
  const endBeat = () => {
    if (!beat) return
    const { kind } = beat
    beat = null
    host.overlay.classList.remove('dp-beat')
    window.removeEventListener('pointerdown', skipBeat, true)
    // The view goes back to the park as it was (first-timer, 2026-12-17: the close-up stayed until zoomed out by hand).
    scene?.glideBack(PLAN_LOOK.arrival.glideSeconds)
    if (kind === 'arrival') advisor.react(OWNER_LINES.underwhelmed, ADVISOR_TIMING.ownerLineSeconds, 0, 'dry')
    else once('expect', OWNER_LINES.expect, ADVISOR_TIMING.ownerLineSeconds, 0, 'pleased')
  }
  const skipBeat = (e: Event) => {
    // A click on the park only ends the beat (it places nothing); a click on a panel also does what it says.
    if (e.target === host.stage.renderer.domElement) {
      e.stopPropagation()
      e.preventDefault()
    }
    endBeat()
  }
  const startBeat = (pen: PenPlan, kind: 'arrival' | 'fed') => {
    beat = { pen, t: 0, kind }
    host.overlay.classList.add('dp-beat')
    // In the capture phase, before the park's pointer sees the press.
    window.addEventListener('pointerdown', skipBeat, true)
    if (!scene) return
    const at = kind === 'fed' && pen.feeding ? pen.feeding : scene.animalAt(pen)
    scene.glide(at.x, at.z, PLAN_LOOK.arrival.step, PLAN_LOOK.arrival.glideSeconds)
  }
  /** The animal in its pen while the arrival's beat lasts: standing, its head (the whole animal, from above) turning slowly; one fed by hand goes on eating. */
  /** A line drawn with the walk tool waits to be sent (R85). */
  let drawn = false
  /** The view is still on the untouched seed's first frame: the way in, the hall and the lab. */
  let wayIn = true
  const beatPose = (): NonNullable<PlanFrame['posed']> => {
    if (!beat || beat.kind !== 'arrival') return []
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
            startBeat(p, 'arrival')
          }
        } else advisor.react(ARRIVAL_LINES[p.species], ADVISOR_TIMING.reactionSeconds, 0, 'pleased')
      }
    }
    previousPens = pens
    if (previous) {
      if (v.demo && previous.demo && previous.demo.thrill < previous.demo.needed && v.demo.thrill >= v.demo.needed) advisor.react(REACTION_LINES.demoReached, ADVISOR_TIMING.reactionSeconds, 0, 'pleased')
      if (!v.demo && !previous.ratings.gate.reached && v.ratings.gate.reached) advisor.react(REACTION_LINES.gateReached, ADVISOR_TIMING.reactionSeconds, 0, 'pleased')
      // R39: moving in, the view glides to the seat taken (the glow travels there in the scene), and the
      // first seat by the animals is called risky, once; what it sees is drawn on the map.
      const was = previous.commandCenters.find((c) => c.occupied)
      const seat = v.commandCenters.find((c) => c.occupied)
      if (was && seat && was.corner !== seat.corner) scene?.glide(seat.x, seat.z, Infinity, PLAN_LOOK.seatMove.glideSeconds)
      for (const l of seatLines(previous, v)) once('seatNear', l.text, ADVISOR_TIMING.reactionSeconds, 0, 'concerned')
      // R50: the owner's line naming a diplodocus that eats from guests' hands waits for that moment: the
      // first animal fed by hand from a deck, with the view gliding to it as for the tyrannosaur.
      const before = previous
      const fed = v.pens.find((p) => p.feeding !== null && !before.pens.some((q) => q.pen === p.pen && q.feeding !== null))
      if (fed && expectLineOn() && !beat && !said.has('fed')) {
        said.add('fed')
        startBeat(fed, 'fed')
      }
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
      scene ??= createTopDownScene(host, view.site, (cell) => pick.click(cell, cursor.tool), {
        // R85: with the walk tool in hand a drag lays path where it goes; the view pans by the keys, the edges and the wheel.
        draws: () => cursor.tool.tool === 'walk',
        onDraw: (crossed, done) => {
          const drag = drawnWalk(last?.route ?? [], crossed)
          setCursor({ ...cursor, drag })
          const end = drag[drag.length - 1]
          // Let go, the line is placed as a click on its last cell would place the ghost's command.
          if (done && end !== undefined) {
            drawn = true
            pick.click(end, cursor.tool)
          } else if (done) setCursor({ ...cursor, drag: [] })
        },
      })
      const taken = pick.take(viewCursor.hover, viewCursor.tool)
      if (taken !== null) {
        const command = ghostCommand(view.ghost)
        if (command) send(view, command)
        // With nothing in hand, a click on a station (R37) or a pen opens its card, and a click elsewhere closes it.
        else if (cursor.tool.tool === 'inspect') pinned = taken !== pinned && (view.staff.some((s) => s.station === taken) || penOn(view, taken) !== undefined || seatOn(view, taken) !== undefined) ? taken : null
        // A part in hand that has nothing to act on here says how it is placed, so no click goes unanswered.
        else advisor.react(HOW[cursor.tool.tool], ADVISOR_TIMING.refusalSeconds)
      }
      // A drawn line is sent once; the walk tool stays in hand for the next.
      if (drawn && (taken !== null || pick.waiting() === null)) {
        drawn = false
        setCursor({ ...cursor, drag: [] })
      }
      if (pick.putDownNow()) pickTool({ tool: 'inspect' })
      const hover = pick.waiting() ?? scene.hover()
      if (hover !== cursor.hover) setCursor({ ...cursor, hover })
      viewCursor = cursor
      // A part the palette no longer shows (the seed's one viewing point once placed) goes out of hand.
      if (cursor.tool.tool !== 'inspect' && !view.palette.some((e) => e.shown && sameEntry(e.tool, cursor.tool))) pickTool({ tool: 'inspect' })
      // The round's name heads the bar, so the money it brought needs no second label.
      figures.cash = track(figures.cash, view.cashM, view.round !== 'seed', '', time, cause, ADVISOR_TIMING.reactionSeconds)
      // R66: the round's goal is on the bar from the first frame, so the bar keeps its width when it would first move.
      figures.score = track(figures.score, view.demo ? view.demo.thrill : view.gauge.valueM, true, '', time, cause, ADVISOR_TIMING.reactionSeconds)
      react(view)
      if (beat) {
        beat.t += frameSeconds
        if (beat.t >= beatLength()) endBeat()
      }
      advisor.instruct(view.advice)
      advisor.frame(frameSeconds)
      const M = view.site.cellWorldMetres
      const labels = [
        // A pen's name rides with its animal. Hunger is a trade the player made, not a fault: it shows on the pen's card, not over the map.
        // Over its head, so at a near zoom the name never crosses the animal's legs (round six).
        ...view.pens.filter((p) => !p.unseen).map((p) => ({ ...scene!.animalAt(p), y: standsTall(view, p), text: SPECIES[p.species].name, kind: 'pen', colour: SPECIES_COLOUR[p.species], lift: PLAN_LOOK.labelLift })),
        // R78: a pen nobody can see is marked on the map, at every zoom, at the pen's far corner. A closed eye, not
        // words: "Dilophosaurus: unseen" beside the animal in plain view was a word the picture denied (blind judge, round seven).
        ...view.pens.filter((p) => p.unseen && !view.demo).map((p) => ({ x: p.x + p.span * PLAN_LOOK.unseenAt, z: p.z + p.span * PLAN_LOOK.unseenAt, text: '', kind: 'unseen' })),
        ...view.stops.map((s) => ({ ...centre(s.cell, M), text: `${s.order + 1}`, kind: 'stop' })),
        // R39: a defect the near seat found, mended on the fence side that faces the seat (a far seat shows nothing).
        ...view.pens.filter((p) => p.defectFound).map((p) => ({ ...mendAt(p, view.commandCenters.find((c) => c.occupied)), text: '', kind: 'mend' })),
        // The visitor center, where every walk starts, named on the map (first-timer, 2026-12-17). The lab's name went with
        // R78: no walk is closed at it any more (round five: words).
        // Over its roof, so the name never covers the sign (the way in's first frame).
        ...view.entities.filter((e) => e.key === 'building:visitorCenter').map((e) => ({ x: e.at.x, z: e.at.z, y: assetSpec(e.asset).size[1] * e.scale, text: PARTS.visitorCenter.name, kind: 'place', lift: PLAN_LOOK.labelLift })),
      ]
      // R38: people about the park. The keepers always, round the buildings. Guests only once the park has opened,
      // on a walk that comes back to where it left the visitor center; before that a few keepers walk it (round six:
      // guests on the walk before opening while none came in at the gate).
      const opened = view.round === 'betweenDays' || view.round === 'bridge'
      const route = view.route
      const looped = route.length > 3 && Math.abs(cellX(route[0]!) - cellX(route[route.length - 1]!)) + Math.abs(cellY(route[0]!) - cellY(route[route.length - 1]!)) <= 1
      const walking = looped ? walkers(route, M, time, view.stops.map((s) => s.cell)) : []
      const guests = opened ? walking : []
      const hall = view.entities.find((e) => e.key === 'building:visitorCenter')
      // Staff at the gate from the first frame, so the way in has people who read as people (blind judge, round seven).
      const atGate = hall ? entranceStaff(hall.at.x, view.site.height * M) : []
      const staff = [...keepers(view.plaza, M, time), ...atGate, ...(opened ? [] : walking.filter((_, i) => i % PLAN_LOOK.keepersOnWalkEvery === 0))]
      // Guests come in by the way in once the park is open, and a few early ones once the demo is presented.
      const arriving = opened || view.round === 'seriesA'
      const arrivingEvery = opened ? 1 : PLAN_LOOK.earlyArrivalsEvery
      // The untouched seed opens on the way in, until the first animal is in hand (brochure.md "First frame"); once the park has opened, guests arrive by it.
      wayIn &&= view.round === 'seed' && view.pens.length === 0 && cursor.tool.tool === 'inspect'
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks: beat ? [] : marksOf(view), labels, opening: view.opening, meadow: view.meadow, pointing: cursor.tool.tool !== 'inspect' && !view.ghost, wayIn, arriving, arrivingEvery, commandCenters: view.commandCenters, posed: beatPose(), guests, keepers: staff, reach: beat ? null : (view.ghost?.seat ?? seatReach(view, pinned)), coverage: beat ? null : (view.regulation?.cells ?? null) })
      redraw()
      drawTip(view)
      drawCard(view)
    },
    dispose() {
      window.removeEventListener('pointerdown', skipBeat, true)
      host.overlay.classList.remove('dp-beat')
      window.removeEventListener('keydown', onKey)
      host.stage.renderer.domElement.removeEventListener('contextmenu', onMenu)
      scene?.dispose()
      for (const p of [top, left, right]) p.dispose()
      tip.remove()
      card.remove()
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
