// B, the wet. Nothing has a light of its own: every surface gives back what sky there is, by how it lies and how smooth it is. Water is a mirror, stone a dull one, grass next to none; a bank that
// turns to him gives back the black over his head; what is upright gives back nothing but along its upper edges. The rain stands in the gutters of a way, two broken bright lines that go on with it.
vec3 skyOf(vec3 dir){
  float y=abs(dir.y), g=glowAt(dir);
  return nightInk(.180*exp(-y*4.8)+.13*g*g*exp(-y*8.),g*exp(-y*2.5));
}
vec3 dark(vec3 c, Here h){
  if(h.r<1.25) return c;
  float free=1.-h.lamp;
  vec3 low=normalize(vec3(h.ray.x,0.,h.ray.z));
  if(h.sky) return c+laid(h.ray.y<0.?skyOf(low)*mix(.42,.8,smoothstep(.05,0.,-h.ray.y)):skyOf(h.ray))*free;
  float away=smoothstep(25.,29.,h.r);
  bool water=waterAt(h.lay,h.lie,h.at,h.face);
  if(!h.ground && !water){
    vec3 n=dot(h.face,h.ray)>0.?-h.face:h.face, R=reflect(h.ray,n);
    float turned=pow(1.-clamp(dot(-h.ray,n),0.,1.),3.), top=smoothstep(.45,.95,n.y);
    vec3 s=skyOf(normalize(vec3(R.x,max(0.,R.y)*.5,R.z)))*1.5*turned*top;
    c*=1.-.6*free*smoothstep(3.5,8.,h.r);
    return c+laid(s*(1.-away)+skyOf(low)*mix(.08*smoothstep(12.,25.,h.r),.32,away))*free;
  }
  vec4 soils=texture2D(soil,h.at.xz/3.1), fine=texture2D(soil,h.at.zx/1.3+.013*floor(h.clock*9.)), stones=texture2D(textureWear,h.at.xz/17.);
  float stone=1.-smoothstep(.05,.4,h.lie.z), bare=1.-smoothstep(.5,.95,h.lie.z);
  // The gutter: half a metre in from a way's edge, broken where the ground is not low; and what else lies low on a way.
  float gutter=exp(-pow((h.lay.x+.62)/.36,2.))*smoothstep(.36,.54,heaps(h.at.xz/2.2));
  float ruts=smoothstep(-.4,-.9,h.lay.x)*smoothstep(.56,.68,heaps(h.at.xz/3.4+4.));
  float still=water?1.:clamp(gutter+ruts,0.,1.), rough=mix(mix(.34,.12,max(stone,.5*bare)),.02,still);
  vec3 up=water?vec3(0.,1.,0.):h.up, n=normalize(up+vec3(soils.r-.5,0.,soils.g-.5)*rough*1.5+vec3(fine.g-.5,0.,fine.r-.5)*(water?.10:.07)*still);
  float facing=clamp(dot(-h.ray,n),0.,1.), F=.03+.97*pow(1.-facing,mix(4.4,3.2,rough*3.));
  vec3 R=reflect(h.ray,n);
  // The rain has it in ripples, each turned a little to the low sky.
  R.y=max(0.,R.y)*(water?.36+.5*fine.g:mix(.9,.45,rough*3.));
  if(water) F=max(F,.34);
  float gives=mix(mix(mix(.85,2.5,stone),1.7,bare*(1.-stone)),water?1.8:3.4,still);
  vec3 s=min(skyOf(normalize(R))*F*gives,vec3(.21,.24,.25));
  // What burns far off lies in it as a long streak towards him, broken by the rain.
  float g=glowAt(low);
  s+=nightInk(.17*g*g*exp(-abs(R.y)*2.2)*(.25+1.1*smoothstep(.3,.7,fine.g))*mix(.22*max(stone,bare),1.,still)*smoothstep(5.,16.,h.r),1.)*(.45+.55*F);
  // The joints of the stone and the blades of the grass stay as they were.
  s*=mix(mix(.45+1.1*soils.g,.75+.5*stones.r,max(stone,bare)),1.,still);
  c*=1.-free*max(.75*still,.35*smoothstep(3.,8.,h.r));
  return c+laid(s*(1.-away*.4))*free;
}
