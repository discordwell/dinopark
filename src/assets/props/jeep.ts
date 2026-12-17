import { BufferGeometry, DoubleSide, Float32BufferAttribute, LatheGeometry, MeshStandardMaterial, PlaneGeometry, TorusGeometry, Vector2 } from 'three'
import { cream, iron, mint, ochre, sea, steel, structure, tunnelSection, type Masonry, type Vec } from '../kit/buildings.ts'
import { headGlow, lightPool } from '../kit/props.ts'
import { part } from '../kit/forms.ts'

// Rugged field carrier with open sides, a short storm canopy and the spare on the tailgate.
export const jeep = structure('prop.jeep', root => {
  const pose = root.group('vehicle')
  const b = pose.group('carrier')
  // The roll of the chassis, independent of heading, switches the shared
  // body finish. Dirt stays registered to the folded panels on each clone.
  const compile=b.m.onBeforeCompile.bind(b.m)
  b.m.customProgramCacheKey=()=>'jeep-paint'
  b.m.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    const vary='varying float rolled;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      rolled=1.-step(.65,abs(normalize(modelMatrix[1].xyz).y));`)
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      if(rolled>.5){
        vec3 p=castPosition;
        float drag=p.x+.32*p.z+.19*p.y+.04*sin(p.z*3.1)+.033*grain;
        float scrape=sin(drag*83.+sin(p.z*9.));
        float scuff=smoothstep(.34,.91,sin(15.*drag+sin(p.z*6.))*.6+grain*.45+.3*scrape);
        float mud=smoothstep(.51,.86,scuff+.25*(1.-p.y));
        diffuseColor.rgb=mix(diffuseColor.rgb*(.78+.14*grain),vec3(.115,.063,.032),mud*.71);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.45,.43),scuff*step(.94,scrape)*.42*smoothstep(.25,.7,p.y));
        // Three tapered claw scores cut through both leaves of the bonnet.
        if(p.y>1.13 && p.z>.68 && p.z<1.96){
          for(int i=0;i<3;i++){
            float t=(p.z-.75-.058*float(i))/.99;
            float width=.039*max(0.,sin(3.14159*clamp(t,0.,1.)));
            float cut=abs(p.x+.62-.207*float(i)-.71*t+.082*sin(t*3.14)+.02*grain);
            if(cut<width*1.52) diffuseColor.rgb=cut>width ? vec3(.60,.64,.59) : vec3(.031,.017,.012);
          }
        }
      }`)
  }
  const cab = b.group('intact-cab'), damage = b.group('crushed-cab')
  const frontWheel = b.group('front-wheel'), spare = pose.group('spare')
  const rubber = '#374548', tread = '#485557'
  function wheel(b: Masonry, x: number, y: number, z: number, side: number, spare = false) {
    const sections = [[.20,-.142],[.32,-.155],[.407,-.105],[.419,-.061],
      [.419,.061],[.407,.105],[.32,.155],[.20,.142]]
    const tyre = new LatheGeometry(sections.map(([r, h]) => new Vector2(r, h)), 16)
    if (spare) tyre.rotateX(Math.PI / 2)
    else tyre.rotateZ(Math.PI / 2)
    part(b.g, b.m, tyre, rubber, [x, y, z])
    if (spare) {
      b.bar(cream, [x, y, z-.139], [x, y, z+.13], .222, .222, 14)
      b.bar(steel, [x, y, z-.153], [x, y, z-.13], .108)
    } else {
      b.bar(steel, [x-side*.13,y,z], [x+side*.135,y,z], .226, .226, 14)
      b.bar(cream, [x+side*.134,y,z], [x+side*.149,y,z], .194, .178, 12)
      b.bar(steel, [x+side*.145,y,z], [x+side*.163,y,z], .094, .079)
    }
    for (let i = 0; i < 12; i++) {
      const a = 2*Math.PI*i/12
      const lug = b.box(tread, [x+(spare ? .417*Math.sin(a) : 0), y+.417*Math.cos(a),
        z+(spare ? 0 : .417*Math.sin(a))], spare ? [.067,.018,.188] : [.188,.018,.067])
      if (spare) lug.rotation.z = -a
      else lug.rotation.x = a
    }
  }
  b.course(iron, [0,.55,-.02], [1.41,.30,3.82], .14)
  for (const z of [-1.27,1.35]) {
    b.bar(iron, [-.84,.43,z], [.84,.43,z], .102)
    for (const s of [-1,1]) {
      if (s < 0 && z > 0) wheel(frontWheel,0,0,0,s)
      else wheel(b,s*.836,.426,z,s)
    }
  }
  const sideWall: [number, number][] = [[-1.94,.65],[-1.94,1.17],[-1.78,1.23],[-.79,1.23],
    [-.52,.86],[.30,.86],[.62,1.16],[1.96,1.10],[2.06,.98],[2.06,.64]]
  b.course(sea,[0,.736,-.02],[1.55,.18,3.89],.07)
  b.box(sea,[0,1.008,1.34],[1.54,.25,1.37])
  b.box(sea,[0,1.035,-1.88],[1.52,.33,.12])
  for (const s of [-1,1]) {
    tunnelSection(b, sideWall, s < 0 ? -.78 : .68, s < 0 ? -.68 : .78, sea)
    // Returned wheel flares overhang the tread. The sill drops between the axles.
    for (const z of [-1.27,1.35]) {
      const profile: [number,number][] = [[z-.59,.73],[z-.44,.98],[z-.33,1.04],[z+.33,1.04],
        [z+.51,.89],[z+.58,.73],[z+.47,.73],[z+.30,.95],[z-.32,.95],[z-.49,.73]]
      const tornArch = s < 0 && z > 0
      tunnelSection(tornArch ? cab : b, profile, s < 0 ? -1 : .76, s < 0 ? -.76 : 1, cream)
    }
    b.box(iron, [s*.85,.63,-.02], [.22,.084,1.29])
    b.box(mint, [s*.791,.76,-.10], [.035,.081,1.23])
    cab.bar(steel, [s*.71,1.04,.55], [s*.69,1.91,.28], .052)
    cab.bar(steel, [s*.71,1.10,-1.34], [s*.69,1.89,-.91], .056)
    cab.bar(cream, [s*.69,1.89,-.92], [s*.69,1.92,.30], .049)
    b.box(ochre, [s*.785,1.10,-1.36], [.026,.066,.81])
    b.box('#af5d48', [s*.61,.95,-1.95], [.22,.12,.06])
    b.box(steel, [s*.52,.93,.29], [.45,.21,.49])
    b.box('#ae9069', [s*.43,1.05,-.18], [.48,.16,.58])
    b.box('#907b5f', [s*.43,1.30,-.46], [.47,.50,.125]).rotation.x = -.13
  }
  b.box('#ae9069', [0,1.03,-1.31], [1.22,.16,.43])
  b.box(steel, [0,1.20,-1.61], [1.29,.36,.10])
  b.box(iron, [0,1.17,.432], [1.40,.18,.25])
  b.bar(steel, [-.43,1.18,.39], [-.43,1.27,.20], .03)
  part(b.g,b.m,new TorusGeometry(.135,.018,5,14).rotateX(.48),iron,[-.43,1.27,.19])
  // Open cabin behind a raked windshield.
  const windscreen = cab.group('windscreen', [0,1.55,.425])
  windscreen.g.rotation.x = -.30
  for (const y of [-.34,.34]) windscreen.box(iron,[0,y,0],[1.47,.055,.078])
  for (const x of [-.70,.70]) windscreen.box(iron,[x,0,0],[.055,.64,.078])
  const glass = new MeshStandardMaterial({ color: '#93c6bd', transparent: true, opacity: .36,
    side: DoubleSide, roughness: .21, depthWrite: false })
  glass.forceSinglePass = true
  part(windscreen.g,glass,new PlaneGeometry(1.37,.65),'#ffffff')
  windscreen.box(steel,[.10,-.18,.057],[.61,.026,.015]).rotation.z = .11
  windscreen.bake()
  cab.course(steel, [0,1.959,-.32], [1.69,.082,1.43], .12)
  for (const x of [-.46,.46]) cab.box(cream, [x,2.001,-.34], [.16,.002,1.29])
  cab.course(cream,[0,1.147,1.33],[1.45,.108,1.42],.14)
  for (const s of [-1,1]) cab.box(ochre,[s*.242,1.203,1.36],[.17,.008,.73]).rotation.y = -s*.66
  b.box(steel,[0,.91,2.059],[1.46,.35,.060])
  for (let i = -2; i <= 2; i++) b.box(mint,[i*.135,.91,2.096],[.070,.216,.035])
  for (const s of [-1,1]) b.box('#fff0c6',[s*.554,.95,2.10],[.257,.148,.043])
  b.course(iron,[0,.65,2.115],[1.85,.142,.27],.075)
  b.box(ochre,[0,.72,2.173],[.46,.111,.1])
  b.bar(iron,[-.56,.72,2.16],[-.48,.868,2.16],.041)
  b.bar(iron,[.56,.72,2.16],[.48,.868,2.16],.041)
  b.bar(steel,[-.48,.868,2.16],[.48,.868,2.16],.041)
  wheel(spare,0,0,0,0,true)

  // The upper cage folds across the passenger seats. An open windscreen hoop
  // and a deeply creased canopy leave daylight through the damaged cabin.
  for (const s of [-1,1]) {
    const topX = s*.58+.21, topY = s < 0 ? 1.40 : 1.71
    damage.bar(steel,[s*.71,1.10,-1.34],[s*.63+.09,1.41,-1.25],.056)
    damage.bar(steel,[s*.63+.09,1.41,-1.25],[topX,topY,-.94],.056)
    damage.bar(cream,[topX,topY,-.94],[topX,topY-.12,.16],.047)
    damage.bar(steel,[s*.71,1.09,.56],[s*.72+.10,1.38,.47],.052)
    damage.bar(steel,[s*.72+.10,1.38,.47],[topX,topY-.12,.16],.052)
  }
  damage.bar(iron,[-.37,1.28,.16],[.07,1.39,.06],.042)
  damage.bar(iron,[.07,1.39,.06],[.79,1.59,.16],.042)

  // Each strip shares its edges with the next. Highlights break across the
  // diagonal impact fold, including the two surviving bands of roof paint.
  function fold(a: Vec, c: Vec, d: Vec, e: Vec, color: string) {
    const geo = new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute([
      ...a,...c,...e, ...c,...d,...e, ...e,...c,...a, ...e,...d,...c,
    ],3))
    geo.computeVertexNormals()
    part(damage.g,damage.m,geo,color)
  }
  // Triangular splinters of laminated windscreen still clamped into the
  // folded frame. A broken inner contour leaves the cabin open at impact.
  const rim: Vec[]=[[-.70,1.17,.54],[-.62,1.38,.47],[-.37,1.28,.16],
    [.07,1.39,.06],[.45,1.50,.115],[.79,1.59,.16],[.82,1.38,.47],
    [.70,1.17,.54],[.32,1.17,.54],[-.26,1.17,.54]]
  const impact: Vec=[-.07,1.29,.34]
  function shardPoint(p: Vec, fraction: number): Vec {
    return [p[0]+(impact[0]-p[0])*fraction,p[1]+(impact[1]-p[1])*fraction,
      p[2]+(impact[2]-p[2])*fraction]
  }
  for(const [i,a] of rim.entries()) {
    const c=rim[(i+1)%rim.length]!
    const d=shardPoint(c,.18+.12*(i%4)), e=shardPoint(a,.79-.14*(i%3))
    fold(a,c,d,e,i%2?'#74c7d9':'#cef5ef')
    damage.bar('#e0fcf3',d,e,.013,.006,4)
  }
  const roof = [
    [-.54,1.41],[-.34,1.47],[-.20,1.48],[.06,1.31],[.44,1.68],[.56,1.72],[.91,1.76],
  ] as const
  for (let i=1;i<roof.length;i++) {
    const [x0,y0]=roof[i-1]!, [x1,y1]=roof[i]!
    const tint = i===2 || i===5 ? cream : steel
    fold([x0,y0,-1.11],[x0,y0-.12,.20],[x1,y1-.12,.20],[x1,y1,-1.11],tint)
  }
  // The bonnet has torn at its latch and lifted over the exposed radiator.
  fold([-.74,1.14,.64],[-.75,1.31,1.92],[-.21,1.41,1.83],[-.11,1.19,.63],cream)
  fold([-.11,1.19,.63],[-.21,1.41,1.83],[.12,1.18,1.99],[.17,1.15,.63],'#b4ac8d')
  fold([.17,1.15,.63],[.12,1.18,1.99],[.71,1.10,1.94],[.74,1.15,.63],cream)
  // The split unit chevron follows the two shoulders of the buckled hood.
  fold([-.49,1.234,1.16],[-.31,1.33,1.65],[-.16,1.352,1.66],[-.36,1.25,1.14],ochre)
  fold([.18,1.161,1.58],[.11,1.192,1.76],[.48,1.151,1.22],[.41,1.154,1.16],ochre)
  // A strip of torn arch hangs behind the twisted wheel.
  fold([-.76,1.04,.80],[-1.00,.79,.80],[-1.06,1.05,1.08],[-.79,1.13,1.10],cream)
  fold([-.79,1.13,1.10],[-1.06,1.05,1.08],[-1.04,1.13,1.38],[-.87,1.17,1.30],'#778a8c')
  for (const z of [-1.57,-1.42,-1.27]) {
    fold([-.785,1.20,z],[-.794,1.16,z-.035],[-.807,.89,z+.16],[-.797,1.04,z+.12],'#819093')
  }
  const signal = damage.group('hazard')
  signal.lit('#ffb359',[-.62,.94,2.132],[.19,.11,.035])
  headGlow(signal,[-.62,.94,2.17],1.14,.85,'#ff8c41')
  const spill = pose.group('hazard-spill')
  lightPool(spill,2.13,1.76,'#ff9648').position.set(-.09,.035,2.16)
}, root => {
  const vehicle = root.getObjectByName('vehicle')!, spare = root.getObjectByName('spare')!
  const carrier = root.getObjectByName('carrier')!, wheel = root.getObjectByName('front-wheel')!
  const cab = root.getObjectByName('intact-cab')!, damage = root.getObjectByName('crushed-cab')!
  const signal = root.getObjectByName('hazard')!, spill = root.getObjectByName('hazard-spill')!
  return (clip, seconds) => {
    const wreck = clip === 'wreck'
    cab.visible = !wreck
    damage.visible = wreck
    vehicle.rotation.y = wreck ? -.38 : 0
    carrier.rotation.set(wreck ? .030 : 0,0,wreck ? -1.82 : 0)
    carrier.position.set(wreck ? -1.15 : 0,wreck ? 1.282 : 0,0)
    wheel.position.set(-.836,.426,1.35)
    wheel.rotation.z = wreck ? -.77 : 0
    if (wreck) {
      spare.position.set(1.03,.18,1.20)
      spare.rotation.x=Math.PI/2
    } else {
      spare.position.set(0,1.09,-2.095)
      spare.rotation.x=0
    }
    signal.visible = spill.visible = wreck && seconds % .8 < .35
  }
}, { idle: 1, wreck: 1.6 })
