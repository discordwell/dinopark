/**
 * What stands on a zone of ours on the island's screen (07 section 21; art/island's brochure.md, "Signs, switch and
 * hand"): its pin, its sign of heads with the chip, and, on the selected zone, its switch and its keep, laid out as art's
 * selected frame says. HTML only, from the rules' own view (core's `islandView`): it decides nothing. Every press inside
 * a zone's group carries `data-zone`, so the screen gives it to that zone and never to the ground behind it.
 */
import { keep, ridingIcon, settingIcon, settingPin, sign, type Count, type SignPart } from '../../assets/looks/brochure/island/index.ts'
import { headIcon } from '../../assets/looks/brochure/island/sign.ts'
import { SECURITY, type Setting } from '../../core/data/island.ts'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import type { ChipView, SignCount, SignView, ZoneView } from '../../core/island/view.ts'
import { esc } from '../builder/panels.ts'
import { SETTING_WORD, switchPay, switchPrice } from './islandWords.ts'

/** Art's frames: a zone 170 px wide on the map (0.4 px a metre), 849 px in the selected frame (2 px a metre). */
export const FAR_ZONE_PX = 170
export const NEAR_ZONE_PX = 849

/** How a zone of ours shows: the map's few marks, its whole sign (under the pointer, or close), or selected with its switch. */
export type ZoneMode = 'compact' | 'open' | 'selected'

/**
 * What a hover on the selected zone previews, dashed: the switch's setting with the chip's number in it, or the keep's
 * button with the sign as the rules would forecast it at that keep (round three, step 1 (d)).
 */
export type Preview =
  | { readonly setting: Setting; readonly rating: number; readonly sign: SignView | null }
  | { readonly keep: SignView }

/** The heads a kind shows in its rows on the sign (the rules' rows: SIGN.perRow a row, sharing SIGN.rows). */
const inRows = (c: SignCount | null): number => (c ? c.rows.reduce((a, r) => a + r.heads, 0) : 0)
const countOf = (c: SignCount | null, red = 0): Count | null => c && { kind: c.kind, n: inRows(c), delta: c.next - c.n, red: Math.min(red, inRows(c)) }

const part = (p: SignPart, k: number, ox: number, oy: number): string =>
  `<div class="part" style="left:${(ox + p.x * k).toFixed(1)}px;top:${(oy + p.y * k).toFixed(1)}px;width:${(p.w * k).toFixed(1)}px;height:${(p.h * k).toFixed(1)}px">${p.art}</div>`

/**
 * The "+N": the heads past the sign's rows, where art puts its own tag, one per kind with that kind's head before it, so
 * it reads "eleven more of these" (round four, step 2: stranger X took a bare "+11" for births).
 */
const more = (cs: readonly (SignCount | null)[], k: number, ox: number, oy: number): string => {
  const over = cs.filter((c): c is SignCount => c !== null && c.more > 0)
  return over.length === 0 ? '' : `<div class="more" style="left:${(ox + 19.5 * k).toFixed(1)}px;top:${(oy - 14 * k).toFixed(1)}px;font-size:${(8 * k).toFixed(1)}px">` +
    over.map((c) => `<span><i>${headIcon(c.kind)}</i>+${c.more}</span>`).join('') + '</div>'
}

/**
 * The chip's band: 0 to 10 in eleven steps, the owner's "most comfortable between 3 and 7" filled green, the number's
 * place marked (round three, step 1 (c): which way is good, said without a sentence). Drawn only; the band is the rules'.
 */
