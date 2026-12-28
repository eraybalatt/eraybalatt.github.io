// Avlu motoru. Ham WebGL2, kutuphane yok.
// Bina: Gevher Nesibe Sifahanesi (1206), kendi 3D modelimiz. Icerideki isik yalnizca filmlerden gelir:
// her film perdesinin duvarlara verdigi isik onceden hesaplandi (isik haritasi), calisirken filmin o anki rengiyle carpilir.

const V = `#version 300 es
precision highp float;`;
const FULL = `${V}
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

// hava: ufuk + tepe + gunes tarafindaki parilti. Gok, sis ve uzak zemin ayni isleve bakar, dikis olmaz
const AIR = `uniform vec3 top, hor, glo, sunD;
vec3 air(vec3 r){ float z=max(r.z,0.), g=.5+.5*dot(normalize(r.xy+vec2(1e-5)),normalize(sunD.xy)); return mix(hor,top,smoothstep(0.,.62,z))+glo*(g*g*g*exp(-z*3.2)); }
`;
// cizim: filmin isigi ulastigi yeri tasa cevirir, gerisi perspektif cizimi. wv: iki merkez ve yaricap; icerisi bitmis, disarisi cizim (dis: metre)
const PLAN = `uniform vec4 wv[2]; uniform float rag;
float dis(vec3 p){ return min(length(p-wv[0].xyz)-wv[0].w,length(p-wv[1].xyz)-wv[1].w); }
`;
const S = {
  // cizgi: ekranda sabit kalinlikta serit; koselerde mimar cizimi gibi azicik tasar, ustune dusen film isigiyla renklenir.  tur 0 bina, 1 kilavuz, 2 kamera yolu
  line: [`${V}
layout(location=0) in vec3 A; layout(location=1) in vec3 Z; layout(location=2) in vec2 k; uniform mat4 M; uniform vec3 eye, fwd; uniform vec2 res; uniform float pxl, over; uniform sampler2D P; out vec3 w; out float e; flat out vec3 h; flat out vec3 fc[5];
void main(){ gl_Position=vec4(0.,0.,9.,1.); w=vec3(0.); e=0.; h=vec3(0.); for(int i=0;i<5;i++){ int a0=i==0?0:4+i*2, m=i==0?6:2; vec3 s=vec3(0.); for(int j=0;j<m;j++) s+=texelFetch(P,ivec2(a0+j,0),0).rgb; s/=float(m); fc[i]=max(mix(vec3(dot(s,vec3(.3,.55,.15))),s,2.6),0.); }
 vec3 a=eye+(A-eye)*.996, b=eye+(Z-eye)*.996; vec4 p=M*vec4(a,1.), q=M*vec4(b,1.); const float n=.03; if(p.w<n&&q.w<n) return;
 float u0=p.w<n?(n-p.w)/(q.w-p.w):0., u1=q.w<n?(n-p.w)/(q.w-p.w):1.; vec4 P0=mix(p,q,u0), Q=mix(p,q,u1); vec2 s0=P0.xy/P0.w*res*.5, s1=Q.xy/Q.w*res*.5, d=s1-s0; float L=max(length(d),1e-3); d/=L;
 float en=float(gl_VertexID&1), sd=float(gl_VertexID>>1)*2.-1.; vec4 C=en<.5?P0:Q; int f=int(k.y+.5); float D=C.w, kind=float(f>>3), wd=pxl*(kind>1.5?.62:kind>.5?.45:mix(.40,.90,k.x)*mix(.60,1.5,1./(1.+D*.11))), hw=max(wd,.55);
 float ov=(en<.5?(f&1)>0&&u0==0.:(f&2)>0&&u1==1.)?over*pxl*min(1.,L/(90.*pxl))*clamp(9./D,.25,1.):0.; C.xy+=(vec2(-d.y,d.x)*sd*(hw+1.)+d*(en*2.-1.)*ov)/(res*.5)*C.w; gl_Position=C;
 e=sd*(hw+1.); w=mix(a,b,mix(u0,u1,en)); h=vec3(hw,min(1.,wd/.55)*(kind==1.?pow(abs(dot(normalize(Z-A),fwd)),3.)*k.x:1.),kind>1.5?2.+k.x:kind); }`, `${V}
in vec3 w; in float e; flat in vec3 h; flat in vec3 fc[5]; out vec4 o; uniform vec3 eye, ink, ink2, ink3; uniform vec2 know; uniform float clip, lamp, born, la; uniform vec4 fp[6]; uniform vec3 fn[6];
${PLAN}
void main(){ if(w.z<clip) discard; float c=clamp(h.x+.5-abs(e),0.,1.)*h.y*la; if(h.z>1.5){ o=vec4(ink3,c*know.x*smoothstep(0.,.01,know.y-(h.z-2.))); return; }
 float r=length(w-wv[0].xyz), q=smoothstep(-.4,1.4,dis(w))*(1.-smoothstep(born-2.5,born,r)); if(q<=0.) discard; float D=length(w-eye); if(h.z>.5){ o=vec4(ink2,c*q*exp(-D*.045)); return; }
 vec3 L=vec3(0.); for(int i=0;i<5;i++){ if(fp[i].w<.002) continue; vec3 v=vec3(fp[i].xy,i==0?4.6:3.)-w; float d2=dot(v,v)+2.; L+=fc[i]*(fp[i].z*(.3+.7*max(-dot(fn[i],v)*inversesqrt(d2),0.))/d2); }
 o=vec4(min(ink+L*lamp,vec3(1.)),c*q*mix(1.,.28,1.-exp(-D*.04))); }`],
  // nesneler: suyun ustunde duran gercek modeller. Isiklari yalnizca filmlerden, gokten ve kendi alevlerinden gelir.  tur 0 duvar, 1 pencere, 2 silme, 3 cati, 4 vitrin, 5 ahsap kanat, 9 balmumu
  prop: [`${V}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aK; uniform mat4 M, X; uniform sampler2D P; out vec3 w, n, l; out float ao; flat out vec2 k; flat out vec3 fc[5];
void main(){ vec4 q=X*vec4(aP,1.); w=q.xyz; n=mat3(X)*aN; l=aP; ao=aK.x; k=aK.yz; for(int i=0;i<5;i++){ int a0=i==0?0:4+i*2, m=i==0?6:2; vec3 s=vec3(0.); for(int j=0;j<m;j++) s+=texelFetch(P,ivec2(a0+j,0),0).rgb; fc[i]=s/float(m); } gl_Position=M*q; }`, `${V}
in vec3 w, n, l; in float ao; flat in vec2 k; flat in vec3 fc[5]; out vec4 o; uniform vec3 eye, sky, key; uniform vec4 fp[6], own; uniform vec3 fn[6]; uniform float clip, time, bed; uniform sampler2D NZ;
float hh(float x){ return fract(sin(x*91.17)*4375.85); }
// ahsap kanat: dikey tahtalar, dort demir kusak, percinler, halka
vec4 wood(vec2 p){ float b=p.x/.247, c=floor(b), f=fract(b), gr=texture(NZ,vec2(p.x*2.6+c*.37,p.y*.16+c*.71)).r, g2=texture(NZ,vec2(p.x*9.+c,p.y*.6)).r; float j=smoothstep(.0,.07,f)*smoothstep(1.,.93,f), h=.55*j+.22*gr+.10*g2; vec3 a=mix(vec3(.105,.062,.036),vec3(.215,.135,.080),gr*.75+.25*hh(c))*(.45+.55*j)*(.75+.4*g2);
 float z=mod(p.y+.52,1.12)-.56, s=1.-smoothstep(.050,.058,abs(z)); if(p.y>4.6) s=0.; if(s>0.){ vec2 q=vec2((fract(p.x/.1235)-.5)*.1235,z); float st=1.-smoothstep(.016,.024,length(q)); h=mix(h,1.05+.5*st,s); a=mix(a,vec3(.060,.064,.070)*(1.+1.6*st),s); }
 float rg=length(p-vec2(1.72,1.30)), ri=1.-smoothstep(.013,.021,abs(rg-.105)); h+=.9*ri; a=mix(a,vec3(.10,.094,.080),ri); return vec4(a,h); }
void main(){ if(w.z<clip) discard; vec3 N=normalize(n), V=normalize(eye-w); if(dot(N,V)<0.) N=-N; float t=k.x, D=length(eye-w); vec3 al=vec3(.44,.43,.415), em=vec3(0.); float gl=0.;
 if(t>8.5) al=vec3(.70,.575,.395)*(.86+.28*texture(NZ,l.xy*3.+l.zz*1.7).r);
 else if(t>4.5){ vec4 a=wood(l.yz); al=a.rgb; vec2 e=vec2(.006,0.); if(abs(l.x)>.0){ vec3 T=vec3(0.); float d1=wood(l.yz+e).a-a.a, d2=wood(l.yz+e.yx).a-a.a; vec3 dx=dFdx(w), dy=dFdy(w); vec2 ux=dFdx(l.yz), uy=dFdy(l.yz); float dt=ux.x*uy.y-ux.y*uy.x; if(abs(dt)>1e-12){ vec3 U=normalize((dx*uy.y-dy*ux.y)/dt), W=normalize((dy*ux.x-dx*uy.x)/dt); N=normalize(N-(U*d1+W*d2)*2.1*exp(-D*.05)); } } gl=.25; }
 else if(t>.5&&t<1.5||t>3.5){ al=vec3(.035,.042,.050); gl=1.; }
 else if(t>2.5) al=vec3(.20,.215,.235); else if(t>1.5) al=vec3(.50,.485,.46);
 vec3 L=sky*(.52+.48*N.z)*ao*ao, R=reflect(-V,N); vec3 sp=vec3(0.);
 for(int i=0;i<5;i++){ if(fp[i].w<.002) continue; vec3 v=vec3(fp[i].xy,i==0?4.8:3.4)-w; float d2=dot(v,v)+1.2; v*=inversesqrt(d2); float f=max(-dot(fn[i],v),0.), q=fp[i].z*26./d2; L+=fc[i]*(q*(.30+.70*f)*max(dot(N,v)*.82+.18,0.)*mix(ao,1.,.35)); float a=max(dot(R,v),0.); a*=a; a*=a; a*=a; sp+=fc[i]*q*a*f; }
 L+=key*max(dot(N,normalize(vec3(.35,-.72,.62))),0.)*ao;
 vec3 c=al*L*.42+sp*(gl*.55+.02);
 if(t>8.5){ float h=own.y, z=clamp((h-l.z)/.34,0.,1.); float s=exp(-z*3.1); vec3 g=mix(vec3(1.,.33,.07),vec3(1.,.72,.36),s*s); float up=smoothstep(.55,.98,N.z); c+=g*own.x*(s*.62+up*1.15*smoothstep(.0,.05,.12-length(l.xy))); c*=.86+.14*smoothstep(.0,.4,l.z); }
 else if(t>.5&&t<1.5||t>3.5){ float on=clamp((own.x*1.25-k.y)*7.,0.,1.); vec3 wm=mix(vec3(1.,.50,.17),vec3(1.,.70,.38),hh(k.y*77.)); c+=wm*on*(t>3.5?1.25:.62+.6*hh(k.y*31.+2.))*(.72+.28*texture(NZ,l.xz*.7+k.y).r); }
 // suyun hizasinda islak serit: nesne sudan yeni cikmis
 float wl=exp(-max(w.z-bed,0.)*9.); c*=1.-.45*wl; c+=own.z*vec3(1.,.62,.26)*exp(-abs(w.z-bed)*70.);
 o=vec4(c*exp(-D*.012),1.); }`],
  // mimari maket: filmdeki binanin 3D modeli. Pencereler tek tek yanar, isigi cephesine duser
  maquette: [`${V}
