/**
 * The shader that draws a moving island, one piece at a time: how it sways,
 * ripples, pours, glows and wakes. Used only by alive.ts.
 */

/** Room around the island for what moves past its edge, as a share of it. */
export const PAD = 0.12;
export const FALLS = 1;
export const LAKE = 2;
export const STEAM = 3;
export const STILL = 4;

export const VERT = `#version 300 es
uniform vec4 quad;out vec2 v;const float P=${PAD};
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);v=(mix(quad.xy,quad.zw,p)+P)/(1.+2.*P);gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0,1);}`;

export const FRAG = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D art,map;uniform vec4 place,cut,a,b;uniform int kind;uniform vec2 end;
uniform float t,ratio,ripple,glow,shine,allover,candle,twinkle,lid;uniform vec3 tint;uniform vec4 shade,grow;uniform vec2 off,eye,lie;uniform vec4 eyes;uniform float born,turn,fade,pour;
const float P=${PAD};
vec3 tile(int i,vec2 q){q=clamp(q,.006,.994);return texture(map,(vec2(i%3,i/3)+q)/3.).rgb;}
// This piece's picture at a point of the island; nothing outside it
vec4 pick(vec2 u){vec2 s=(u-place.xy)/place.zw;vec2 e=step(vec2(-.01),s)*step(s,vec2(1.01));return texture(art,cut.xy+s*cut.zw)*e.x*e.y;}
float hash(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*4571.7);}
float puff(vec2 q){vec2 i=floor(q),f=q-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
float smoke(vec2 q){return puff(q)*.5+puff(q*2.1+7.)*.27+puff(q*4.3+3.)*.15+puff(q*8.7)*.08;}
void main(){
 vec2 u=v*(1.+2.*P)-P,here=u;
 if(fade<.002)discard;
 {vec2 d=vec2(u.x*ratio,u.y)-grow.xy-lie;float c=cos(turn),n=sin(turn);d=vec2(c*d.x+n*d.y,-n*d.x+c*d.y)/grow.zw;u=(grow.xy+d)/vec2(ratio,1);}
 vec2 vv=(u+P)/(1.+2.*P),p=vec2(u.x*ratio,u.y),q=p,s=(u-place.xy)/place.zw;
 if(a.w>0.){vec2 d=p-a.xy;float far=length(d),k=t*a.w+b.z-min(far/b.w,1.6)*.7,sw=(sin(k)+.28*sin(k*1.73+1.3))/1.15;
  float g=a.z*sw*smoothstep(0.,1.,far/b.w),c=cos(g),n=sin(g);q=a.xy+vec2(c*d.x+n*d.y,-n*d.x+c*d.y)-b.xy*sw;}
 if(ripple>0.){float r=tile(6,v).r;q+=r*ripple*vec2(sin(p.y*34.-t*2.1+sin(p.x*17.+t)),.7*sin(p.x*30.+t*1.6+p.y*12.));}
 vec2 g=vec2(q.x/ratio,q.y);vec4 c;
 if(kind==${LAKE}){ // still water: thin level ripples drifting towards us, closer together far away; its shores never move
  c=pick(u);float deep=1./(.35+max(0.,u.y-.5)*1.6),wave=u.y*105.*deep-t*1.15+1.6*sin(u.x*8.+t*.35);
  vec4 m=pick(u+vec2(.0026*(sin(wave)+.5*sin(wave*.53+t*.5+u.x*19.))/ratio,0));
  c.rgb=mix(c.rgb,m.rgb/max(m.a,.01)*c.a,smoothstep(.6,1.,m.a));
  c.rgb+=c.a*vec3(.20,.15,.10)*pow(max(0.,sin(wave+1.)),8.)*(.5+.5*sin(u.x*46.+t*.6+sin(u.y*60.)*2.));
 }else if(kind==${FALLS}){ // water slips down inside its own outline
  c=pick(u);float x=fract(t*.55),y=fract(t*.55+.5);vec4 one=pick(u-vec2(0,(x-.5)*.07)),two=pick(u-vec2(0,(y-.5)*.07)),m=mix(one,two,abs(x*2.-1.));
  m*=1.-smoothstep(pour-.12,pour,s.y);c*=1.-smoothstep(pour-.12,pour,s.y);float f=smoothstep(.12,.32,s.y);bool mist=end.x>0.;
  if(mist)m=vec4(m.rgb/max(m.a,.01)*c.a,c.a)*step(.02,m.a)+c*(1.-step(.02,m.a));
  m.rgb+=m.a*.10*(sin((u.y-t*.42)*70.+sin(u.x*240.)*2.)*.5+.5);c=mix(c,m,f);
  if(mist){ // and ends in drifting mist
   vec2 d=vec2((u.x-end.x)*ratio,u.y-end.y);c*=1.-smoothstep(-.055,.0,d.y);
   float n=smoke(vec2(d.x*17.+sin(t*.23)*.8,d.y*22.+t*.42)+end.x*30.),n2=smoke(vec2(d.x*30.-t*.2,d.y*30.+t*.3)+9.);
   float body=exp(-pow(d.x/.062,2.)-pow((d.y-.006)/.042,2.)),h=clamp(body*(.35+1.75*n)+body*(n2-.5)*.7-.13,0.,1.);h=h*h*(3.-2.*h)*.92*smoothstep(.7,1.5,pour);
   c=c*(1.-h)+vec4(mix(vec3(.80,.86,.98),vec3(.98,.98,1.),smoothstep(.25,.7,n+.25-d.y*4.))*h,h);}
 }else if(kind==${STEAM}){ // held at the pot, freer the higher it curls
  float up=clamp(1.-s.y,0.,1.),sway=up*(2.-up);
  vec2 m=u-vec2(sway*(.0072*sin(up*7.5-t*1.25)+.004*sin(up*4.-t*.7+1.)),sway*.003*sin(t*.9+up*5.));
  c=pick(m);c.rgb*=1.+.13*sway*sin(up*11.-t*1.6);
 }else c=pick(g);
 float w=tile(7,vv).r,h=.5+.5*sin(u.x*7.3+u.y*11.7),fl=.5+.3*sin(t*2.3+h*20.)+.2*sin(t*5.9+h*31.);
 if(candle>.5){ // each window burns steadily, and gutters for a moment now and then
  h=dot(step(vec3(.35,.45,.57),u.xxx),vec3(.31,.27,.35));
  float gust=smoothstep(.45,.75,sin(t*.83+h*21.)*sin(t*.31+h*9.+1.));
  fl=.45+.12*sin(t*1.9+h*20.)-gust*(.75+.55*sin(t*17.+h*31.)*sin(t*11.3));}
 // the lights come on one by one, each catching with a flutter
 float lit=smoothstep(0.,.5,born-.55-h*1.1);lit*=1.-.5*step(.01,lit)*step(lit,.99)*(.5+.5*sin(born*46.));
 c.rgb*=1.-.62*w*(1.-lit)*(1.-allover);c.rgb+=c.rgb*tint*w*(glow*fl*lit+(.9-.75*allover)*exp(-pow((born-1.25-h*1.1)*2.6,2.)));
 if(twinkle>0.)c.rgb+=c.rgb*vec3(1.,.9,.6)*tile(5,vv).r*smoothstep(.12,.3,c.r-c.b)*twinkle*(sin(t*1.7+u.x*23.+u.y*41.)*.6+sin(t*2.9+u.x*31.)*.25);
 if(lid>0.){vec2 e=g.x<(eyes.x+eyes.z)*.5?eyes.xy:eyes.zw;vec2 d=(g-e)/eye;
  float in_=smoothstep(1.25,1.,max(abs(d.x),abs(d.y)));float shut=smoothstep(.25,-.25,d.y+1.3-lid*2.6);
  c.rgb=mix(c.rgb,vec3(.125,.108,.10),in_*shut);}
 float gold=smoothstep(.12,.34,c.r-c.b)*smoothstep(.55,.85,c.r),band=smoothstep(.16,0.,abs(fract(t*.085)*3.4-.7-(u.x+u.y*.5)));
 c.rgb+=c.a*band*shine*mix(gold*vec3(.55,.45,.25),vec3(.12,.10,.16),allover);
 // and light climbs the island from its foot to its tip
 float climb=(born-.35)*.95-(1.-here.y);c.rgb*=mix(.72,1.,smoothstep(-.15,.2,climb));
 c.rgb+=c.rgb*tint*(.75-.5*allover)*exp(-pow((climb-.02)*7.,2.));
 c.rgb=min(c.rgb,vec3(c.a))*fade;c.a*=fade;
 if(shade.a>0.)c+=vec4(shade.rgb,1.)*shade.a*tile(0,v-vec2(off.x/ratio,off.y)/(1.+2.*P)).g*(1.-c.a);
 o=c;}`;
