/** How many more guests something brings, for the button that does it: the bar's own sign for guests, and the number. No word is needed for it (17, 23, 54 of the strangers' pictures, 2026-12-29). */
import { look } from './look.ts'
import { count } from './reads.ts'

export const bringsHtml = (guests: number): string => ` <span class="brings"><i>${look().art.guests}</i>${guests < 0 ? '−' : '+'}${count(Math.abs(guests))}</span>`
/** How many come for it a month: the same sign and the number, as it stands. */
export const comesHtml = (guests: number): string => ` <span class="brings" data-tip="Guests a month"><i>${look().art.guests}</i>${count(guests)}</span>`
export const BRINGS_CSS = '.brings{display:inline-flex;align-items:center;gap:3px;margin-left:4px;white-space:nowrap}.brings i{display:block!important;flex:none;width:16px;height:16px;color:inherit!important}.brings svg{display:block;width:100%!important;height:100%!important}'