layout(location=0) in vec3 aP; layout(location=1) in float aK; layout(location=2) in float aA; layout(location=3) in vec3 aN; layout(location=4) in float aI; layout(location=5) in float aS; layout(location=6) in float aF; layout(location=7) in vec2 aU;
uniform mat4 M, X; uniform vec3 lo, ex; uniform sampler2D P; centroid out vec3 w, n; centroid out vec2 u, a; flat out vec3 k; flat out vec3 fc[5];
void main(){ vec4 q=X*vec4(lo+aP*ex,1.); w=q.xyz; n=mat3(X)*aN; u=aU; a=vec2(aA,aS); k=vec3(aK,aI,aF); for(int i=0;i<5;i++){ int a0=i==0?0:4+i*2, m=i==0?6:2; vec3 s=vec3(0.); for(int j=0;j<m;j++) s+=texelFetch(P,ivec2(a0+j,0),0).rgb; fc[i]=s/float(m); } gl_Position=M*q; }`, `${V}
centroid in vec3 w, n; centroid in vec2 u, a; flat in vec3 k; flat in vec3 fc[5]; out vec4 o; uniform vec3 eye, sky, key; uniform vec4 fp[6], own; uniform vec3 fn[6]; uniform float clip, bed; uniform sampler2D NZ;
float hh(float x){ return fract(sin(x*91.17)*4375.85); }
void main(){ if(w.z<clip) discard; vec3 N=normalize(n), V=normalize(eye-w); if(dot(N,V)<0.) N=-N; float ao=a.x, f=k.z, D=length(eye-w); bool gl=k.x==1.||k.x==4.;
 vec3 al=f<.5?vec3(.60,.585,.555):f<1.5?vec3(.250,.088,.066):f<2.5?vec3(.040,.043,.048):f<3.5?vec3(.40,.39,.375):vec3(.22,.225,.23);
 vec3 L=sky*1.5*(.55+.45*N.z)*ao, R=reflect(-V,N), sp=vec3(0.);
 for(int i=0;i<5;i++){ if(fp[i].w<.002) continue; vec3 v=vec3(fp[i].xy,i==0?4.8:3.4)-w; float d2=dot(v,v)+2.; v*=inversesqrt(d2); float c=max(-dot(fn[i],v),0.), q=fp[i].z*26./d2; L+=fc[i]*(q*(.25+.75*c)*max(dot(N,v),0.)*mix(ao,1.,.3)); float h=max(dot(R,v),0.); h*=h; h*=h; h*=h; sp+=fc[i]*q*h*c; }
 vec3 kd=normalize(vec3(.70,-.50,.52)); L+=key*(max(dot(N,kd),0.)*(.35+.65*ao)+.10*ao);
 float on=clamp((own.x*1.06-k.y)*18.,0.,1.); vec3 c=(gl?vec3(.018,.022,.026):al)*L*.62+(gl?sp*.30+sky*.10*max(R.z,0.):vec3(0.));
 vec3 wm=mix(vec3(1.,.52,.19),vec3(1.,.71,.40),hh(k.y*77.));
 if(gl){ float cu=smoothstep(.0,.05,abs(fract(u.x*2.)-.5)-.02), sh=k.x==4.?1.:step(hh(k.y*51.),.55)*smoothstep(.62,.60,u.y)+step(.55,hh(k.y*51.)); c+=wm*on*(k.x==4.?1.15:.50+.55*hh(k.y*31.+2.))*(.55+.45*smoothstep(0.,1.,u.y))*mix(.55,1.,sh)*(.82+.18*cu); }
 else c+=al*wm*on*a.y*a.y*2.3;
 float wl=exp(-max(w.z-bed,0.)*11.); c*=1.-.5*wl; c+=own.z*vec3(1.,.66,.32)*exp(-abs(w.z-bed)*46.);
 o=vec4(c*exp(-D*.010),1.); }`],
  // alev: kameraya donuk bir yaprak; bicimini gurultu bozar, isigini parlama yapar
  flame: [`${V}
uniform mat4 M; uniform vec3 at, rt, ut; uniform vec2 sz; uniform float clip; out vec2 k; out float z; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); k=vec2(q.x*2.-1.,q.y); vec3 p=at+rt*k.x*sz.x+ut*q.y*sz.y; z=p.z; gl_Position=M*vec4(p,1.); }`, `${V}
in vec2 k; in float z; out vec4 o; uniform float time, sd, a, clip; uniform sampler2D NZ;
void main(){ if(z<clip) discard; if(a<0.){ float d=dot(vec2(k.x,k.y*2.-1.),vec2(k.x,k.y*2.-1.)); o=vec4(vec3(1.,.50,.17)*-a*exp(-d*4.2)*smoothstep(1.,.5,d),0.); return; } float y=k.y, t=time*1.15+sd*13., n=texture(NZ,vec2(sd*.7+k.x*.05,y*.30-t*.62)).r-.5, n2=texture(NZ,vec2(sd+.4,y*.75-t*1.3)).r-.5; float x=k.x+(n*1.5+n2*.5)*y*y*.75+.10*sin(t*2.3)*y*y; float w=.74*pow(max(y,0.),.40)*pow(max(1.-y,0.),.82); float d=1.-abs(x)/max(w,1e-3); float b=smoothstep(.0,.50,d), core=smoothstep(.30,.95,d)*smoothstep(1.,.35,y); vec3 c=mix(vec3(1.,.36,.06),vec3(1.,.80,.44),core)*b*(.55+1.5*core); c=mix(c,vec3(.10,.20,.55)*b*.55,smoothstep(.20,.02,y)*.8); o=vec4(c*a,0.); }`],
  // havadaki toz: her tane filmlerin isigini alir. Derinligi gozle gorulur kilar
  dust: [`${V}
uniform mat4 M; uniform vec3 eye; uniform float time, px; uniform sampler2D P; uniform vec4 fp[6]; uniform vec3 fn[6]; out vec3 c;
float h(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){ float i=float(gl_VertexID); vec3 fc[5]; for(int i=0;i<5;i++){ int a0=i==0?0:4+i*2, m=i==0?6:2; vec3 s=vec3(0.); for(int j=0;j<m;j++) s+=texelFetch(P,ivec2(a0+j,0),0).rgb; fc[i]=s/float(m); } vec3 q=vec3(h(i),h(i+.37),h(i+.71)); vec3 p=vec3(17.5+q.x*17.,8.6+q.y*18.,.15+q.z*6.6)+vec3(sin(time*.13+i),cos(time*.11+i*1.7),sin(time*.09+i*2.3))*vec3(.8,.8,.45); vec3 L=vec3(0.); for(int j=0;j<5;j++){ if(fp[j].w<.002) continue; vec3 v=vec3(fp[j].xy,j==0?4.8:3.4)-p; float d2=dot(v,v)+3.; L+=fc[j]*fp[j].z*26./d2*(.15+.85*pow(max(-dot(fn[j],v)*inversesqrt(d2),0.),2.)); }
 float D=length(p-eye), s=px*(1.4+2.6*h(i+.13))*4.2/max(D,.8); c=L*(.30+.7*h(i+.9))*smoothstep(.35,1.5,D)*(.6+.4*sin(time*(.7+h(i+.5))+i)); gl_Position=M*vec4(p,1.); gl_PointSize=clamp(s,1.,px*11.); c*=min(1.,s); }`, `${V}
in vec3 c; out vec4 o; uniform float a; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); o=vec4(c*a*exp(-d*3.2)*step(d,1.),0.); }`],
  // filmin ortalama renkleri: her yama bir piksel
  patch: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D F,F2; uniform vec4 crop,crop2; uniform vec3 grid; uniform float gain, a, mx, rev;
vec3 lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045,c)); }
void main(){ float k=floor(gl_FragCoord.x)-grid.z; float c=mod(k,grid.x), r=floor(k/grid.x); vec3 s=vec3(0.);
 for(int j=0;j<7;j++) for(int i=0;i<7;i++){ vec2 q=(vec2(c,r)+(vec2(i,j)+.5)/7.)/grid.xy; vec3 A=lin(textureLod(F,crop.xy+q*crop.zw,0.).rgb); if(mx>0.) A=mix(A,lin(textureLod(F2,crop2.xy+q*crop2.zw,0.).rgb),smoothstep(0.,.18,rev>.5?(1.-q.y)-(1.-mx)*1.18+.18:mx*1.18-(1.-q.y))); s+=A; }
 o=vec4(s/49.*gain, a); }`],
  // isik haritasi birlestirme (doku uzayinda aydinlatma)
  light: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D L0,L1,L2,L3,L4,L5,P; uniform vec3 sky, bnc;
