import { cream, foot, iron, mint, ochre, sea, steel, structure, tunnelSection, type Vec } from '../kit/buildings.ts'
import { halo, spill } from '../kit/practicals.ts'
import { sign } from '../kit/facilities.ts'

export const feedingDeck = structure('platform.deck', b => {
  b.m.customProgramCacheKey=()=>'feeding-deck'
  const compile=b.m.onBeforeCompile.bind(b.m)
  b.m.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb*=mix(.89,1.035,grain);',
      'diffuseColor.rgb*=mix(1.,mix(.89,1.035,grain),1.-smoothstep(4.15,4.25,castPosition.y));')
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      if(castPosition.y>3.225 && castPosition.y<3.281 && abs(castPosition.z-.48)<2.37){
        float grain=sin(castPosition.x*83.+2.*sin(castPosition.z*1.54+castPosition.x*5.));
        float wear=smoothstep(.5,1.6,castPosition.z+.22*sin(castPosition.x*2.4));
        diffuseColor.rgb*=.96+.045*grain;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.42,.28),wear*.42);
        roughnessFactor-=wear*.23;
        if(abs(castPosition.x)<5.14 && abs(castPosition.z-1.67)<.32) {
          float chevron=abs(fract(castPosition.x*.72+abs(castPosition.z-1.67)*1.6)-.5);
          diffuseColor.rgb=mix(vec3(.038,.153,.145),vec3(.62,.72,.61),1.-smoothstep(.075,.10,chevron));
        }
      }`).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        // Use the wood and riser coordinates so the wash follows each
        // individual board and tread instead of bridging the gaps.
        vec3 d=vec3(abs(castPosition.x)-4.84,castPosition.y-3.55,castPosition.z-.72);
        float bank=exp(-dot(d*d,vec3(.27,.57,.34)));
        float stair=exp(-4.*pow(abs(castPosition.z+2.40),2.))
          *(1.-smoothstep(.48,1.42,abs(castPosition.y+.70*castPosition.x-1.83)));
        float stepLight=.43+.57*pow(cos(1.35*castPosition.x+1.24),2.);
        float light=bank+stair*stepLight;
        #ifndef USE_ENVMAP
          light*=.15;
        #endif
        totalEmissiveRadiance+=light*(.18+diffuseColor.rgb)*vec3(1.90,1.51,.94);`)
  }
  const floor=3.28
  // The pier heads spread out under the rim. Keep the open braced undercroft in silhouette.
  for(const x of [-4.95,0,4.95]){
    for(const z of [-1.17,2.00]){
      b.course(foot,[x,.17,z],[.79,.34,.78],.11)
      b.course('#91a89b',[x,1.49,z],[.44,2.43,.46],.054)
      b.course(steel,[x,2.77,z],[.67,.29,.71],.08)
      for(const s of [-1,1]) b.bar(sea,[x,2.03,z],[x+s*.73,2.99,z],.11,.13,4)
    }
    b.box(steel,[x,2.95,.4],[.34,.30,4.20])
  }
  b.course(steel,[0,3.06,.48],[12,.32,4.78],.59)
  b.course(sea,[0,3.13,.48],[12,.095,4.78],.60)
  const boards=['#bb8d5e','#cda477','#c59b6a','#d0ac80','#c39a6f']
  for(let i=0;i<48;i++){
    const x=-5.875+i*.25, cut=Math.max(0,Math.abs(x)-5.28)
    b.box(boards[(i*7+Math.floor(i/5))%5]!,[x,3.25,.48],[.241,.06,4.73-2*cut])
  }
  function railing(a:Vec,c:Vec){
    const length=Math.hypot(c[0]-a[0],c[2]-a[2]), bays=Math.ceil(length/1.48)
    for(let i=0;i<bays;i++){
      const t=i/bays, x=a[0]+(c[0]-a[0])*t,z=a[2]+(c[2]-a[2])*t
      b.box(steel,[x,3.79,z],[.095,1.04,.095])
    }
    for(const [h,r,col] of [[.23,.030,mint],[.62,.031,mint],[1.04,.067,cream]] as const){
      b.bar(col,[a[0],floor+h,a[2]],[c[0],floor+h,c[2]],r,r,h>.9?10:4)
    }
  }
  const perimeter:Vec[]=[[-3.65,floor,-1.75],[-5.3,floor,-1.75],[-5.83,floor,-1.22],[-5.83,floor,2.12],
    [-5.27,floor,2.70],[5.26,floor,2.70],[5.84,floor,2.12],[5.84,floor,-1.22],[5.30,floor,-1.75],[-2.0,floor,-1.75]]
  for(let i=1;i<perimeter.length;i++) railing(perimeter[i-1]!,perimeter[i]!)
  // A side-running stair leaves the front of the deck continuous for the crowd.
  b.box(steel,[-2.83,3.09,-2.38],[1.67,.26,1.24])
  b.box(cream,[-2.83,3.25,-2.38],[1.67,.06,1.24])
  railing([-3.63,floor,-2.92],[-2.0,floor,-2.92])
  railing([-3.63,floor,-2.92],[-3.63,floor,-1.76])
  for(const z of [-2.86,-1.91]){
    b.bar(steel,[-2.08,3.05,z],[2.56,.12,z],.14,.12,4)
    b.bar(cream,[-2.08,4.31,z],[2.62,1.03,z],.048,.048,8)
    for(let j=0;j<=4;j++){
      const x=-2.08+1.16*j,y=3.25-.805*j
      b.bar(steel,[x,y,z],[x,y+1.02,z],.042,.042,6)
    }
  }
  for(let i=0;i<17;i++){
    const x=-1.86+i*.274,h=floor*(17-i)/18
    b.box(cream,[x,h-.068,-2.40],[.30,.136,1.15])
    b.box('#b6bdae',[x+.116,h+.003,-2.40],[.042,.01,1.13])
  }

  // Counterweighted feed cradle at the rail. Paired sheaves stand above the crowd's sightline.
  for(const x of [3.19,4.71]){
    b.box(steel,[x,3.40,1.65],[.46,.24,.74])
    b.bar(sea,[x,3.48,1.38],[x,4.83,2.24],.147,.124,6)
    b.bar(steel,[x,3.45,2.34],[x,4.83,2.24],.105,.105,6)
    b.bar(ochre,[x-.105,4.77,2.30],[x+.105,4.77,2.30],.23,.23,12)
    b.bar(iron,[x,4.74,2.51],[x,3.74,2.79],.027,.027,6)
  }
  b.bar(steel,[3.02,4.78,2.27],[4.88,4.78,2.27],.069,.069,8)
  // Rolled upper edges around a genuinely open feed trough, with a darker inside lip.
  tunnelSection(b,[[2.24,3.99],[2.35,3.51],[2.78,3.47],[3,3.97],
    [2.94,4.00],[2.74,3.56],[2.40,3.59],[2.30,4.01]],3.09,4.81,'#719694')
  for(const x of [3.09,4.73]){
    tunnelSection(b,[[2.24,3.99],[2.35,3.51],[2.78,3.47],[3,3.97]],x,x+.08,sea)
  }
  for(let i=0;i<7;i++){
    const x=3.27+i*.207
    b.bar(i%2?'#859442':'#718d4f',[x-.095,3.63,2.48],[x+.08,3.83+.07*Math.sin(i),2.78],.092,.044,5)
  }
  b.box(steel,[3.95,3.00,2.83],[1.41,.19,.081])
  b.lit('#ffcf7d',[3.95,3.00,2.877],[1.18,.071,.024])
  // A rail-mounted enamel plate faces the people standing on the deck.
  b.box(steel,[-1.7,4.0,2.58],[1.55,.48,.12])
  sign(b.g,1.49,.42,[-1.7,4.0,2.50],'FEEDING RAIL','STAND BEHIND THE WHITE LINE',true, '#8bd3bd')
  for (const x of [-5.63,5.63]) {
    const head=x-Math.sign(x)*.30
    b.box(steel,[x,4.30,.89],[.13,1.05,.15])
    b.box(steel,[x-Math.sign(x)*.14,4.83,.89],[.41,.12,.18])
    b.box(iron,[head,4.85,.89],[.95,.13,.48])
    b.lit('#fff6d9',[head,4.69,.89],[.82,.19,.39])
    halo(b,[head,4.64,.89],'#fff0c0',4.55,.74)
    spill(b,[head,.045,1.22],'#ffd289',6.1,6.2,.39)
    b.box(iron,[head,4.69,.89],[.058,.21,.405])
  }
  for (const x of [-.92,1.40]) {
    const y=2.38-.70*x
    b.lit('#fff1c3',[x,y,-1.91],[.25,.078,.099])
    halo(b,[x,y,-1.91],'#ffd28b',1.48,.59)
  }
  spill(b,[2.49,.045,-2.39],'#ffdc93',5.3,3.95,.61)
  b.box('#fffdf0',[0,3.284,2.08],[10.27,.008,.13])
})
