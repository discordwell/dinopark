import { arc, type Cut, type V } from './ink.ts'

// Underleaf, side, sun side, folded tops and tips. A tier consists of two
// pentagons and an underside tapered into the crotch of the branch.
const foliage = [
  ['#0c574b','#107954','#22994d','#55bd45','#8eda4a'],
  ['#145e45','#368f3d','#70ba33','#a3d733','#ddeb54'],
  ['#87323b','#be412b','#f06b24','#ff9330','#ffca46'],
  ['#126054','#20844f','#4baa43','#73c934','#bbdf49'],
] as const

function tier(m:Cut, form:number, x:number,y:number,z:number,w:number, h:number, angle:number, light:boolean) {
  const palette=foliage[form]!
  const ring=(top:boolean) => Array.from({length:5},(_,i):V=>{
    const [a,b]=arc(i+angle+(top?.08:0),5)
    const r=w*(top?(form===1?.37:.62):1)
    return [x+r*a-(top?.1*w:0),y+(top?h:h*(.34+.073*Math.cos(4*i))),z+.9*r*b]
  })
  const skirt=ring(false), crown=ring(true)
  for(let i=0;i<5;i++){
    const j=(i+1)%5
    m.tri(palette[light?1:0], [x,y,z],skirt[j]!,skirt[i]!)
    m.quad(palette[(i===2?2:1)+(light?1:0)]!,skirt[i]!,skirt[j]!,crown[j]!,crown[i]!)
    if(i>0&&i<4) m.tri(palette[light?4:3],crown[0]!,crown[i]!,crown[j]!)
  }
}

/** Three distinct outlines in the same timber. Spreading almond, rising
 * lime, and a double parasol of copper flowers. The shelf uses two tiers. */
export function broadleaf(m:Cut, form:number, simple=false) {
  const tall=form===1
  m.lathe('#90452b',[[0,.4,.36],[4,.18,.17,.22,0]],4,false)
  if(!simple) {
    for(const s of [-1,1]) {
      const tip:V=[s*1.87,3.97,0]
      const b:V=[.1,1.66,0]
      const c:V=[s*.08,2.52,-.21]
      const d:V=[s*.08,2.52,.21]
      m.tri('#b05e32',b,c,tip)
      m.tri('#914032',b,tip,d)
      m.tri('#c5793d',c,d,tip)
    }
  }
  if(form===2) {
    tier(m,form,-1.23,2.6,.04,2.84,2.57,.22,false)
    tier(m,form,1.38,3.35,.12,2.73,2.31,.61,false)
    if(!simple) tier(m,form,-.22,4.43,-.8,2.43,1.91,.09,true)
  } else {
    tier(m,form,0,tall?2.27:2.53,0,tall?2.65:3.7,tall?3.15:2.62,.39,false)
    if(!simple) tier(m,form,tall?1.65:-1.64,3.37,.57,tall?1.64:2.14,tall?2.77:2.66,.5,false)
    tier(m,form,tall?-.6:.51,4.13,-.38,tall?2.13:2.57,tall?3.35:2.71,.02,true)
  }
}

/** Folded ground leaves radiating from a low woody centre. */
export function spray(m:Cut, x:number,y:number,z:number,w:number,h:number,n=6) {
  for(let i=0;i<n;i++){
    const [a,b]=arc(i+.21,n)
    const lift=h*(i%2?1:.62)
    const tip:V=[x+w*a,y+lift,z+w*b]
    const root:V=[x,y,z]
    for(const s of [-1,1]) {
      const colour=s===1?i%2?'#9ed638':'#61bd45':i%2?'#328e39':'#117959'
      m.tri(colour,root,tip,[x+w*(.58*a+.27*b*s),y+lift*.35,z+w*(.58*b-.27*a*s)])
    }
  }
}

export function shrub(m:Cut,x:number,y:number,z:number,r:number,h:number,colour:string) {
  const p=(i:number,scale:number):V=>{
    const [a,b]=arc(i+.33,5)
    return [x+r*scale*a,y+h*(scale===1?.36:.83),z+.8*r*scale*b]
  }
  for(let i=0;i<5;i++){
    const a=p(i,1),b=p(i+1,1),c=p(i+1,.56),d=p(i,.56)
    m.tri('#146349',[x,y,z],a,b)
    m.quad(i%2?'#229a48':'#489f36',a,b,c,d)
    m.tri('#85cc38',d,c,[x,y+h,z])
    if(i%2) continue
    m.tri(colour,[x-.2*r,y+h,z],c,d)
  }
}