#define p(i) texelFetch(P,ivec2(i,0),0).rgb
vec3 d(vec3 s){ return s*s; }
void main(){ vec2 t=vec2(uv.x,1.-uv.y); vec3 a=d(texture(L0,t).rgb),b=d(texture(L1,t).rgb),c=d(texture(L2,t).rgb),e=d(texture(L3,t).rgb),f=d(texture(L4,t).rgb),g=d(texture(L5,t).rgb);
 vec3 s=a.r*p(0)+a.g*p(1)+a.b*p(2)+b.r*p(3)+b.g*p(4)+b.b*p(5)+c.r*p(6)+c.g*p(7)+c.b*p(8)+e.r*p(9)+e.g*p(10)+e.b*p(11)+f.r*p(12)+f.g*p(13)+f.b*bnc+g.r*sky;
 o=vec4(s,1.); }`],
  // isik haritalari tek kanalli ve alt alta gelir: ucunu bir dokuya topla
  pack: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D T; void main(){ vec2 h=vec2(0.,1./3.); vec2 t=vec2(uv.x,uv.y/3.); o=vec4(texture(T,t).g,texture(T,t+h).g,texture(T,t+2.*h).g,1.); }`],
  zonly: [`${V}
layout(location=0) in vec3 aP; uniform mat4 M; uniform vec3 lo, ex; invariant gl_Position; void main(){ vec3 w=lo+aP*ex; gl_Position=M*vec4(w,1.); }`, `${V}
out vec4 o; void main(){ o=vec4(0.); }`],
  mesh: [`${V}
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec4 aN;
uniform mat4 M; uniform vec3 lo, ex; out vec3 w; out vec2 u; flat out vec3 n; flat out float mt; invariant gl_Position;
void main(){ w=lo+aP*ex; u=vec2(aU.x,1.-aU.y); n=aN.xyz; mt=floor(aN.w*127.+.5); gl_Position=M*vec4(w,1.); }`, `${V}
precision highp sampler2DShadow;
in vec3 w; in vec2 u; flat in vec3 n; flat in float mt; out vec4 o; uniform sampler2D LM, NZ, RF, GB, AO; uniform sampler2DShadow SH; uniform vec4 clay;
precision highp sampler2DShadow; uniform sampler2DShadow PD; uniform sampler2D PJ; uniform mat4 PM; uniform vec4 pj; vec3 pl(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec4 shot(vec4 q){ vec4 c=PM*q; if(c.w<=0.||pj.x<=0.) return vec4(0.); vec2 u=c.xy/c.w*.5+.5, e=min(u,1.-u); float d=length((u-.5)*vec2(1.7,1.)); if(q.w==0.){ u=clamp(u,.004,.996); e=vec2(1.); } float g=pj.x>=1.?1.:smoothstep(0.,.35,pj.x*1.55-d); float v=1.; if(pj.x<1.){ float z=q.w>0.?c.z/c.w*.5+.5-1e-6:.99995; v=0.; for(int i=0;i<4;i++) v+=.25*texture(PD,vec3(u+(vec2(i&1,i>>1)-.5)*vec2(.0014,.0024),z)); v*=1.-pj.z*smoothstep(.95,.84,pj.x)*smoothstep(1.2,.9,length((u-vec2(.578,.505))/vec2(.1,.046))); if(q.w>0.) g*=mix(v,1.,smoothstep(.86,.97,pj.x)); } vec2 k=vec2(u.x,1.-u.y); vec3 f=textureLod(PJ,k,0.).rgb; if(v<.99) f=mix(textureLod(PJ,k,5.5).rgb,f,v); return vec4(pl(f),smoothstep(0.,pj.y,min(e.x,e.y))*g); }
 uniform mat4 SM; uniform vec3 sunC, sky, bnc; uniform vec4 gob; uniform float outer, fogK, gobK;
${AIR}${PLAN} uniform float clip, wet, tex, low; uniform vec3 eye, paper, ink; uniform vec2 res; uniform vec4 fp[6]; uniform vec3 fn[6];
float h1(float x){ return fract(sin(x*91.17)*4375.85); }
float h2(vec2 x){ x=fract(x*vec2(123.34,456.21)); x+=dot(x,x+45.32); return fract(x.x*x.y); }
// kuzey eyvaninin kemerini saran oyma kusak: iki serit birbirinin altindan ustunden gecer (zencerek), iki yaninda ince silme
float braid(vec2 p){ vec2 c=vec2(abs(p.x-25.5),p.y-2.3); float d,s; if(c.y<0.){ d=c.x-4.7; s=c.y; } else { vec2 v=vec2(c.x+1.316,c.y); d=length(v)-6.016; s=atan(v.y,v.x)*6.016; }
 float b=(d-.50)/.27; if(abs(b)>1.7) return -1.; float k=s*4.6, a=.60*sin(k), o=.20*cos(k), h=max((1.-smoothstep(.16,.34,abs(b-a)))*(.80+o),(1.-smoothstep(.16,.34,abs(b+a)))*(.80-o)); h=max(h,.55*(1.-smoothstep(.05,.13,length(vec2(b,(fract(k/3.1416)-.5)*2.5))))); return max(h*step(abs(b),1.1),.9*(1.-smoothstep(.05,.14,abs(abs(b)-1.30)))); }
// gunes: golge haritasi, alti ornek; ornekler her pikselde doner, kenar yumusar
float sunk(vec3 N){ vec3 c=(SM*vec4(w+N*.07,1.)).xyz*.5+.5; if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.)))) return 1.;
 float a=h2(gl_FragCoord.xy*.731)*6.283, s=0.; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); vec2 e=vec2(1.7)/vec2(textureSize(SH,0));
 for(int i=0;i<6;i++){ float f=float(i); vec2 p=vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/6.); s+=texture(SH,vec3(c.xy+R*p*e,c.z-.0008)); } return s/6.; }
vec3 fog(vec3 c, float mist){ if(fogK<=0.) return c; vec3 v=w-eye; float D=length(v); float f=1.-exp(-pow(D*fogK,1.6)); f=clamp(f+mist*(1.-f),0.,1.); return mix(c,air(vec3(normalize(v.xy+1e-5),0.)),f); }
void main(){
 if(w.z<clip) discard; vec4 sht=shot(vec4(w,1.)); if(sht.a>.999){ o=vec4(sht.rgb,1.); return; } float pd=dis(w), pq=0.; vec3 cl=paper;
 // kil maket: tas gelmeden once bina duz gri modeldir; ona da filmlerin isigi ve gogun golgesi duser
 if(pd>-1.6*rag&&clay.a>0.&&mt<.5){ vec3 Nc=normalize(n), a3=texture(AO,vec2(u.x,1.-u.y)).rgb, Lc=outer>.5?a3.g*a3.g*sky+a3.b*a3.b*bnc:texture(LM,u).rgb; float ao=outer>.5?a3.g*a3.g:a3.r*a3.r, fz=exp(-length(w-eye)*.028); cl=paper+(Lc*1.15+clay.rgb*ao*(.62+.38*Nc.z+.16*Nc.x)*fz)*clay.a*.52; float mn=max(dot(Nc,sunD),0.); if(outer>.5&&sunC.r>0.&&mn>0.) cl+=sunC*vec3(.82,.70,.62)*mn*sunk(Nc)*clay.a*.40; }
 if(pd>1.9*rag){ o=vec4(mix(cl,sht.rgb,sht.a),1.); return; }
 if(mt>.5){ pq=smoothstep(-1.2*rag,1.2*rag,pd+(texture(NZ,w.xy*.05).r-.5)*3.*rag); // yakin zemin ve agaclar
  vec3 N=normalize(n); float g1=texture(NZ,w.xy*.043).r, g2=texture(NZ,w.xy*.31).r, g3=texture(NZ,w.xy*.0077).r; bool tr=mt>1.5; vec3 lq=texture(LM,vec2(u.x,1.-u.y)).rgb, L=tr?sky*(.45+.35*N.z):lq.g*lq.g*sky+lq.b*lq.b*bnc;
  if(tr) N=normalize(N+.7*(vec3(texture(NZ,w.xz*.21).r,texture(NZ,w.yz*.23).r,g2)-.5)); vec3 al=tr?vec3(.050,.054,.040)*(.55+.9*u.x)*(.5+g2):mix(vec3(.150,.135,.108),vec3(.205,.180,.140),g1)*(.62+.55*g2);
  float nl=max(dot(N,sunD),0.); if(sunC.r>0.&&nl>0.) L+=sunC*nl*sunk(N); float far=1.-exp(-length(w-eye)*.010), m=exp(-max(w.z,0.)/2.6)*smoothstep(.36,.62,g3+.22*g1)*far;
  o=vec4(mix(mix(fog(L*al,m*.62),paper,pq),sht.rgb,sht.a),1.); return; }
 vec3 N=normalize(n), a=abs(N); vec2 q;
 if(a.z>.75) q=(N.z<0.&&fwidth(w.x)<fwidth(w.y))?w.yx:w.xy; else { vec2 t=normalize(vec2(-N.y,N.x)); q=vec2(dot(w.xy,t),w.z); }
 vec3 L; if(outer>.5){ vec3 q3=texture(LM,vec2(u.x,1.-u.y)).rgb; L=q3.g*q3.g*sky+q3.b*q3.b*bnc; } else L=texture(LM,u).rgb;
 float nl=0., sh=0.; vec3 Ns=N; if(sunC.r>0.){ nl=dot(N,sunD); if(nl>0.) sh=sunk(N); if(gobK>0.&&N.y<-.9&&w.y<.2&&outer>.5){ vec2 g=vec2((w.x-gob.x)/gob.z,1.-(w.z-gob.y)/gob.w); sh*=mix(1.,texture(GB,g).a*step(0.,g.y)*step(g.y,1.),gobK); } }
 float aw=max(length(dFdx(q)),length(dFdy(q)));
 // kesme tas: duzensiz sira, yuvarlanmis kenar, tas tas egim; kabartma o an yanan filmlerin yonune gore
 float ch=a.z>.75?.60:.42; vec2 q0=q; float row, fy;
 if(a.z>.75){ row=floor(q.y/ch); fy=fract(q.y/ch)*ch; } else { float b4=floor(q.y/1.72), y=q.y-b4*1.72; row=b4*4.; fy=y; ch=.36; if(y>1.24){ row+=3.; fy=y-1.24; ch=.48; } else if(y>.86){ row+=2.; fy=y-.86; ch=.38; } else if(y>.36){ row+=1.; fy=y-.36; ch=.50; } }
 float b2=1.15+.75*h1(row+3.), sf=h1(row)*3., pr=floor((q.x+sf)/b2), fx=fract((q.x+sf)/b2)*b2, cut=b2*(.34+.32*h2(vec2(pr,row)+1.9)), cell=pr*2., bl=cut; if(fx>cut){ fx-=cut; cell+=1.; bl=b2-cut; }
 float id=h2(vec2(row,cell)+.5), id2=h2(vec2(cell,row)+7.7);
 vec2 no=vec2(id*7.3,id*3.1);
 // tas tas orulur: once derzin cizgisi, sonra tasin kendisi
 if(pd>-1.5*rag){ bool fl=a.z>.75, xy=q0.x==w.x; vec3 T0=fl?(xy?vec3(1.,0.,0.):vec3(0.,1.,0.)):normalize(vec3(-N.y,N.x,0.)), B0=fl?(xy?vec3(0.,1.,0.):vec3(1.,0.,0.)):vec3(0.,0.,1.); float bd=dis(w+T0*(bl*.5-fx)+B0*(ch*.5-fy))+(id2-.35)*rag; pq=smoothstep(-.04*rag,.16*rag,bd);
  if(pq>=1.){ vec2 jf=vec2(fx,fy), jg=vec2(bl,ch)-jf; o=vec4(cl+ink*(1.-smoothstep(aw*.45,aw*1.35,min(min(jf.x,jg.x),min(jf.y,jg.y))))*smoothstep(rag,.2*rag,bd)*min(1.,.05/aw)*.22,1.); o.rgb=mix(o.rgb,sht.rgb,sht.a); return; } }
 float n1=texture(NZ,q0*.31+no).r, n4=texture(NZ,q0*.085).r, tv=(a.z>.75?.13:.40)*mix(1.,.55,smoothstep(.02,.10,aw)), s=(1.+(id-.5)*tv)*(.76+.48*n1)*(.80+.40*n4);
 if(low<.5){ float jn0=1.;
  vec3 T=a.z>.75?vec3(1.,0.,0.):normalize(vec3(-N.y,N.x,0.)), Bt=a.z>.75?vec3(0.,1.,0.):vec3(0.,0.,1.);
  vec4 A=texture(NZ,q0*1.55+no), C=texture(NZ,q0*5.1+no.yx); float n3=texture(NZ,q0*vec2(.33,.045)).r, fine=smoothstep(.05,.006,aw);
  vec2 f=vec2(fx,fy), g=vec2(bl,ch)-f; float ex=min(f.x,g.x), ey=min(f.y,g.y), e=min(ex,ey)+(A.r-.5)*.018;
  vec2 dir=ex<ey?vec2(f.x<g.x?1.:-1.,0.):vec2(0.,f.y<g.y?1.:-1.); float k=clamp((e+.004)/(.038+aw),0.,1.);
  vec2 gr=(dir*6.*k*(1.-k)/(.038+aw)*.0085+((A.ba-.5)*.545+(C.ba-.5)*.571))*fine+(vec2(id,id2)-.5)*.13;
  if(outer<.5&&N.y<-.9&&abs(w.y-23.6)<.07){ float h0=braid(q0); if(h0>=0.){ vec2 px=vec2(max(aw,.006),0.); gr=gr*.35+vec2(h0-max(braid(q0+px),0.),h0-max(braid(q0+px.yx),0.))/px.x*-.030; s=(.72+.42*h0)*(.80+.32*n4)*(.86+.28*n1); jn0=.25; } }
  vec3 Nm=normalize(N-(T*gr.x+Bt*gr.y)), Ld=N*.0006; Ns=Nm;
  for(int i=0;i<6;i++){ if(fp[i].w<.002) continue; vec3 v=fp[i].xyz-w; float d2=dot(v,v); v*=inversesqrt(d2); Ld+=v*(fp[i].w*max(dot(N,v),0.)*max(-dot(fn[i],v),0.)/d2); }
  float rel=clamp(dot(Nm,Ld)/max(dot(N,Ld),1e-5),.25,1.9);
  float jn=jn0*(1.-smoothstep(.0,.012+aw,e))*min(1.,.016/(.006+aw))*smoothstep(.22,.62,A.r*.6+n1*.4), pit=smoothstep(.66,.82,texture(NZ,q0*1.13+no.yx*1.7).r*.62+C.r*.38)*fine;
  s*=(1.-(a.z>.75?.26:.55)*jn)*(1.-.34*pit)*(.88+.24*n3)*mix(1.,rel,.9);
 }
 if(a.z<=.75){ float dmp=smoothstep(1.05,.05,w.z+(n4-.5)*1.3+(n1-.5)*.35); s*=mix(1.,.46,dmp*step(-.02,w.z)); }
 s=mix(1.,s,tex);
 vec3 alb=mix(mix(vec3(.46,.45,.435),vec3(.51,.465,.405),id2),vec3(.43,.415,.40),smoothstep(.45,.75,n4)*.7)*s;
 vec3 c=L*alb; if(sh>0.) c+=sunC*alb*sh*max(mix(nl,dot(Ns,sunD),.85),0.);
 // islak tas zemin: ayna goruntusunun bulanik hali
 if(N.z>.9&&w.z<.06&&w.z>-.06&&wet>0.){ vec3 e2=normalize(eye-w); float fr=.05+.55*pow(1.-max(e2.z,0.),4.); vec2 su=gl_FragCoord.xy/res; float rg=2.2+1.6*n1; c+=textureLod(RF,su+vec2(n1-.5,id-.5)*.008,rg).rgb*fr*(.45+.6*n1)*wet; }
 if(outer>.5||fogK>0.) c=fog(c,outer>.5?exp(-max(w.z,0.)/1.6)*.22*(1.-exp(-length(w-eye)*.012)):0.);
 o=vec4(mix(mix(c,cl,pq),sht.rgb,sht.a),1.); }`],
  film: [`${V}
uniform mat4 M; uniform vec3 O,U; uniform vec2 wh; uniform vec4 crop,crop2; out vec2 t,t2; out float z; out vec2 k;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vec3 p=O+U*(q.x-.5)*wh.x+vec3(0.,0.,q.y*wh.y); z=p.z; k=q; t=crop.xy+vec2(q.x,1.-q.y)*crop.zw; t2=crop2.xy+vec2(q.x,1.-q.y)*crop2.zw; gl_Position=M*vec4(p,1.); }`, `${V}
in vec2 t,t2; in float z; in vec2 k; out vec4 o; uniform sampler2D F,F2; uniform float clip, gain, mx, rev; uniform vec4 man, manc;
vec3 lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045,c)); }
void main(){ if(z<clip) discard; vec3 c=lin(texture(F,t).rgb); if(man.z>0.){ vec2 u=(t-man.xy)/man.zw; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) c=mix(c,lin(texture(F,manc.xy+u*manc.zw).rgb),texture(F,manc.xy+(u+vec2(1.,0.))*manc.zw).r); } if(mx>0.){ float e=rev>.5?k.y-(1.-mx)*1.18+.18:mx*1.18-k.y, q=e-.09, m=smoothstep(-.004,.004,q); c=mix(c,lin(texture(F2,t2).rgb),m); c+=vec3(1.,.70,.34)*(exp(-pow(q*210.,2.))*1.05+exp(-abs(q)*30.)*.09)*step(.001,1.-mx); } o=vec4(c*gain,1.); }`],
  sky: [`${V}
uniform mat4 IV; out vec3 d; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; vec4 a=IV*vec4(p,1.,1.); d=a.xyz/a.w; gl_Position=vec4(p,.99999,1.); }`, `${V}
in vec3 d; out vec4 o; uniform vec3 eye, sky, sunC, PE; uniform float flip, time, stars, fogK; uniform sampler2D NZ; uniform vec3 paper;
${AIR}${PLAN}precision highp sampler2DShadow; uniform sampler2DShadow PD; uniform sampler2D PJ; uniform mat4 PM; uniform vec4 pj; vec3 pl(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec4 shot(vec4 q){ vec4 c=PM*q; if(c.w<=0.||pj.x<=0.) return vec4(0.); vec2 u=c.xy/c.w*.5+.5, e=min(u,1.-u); float d=length((u-.5)*vec2(1.7,1.)); if(q.w==0.){ u=clamp(u,.004,.996); e=vec2(1.); } float g=pj.x>=1.?1.:smoothstep(0.,.35,pj.x*1.55-d); float v=1.; if(pj.x<1.){ float z=q.w>0.?c.z/c.w*.5+.5-1e-6:.99995; v=0.; for(int i=0;i<4;i++) v+=.25*texture(PD,vec3(u+(vec2(i&1,i>>1)-.5)*vec2(.0014,.0024),z)); if(q.w>0.) g*=mix(v,1.,smoothstep(.12,.60,pj.x)); if(v<.5) for(int i=0;i<12;i++){ vec2 a=vec2((i&1)==0?-1.:1.,0.)*.03*float(1+i/2)+u; if(a.x>.01&&a.x<.99&&texture(PD,vec3(a,.99995))>.99){ u=a; v=1.; break; } } } vec2 k=vec2(u.x,1.-u.y); vec3 f=textureLod(PJ,k,0.).rgb; if(v<.99) f=mix(textureLod(PJ,k,5.5).rgb,f,v); return vec4(pl(f),smoothstep(0.,pj.y,min(e.x,e.y))*g); }

float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec3 r=normalize(d-eye); r.z*=flip; vec4 sht=shot(vec4(r,0.)); if(r.z<-.0005&&fogK>0.&&pj.x>0.){ float dg=(eye.z+.4)/-r.z; vec3 gp=eye+r*dg; vec4 gs=shot(vec4(gp,1.)); float df=distance(gp,PE); gs.a*=smoothstep(2.7,1.35,-r.z*df*df/((PE.z+.4)*dg)); sht=mix(gs,sht,smoothstep(90.,300.,dg)); } if(sht.a>.999){ o=vec4(sht.rgb,1.); return; } float z=max(r.z,0.); vec3 c=air(r);
 if(r.z<0.&&fogK>0.){ float D=(eye.z+.4)/-r.z; vec2 p=eye.xy+r.xy*D; float pq=smoothstep(-1.2*rag,1.2*rag,dis(vec3(p,-.4))+(texture(NZ,p*.05).r-.5)*3.*rag); float g1=texture(NZ,p*.043).r, g2=texture(NZ,p*.31).r, g3=texture(NZ,p*.0077).r; vec3 al=mix(vec3(.150,.135,.108),vec3(.205,.180,.140),g1)*(.62+.55*mix(g2,.5,smoothstep(60.,200.,D))); vec3 h=air(vec3(normalize(r.xy),0.));
  float f=1.-exp(-pow(D*fogK,1.6)), m=smoothstep(.36,.62,g3+.22*g1)*(1.-exp(-D*.010))*.62; o=vec4(mix(mix(mix(al*(sky+sunC*max(sunD.z,0.)),h,clamp(f+m*(1.-f),0.,1.)),paper,pq),sht.rgb,sht.a),1.); return; }
 vec2 g=r.xy/(r.z+1.2)*95.; vec2 id=floor(g), f=fract(g)-.5; float k=h(id); vec2 of=(vec2(h(id+7.),h(id+13.))-.5)*.6; float s=smoothstep(.09,.0,length(f-of))*step(.955,k)*(.35+.65*h(id+3.));
 s*=.75+.25*sin(time*(1.+2.*h(id+5.))+k*40.); c+=vec3(.75,.88,1.)*s*stars*smoothstep(.12,.5,z); o=vec4(mix(c,sht.rgb,sht.a),1.); }`],
  water: [`${V}
uniform mat4 M; uniform vec4 R; uniform float zw; out vec3 w; out vec2 k;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); k=q; w=vec3(mix(R.xy,R.zw,q),zw); gl_Position=M*vec4(w,1.); }`, `${V}
in vec3 w; in vec2 k; out vec4 o; uniform sampler2D RF,RP,NZ; uniform vec3 eye,rt,fw; uniform vec2 res; uniform float time, amp;
precision highp sampler2DShadow; uniform sampler2DShadow PD; uniform sampler2D PJ; uniform mat4 PM; uniform vec4 pj; vec3 pl(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec4 shot(vec4 q){ vec4 c=PM*q; if(c.w<=0.||pj.x<=0.) return vec4(0.); vec2 u=c.xy/c.w*.5+.5, e=min(u,1.-u); float d=length((u-.5)*vec2(1.7,1.)); if(q.w==0.){ u=clamp(u,.004,.996); e=vec2(1.); } float g=pj.x>=1.?1.:smoothstep(0.,.35,pj.x*1.55-d); float v=1.; if(pj.x<1.){ float z=q.w>0.?c.z/c.w*.5+.5-1e-6:.99995; v=0.; for(int i=0;i<4;i++) v+=.25*texture(PD,vec3(u+(vec2(i&1,i>>1)-.5)*vec2(.0014,.0024),z)); if(q.w>0.) g*=mix(v,1.,smoothstep(.86,.97,pj.x)); } vec2 k=vec2(u.x,1.-u.y); vec3 f=textureLod(PJ,k,0.).rgb; if(v<.99) f=mix(textureLod(PJ,k,5.5).rgb,f,v); return vec4(pl(f),smoothstep(0.,pj.y,min(e.x,e.y))*g); }

void main(){ vec2 e=1./vec2(textureSize(RP,0)); float a=texture(RP,k-vec2(e.x,0.)).r-texture(RP,k+vec2(e.x,0.)).r, b=texture(RP,k-vec2(0.,e.y)).r-texture(RP,k+vec2(0.,e.y)).r;
 vec2 q=w.xy; float t=time; vec2 n=vec2(a,b)*1.25;
 vec2 m=vec2(texture(NZ,q*.055+vec2(t*.004,t*.003)).g,texture(NZ,q*.061+vec2(-t*.0035,t*.0045)+.4).g)-.5;
 vec2 m2=vec2(texture(NZ,q*.19+vec2(t*.011,-t*.008)).g,texture(NZ,q*.21+vec2(-t*.009,t*.012)+.7).g)-.5;
 n+=(m*.030+m2*.012)*amp;
 vec3 v=eye-w; float D=length(v); v/=D; float c=clamp(dot(v,normalize(vec3(n,1.))),0.,1.);
 vec2 su=gl_FragCoord.xy/res; vec2 off=vec2(dot(n,rt.xy),dot(n,fw.xy)*1.7)*vec2(res.y/res.x,1.)*1.15;
 float lod=clamp(D*.05+length(n)*9.,0.,3.); vec3 r=textureLod(RF,su+off,lod*.55).rgb;
 float f=mix(.20,.96,pow(1.-c,3.2)); vec3 deep=vec3(.0012,.0028,.0040);
 vec4 sht=shot(vec4(w,1.)); o=vec4(mix(mix(deep,r,f),sht.rgb,sht.a),1.); }`],
  mist: [`${V}
uniform sampler2D P; uniform mat4 IV; out vec3 d; flat out vec3 fc[5]; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; vec4 a=IV*vec4(p,1.,1.); d=a.xyz/a.w; for(int i=0;i<5;i++){ int a0=i==0?0:4+i*2, m=i==0?6:2; vec3 s=vec3(0.); for(int j=0;j<m;j++) s+=texelFetch(P,ivec2(a0+j,0),0).rgb; fc[i]=s/float(m); } gl_Position=vec4(p,0.,1.); }`, `${V}
in vec3 d; flat in vec3 fc[5]; out vec4 o; uniform vec3 eye; uniform vec4 fp[6]; uniform vec3 fn[6]; uniform float k; void main(){ vec3 r=normalize(d-eye), c=vec3(0.); for(int i=0;i<5;i++){ if(fp[i].w<.002) continue; vec3 a=vec3(fp[i].xy+fn[i].xy*(i==0?3.2:2.2),i==0?4.2:3.), v=a-eye; float s=dot(v,r), h=sqrt(max(dot(v,v)-s*s,0.)+(i==0?9.:5.)); c+=fc[i]*fp[i].z*(atan(s/h)+atan(6./h))/h; } o=vec4(c*k,0.); }`],
  haze: [`${V}
uniform sampler2D P; uniform mat4 IV; out vec3 d; flat out vec3 c; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; vec4 a=IV*vec4(p,1.,1.); d=a.xyz/a.w; c=(texelFetch(P,ivec2(3,0),0).rgb+texelFetch(P,ivec2(4,0),0).rgb*2.+texelFetch(P,ivec2(5,0),0).rgb)*.25; gl_Position=vec4(p,0.,1.); }`, `${V}
in vec3 d; flat in vec3 c; out vec4 o; uniform vec3 eye, at; uniform float k; void main(){ vec3 r=normalize(d-eye), v=at-eye; float s=dot(v,r), h=sqrt(max(dot(v,v)-s*s,0.)+3.2); o=vec4(c*k*(atan(s/h)+atan(2.5/h))/h,0.); }`],
  tree: [`${V}
layout(location=0) in vec4 T; layout(location=1) in float S; uniform mat4 M; uniform vec3 eye; out vec2 k; out vec3 w; flat out float sd; flat out vec2 hr; flat out vec2 sd2;
void main(){ int i=gl_VertexID; vec2 q=vec2(i==1||i==2||i==4?1.:-1., i==2||i==4||i==5?1.:0.); vec2 v=normalize(eye.xy-T.xy); sd2=vec2(-v.y,v.x); k=q; sd=S; hr=T.zw; w=vec3(T.xy+sd2*q.x*T.w*1.25,-.4+q.y*T.z*1.04); gl_Position=M*vec4(w,1.); }`, `${V}
in vec2 k; in vec3 w; flat in float sd; flat in vec2 hr; flat in vec2 sd2; out vec4 o; uniform vec3 eye, sky, sunC; uniform float fogK, dep; uniform sampler2D NZ; ${AIR}${PLAN}
void main(){ float z=k.y*1.04, x=k.x*1.25; vec2 q=vec2(x*hr.y,z*hr.x); float a=texture(NZ,q*vec2(.17,.050)+sd*7.1).r, b=texture(NZ,q*vec2(.55,.24)+sd*3.3).r, c=texture(NZ,q*vec2(1.7,.80)+sd*5.7).r, st=texture(NZ,q*vec2(1.05,.085)+sd*2.7).r;
 bool pop=hr.x>8.; float pf=pop?2.15*pow(max(z-.04,0.),.46)*pow(max(1.-z,0.),.66):sqrt(max(1.-pow(abs(z*2.-1.02),2.),0.));
 float d0=1.-abs(x+(a-.5)*.5*z)/max(pf,1e-3), al=smoothstep(.04,.66,d0+(st-.5)*.85+(b-.5)*.75+(c-.5)*.75)*step(z,1.); if(z<.14&&abs(x)<.05/max(hr.y,.4)) al=1.; if(dep>.5){ if(al<.45) discard; o=vec4(0.); return; }
 if(al<.02) discard; vec3 N=normalize(vec3(sd2*clamp(x/max(pf,.25),-1.,1.)*1.2+normalize(eye.xy-w.xy)*.45,.25)+(vec3(b,c,st)-.5)*1.3); vec3 L=sky*(.40+.6*z)+sunC*max(dot(N,sunD),0.)*(.35+.9*b); vec3 col=mix(vec3(.040,.043,.031),vec3(.098,.082,.050),b)*(.40+1.1*c)*L; al*=.94;
 vec3 v=w-eye; float D=length(v), f=1.-exp(-pow(D*fogK,1.6)), m=exp(-max(w.z,0.)/3.4)*.72*(1.-exp(-D*.012)); f=clamp(f+m*(1.-f),0.,1.); o=vec4(mix(col,air(vec3(normalize(v.xy),0.)),f),al*smoothstep(1.6*rag,-.6*rag,dis(w)+(sd-.5)*2.*rag)); }`],
  ripple: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec4 hit; uniform vec2 asp;
