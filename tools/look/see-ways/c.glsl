// C, the sky. The cloud is torn and the tears go over with the wind: through one a moon's light lies on a piece of the land, with the shadows of what stands there; the rest is as black as it was, and a
// shade blacker. Seen here with a tear over him.
const vec3 MOON=vec3(-.62,.40,-.675);
float tornAt(vec2 xz, float clock){ return smoothstep(.44,.58,heaps((xz+vec2(2.6,1.1)*clock)/44.)); }
vec3 dark(vec3 c, Here h){
  if(h.r<1.25) return c;
  float free=1.-h.lamp, g=glowAt(h.ray);
  vec3 M=normalize(MOON);
  if(h.sky){
    float y=max(0.,h.ray.y), to=max(0.,dot(h.ray,M));
    vec2 p=h.ray.xz/(.18+y)*1.1+vec2(h.clock*.02,h.clock*.009);
    float thin=smoothstep(.60,.40,heaps(p*1.7));
    vec3 s=nightInk(.115*exp(-y*4.6)*(.5+.85*thin)+.07*g*g*exp(-y*9.),g*exp(-y*3.));
    s+=vec3(.26,.32,.36)*pow(to,40.)*(.2+thin)+vec3(.07,.094,.112)*pow(to,6.)*(.15+thin);
    s+=vec3(.7,.75,.76)*smoothstep(.9990,.9994,to)*thin;
    return c+laid(s*(h.ray.y<0.?mix(.4,.9,smoothstep(.05,0.,-h.ray.y)):1.))*free;
  }
  // Its shadow: up the light's way over the land and what stands on it.
  bool water=waterAt(h.lay,h.lie,h.at,h.face), lies=h.ground||water;
  float open=1.;
  vec3 from=h.at+vec3(0.,.1,0.);
  from+=lies?h.up*.15:M*1.2;
  for(int i=1;i<=18;i++){
    float s=.4*float(i)+.05*float(i*i);
    vec3 q=from+M*s;
    open=min(open,1.-smoothstep(-.1,.2,lie(q.xz).r+layAt(q.xz).b-q.y));
  }
  vec3 n=water?vec3(0.,1.,0.):h.ground?h.up:(dot(h.face,h.ray)>0.?-h.face:h.face);
  float falls=max(0.,dot(n,M)), gap=tornAt(h.at.xz,h.clock)*open;
  vec4 soils=texture2D(soil,h.at.xz/4.4), fine=texture2D(soil,h.at.zx/1.7+.011*floor(h.clock*9.));
  float stone=1.-smoothstep(.05,.4,h.lie.z), bare=1.-smoothstep(.5,.95,h.lie.z);
  float gives=water?.12:h.ground?mix(mix(.42+.75*soils.g*soils.r+.2*soils.r,.9,bare),1.1,stone):.36;
  // A bank's side to the light is bright and its other black: the slope counts twice.
  vec3 lightIs=vec3(.200,.262,.288)*(lies?pow(falls,1.6)*1.5:falls)*gives*gap;
  if(lies){
    vec3 wave=normalize(vec3((fine.r-.5)*.42,1.,(fine.g-.5)*.42)), H=normalize(M-h.ray);
    lightIs+=vec3(.40,.47,.50)*pow(max(0.,dot(wave,H)),water?46.:24.)*(water?1.:.2*stone+.1*bare)*gap;
  }
  float haze=smoothstep(9.,30.,h.r), away=smoothstep(25.,29.,h.r);
  vec3 air=nightInk((.105+.06*g*g*haze)*haze*(lies?.9:mix(.45,.34,away)),g);
  c*=1.-free*(lies?.35:.6)*smoothstep(3.,8.,h.r);
  return c+laid(lightIs*(1.-.45*haze)+air)*free;
}
