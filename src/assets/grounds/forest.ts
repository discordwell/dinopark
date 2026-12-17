import { groundTile, slab, surface } from '../kit/ground.ts'

// Fallen lanceolate leaves curl around a pale midrib; the root bark catches light on its upper lip.
export const forest = groundTile('ground.forest', () => slab('ground.forest',surface(`
  float humus=soil(p*.27)*.53+soil(p*1.6)*.34+soil(p*22.)*.13;
  vec3 loam=mix(vec3(.051,.032,.018),vec3(.21,.155,.079),humus);
  float moss=smoothstep(.51,.81,soil(p*.45)*.72+soil(p*3.)*.28);
  loam=mix(loam,vec3(.121,.174,.060),moss*.77);
  vec2 bend=vec2(p.x*.48+.32*p.y,p.y*.43);
  float rootField=bend.x+.76*sin(bend.y*1.8+bend.x*.32)+.36*sin(bend.y*3.8+bend.x*.9)+.37*soil(bend*.81);
  float root=abs(fract(rootField*.57)-.5);
  float girth=.016+.033*soil(bend*.49);
  float fork=abs(fract(rootField*.57+.15+.16*sin(bend.y*1.7+bend.x))-.5);
  loam=mix(loam,vec3(.234,.150,.083),ink(fork,girth*.47)*smoothstep(.33,.72,soil(bend*.64)));
  loam=mix(loam,vec3(.065,.041,.026),ink(root,girth*1.6)*.78);
  loam=mix(loam,vec3(.235,.143,.078)*(.67+.49*soil(p*11.)),ink(root,girth));
  loam+=vec3(.059,.040,.021)*ink(root-girth*.62,girth*.18);
  for(int layer=0;layer<2;layer++){
    vec2 scatter=p*(layer==0?2.4:3.8)+float(layer)*4.73;
    vec2 id=floor(scatter);
    float rnd=seed(id+float(layer)), turn=rnd*6.283;
    vec2 v=fract(scatter)-.5-(vec2(seed(id+8.1),seed(id+3.7))-.5)*.19;
    v=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*v;
    float taper=max(0.,1.-pow(abs(v.x)/(.28+rnd*.11),1.55));
    float vein=v.y-.047*sin(v.x*6.3);
    float leaf=ink(abs(vein),taper*(.078+.044*rnd))*step(.001,taper);
    vec3 skin=mix(vec3(.143,.079,.043),vec3(.43,.267,.111),rnd)
            *(.73+.30*smoothstep(-.02,.02,vein));
    skin+=vec3(.076,.062,.026)*ink(abs(vein),.014);
    loam=mix(loam,skin,leaf*(.4+.57*soil(p*.53)));
  }
  diffuseColor.rgb=loam;
`, .89)))