void main(){ vec2 e=1./vec2(textureSize(T,0)); vec4 c=texture(T,uv); float s=(texture(T,uv+vec2(e.x,0.)).r+texture(T,uv-vec2(e.x,0.)).r+texture(T,uv+vec2(0.,e.y)).r+texture(T,uv-vec2(0.,e.y)).r)*.5-c.g; s*=.986;
 float d=length((uv-hit.xy)*asp); s+=hit.z*exp(-d*d/(hit.w*hit.w)); vec2 b=min(uv,1.-uv); s*=smoothstep(0.,.012,min(b.x,b.y)); o=vec4(s,c.r,0.,1.); }`],
  down: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D T; uniform float first; void main(){ vec2 e=1./vec2(textureSize(T,0)); vec3 c=texture(T,uv).rgb*4.; for(int i=0;i<4;i++){ vec2 s=vec2((i&1)*2-1,(i>>1)*2-1); c+=texture(T,uv+s*e).rgb; } c/=8.; if(first>.5){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(.12,.95,m); c=min(c,vec3(6.)); } o=vec4(c,1.); }`],
  up: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D T; uniform float k; void main(){ vec2 e=1./vec2(textureSize(T,0)); vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 s=vec2((i&1)*2-1,(i>>1)*2-1); c+=texture(T,uv+s*e*.5).rgb*2.; } c+=texture(T,uv+vec2(e.x,0.)).rgb+texture(T,uv-vec2(e.x,0.)).rgb+texture(T,uv+vec2(0.,e.y)).rgb+texture(T,uv-vec2(0.,e.y)).rgb; o=vec4(c/12.*k,1.); }`],
  post: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D T,B; uniform float bloom,time,expo,grain,vig,white,toe; uniform vec2 res;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 srgb(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){ vec3 c=texture(T,uv).rgb, b=texture(B,uv).rgb; c+=b*bloom*vec3(1.,.93,.86); c*=expo; vec2 q=(uv-.5)*vec2(min(1.25,res.x/res.y),1.); c*=1.-vig*smoothstep(.25,1.05,length(q)*1.35);
 float lu=dot(c,vec3(.25,.65,.10)); c*=(lu+.0004)/(lu+toe); vec3 s=c; c=mix(s,.72+.28*(1.-exp(-(s-.72)/.28)),step(.72,s));
 c=srgb(c); float l=dot(c,vec3(.3,.59,.11)); float g=(h(gl_FragCoord.xy+fract(time)*vec2(917.,431.))-.5)*grain; c+=g*(.35+.65*smoothstep(.0,.35,l))*(1.-.5*l); c=mix(c,vec3(.957,.937,.902),white); o=vec4(c,1.); }`]
};

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const persp = (fy, asp, n, f) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function look(e, t, roll = 0) { const f = nrm(sub(t, e)); let r = nrm(crs(f, [0, 0, 1])), u = crs(r, f); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r2 = r.map((v, i) => v * c + u[i] * s); u = u.map((v, i) => v * c - r[i] * s); r = r2; } return { m: new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dt3(r, e), -dt3(u, e), dt3(f, e), 1]), r, u, f }; }
function inv(m) { const a = m, o = new Float32Array(16), b = []; b[0] = a[0] * a[5] - a[1] * a[4]; b[1] = a[0] * a[6] - a[2] * a[4]; b[2] = a[0] * a[7] - a[3] * a[4]; b[3] = a[1] * a[6] - a[2] * a[5]; b[4] = a[1] * a[7] - a[3] * a[5]; b[5] = a[2] * a[7] - a[3] * a[6]; b[6] = a[8] * a[13] - a[9] * a[12]; b[7] = a[8] * a[14] - a[10] * a[12]; b[8] = a[8] * a[15] - a[11] * a[12]; b[9] = a[9] * a[14] - a[10] * a[13]; b[10] = a[9] * a[15] - a[11] * a[13]; b[11] = a[10] * a[15] - a[11] * a[14]; const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
  o[0] = (a[5] * b[11] - a[6] * b[10] + a[7] * b[9]) * d; o[1] = (a[2] * b[10] - a[1] * b[11] - a[3] * b[9]) * d; o[2] = (a[13] * b[5] - a[14] * b[4] + a[15] * b[3]) * d; o[3] = (a[10] * b[4] - a[9] * b[5] - a[11] * b[3]) * d; o[4] = (a[6] * b[8] - a[4] * b[11] - a[7] * b[7]) * d; o[5] = (a[0] * b[11] - a[2] * b[8] + a[3] * b[7]) * d; o[6] = (a[14] * b[2] - a[12] * b[5] - a[15] * b[1]) * d; o[7] = (a[8] * b[5] - a[10] * b[2] + a[11] * b[1]) * d; o[8] = (a[4] * b[10] - a[5] * b[8] + a[7] * b[6]) * d; o[9] = (a[1] * b[8] - a[0] * b[10] - a[3] * b[6]) * d; o[10] = (a[12] * b[4] - a[13] * b[2] + a[15] * b[0]) * d; o[11] = (a[9] * b[2] - a[8] * b[4] - a[11] * b[0]) * d; o[12] = (a[5] * b[7] - a[4] * b[9] - a[6] * b[6]) * d; o[13] = (a[0] * b[9] - a[1] * b[7] + a[2] * b[6]) * d; o[14] = (a[13] * b[1] - a[12] * b[3] - a[14] * b[0]) * d; o[15] = (a[8] * b[3] - a[9] * b[1] + a[10] * b[0]) * d; return o; }

