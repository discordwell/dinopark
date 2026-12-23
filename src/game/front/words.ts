/**
 * The size of every word (R338). The panels of every screen stand in a root that is drawn as many times larger as the player asks for, and is laid out
 * as if the window were so much smaller (index.html `.overlay`): so a panel keeps its shape, nothing in it is cut, and one that fits a small window
 * fits. What is measured on the page (a pointer, innerWidth, getBoundingClientRect, a place in the picture) is in the page's pixels, and a panel's own
 * (offsetWidth, a length in its style) are larger: a script that puts a panel somewhere on the page writes it with `px`, and measures one with `wide` and `tall`.
 * A stylesheet asks for the width of the root with `@container page`, `cqw` and `cqh`, not for the window's.
 */
import { settings } from './settings.ts'

export const words = (): number => settings().words
/** So many of the page's pixels, for a style inside the root. */
export const px = (page: number): string => `${Math.round((page / settings().words) * 100) / 100}px`
/** How wide and how tall a panel is on the page. */
export const wide = (el: HTMLElement): number => el.offsetWidth * settings().words
export const tall = (el: HTMLElement): number => el.offsetHeight * settings().words
