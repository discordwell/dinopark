import * as T from 'three'
import { canvasTexture } from '../../kit.ts'
import { random } from './forms.ts'

// Longitude runs tail to throat. Both long edges meet along the spinal ridge.
export function hide(face = false) {
  const w=1024, h=512, rng=random(face ? 603 : 104)
  const texture = canvasTexture(w,h,ctx=>{
    const wash=ctx.createLinearGradient(0,0,0,h)
    const tones: [number,string][]=[[0,'#432e36'],[0.08,'#a23925'],[0.16,'#e65325'],[0.27,'#ee7840'],[0.35,'#edab62'],[0.43,'#e5ca91'],[0.50,'#d9bb88']]
    for (const [v,c] of tones) { wash.addColorStop(v,c); if(v!==0.5) wash.addColorStop(1-v,c) }
    ctx.fillStyle=wash
    ctx.fillRect(0,0,w,h)
    const bands=face ? 5 : 17
    for(let i=0;i<bands;i++){
      const x=(i+0.24)*w/bands, width=(0.4+0.3*rng())*w/bands
      const reach=(face?0.09:0.18)*h+(0.03+0.11*rng())*h
      for(const flip of [false,true]){
        ctx.save()
        if(flip){ctx.translate(0,h);ctx.scale(1,-1)}
        const stripe=(offset:number,len:number,color:string)=>{
          ctx.fillStyle=color
          ctx.beginPath()
          ctx.moveTo(x-width/2+offset,-2)
          ctx.bezierCurveTo(x-width/2+offset,len*0.45,x+width*.3,len*.62,x+width*.91,len)
          ctx.bezierCurveTo(x+width*.75,len*.52,x+width*.18+offset,len*.28,x+width*.57+offset,-2)
          ctx.fill()
        }
        stripe(-4,reach+4,'#f39c48')
        stripe(0,reach,'#283d3e')
        stripe(2,reach*.5,'#315355')
        ctx.fillStyle='#522f2e'
        for(let j=0;j<3;j++){
          const y=reach+8+j*6
          ctx.beginPath();ctx.ellipse(x+width*.95+j*3,y,4-j,.9+(2-j)*1.1,-.4,0,2*Math.PI);ctx.fill()
        }
        ctx.restore()
      }
    }
    // A staggered field of small overlapping scutes catches pigment along its lower lip.
    for(let row=0;row<h/5;row++) for(let col=-1;col<w/8;col++){
      const x=col*8+(row%2)*4+rng()*3, y=row*5+rng()*2
      ctx.strokeStyle='rgba(52,32,28,'+(0.08+rng()*.12)+')'
      ctx.lineWidth=.8
      ctx.beginPath();ctx.moveTo(x-3,y);ctx.quadraticCurveTo(x,y+4,x+3.7,y-.4);ctx.stroke()
      if(rng()<.28){ctx.fillStyle='rgba(255,230,160,.23)';ctx.fillRect(x-1,y,2,1)}
    }
  })
  texture.anisotropy=4
  return new T.MeshStandardMaterial({map:texture,roughness:.74, vertexColors:true})
}

// Each transverse station gives longitudinal distance, centre height, half width
// and half depth. A superellipse makes the snout broad across its roof.
export type Ring = [number,number,number,number]
export function loft(stations: Ring[], sides=28, power=1, upright=false) {
  const pos:number[]=[], uv:number[]=[], idx:number[]=[]
  const first=stations[0]![0], span=stations.at(-1)![0]-first
  const signed=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),power)
  for(const [s,c,rx,ry] of stations){
    for(let j=0;j<=sides;j++){
      const a=j/sides*2*Math.PI, x=rx*signed(Math.sin(a)), v=c+ry*signed(Math.cos(a))
      pos.push(...(upright?[x,s,v]:[x,v,s]))
      uv.push((s-first)/span,j/sides)
    }
  }
  for(let i=0;i<stations.length-1;i++)for(let j=0;j<sides;j++){
    const a=i*(sides+1)+j,b=a+sides+1
    if(upright)idx.push(a,a+1,b,a+1,b+1,b)
    else idx.push(a,b,a+1,a+1,b,b+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  // The two vertices on the UV seam describe the same surface normal.
  const normals=g.getAttribute('normal')
  for(let i=0;i<stations.length;i++){
    const a=i*(sides+1),b=a+sides
    const n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize()
    normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z)
  }
  return g
}
