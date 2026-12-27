// What every way may use (see-ways.ts puts it before each of them).
float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bumps(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y); }
float heaps(vec2 p){ return .53*bumps(p)+.27*bumps(p*2.03+7.1)+.13*bumps(p*4.1+3.7)+.07*bumps(p*8.3+1.9); }
/** The print's own 4 by 4 threshold, -.5 to .5. */
float grid4(){ const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); ivec2 p=ivec2(gl_FragCoord.xy)%4; return (d[p.x+4*p.y]+.5)/16.-.5; }
/** Light laid on the picture's 32 steps, its run from one to the next broken by the threshold, black left black. */
vec3 laid(vec3 light){ float peak=max(light.r,max(light.g,light.b)); return max(vec3(0.),light+grid4()*.8/31.*smoothstep(.006,.03,peak)); }
/** The night's own cold light, `k` strong; where much burns on that bearing (`g`, glowAt) it is a lamp's. */
vec3 nightInk(float k, float g){ return k*mix(vec3(.62,.93,1.03),vec3(1.32,.92,.56),smoothstep(.42,.95,g)); }
/** Whether water lies there: its face is level, over a bed. */
bool waterAt(vec4 lay, vec3 lie, vec3 at, vec3 face){ return lay.y<.7 && at.y-lie.x<1.7 && at.y-lie.x>-.3 && abs(face.y)>.9; }