export function bandScale(rating: number, w: number, h: number): string {
  const n = Math.max(0, Math.min(10, Math.round(rating)))
  const step = (w - 2) / 11
  const cells = Array.from({ length: 11 }, (_, i) => {
    const inBand = i >= SECURITY.bandLow && i <= SECURITY.bandHigh
    return `<rect x="${(1 + i * step).toFixed(2)}" y="${(h * 0.3).toFixed(2)}" width="${(step - 0.6).toFixed(2)}" height="${(h * 0.55).toFixed(2)}" fill="${inBand ? '#2fb37a' : '#e6ddbf'}"/>`
  }).join('')
  const x = 1 + (n + 0.5) * step
  const mark = `<path d="M${(x - step * 0.62).toFixed(2)} 0H${(x + step * 0.62).toFixed(2)}L${x.toFixed(2)} ${(h * 0.62).toFixed(2)}Z" fill="#123849"/>` +
    `<rect x="${(1 + n * step - 0.4).toFixed(2)}" y="${(h * 0.25).toFixed(2)}" width="${(step + 0.2).toFixed(2)}" height="${(h * 0.65).toFixed(2)}" fill="none" stroke="#123849" stroke-width="1.1"/>`
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${cells}${mark}</svg>`
}
/** The band under art's chip, at the sign's scale `k` (art's chip stands at 11 left, 13 down, 56 by 14). */
const bandUnder = (rating: number, k: number, ox: number, oy: number, dashed: boolean): string => {
  const c = ISLAND_LOOK.chipScale
  return `<div class="band${dashed ? ' preview' : ''}" style="left:${(ox - 11 * k).toFixed(1)}px;top:${(oy + (13 + 14 + c.gap) * k).toFixed(1)}px;width:${(c.w * k).toFixed(1)}px;height:${(c.h * k).toFixed(1)}px">${bandScale(rating, c.w, c.h)}</div>`
}

/** The sign and chip, whole, with the chip's band under it; a keep's preview draws the counts as the rules forecast them at that keep. */
function signHtml(z: ZoneView, k: number, ox: number, oy: number, preview: Preview | null): string {
  const o = z.open!
  const s = preview && 'keep' in preview ? preview.keep : preview?.sign ?? o.sign
  const chip = preview && 'setting' in preview ? preview.rating : o.chip?.rating
  const parts = sign(
    s ? countOf(s.prey) : null,
    s ? countOf(s.pack, s.pack?.red ?? 0) : null,
    chip,
    preview !== null && 'setting' in preview,
  )
  const dashed = preview !== null && ('keep' in preview || preview.sign !== null)
  return `<div class="parts${dashed ? ' preview' : ''}">` + parts.map((p) => part(p, k, ox, oy)).join('') + more(s ? [s.prey, s.pack] : [], k, ox, oy) + '</div>' +
    (chip === undefined ? '' : bandUnder(chip, k, ox, oy, preview !== null && 'setting' in preview))
}

/** An arrow of one size, its direction only (07 section 6), green up, rust down, a bar for flat. */
const arrowSvg = (d: number): string =>
  `<svg viewBox="0 0 10 10" aria-hidden="true">${d === 0 ? '<path d="M2 5H8" stroke="#1d9bb2" stroke-width="2.4"/>' :
    `<g transform="rotate(${d < 0 ? 180 : 0} 5 5)"><circle cx="5" cy="5" r="5" fill="${d > 0 ? '#007b4f' : '#c24a15'}"/><path d="M1.2 5 5 1.2 8.8 5H6.4V8.8H3.6V5Z" fill="#fff"/></g>`}</svg>`

/**
 * The far map's sign (round three, step 1 (e)): each kind's head with its count and arrow, red when any head is, and the
 * chip's number on its band, at a size read without hovering; a zone too small on the page for it shows nothing here.
 */
function farSign(o: NonNullable<ZoneView['open']>, cx: number, cy: number, w: number): string {
  const F = ISLAND_LOOK.farSign
  if (w < F.leastZonePx) return ''
  const s = o.sign
  const kinds = s ? [s.prey, s.pack].filter((c): c is SignCount => c !== null) : []
  const red = s?.pack?.red ?? 0
  const rows = kinds.map((c) => `<span class="k"><i>${headIcon(c.kind, c === s?.pack && red > 0)}</i>${c.n}<i class="ar">${arrowSvg(c.next - c.n)}</i></span>`)
  const chip = o.chip ? chipFar(o.chip) : ''
  if (rows.length === 0 && !chip) return ''
  return `<div class="far" style="left:${cx.toFixed(1)}px;top:${(cy - F.lift).toFixed(1)}px;font-size:${F.fontPx}px;--head:${F.headPx}px">${rows.join('')}${chip}</div>`
}
const chipFar = (c: ChipView): string => {
  const S = ISLAND_LOOK.chipScale
  return `<span class="chip ${c.band}">${c.rating}<i class="sc" style="width:${S.w * 0.8}px;height:${S.h}px">${bandScale(c.rating, S.w, S.h)}</i></span>`
}

/** The sign's accessible words: the exact counts and next month's (art: "Expose exact totals and forecasts in the accessible label"). */
const signLabel = (s: SignView | null): string =>
  s ? [s.prey, s.pack].filter((c): c is SignCount => c !== null).map((c) => `${c.n} ${c.kind} ${c.next}`).join(', ') : ''

/** One zone of ours: its group at the zone's middle (cx, cy) on the page; `w` is the zone's width there in px. */
export function zoneGroup(z: ZoneView, cx: number, cy: number, w: number, mode: ZoneMode, preview: Preview | null): string {
  const o = z.open!
  const label = esc(signLabel(o.sign))
  if (mode === 'compact') {
    const pin = { x: 55, y: 7, s: 21, k: w / FAR_ZONE_PX }
    const px = cx + pin.x * pin.k - pin.s / 2
    const py = cy + pin.y * pin.k - pin.s / 2
    return `<div class="zg compact" data-zone="${z.zone}" aria-label="${label}" style="left:0;top:0">${farSign(o, cx, cy, w)}` +
      `<div class="pin" style="left:${px.toFixed(1)}px;top:${py.toFixed(1)}px;width:${pin.s}px;height:${pin.s}px">${settingPin(o.setting)}</div>${riding(o, px + pin.s, py, pin.s)}</div>`
  }
  if (mode !== 'selected') {
    // The map: art's sign at map scale about the zone's middle, its offsets stretched with the zone; the pin beside it.
    const kf = w / FAR_ZONE_PX
    const close = w > FAR_ZONE_PX * 2
    const pin = close ? { x: 275, y: 35, s: 36, k: w / NEAR_ZONE_PX } : { x: 55, y: 7, s: 21, k: kf }
    const px = cx + pin.x * pin.k - pin.s / 2
    const py = cy + pin.y * pin.k - pin.s / 2
    return `<div class="zg" data-zone="${z.zone}" aria-label="${label}" style="left:0;top:0">` +
      signHtml(z, close ? 1.7 * (w / NEAR_ZONE_PX) : 1, cx - (close ? 151 * (w / NEAR_ZONE_PX) : 0), cy - (close ? 85 * (w / NEAR_ZONE_PX) : 0), null) +
      `<div class="pin" style="left:${px.toFixed(1)}px;top:${py.toFixed(1)}px;width:${pin.s}px;height:${pin.s}px">${settingPin(o.setting)}</div>${riding(o, px + pin.s, py, pin.s)}</div>`
  }
  // Selected: art's selected frame (2 px a metre), scaled to the zone as drawn: the sign ×1.7 up and left, the keep under
  // it, the switch 2 × 2 to the right, each inside the zone's own diamond.
  const k = w / NEAR_ZONE_PX
  const keepHtml = o.sign?.keep ? keepGroup(o.sign) : ''
  const buttons = o.switch.map((s, i) => {
    const x = -73 + (i % 2) * 180
    const y = -20 + Math.floor(i / 2) * 61
    const price = s.lit ? '' : `<span class="pr">${esc(switchPrice(s.offer.ok ? s.offer.priceM : s.offer.refusal.code === 'cash' ? s.offer.refusal.priceM : 0))}</span>`
    // The setting the zone is in says what it earns too (round five, step 4: stranger local-10 left Tours for Hunt and only
    // then saw "Tours +$20.8M a month": "The mode you are in never shows what it earns").
    const pay = `<span class="pay">${esc(switchPay(s.payM))}</span>`
    const short = !s.lit && !s.offer.ok ? ' short' : ''
    return `<button class="set${s.lit ? ' lit' : ''}${short}" data-set="${s.setting}" style="left:${x}px;top:${y}px">` +
      `<span class="ic">${settingIcon(s.setting, s.lit)}</span><span class="tx"><span class="nm">${esc(SETTING_WORD[s.setting])}${price ? ' ' : ''}${price}</span>${pay}</span>` +
      // Close up the pin is not drawn, so riding's mark stands on the Roam button it comes with.
      (s.setting === 'roam' && o.riding ? `<span class="ic ride">${ridingIcon}</span>` : '') + '</button>'
  }).join('')
  return `<div class="zg sel" data-zone="${z.zone}" aria-label="${label}" style="left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px;transform:scale(${k.toFixed(3)})">` +
    signHtml(z, 1.7, -151, -85, preview) + keepHtml + buttons + '</div>'
}

/** Guests ride here (the rules' `riding`: a roam zone with a stable and four or more large plant-eaters): the stable's mark beside the pin. */
const riding = (o: NonNullable<ZoneView['open']>, x: number, y: number, size: number): string =>
  o.riding ? `<div class="pin ride" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${size}px;height:${size}px">${ridingIcon}</div>` : ''

/** The keep (rule 8): art's "Keep off − +" with the suggestion's gold tag, each a real control. */
function keepGroup(s: SignView): string {
  const kv = s.keep!
  const hit = (what: string, x: number, w: number, title: string, on: boolean): string =>
    on ? `<button class="kh" data-keep="${what}" aria-label="${esc(title)}" style="left:${x}px;width:${w}px"></button>` : ''
  // Under the chip's band (step 1 (c)), left of the switch.
  return `<div class="keep" style="left:-235px;top:-21px">${keep(kv.n, kv.suggested)}` +
    hit('off', 40, 28, 'off', kv.off !== null) +
    hit('suggest', 71, 30, String(kv.suggested), true) +
    hit('minus', 104, 22, '−', kv.minus !== null) +
    hit('plus', 131, 22, '+', true) +
    '</div>'
}

