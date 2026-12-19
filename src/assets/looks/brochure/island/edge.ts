import { cream, gold, line, navy, red, svg } from '../ui/print.ts'

export type Edge='wild'|'ours'|'town'
export type Focus='hover'|'selected'|'refused'|'glow'

// Point at the centre of a zone in CSS pixels, after isoScreenAt.
// This print is pointer transparent. Hit-test at grade, even under a tree.
export function zoneEdge(pxPerM:number,land:Edge,focus?:Focus){
  const m=Math.SQRT1_2*pxPerM
  const w=600*m+20,h=300*m+20
  const d=`M${10+240*m} 10l${360*m} ${180*m} ${-240*m} ${120*m} ${-360*m} ${-180*m}Z`
  const band=(c:string,n:number)=>line(c,n,d)
  let art=''
  if(land==='wild') art=`<g stroke-dasharray="4 5" opacity=".78">${band('#306451',2.3)+band(cream,1.36)}</g>`
  if(land==='ours') art=band(navy,4)+band(cream,2)
  if(focus==='glow') art+=`<path d="${d}" fill="white" opacity=".23" stroke="white" stroke-width="8"/>`
  if(focus&&focus!=='glow'){
    const c=focus==='refused'?red:focus==='selected'?gold:'#fff'
    art+=`<path d="${d}" fill="${c}" opacity=".18"/>`+band(navy,6)+band(c,3.5)
    if(focus==='refused') art+=line(navy,7,`M${w/2-7} ${h/2-7}l14 14m-14 0 14 -14`)+line(cream,4,`M${w/2-7} ${h/2-7}l14 14m-14 0 14 -14`)
  }
  return {w,h,art:svg(w,h,art)}
}
