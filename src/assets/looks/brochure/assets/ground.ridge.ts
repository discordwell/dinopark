import { define } from '../definition.ts'
import { Cut, instance, random } from '../ink.ts'
import { contour, fill } from '../world-stock.ts'

export default define('ground.ridge',(press,variant)=>{
  const m = new Cut(press), mask=variant&15
  const r = random(915+(variant>>>4))
  // A dark cleft under a projecting lip of turf. The horizontal bands
  // keep their levels at the joins, fractures fall differently on each face.
  contour(m,mask,(section)=>{
    const foot=section(-.65,0), step=section(.08,1.45), rock=section(.64,4.85)
    const rim=section(.28,5.14), crown=section(1.16,m.night?6:5.995)
    fill(m,crown,m.night?'#465c45':'#bde855')
    for(let j=1;j<foot.length-1;j++){
      step[j]![1]+=r()*1.6-.9
      rock[j]![1]-=r()*.8
      rim[j]![1]+=r()*.68-.34
    }
    for(let j=1;j<foot.length;j++){
      const a=j-1,b=j
      const light = r()>.5
      m.quad(light?'#ac7752':'#926449',foot[a]!,foot[b]!,step[b]!,step[a]!)
      m.tri(light?'#ffcc82':'#e19b5d',step[a]!,step[b]!,rock[b]!)
      m.tri(light?'#e9aa69':'#bb8053',step[a]!,rock[b]!,rock[a]!)
      // Deep roots trace the face where the soil has split.
      if(m.night && j%2){
        const [x,y,z]=rim[b]!
        const [u,,v]=step[b]!
        const q=1.023
        m.tri('#221d16',[x*q,y-.07,z*q],[x*q-.11,y-.24,z*q+.16],[u*q,1.13,v*q])
        m.tri('#46302a',[x*q,y-.26,z*q],[x*q+.29,y-.34,z*q],[u*q,2.77,v*q])
      }
      m.quad('#745337',rock[a]!,rock[b]!,rim[b]!,rim[a]!)
      m.quad(m.night?'#435842':'#76b334',rim[a]!,rim[b]!,crown[b]!,crown[a]!)
    }
  })
  if(!m.night){
    for(let i=0;i<12;i++){
      const x=(r()-.5)*12,z=(r()-.5)*12
      if(i%3===0){
        for(let j=-1;j<=1;j++)m.tri('#7eb83a',[x,6,z],[x+j*.68-.25,6,z+1.45-Math.abs(j)*.36],[x+j*.29+.13,6,z+.31])
      }else m.disc(i%2?'#d3ed63':'#acd840',x,6,z,.48+1.02*r(),.78,7,.21)
    }
    m.shadowShape(c=>contour(c,mask,section=>fill(c,section(.3,5.8),'#000000')))
  }
  return instance(m.finish())
})
