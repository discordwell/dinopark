/**
 * How much of what shakes the picture and of what flashes in it a player is shown, 1 all of it to 0 none (R338): all, until the page says
 * otherwise (src/game/main.ts). Whatever moves the whole picture by itself, or lights it for an instant, takes its share from here; what
 * tells him something (a lamp that is out, a mark, a hand that is hurt) does not.
 */
export const COMFORT = { shake: 1, flash: 1 }
