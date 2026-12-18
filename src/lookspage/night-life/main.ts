import { subjects, captions, type Subject } from './views.ts'

const params=new URLSearchParams(location.search)
if(params.has('shoot')){
  const { shoot }=await import('./photo.ts')
  Object.assign(window,{shoot})
}else{
  const list=document.querySelector('select')!, main=document.querySelector('main')!, caption=document.querySelector('p')!
  for(const view of subjects) list.add(new Option(view==='apex'?'Tyrannosaurus':view[0]!.toUpperCase()+view.slice(1),view))
  const frames=import.meta.glob('../../../docs/art/looks/brochure/night-life/*.png',{query:'?url', import:'default',eager:true}) as Record<string,string>
  let before=false,i=0
  function show(){
    const view=list.value as Subject
    if(view==='tracks')before=false
    const tag=before?'before':'after'
    document.querySelector('span')!.textContent=tag.toUpperCase()
    document.querySelector('button')!.disabled=view==='tracks'
    const rows=captions(view)
    i=(i+rows.length)%rows.length
    caption.textContent=rows[i]+'   ·   ← → step    ↑ ↓ study    B flip    ·    '+(i+1)+' / '+rows.length
    const image=new Image()
    image.alt=caption.textContent
    image.src=frames['../../../docs/art/looks/brochure/night-life/'+view+'-'+tag+'-'+i+'.png']!
    main.replaceChildren(image)
    history.replaceState(null,'','#'+view+'/'+i)
  }
  const [key,index]=location.hash.slice(1).split('/')
  if(subjects.includes(key as Subject))list.value=key!
  i=Number(index)||0
  list.onchange=()=>{i=0;show()}
  document.querySelector('button')!.onclick=()=>{before=!before;show()}
  window.onkeydown=event=>{
    if(event.key==='ArrowRight')i++
    else if(event.key==='ArrowLeft')i--
    else if(event.key.toLowerCase()==='b')before=!before
    else if(event.key==='ArrowUp'||event.key==='ArrowDown'){
      list.selectedIndex=(list.selectedIndex+(event.key==='ArrowUp'?-1:1)+subjects.length)%subjects.length
      i=0
    }else return
    event.preventDefault()
    show()
  }
  show()
}