export async function court(canvas, opt) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !opt.capture, preserveDrawingBuffer: !!opt.capture }); // ekran karti yoksa (yazilimla cizim) hazir kareler gosterilir
  if (!gl) throw new Error('webgl2');
  { const x = gl.getExtension('WEBGL_debug_renderer_info'); if (!opt.capture && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) throw new Error('software rendering'); }
  const hf = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const full = !!gl.getExtension('EXT_color_buffer_float'), IF = full ? gl.R11F_G11F_B10F : hf ? gl.RGBA16F : gl.RGBA8, FM = full ? gl.RGB : gl.RGBA, TY = hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const prog = {};
  const compile = async S => { const mine = {};
    for (const k in S) { const p = gl.createProgram(); S[k].forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p['s' + i] = s; }); gl.linkProgram(p); mine[k] = p; }
    const par = gl.getExtension('KHR_parallel_shader_compile'); if (par) for (let i = 0; i < 1500 && Object.values(mine).some(p => !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)); i++) await new Promise(r => setTimeout(r, 8)); // derleme arka planda biter, sayfa takilmaz (ozellikle Windows)
    for (const k in mine) { const p = mine[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ' ' + gl.getProgramInfoLog(p) + gl.getShaderInfoLog(p.s0) + gl.getShaderInfoLog(p.s1)); p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i); p.u[q.name.replace('[0]', '')] = [gl.getUniformLocation(p, q.name), q.type]; } prog[k] = p; } };
  await compile(opt.room ? Object.fromEntries(['ripple', 'water', 'down', 'up', 'post'].map(k => [k, S[k]])) : S); // room: yalniz salon cizilir, avlu hic inmez
  let cur; const use = (k, u = {}) => { cur = prog[k]; gl.useProgram(cur); set(u); };
  const set = u => { let t = 0; for (const n in u) { const q = cur.u[n]; if (!q) continue; const [l, ty] = q, v = u[n]; if (ty === gl.SAMPLER_2D || ty === gl.SAMPLER_2D_SHADOW) { gl.activeTexture(gl.TEXTURE0 + (v.unit ?? t)); gl.bindTexture(gl.TEXTURE_2D, v.t || v); gl.uniform1i(l, v.unit ?? t); t++; } else if (ty === gl.FLOAT) gl.uniform1f(l, v); else if (ty === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (ty === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (ty === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (ty === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); } };
  const tex = (w, h, i, f, t, min = gl.LINEAR, data = null, wrap = gl.CLAMP_TO_EDGE) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return x; };
  const target = (w, h, o = {}) => { const t = tex(w, h, o.if || IF, o.f || (o.if ? gl.RGBA : FM), o.ty || TY, o.min || gl.LINEAR); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d; if (o.depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, d); } return { t, fb, w, h, d }; };
  const kill = t => { if (!t) return; gl.deleteFramebuffer(t.fb); t.t && gl.deleteTexture(t.t); t.d && gl.deleteRenderbuffer(t.d); t.c && gl.deleteRenderbuffer(t.c); };
  const to = (t, clear) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); if (clear) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const empty = gl.createVertexArray();

  // --- veri
  const B = opt.base || './', G = await (await fetch(B + 'geo.json')).json();
  const [bin, lin, ...lms] = opt.room ? [] : await Promise.all([buf(B + 'court.bin.gz'), buf(B + 'lines.bin.gz'), ...[0, 1, 2, 3, 4, 5].map(i => bitmap(B + 'lm' + i + '.webp'))]);
  async function buf(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const a = await r.arrayBuffer(), h = new Uint8Array(a, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : a; }
  async function bitmap(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const b = await r.blob(); try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { const i = new Image; i.src = u; await i.decode(); return i; } }
  const mesh = (bin, g) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 0, g.v * 16), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, true, 16, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, g.v * 16, g.i * 2), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: g.i, lo: g.lo, ex: sub(g.hi, g.lo) }; };
  const draw = m => { gl.bindVertexArray(m.a); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
  // cizgiler: her biri 8 sayi = a, b uclari, agirlik, bayrak (1/2 kose, 4 disarisi, 8 kilavuz, 16 kamera yolu)
  const strokes = f => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, c, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null); return { a, n: f.length / 8 }; };
  const LINE = opt.room ? null : (() => { const g = G.lines, u = new Uint16Array(lin), n = g.n, x = sub(g.hi, g.lo), f = new Float32Array(n * 8); for (let i = 0; i < n; i++) { for (let c = 0; c < 6; c++) f[i * 8 + c] = g.lo[c % 3] + u[c * n + i] / 65535 * x[c % 3]; f[i * 8 + 6] = u[6 * n + i] / 255; f[i * 8 + 7] = u[7 * n + i]; } return strokes(f); })();
  const GRID = (() => { const f = [], w = G.water, n = 10; for (let i = 0; i <= n; i++) { const x = w.x0 + (w.x1 - w.x0) * i / n, y = w.y0 + (w.y1 - w.y0) * i / n; f.push(x, w.y0, .004, x, w.y1, .004, 1, 8, w.x0, y, .004, w.x1, y, .004, 1, 8); } // suyun ustunde kacis noktasina giden izgara
    return strokes(f); })(); let PATH = null; const path = f => { PATH = strokes(f); };
  const BODY = opt.room ? null : mesh(bin, G.mesh); let OUT = null, GB = null, CAST = null, TREE = null, SH = null, SM = null, sk = '';
  // binanin disi sonradan gelir (ilk acilisi bekletmez): orgu, kemer isigi maskesi, golge haritasi
  async function outside() { if (OUT || !G.outer) return !!OUT; const [o, m] = await Promise.all([buf(B + 'outer.bin.gz'), bitmap(B + 'sun.webp')]); GB = tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m);
    // gorunmeyen dogu yuzleri orguden atildi; golge icin yerlerine duz kutular konur
    const q = []; for (const [x0, y0, z0, x1, y1, z1] of [[33, 10.3, 0, 41.9, 24.9, 7.4], [70.1, .7, 0, 70.4, 40.3, 7.5], [42, 34.6, 0, 70.4, 40.2, 7.4]]) { const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; for (const f of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) for (const i of [0, 1, 2, 0, 2, 3]) q.push(...c[f[i]]); }
    CAST = { a: gl.createVertexArray(), n: q.length / 3 }; gl.bindVertexArray(CAST.a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    { let sd = 1206; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, L = []; // kavak siralari (su arklari boyunca) ve bahceler; rolove kuzeyinde kent yok, bahce ve ova var
      const rowOf = (x0, y0, x1, y1, n) => { const f0 = rn() * 6; for (let i = 0; i < n; i++) { const u = (i + rn() * 1.6 - .3) / n, hh = 12.5 + 3 * Math.sin(i * .55 + f0) + (rn() - .5) * 3.4; if (rn() < .2) continue; L.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + (rn() - .5) * 3.4, hh, .105 * hh + rn() * .5]); } };
      rowOf(-34, 66, 40, 58, 15); rowOf(48, 57, 118, 66, 13); rowOf(-62, 104, 150, 118, 30); rowOf(94, 2, 104, 54, 9); rowOf(-30, 6, -24, 50, 7); rowOf(-90, 160, 190, 172, 34); for (let i = 0; i < 46; i++) L.push([-90 + rn() * 260, 62 + rn() * 130, 3.6 + rn() * 3.2, 2.2 + rn() * 1.9]);
      L.sort((a, b) => b[1] - a[1]); const f = new Float32Array(L.flatMap(t => [...t, rn()])); TREE = { a: gl.createVertexArray(), n: L.length }; gl.bindVertexArray(TREE.a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null); }
    const n = opt.small ? 1024 : 2048, t = tex(n, n, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); SH = { t, fb, w: n, h: n }; gl.bindFramebuffer(gl.FRAMEBUFFER, null); OUT = mesh(o, G.outer); return true; }
  // --- nesneler: mum (tornadan cikmis, akmis), iki ahsap kanat, bina maketi. Her kose 9 sayi: yer, normal, [ayrinti golgesi, tur, kimlik]
  const solid = (v, i) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (let q = 0; q < 3; q++) { gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 3, gl.FLOAT, false, 36, q * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); const big = v.length / 9 > 65535; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(i) : new Uint16Array(i), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: i.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; };
  const sheet = (nu, nv, f, kind, wrap) => { const P = [], v = [], ix = [], at = (i, j) => P[j * (nu + 1) + i]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(wrap && i === 0 ? nu - 1 : Math.max(0, i - 1), j), b = at(wrap && i === nu ? 1 : Math.min(nu, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nv, j + 1)); v.push(...at(i, j), ...nrm(crs(sub(b, a), sub(d, c))), 1, kind, 0); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); } return [v, ix]; };
  const join = (...L) => { const v = [], ix = []; for (const [a, b] of L) { const o = v.length / 9; for (const x of a) v.push(x); for (const x of b) ix.push(x + o); } return solid(v, ix); };
  const wax = (seed, h, rad) => { const rn = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(seed * 7919 + 13), D = Array.from({ length: 7 }, () => [rn() * 6.283, .05 + rn() * .10, .15 + rn() * .62, .010 + rn() * .016]), rim = t => .016 * Math.sin(t * 2 + seed) + .012 * Math.sin(t * 3.3 + seed * 2.1) - .018 * Math.max(0, Math.cos(t - D[0][0])) ** 6;
    return join(sheet(44, 26, (u, w) => { const t = u * 6.28318, z = -.1 + w * (h + .1 + rim(t)); let q = rad * (1 + .06 * (1 - w)) + .004 * Math.sin(t * 5 + seed + z * 6); for (const [a, wd, len, th] of D) { let d = Math.abs(((t - a + 9.42478) % 6.28318) - 3.14159); const top = h + rim(t), low = top - h * len, k = Math.max(0, 1 - (d / (wd + (z < low + .03 && z > low - .03 ? .05 : 0))) ** 2); if (z > low - .03) q += th * k * (z < low + .03 ? 1.5 : 1) * Math.min(1, (z - low + .03) / .02); } q -= .012 * Math.max(0, (w - .93) / .07) ** 2; return [Math.cos(t) * q, Math.sin(t) * q, z]; }, 9, true),
      sheet(44, 7, (u, w) => { const t = u * 6.28318, k = 1 - w; return [Math.cos(t) * (rad - .012) * k, Math.sin(t) * (rad - .012) * k, h + rim(t) * k - .030 * Math.sin(w * 1.5708)]; }, 9, true)); };
  const WAX = [1, 2, 3].map(i => [wax(i, [.52, .36, .24][i - 1], [.105, .088, .095][i - 1]), [.52, .36, .24][i - 1]]), WICK = join(sheet(6, 3, (u, w) => [Math.cos(u * 6.283) * .005 + w * w * .008, Math.sin(u * 6.283) * .005, w * .045], 1, true));
  const LEAF = (() => { const q = G.arch.W2, hw = q.w / 2, rr = q.rho * q.w, top = u => q.spring + Math.sqrt(Math.max(0, rr * rr - (u + rr - hw) ** 2)), f = x => (u, v) => { const y = .012 + u * (hw - .02); return [x, y, .02 + v * (top(hw - y) - .05)]; }; // yarim kemer: mentese y=0, serbest kenar (tepe) y=hw
    return join(sheet(18, 26, f(.055), 5), sheet(18, 26, f(-.055), 5), sheet(2, 26, (u, v) => [-.055 + .11 * u, hw - .008, .02 + v * (top(.008) - .05)], 5), sheet(2, 18, (u, v) => { const y = .012 + v * (hw - .02); return [-.055 + .11 * u, y, top(hw - y) - .03]; }, 5)); })();
  const SPRITE = { candles: [], doors: null, model: null }; let MODEL = null;
  const mat = (x, y, z, a = 0, k = 1, fl = 1) => { const c = Math.cos(a) * k, n = Math.sin(a) * k; return new Float32Array([c, n, 0, 0, -n * fl, c * fl, 0, 0, 0, 0, k, 0, x, y, z, 1]); };
  function things(M, eye, clip, t, refl) { // eye: aynada gercek gozun yansimasi
    const J = { M, P: PT, NZ, eye, sky: st.propSky, key: st.propKey, fp: FQ, fn: FN, clip, time: t, bed: ZW }, put = (m, X, own) => { set({ X, own }); gl.bindVertexArray(m.a); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); }; use('prop', J);
    for (const c of SPRITE.candles) if (c.up > .01) { const [m, h] = WAX[c.k]; put(m, mat(c.x, c.y, (c.up - 1) * (h + .16), c.a), [c.on, h, 0, 0]); }
    const d = SPRITE.doors; if (d) { put(LEAF, mat(d.x, d.y - d.hw, 0, d.open, 1, 1), [0, 0, 0, 0].fill(0)); put(LEAF, mat(d.x, d.y + d.hw, 0, -d.open, 1, -1), [0, 0, 0, 0]); }
    const b = SPRITE.model; if (b && MODEL && b.up > .002) { use('maquette', { ...J, key: st.modKey, X: mat(b.x, b.y, (b.up - 1) * (MODEL.h * b.k + .06) - .04, b.a, b.k), lo: MODEL.lo, ex: MODEL.ex, own: [b.lit, 0, b.line || 0, 0] }); gl.bindVertexArray(MODEL.a); gl.drawElements(gl.TRIANGLES, MODEL.n, gl.UNSIGNED_SHORT, 0); }
    gl.bindVertexArray(empty);
  }
  const UZ = [0, 0, 1]; function fires(M, clip, t, refl) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(empty); const r = st.cam.r; use('flame', { M, clip, time: t, NZ, rt: r });
    SPRITE.candles.forEach((c, i) => { if (c.up < .01 || c.on < .01) return; const h = WAX[c.k][1], s = .55 + .45 * Math.min(1, c.on), z = (c.up - 1) * (h + .16) + h - .006; set({ at: [c.x, c.y, z], sz: [.036 * s, .185 * s], ut: UZ, sd: i * .173 + .1, a: 5.4 * Math.min(1, c.on * 1.4) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.DEPTH_TEST); const u = refl ? UZ : st.cam.u, far = Math.max(1, Math.hypot(c.x - st.eye[0], c.y - st.eye[1], st.eye[2]) / 9), R = .46 * far; set({ at: [c.x - u[0] * R, c.y - u[1] * R, z + .09 - u[2] * R], ut: u, sz: [R, R * 2], a: -.17 * c.on }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); });
    if (!refl && st.dust > .001) { use('dust', { M, eye: st.eye, time: t, px: st.px, P: PT, fp: FQ, fn: FN, a: st.dust }); gl.drawArrays(gl.POINTS, 0, st.motes); }
    gl.disable(gl.BLEND); gl.depthMask(true); }
  const sunDir = () => { const a = st.sunAz * Math.PI / 180, e = st.sunEl * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)]; };
  function shadow() { const d = sunDir(), key = st.sunAz.toFixed(2) + '/' + st.sunEl.toFixed(2); if (key === sk) return; sk = key; const f = d.map(v => -v), r = nrm(crs(f, [0, 0, 1])), u = crs(r, f), C = [35, 19, 3], hw = 47, hv = 44 * Math.abs(d[2]) + 10, hd = 70; SM = new Float32Array([r[0] / hw, u[0] / hv, f[0] / hd, 0, r[1] / hw, u[1] / hv, f[1] / hd, 0, r[2] / hw, u[2] / hv, f[2] / hd, 0, -dt3(r, C) / hw, -dt3(u, C) / hv, -dt3(f, C) / hd, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, SH.fb); gl.viewport(0, 0, SH.w, SH.h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 4); for (const m of [BODY, OUT]) { use('zonly', { M: SM, lo: m.lo, ex: m.ex }); draw(m); } use('zonly', { M: SM, lo: [0, 0, 0], ex: [1, 1, 1] }); gl.bindVertexArray(CAST.a); gl.drawArrays(gl.TRIANGLES, 0, CAST.n); if (d[2] < .5) { use('tree', { M: SM, eye: [C[0] + d[0] * 400, C[1] + d[1] * 400, 0], dep: 1, NZ, sunD: d }); gl.bindVertexArray(TREE.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, TREE.n); } gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); }
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.disable(gl.DEPTH_TEST); const LM = lms.map(b => { const x = tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); const p = target(b.width, b.height / 3, { if: gl.RGBA8, f: gl.RGBA, ty: gl.UNSIGNED_BYTE }); gl.bindVertexArray(empty); to(p); use('pack', { T: x }); tri(); gl.deleteTexture(x); gl.deleteFramebuffer(p.fb); b.close && b.close(); return p.t; });
  const NZ = (() => { // dosenebilir gurultu: kirec tasi dokusu (r) ve su dalgasi (g)
    const n = 256, H = new Float32Array(n * n), a = new Uint8Array(n * n * 4), rnd = (() => { let s = 1206; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), lay = f => { const g = Float32Array.from({ length: f * f }, rnd); return (x, y) => { x = x / n * f; y = y / n * f; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[((b % f + f) % f) * f + (a % f + f) % f]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
    const R = [[8, .3], [16, .24], [32, .2], [64, .16], [128, .1]].map(([f, w]) => [lay(f), w]), W = [[4, .45], [8, .35], [16, .2]].map(([f, w]) => [lay(f), w]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let r = 0, g = 0; for (const [f, w] of R) r += f(x, y) * w; for (const [f, w] of W) g += f(x, y) * w; const k = (y * n + x) * 4; H[y * n + x] = Math.max(0, Math.min(1, (r - .5) * 1.7 + .5)); a[k] = H[y * n + x] * 255; a[k + 1] = g * 255; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4, h = (i, j) => H[((y + j + n) % n) * n + (x + i + n) % n], c = v => Math.max(0, Math.min(255, (v * 4 + .5) * 255)); a[k + 2] = c(h(1, 0) - h(-1, 0)); a[k + 3] = c(h(0, 1) - h(0, -1)); }
    const t = tex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, a, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); return t; })();

  // --- filmler
  const ORDER = [['N', 0, 3, 2], ['W3', 6, 1, 2], ['W2', 8, 1, 2], ['E3', 10, 1, 2], ['E2', 12, 1, 2]];
  const slot = () => ({ tex: tex(1, 1, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([0, 0, 0])), src: null, vw: 1, vh: 1, foc: [.5, .5], zoom: 1 });
  const SHOT = slot(); // drone cekimi: karesi kendi kamerasindan binaya yansir
  const films = {}; for (const [k, at, c, r] of ORDER) films[k] = { ...G.films[k], at, cols: c, rows: r, on: 0, gain: 1, light: 1, mix: 0, a: slot(), b: slot() };
  const NIL = [0, 0, 0, 0], cutAt = q => { const L = q.cuts, t = q.at ?? 0; let i = L.length - 1; while (i && t < L[i][0] - .004) i--; const [a, b, x, y, z, x2 = x, y2 = y, z2 = z] = L[i], u = Math.min(1, Math.max(0, (t - a) / (b - a))), e = u * u * (3 - 2 * u); return [x + (x2 - x) * e, y + (y2 - y) * e, z + (z2 - z) * e]; }; // cuts: [bas, son, odak x, y, yakinlik, sondaki x, y, yakinlik]
  const crop = (f, q) => { const pa = f.w / f.h, sx = q.part || 1, ia = q.vw * sx / q.vh; let w = 1, h = 1; if (ia > pa) w = pa / ia; else h = ia / pa; const c = q.cuts && cutAt(q), z = c ? c[2] : q.zoom; w /= z; h /= z; const x = c ? Math.min(1 - w, Math.max(0, c[0] - w / 2)) : (1 - w) * q.foc[0], y = c ? Math.min(1 - h, Math.max(0, c[1] - h / 2)) : (1 - h) * q.foc[1]; return [x * sx, y, w * sx, h]; };
  function up(q, src) { gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, src); }
  function feed(q, src, o = {}) { Object.assign(q, o); const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height; if (!w) return; q.vw = w; q.vh = h; up(q, src); q.ready = true; }
  const FN = new Float32Array(ORDER.flatMap(([k]) => films[k].n)), FP = new Float32Array(24), FQ = new Float32Array(24);
  const PT = target(18, 1, { if: hf ? gl.RGBA16F : gl.RGBA8, min: gl.NEAREST }); to(PT, true);
  const LT = target(opt.lmSize || 1024, opt.lmSize || 1024);
  let RP = [0, 1].map(() => target(256, 256, { if: hf ? gl.RGBA16F : gl.RGBA8 })); RP.forEach(t => { to(t); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); });
  const SAMP = Math.max(0, ...[...(gl.getInternalformatParameter(gl.RENDERBUFFER, IF, gl.SAMPLES) || [])].filter(n => n <= (opt.msaa ?? 4)));
  let W = 0, H = 0, MS, HD, RF, RF2, BL = [];
  function size(w, h) { if (w === W && h === H) return; W = w; H = h; canvas.width = w; canvas.height = h; [MS, HD, RF, RF2, ...BL].forEach(kill); BL = []; RF2 = null;
    HD = target(w, h); const n = SAMP; MS = { w, h, fb: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, MS.fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, MS.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, IF, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, MS.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, MS.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH24_STENCIL8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, MS.d);
    RF = target(Math.ceil(w / 2), Math.ceil(h / 2), { depth: true, min: gl.LINEAR_MIPMAP_LINEAR }); let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, Math.ceil(a / 2)); b = Math.max(2, Math.ceil(b / 2)); BL.push(target(a, b)); } }

  const ZW = G.water.z, wr = [G.water.x0, G.water.y0, G.water.x1, G.water.y1], hits = [];
  const st = { eye: [25.5, 11.8, 1.3], at: [25.5, 26, 3.1], fov: 54, roll: 0, sky: [.020, .058, .085], top: [.0016, .0065, .0135], hor: [.013, .040, .058], skyLight: [.017, .042, .060], bounce: [0, 0, 0], sunAz: 112, sunEl: 2, sunC: [0, 0, 0], glo: [0, 0, 0], fogK: 0, haze: 0, gob: [0, 0, 1, 1], gobK: 0, near: .05, far: 120, shift: [0, 0], out: false, dry: false, stars: 1, light: 3.9, film: 1.02, white: 0, toe: .014, bloom: .085, expo: 1, grain: .05, vig: .42, tex: 1, wet: 1, amp: 1, wave: [[25.5, 27.6, 3, 99], [25.5, 27.6, 3, 99]], rag: 2.6, born: 999, know: [0, 0], paper: [.0030, .0058, .0076], clay: [.075, .105, .120, 1], ink: [.30, .292, .268], ink2: [.05, .20, .22], ink3: [.62, .30, .075], lamp: 5, over: 9, px: 1, line: 1, propSky: [.045, .075, .092], propKey: [.030, .046, .056], modKey: [.20, .215, .235], dust: .5, motes: 420, mist: .012, pj: [0, .08, 0, 0], pjm: null, ...(opt.look || {}) };
  const mirror = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 2 * ZW, 1]);

  function scene(M, eye, clip, t, refl) {
    gl.depthFunc(gl.LEQUAL); const up = OUT && st.out && !refl, sD = sunDir(), sC = OUT ? st.sunC : [0, 0, 0], A = { top: st.top, hor: st.hor, glo: st.glo, sunD: sD, sunC: sC, sky: st.skyLight, bnc: st.bounce, fogK: refl ? 0 : st.fogK, wv: st.wave.flat(), rag: st.rag, paper: st.paper, ink: st.ink, PD: PD || NOSH, PJ: SHOT.tex, PM: st.pjm || mirror, PE: st.pje || [0, 0, 1], pj: refl || !st.pjm ? [0, .1, 0, 0] : st.pj };
    if (!refl) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 8); gl.colorMask(false, false, false, false); for (const m of up ? [BODY, OUT] : [BODY]) { use('zonly', { M, lo: m.lo, ex: m.ex }); draw(m); } gl.bindVertexArray(empty); if (!st.dry) water(M, t); gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.depthMask(false); gl.bindVertexArray(empty);
    use('sky', { ...A, NZ, IV: inv(M), eye: refl ? [eye[0], eye[1], 2 * ZW - eye[2]] : eye, flip: 1, time: t, stars: st.stars }); tri(); gl.depthMask(true);
    const J = { ...A, fp: FP, fn: FN, NZ, RF: refl ? NZ : RF, GB: GB || NZ, SH: SH || NOSH, SM: SM || mirror, M, clip, wet: refl ? 0 : st.wet, tex: st.tex, low: refl ? 1 : 0, eye, res: [W, H], gob: st.gob, gobK: st.gobK, AO: LM[5], clay: st.clay };
    use('mesh', { ...J, LM: LT, lo: BODY.lo, ex: BODY.ex, outer: 0 }); draw(BODY); if (up) { use('mesh', { ...J, LM: LM[5], lo: OUT.lo, ex: OUT.ex, outer: 1, wet: 0 }); draw(OUT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use('tree', { ...A, M, eye, dep: 0, NZ }); gl.bindVertexArray(TREE.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, TREE.n); gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.bindVertexArray(empty); for (const k in films) { const f = films[k]; if (f.hide) continue; use('film', { F: f.a.tex, F2: f.b.tex, mx: f.mix, M, O: f.o, U: f.u, wh: [f.w, f.h], crop: crop(f, f.a), crop2: crop(f, f.b), clip, gain: f.on * f.gain * st.film, rev: f.rev || 0, man: f.a.man || NIL, manc: f.a.manc || NIL }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.depthMask(true); if (st.props) { const e = refl ? [eye[0], eye[1], 2 * ZW - eye[2]] : eye; things(M, e, clip, t, refl); if (refl) fires(M, clip, t, refl); }
    if (draft()) stroke(LINE, M, refl ? [eye[0], eye[1], 2 * ZW - eye[2]] : eye, clip, refl);
  }
  const draft = () => Math.min(st.wave[0][3], st.wave[1][3]) < 90 && Math.max(st.wave[0][3], st.wave[1][3]) < 90 || st.wave[1][3] > 150;
  const stroke = (L, M, eye, clip, refl) => { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use('line', { M, eye, fwd: st.cam.f, res: refl ? [RF.w, RF.h] : [W, H], pxl: st.px * (refl ? .5 : 1), over: st.over, clip, ink: st.ink, ink2: st.ink2, ink3: st.ink3, know: st.know, lamp: st.lamp, born: st.born, la: st.line, wv: st.wave.flat(), rag: st.rag, fp: FQ, fn: FN, P: PT }); gl.bindVertexArray(L.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.n); gl.bindVertexArray(empty); gl.disable(gl.BLEND); gl.depthMask(true); };
  let RC = wr; const water = (M, t, rc = wr, rf = RF) => { const cam = st.cam; use('water', { PD: PD || NOSH, PJ: SHOT.tex, PM: st.pjm || mirror, pj: st.pjm ? st.pj : [0, .1, 0, 0], RF: rf, RP: RP[0], NZ, M, R: rc, zw: ZW, eye: st.eye, rt: cam.r, fw: nrm([cam.f[0], cam.f[1], 0]), res: [W, H], time: t, amp: st.amp }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  let PD = null; // filmin kamerasindan derinlik: hangi yuzeyi goruyor
  function sight() { if (!PD) { const n = opt.small ? 768 : 1280, h = Math.round(n * .5625), t = tex(n, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); PD = { t, fb, w: n, h }; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, PD.fb); gl.viewport(0, 0, PD.w, PD.h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 6); for (const m of [BODY, OUT]) { use('zonly', { M: st.pjm, lo: m.lo, ex: m.ex }); draw(m); } gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); }
  const NOSH = (() => { const t = tex(1, 1, gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); return t; })();
  const poke = (x, y, k = .06, r = .012) => { const u = (x - RC[0]) / (RC[2] - RC[0]), v = (y - RC[1]) / (RC[3] - RC[1]); u > 0 && v > 0 && u < 1 && v < 1 && hits.length < 24 && hits.push([u, v, k, r]); };
  let SAL = null, SQ = null, fno = 0; // kemerlerin arkasindaki salonlar ilk ekrandan sonra gelir
  const salons = ver => SQ ||= import(B + 'salon.js' + (ver || '')).then(m => m.salon({ gl, use, set, target, tex, solid, empty, NZ, films, st, base: B, small: !!opt.small, pack: opt.pack || 'salon', nrm, sub, mul, compile, buf, crop, to, water, poke, frameNo: () => fno, NIL })).then(x => SAL = x).catch(e => { SQ = null; throw e; });
  let first = true, ripT = 0, band = 0;
  function frame(t, dt) {
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 1);
    { const v = SHOT.video; if (v && st.pj[0] > 0 && v.readyState > 1 && !v.seeking && v.currentTime !== SHOT.last) { SHOT.last = v.currentTime; up(SHOT, v); SHOT.ready = true; } }
    for (const k in films) { const f = films[k]; if (f.on < .004) continue; for (const q of [f.a, f.b]) { const v = q.video; if (!v || q.hold || v.readyState < 2 || v.seeking || (q === f.b ? f.mix <= 0 : f.mix >= 1)) continue; const ct = v.currentTime; if (ct === q.last) continue; q.last = ct; q.at = v.mt ?? ct; q.vw = v.videoWidth; q.vh = v.videoHeight; up(q, v); q.ready = true; } }
    gl.bindVertexArray(empty); if (!opt.room) { to(PT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const al = first || !hf ? 1 : 1 - Math.exp(-dt * 9);
    for (const k in films) { const f = films[k]; gl.viewport(f.at, 0, f.cols * f.rows, 1); use('patch', { F: f.a.tex, F2: f.b.tex, mx: f.mix, crop: crop(f, f.a), crop2: crop(f, f.b), grid: [f.cols, f.rows, f.at], gain: f.on * f.light * st.light, a: al, rev: f.rev || 0 }); tri(); } gl.disable(gl.BLEND);
    ORDER.forEach(([k], i) => { const f = films[k]; FP.set([f.o[0], f.o[1], f.h * .42, f.on * f.light * f.w * f.h * (f.lum ?? .25)], i * 4); });
    ORDER.forEach(([k], i) => { const f = films[k]; FQ.set([f.o[0], f.o[1], f.w * f.h / 26, f.on * f.light], i * 4); }); // cizgilere dusen film isigi
    to(LT); if (!first) { const h = Math.ceil(LT.h / 3); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, band * h, LT.w, h); band = (band + 1) % 3; }
    use('light', { L0: LM[0], L1: LM[1], L2: LM[2], L3: LM[3], L4: LM[4], L5: LM[5], P: PT, sky: st.skyLight, bnc: st.bounce }); tri(); gl.disable(gl.SCISSOR_TEST); first = false; }
    if (!st.dry) ripT += dt; let n = 0; while (ripT > 1 / 60 && n++ < 3) { ripT -= 1 / 60; const h = hits.shift() || [0, 0, 0, 1]; to(RP[1]); use('ripple', { T: RP[0], hit: h, asp: [1, (RC[3] - RC[1]) / (RC[2] - RC[0])] }); tri(); RP.reverse(); } if (n >= 3) ripT = 0;
    const cam = look(st.eye, st.at, st.roll), P = persp(st.fov * Math.PI / 180, W / H, st.near, st.far); P[8] = -st.shift[0]; P[9] = -st.shift[1]; const VP = mul(P, cam.m); /* mercek kaydirma: duseyler dik kalir, kemer kadrajda istenen yere oturur */ st.cam = cam; st.VP = VP;
    if (OUT && st.sunC[0] > 0) shadow(); { const go = OUT && st.pjm && st.pj[0] > 0 && st.pj[0] < 1 && SHOT.ready; if (go) sight(); if (go || SHOT.mip) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SHOT.tex); if (go) gl.generateMipmap(gl.TEXTURE_2D); if (go !== !!SHOT.mip) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, go ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); SHOT.mip = go; } }
    let hall = 0; const MV = mul(VP, mirror); if (SAL && SAL.R.k && SAL.R.mode) { SAL.ready(t); hall = SAL.R.mode; } RC = hall > 1 ? SAL.rect() : wr; fno++;
    if (hall === 1) { RF2 ||= target(RF.w, RF.h, { depth: true, min: gl.LINEAR_MIPMAP_LINEAR }); gl.enable(gl.DEPTH_TEST); to(RF2, true); SAL.inside.mirror(MV, t); gl.bindTexture(gl.TEXTURE_2D, RF2.t); gl.generateMipmap(gl.TEXTURE_2D); } // salonun kendi suyundaki yansima
    gl.enable(gl.DEPTH_TEST); if (hall > 1) { to(RF, true); SAL.inside.mirror(MV, t); gl.bindTexture(gl.TEXTURE_2D, RF.t); gl.generateMipmap(gl.TEXTURE_2D); } else if (!st.dry) { to(RF, true); scene(MV, st.eye, ZW, t, true); if (hall) SAL.portal(MV, true, t); gl.bindTexture(gl.TEXTURE_2D, RF.t); gl.generateMipmap(gl.TEXTURE_2D); }
    to(MS, true); if (hall > 1) SAL.inside.draw(VP, t); else { scene(VP, st.eye, -9, t, false);
    if (!st.dry) { water(VP, t); if (draft()) stroke(GRID, VP, st.eye, -9); } if (hall) SAL.portal(VP, false, t, RF2); if (st.props) fires(VP, -9, t, false); } gl.disable(gl.DEPTH_TEST); if (PATH && st.know[0] > 0 && hall < 2) stroke(PATH, VP, st.eye, -9);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, MS.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, HD.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (st.mist > .0005 && !st.dry && hall < 2) { to(HD); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(empty); use('mist', { P: PT, IV: inv(VP), eye: st.eye, fp: FQ, fn: FN, k: st.mist }); tri(); gl.disable(gl.BLEND); } if (st.haze > .001 && hall < 2) { to(HD); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(empty); use('haze', { P: PT, IV: inv(VP), eye: st.eye, at: [25.5, 18.5, 8.2], k: st.haze }); tri(); gl.disable(gl.BLEND); }
    if (SAL && SAL.R.over > .001) { to(HD); SAL.overlay(); }
    let s = HD; BL.forEach((b, i) => { to(b); use('down', { T: s, first: i ? 0 : 1 }); tri(); s = b; }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = BL.length - 1; i > 0; i--) { to(BL[i - 1]); use('up', { T: BL[i], k: 1 }); tri(); } gl.disable(gl.BLEND);
    to(null); use('post', { T: HD, B: BL[0], bloom: st.bloom, time: t, expo: st.expo, grain: st.grain, vig: st.vig, white: st.white, toe: st.toe, res: [W, H] }); tri();
  }
  // ekrandan sahneye isin: su ve film secimi
  function ray(x, y) { const iv = inv(st.VP), un = z => { const v = [x * 2 - 1, 1 - y * 2, z, 1], o = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r] += iv[c * 4 + r] * v[c]; return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }; return nrm(sub(un(1), st.eye)); }
  function touch(x, y, k = .02, r = .012) { const d = ray(x, y); if (d[2] >= -.001) return false; const s = (ZW - st.eye[2]) / d[2], p = [st.eye[0] + d[0] * s, st.eye[1] + d[1] * s]; const u = (p[0] - RC[0]) / (RC[2] - RC[0]), v = (p[1] - RC[1]) / (RC[3] - RC[1]); if (u < 0 || v < 0 || u > 1 || v > 1) return false; k *= Math.min(1, Math.max(0, .12 + (Math.hypot(d[0] * s, d[1] * s, d[2] * s) - 2.2) / 6)); /* dibimizdeki suya degince halka kadraji kaplamasin */ hits.length < 12 && hits.push([u, v, k, r]); return p; }
  // sarilan film: yeni kare gercekten gelince (seeked) hemen yuklenir. Safari o ana kadar eski kareyi verir
  const snap = v => { for (const k in films) for (const q of [films[k].a, films[k].b]) if (q.video === v && v.readyState > 1) { q.last = q.at = v.currentTime; q.vw = v.videoWidth; q.vh = v.videoHeight; up(q, v); q.ready = true; } };
  const aim = (k, x, y) => !!SAL && SAL.aim(k, ray(x, y));
  function pick(x, y) { const d = ray(x, y); let best = null, bs = 1e9; for (const k in films) { const f = films[k], n = f.n, dn = dt3(d, n); if (dn >= -1e-4) continue; const s = dt3(sub(f.o, st.eye), n) / dn; if (s <= 0 || s >= bs || f.hide) continue; const p = [st.eye[0] + d[0] * s, st.eye[1] + d[1] * s, st.eye[2] + d[2] * s], u = dt3(sub(p, f.o), f.u); if (Math.abs(u) < f.w / 2 && p[2] > 0 && p[2] < f.h) { best = k; bs = s; } } return best; }
  // maket: ozel paket (maket.json + maket.bin.gz)
  async function model(u) { if (MODEL) return true; const [j, b] = await Promise.all([fetch(u + '.json').then(r => r.json()), buf(u + '.bin.gz')]), a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, 0, j.v * 16), gl.STATIC_DRAW);
    [[3, gl.UNSIGNED_SHORT, true, 0], [1, gl.UNSIGNED_BYTE, false, 6], [1, gl.UNSIGNED_BYTE, true, 7], [3, gl.BYTE, true, 8], [1, gl.UNSIGNED_BYTE, true, 11], [1, gl.UNSIGNED_BYTE, true, 12], [1, gl.UNSIGNED_BYTE, false, 13], [2, gl.UNSIGNED_BYTE, true, 14]].forEach(([n, t, m, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, m, 16, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, j.at, j.i * 2), gl.STATIC_DRAW); gl.bindVertexArray(null); MODEL = { a, n: j.i, lo: j.lo, ex: sub(j.hi, j.lo), h: j.hi[2], steps: j.steps }; return true; }
  const drop = (x, y, k = .1, r = .014) => { const u = (x - wr[0]) / (wr[2] - wr[0]), v = (y - wr[1]) / (wr[3] - wr[1]); u > 0 && v > 0 && u < 1 && v < 1 && hits.length < 12 && hits.push([u, v, k, r]); };
  const lens = (q, asp) => { const y = q[3] * Math.PI / 180, p = q[4] * Math.PI / 180, e = [q[0], q[1], q[2]], t = [e[0] - Math.sin(y) * Math.cos(p), e[1] + Math.cos(y) * Math.cos(p), e[2] + Math.sin(p)]; return mul(persp(q[5] * Math.PI / 180, asp, .1, 6000), look(e, t, (q[6] || 0) * Math.PI / 180).m); };
  return { lens, drop, salons, get salon() { return SAL; }, get maket() { return MODEL; }, gl, st, films, prog, feed, size, frame, touch, pick, aim, snap, outside, path, things: SPRITE, shot: SHOT, model, hdr: !!hf };
}
