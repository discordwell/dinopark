import { photograph, canvas } from './photo.ts'
import { views } from './views.ts'
declare global {
  interface Window { islandShot:(id:string)=>ReturnType<typeof photograph>&{data:string} }
}
window.islandShot=id=>({...photograph(id),data:canvas.toDataURL()})
if(!location.search.includes('shoot')){
  document.querySelector('main')!.append(canvas)
  photograph(views[0]!)
}
