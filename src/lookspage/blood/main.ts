import type { printPage } from './prints.ts'

declare global {
  interface Window { bloodPrint: typeof printPage }
}
if (location.search === '?shoot') void import('./photo.ts')
else if (location.search === '?print') void import('./prints.ts').then(p => { window.bloodPrint = p.printPage })
