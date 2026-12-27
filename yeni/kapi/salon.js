// Kemerlerin arkasindaki salonlar. Kapidan girilir; film icerideki projektorden yansir.
// Isik kurali avludakiyle ayni: icerideki her sey o an oynayan filmle aydinlanir. Motor court.js'in: ayni su, ayni kamera, ayni parlama.
// Yerel olcu: x sag, y iceri, z yukari; baslangic noktasi kemerdeki film perdesinin ortasi.
const V = `#version 300 es
precision highp float; precision highp int;`;
const FULL = `${V}
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const LIN = `vec3 lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045,c)); }`;
// ekran: scr (orta x, orta z, yari en, yari boy); mercek: prj (x, y, z, ekranin y'si). Ekran alti yama hâlinde isik verir
const LAMP = `uniform vec4 scr, prj; uniform vec4 leak;
vec3 screen(vec3 p, vec3 N, float wrap, vec3 pc[6]){ vec3 E=vec3(0.); float A=scr.z*scr.w*4./6.; for(int i=0;i<6;i++){ vec2 c=(vec2(i%3,i/3)+.5)/vec2(3.,2.)*2.-1.; vec3 v=vec3(scr.x+c.x*scr.z,prj.w,scr.y-c.y*scr.w)-p; float d2=dot(v,v), q=inversesqrt(d2); v*=q; E+=pc[i]*(max(v.y,0.)*max((dot(N,v)+wrap)/(1.+wrap),0.)*A/(3.1416*(d2+A*.32))); } return E; }
vec3 lampleak(vec3 p, vec3 N){ vec3 v=leak.xyz-p; float d2=dot(v,v); return vec3(1.,.56,.22)*leak.w*max(dot(N,v)*inversesqrt(d2)*.8+.2,0.)/(d2+.12); }
vec3 door(vec3 p, vec3 N){ vec3 v=vec3(0.,-2.6,3.4)-p; float d2=dot(v,v); return sky*11.*max(dot(N,v)*inversesqrt(d2),0.)/(1.+d2*.011); }`;
const PC = `uniform sampler2D FT; uniform float eyeg; flat out vec3 pc[6]; void patches(){ float L=dot(textureLod(FT,vec2(.5),7.).rgb,vec3(.3,.55,.15)), g=clamp(pow(.17/max(L,.008),.62),.8,3.6)*eyeg; for(int i=0;i<6;i++) pc[i]=textureLod(FT,(vec2(i%3,i/3)+.5)/vec2(3.,2.),5.4).rgb*g; }`;
export const SHADERS = {
  // filmin kucugu: duvarlarin, koltuklarin ve isik huzmesinin rengi buradan
  tiny: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D F, MK; uniform vec4 crop; uniform float gain, mk; ${LIN}
void main(){ vec2 q=uv; /* FT de film gibi ust satirdan baslar */ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 e=(vec2(i&1,i>>1)-.5)/128.; s+=lin(textureLod(F,crop.xy+(q+e)*crop.zw,0.).rgb); } s*=.25*gain; if(mk>0.) s*=mix(1.,texture(MK,q).r,mk); o=vec4(s,1.); }`],
  hall: [`${V}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aK; uniform mat4 M; out vec3 p, n; out vec3 k; ${PC}
void main(){ p=aP; n=aN; k=aK; patches(); gl_Position=M*vec4(aP,1.); }`, `${V}
in vec3 p, n, k; flat in vec3 pc[6]; out vec4 o; uniform sampler2D NZ, FT, F; uniform vec4 crop; uniform vec3 eye, sky, type; uniform vec4 tl; uniform float clip, wide, low, L, clean; ${LAMP} ${LIN}
float h2(vec2 x){ x=fract(x*vec2(123.34,456.21)); x+=dot(x,x+45.32); return fract(x.x*x.y); }
void main(){ if(p.z<clip) discard; vec3 N=normalize(n); bool fr=abs(n.y)>.7; vec2 q=fr?p.xz:vec2(p.y,k.z); // k: golge, tur, yay boyu
 float ch=.46, row=floor(q.y/ch), fy=fract(q.y/ch)*ch, bl=1.02+.42*h2(vec2(row,3.1)), sf=h2(vec2(row,9.7))*3., c=floor((q.x+sf)/bl), fx=fract((q.x+sf)/bl)*bl, id=h2(vec2(row,c)+.5), aw=max(length(dFdx(q)),length(dFdy(q)));
 float n1=texture(NZ,q*.31+id*7.).r, n2=texture(NZ,q*.085).r, n3=texture(NZ,q*1.7+id).r, e=min(min(fx,bl-fx),min(fy,ch-fy)); float jn=(1.-smoothstep(.004,.014+aw,e))*min(1.,.02/(.008+aw));
 vec2 g=(texture(NZ,q*1.55+id*3.).ba-.5)*.62*smoothstep(.06,.01,aw)*(1.-low); vec3 T=fr?vec3(1.,0.,0.):vec3(0.,1.,0.), B=normalize(cross(N,T)); vec3 Nm=normalize(N-(T*g.x+B*g.y)*.8+(T*(id-.5)+B*(h2(vec2(c,row))-.5))*.10);
 vec3 al=vec3(.36,.335,.30)*(.66+.42*id)*(.62+.55*n1)*(.72+.5*n2)*(1.-.62*jn); float ao=k.x*mix(.42,1.,smoothstep(-.1,1.5,p.z));
 vec3 av=(pc[0]+pc[1]+pc[2]+pc[3]+pc[4]+pc[5])/6.; float far=prj.w-p.y;
 vec3 E=screen(p,Nm,.12,pc)*ao+av*(.020*ao*exp(-abs(far)*.075))*(scr.z*scr.w/9.); E+=sky*ao*(.35+.65*smoothstep(9.,-2.,p.y)); E+=door(p,Nm)*ao+lampleak(p,Nm); { vec3 v=tl.xyz-p; float d2=dot(v,v); E+=type*tl.w*max(dot(Nm,v)*inversesqrt(d2)*.7+.3,0.)/(d2+1.6); }
 vec3 col=al*E;
 // goruntunun butun odaya yayildigi salon: film uc duvara ve tonoza tasar
 if(wide>0.){ float w=max(p.y-prj.y,.05), t=(prj.w-prj.y)/w; vec2 u=(mix(prj.xz,p.xz,t)-scr.xy)/scr.zw; vec2 a=abs(u); float out1=max(a.x,a.y); vec2 m=1.-abs(mod(u*.5+.5,2.)-1.); float lod=clamp((out1-1.)*7.5+.5,0.,4.4); vec3 f=out1<1.02?lin(textureLod(F,crop.xy+vec2(m.x,1.-m.y)*crop.zw,0.).rgb):textureLod(FT,vec2(m.x,1.-m.y),lod).rgb; f=mix(f,textureLod(FT,vec2(m.x,1.-m.y),lod).rgb,smoothstep(.90,1.12,out1)); float fall=1./(1.+pow(max(out1-1.,0.)*.55,1.6)); col=mix(col,col*.35*(1.-clean)+f*fall*mix((.78+.36*id)*(.70+.5*n1)*(1.-.35*jn)*mix(.55,1.,ao),1.,clean),wide*smoothstep(prj.y+.2,prj.y+2.2,p.y)); }
 o=vec4(col*exp(-length(eye-p)*.012),1.); }`],
  // projektor, makaralar, koltuklar. tur 0 boya/kadife, 1 metal, 2 cam, 3 sizan isik, 4 film, 5 siyah
  obj: [`${V}
layout(location=0) in vec3 aP; layout(location=1) in vec2 aK; layout(location=2) in vec3 aN; layout(location=4) in vec4 aI; uniform mat4 M, X; uniform vec3 lo, ex, sc; out vec3 p, n; out float ao; flat out float kd, id; ${PC}
void main(){ vec3 q=(lo+aP*ex)*sc; vec3 m=normalize(aN/sc); float a=aI.z, c=cos(a), s=sin(a); q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+vec3(aI.xy,0.); m=vec3(m.x*c-m.y*s,m.x*s+m.y*c,m.z); vec4 w=X*vec4(q,1.); p=w.xyz; n=mat3(X)*m; ao=aK.y/255.; kd=aK.x; id=aI.w; patches(); gl_Position=M*w; }`, `${V}
in vec3 p, n; in float ao; flat in float kd, id; flat in vec3 pc[6]; out vec4 o; uniform sampler2D NZ; uniform vec3 eye, sky, type; uniform vec4 tl; uniform float clip, seat, on; ${LAMP}
void main(){ if(p.z<clip) discard; vec3 N=normalize(n), Vv=normalize(eye-p), av=(pc[0]+pc[1]+pc[2]+pc[3]+pc[4]+pc[5])/6.; float nv=max(dot(N,Vv),0.), A=ao*ao; vec3 al, c=vec3(0.); float gl=.25, sh=0.;
 if(kd>1.5&&kd<2.5){ o=vec4(mix(vec3(.10,.07,.04),vec3(1.5,1.18,.80),on)+av*on*2.2,1.); return; }
 if(kd>2.5&&kd<3.5){ o=vec4(vec3(1.,.47,.13)*(.05+2.4*on)*(.45+.55*nv),1.); return; }
 if(seat>.5){ al=kd<.5?vec3(.155,.030,.024)*(.8+.4*id)*(.75+.5*texture(NZ,p.xz*3.1+id*7.).r):vec3(.030,.028,.026); sh=kd<.5?1.:.15; gl=kd<.5?.05:.5; }
 else if(kd<.5){ al=vec3(.034,.040,.038)*(.85+.3*texture(NZ,p.yz*9.).r); gl=.55; } else if(kd<1.5){ al=vec3(.20,.19,.175); gl=1.6; } else if(kd<4.5){ al=vec3(.030,.018,.012); gl=1.; } else { al=vec3(.014); gl=.5; }
 vec3 E=screen(p,N,.06,pc)*mix(1.,A,.6)+sky*A*(.45+.55*N.z)+av*A*.012*(1.+N.z)+door(p,N)*mix(1.,A,.6)+lampleak(p,N)*mix(1.,A,.5); { vec3 v=tl.xyz-p; float d2=dot(v,v); E+=type*tl.w*max(dot(N,v)*inversesqrt(d2)*.8+.2,0.)/(d2+1.2); }
 c=al*E*1.5; vec3 R=reflect(-Vv,N); vec3 S=vec3(0.); for(int i=0;i<6;i++){ vec2 u=(vec2(i%3,i/3)+.5)/vec2(3.,2.)*2.-1.; vec3 v=normalize(vec3(scr.x+u.x*scr.z,prj.w,scr.y-u.y*scr.w)-p); float d=max(dot(R,v),0.); d*=d; d*=d; d*=d; S+=pc[i]*d; } S+=sky*3.*max(R.z,0.)*A; { vec3 v=normalize(leak.xyz-p); float d=max(dot(R,v),0.); d*=d; d*=d; d*=d; S+=vec3(1.,.56,.22)*leak.w*d*.8; }
 c+=S*gl*(.05+.95*pow(1.-nv,4.))*.55*A; c+=sh*pow(1.-nv,3.)*(screen(p,normalize(N+vec3(0.,.9,.35)),.3,pc))*vec3(.52,.20,.15)*.55*A;
 float wl=exp(-max(p.z,0.)*8.); c*=1.-.5*wl; o=vec4(c*exp(-length(eye-p)*.010),1.); }`],
  // ekran: basta kemerin tamamini doldurur, sonra salonun dibine cekilir
  scr: [`${V}
uniform mat4 M; uniform vec4 scr, prj; out vec2 k; out float z; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); k=q; vec3 p=vec3(scr.x+(q.x*2.-1.)*scr.z,prj.w,scr.y+(q.y*2.-1.)*scr.w); z=p.z; gl_Position=M*vec4(p,1.); }`, `${V}
in vec2 k; in float z; out vec4 o; uniform sampler2D F; uniform vec4 crop, man, manc; uniform float gain, clip, edge, flat1; ${LIN}
void main(){ if(z<clip) discard; vec2 q=vec2(k.x,1.-k.y), tq=crop.xy+q*crop.zw; vec3 c=lin(texture(F,tq).rgb); if(man.z>0.&&flat1>0.){ vec2 u=(tq-man.xy)/man.zw; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float a=texture(F,manc.xy+vec2(u.x+1.,u.y)*manc.zw).r; c=mix(c,lin(texture(F,manc.xy+u*manc.zw).rgb),a*flat1); } } vec2 e=min(k,1.-k); c*=mix(1.,smoothstep(0.,.006,e.x)*smoothstep(0.,.010,e.y)*(1.-.22*length((k-.5)*vec2(1.2,1.))),edge); o=vec4(c*gain,1.); }`],
  // iki filmin arasi: salona girerken kemerdeki film odanin filmine erir
  mixx: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D F, F2; uniform vec4 crop, crop2; uniform float mx;
void main(){ o=vec4(mix(texture(F,crop.xy+uv*crop.zw).rgb,texture(F2,crop2.xy+uv*crop2.zw).rgb,mx),1.); }`],
  // filmdeki kisi: kendi maskesiyle, perdenin onunde ayri bir katman
  man: [`${V}
uniform mat4 M; uniform vec4 at; uniform float y; out vec2 k; out float z; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); k=q; vec3 p=vec3(at.x+(q.x*2.-1.)*at.z,y,at.y+(q.y*2.-1.)*at.w); z=p.z; gl_Position=M*vec4(p,1.); }`, `${V}
in vec2 k; in float z; out vec4 o; uniform sampler2D F; uniform vec4 manc; uniform float gain, clip, a; ${LIN}
void main(){ if(z<clip) discard; vec2 u=vec2(k.x,1.-k.y); float m=smoothstep(.10,.92,texture(F,manc.xy+vec2(clamp(u.x,.004,.996)+1.,u.y)*manc.zw).r)*a; if(m<.004) discard; vec3 c=lin(texture(F,manc.xy+vec2(clamp(u.x,.004,.996),u.y)*manc.zw).rgb); o=vec4(c*gain*m,m); }`],
  // steller: suda duran dilimler. Projektor ayni filmi hepsine birden atar, her dilim kendi payini yakalar
  slat: [`${V}
uniform mat4 M; uniform vec4 scr, prj; uniform vec4 off[4]; uniform float n, spread, turn, base; out vec3 p, nn; flat out float id; const int I[36]=int[36](0,1,3,0,3,2, 5,4,6,5,6,7, 4,0,2,4,2,6, 1,5,7,1,7,3, 2,3,7,2,7,6, 4,5,1,4,1,0); const vec3 NN[6]=vec3[6](vec3(0.,-1.,0.),vec3(0.,1.,0.),vec3(-1.,0.,0.),vec3(1.,0.,0.),vec3(0.,0.,1.),vec3(0.,0.,-1.));
void main(){ int i=gl_InstanceID, j=I[gl_VertexID]; vec3 c=vec3(float(j&1)*2.-1.,float(j>>2),float((j>>1)&1)); float fi=float(i), u=(fi+.5)/n*2.-1., o=off[i/4][i%4], y=prj.w-o*spread, s=(y-prj.y)/(prj.w-prj.y), hw=scr.z/n*s, x=prj.x+(scr.x+u*scr.z-prj.x)*s, top=prj.z+(scr.y+scr.w-prj.z)*s, a=turn*(mod(fi,2.)*2.-1.)*(.6+.4*sin(fi*2.3)), ca=cos(a), sa=sin(a); vec2 q=vec2(c.x*hw,c.y*.17); q=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca); p=vec3(x+q.x,y+q.y,mix(base,top,c.z)); vec3 m=NN[gl_VertexID/6]; nn=vec3(m.x*ca-m.y*sa,m.x*sa+m.y*ca,m.z); id=fi; gl_Position=M*vec4(p,1.); }`, `${V}
in vec3 p, nn; flat in float id; out vec4 o; uniform sampler2D F, NZ, FT; uniform vec4 crop; uniform vec3 eye, sky; uniform float clip, gain, spread; ${LAMP} ${LIN}
void main(){ if(p.z<clip) discard; vec3 N=normalize(nn), L=normalize(prj.xyz-p); float w=max(p.y-prj.y,.05), t=(prj.w-prj.y)/w; vec2 u=(mix(prj.xz,p.xz,t)-scr.xy)/scr.zw, e=1.-abs(u); float in1=smoothstep(0.,.006,e.x)*smoothstep(0.,.010,e.y), nl=max(dot(N,L),0.);
 vec3 f=lin(texture(F,crop.xy+vec2(u.x*.5+.5,.5-u.y*.5)*crop.zw).rgb)*gain*smoothstep(.0,.62,nl)*in1; vec3 av=textureLod(FT,vec2(.5),6.5).rgb; float n1=texture(NZ,p.xz*.31+id*.37).r; vec3 al=vec3(.085,.082,.078)*(.6+.8*n1); vec3 c=f+al*(sky*(1.6+.6*N.z)+door(p,N)*1.4+av*(.10+.22*max(N.z,0.)+.20*abs(N.x))+lampleak(p,N)*2.); o=vec4(c*exp(-length(eye-p)*.008),1.); }`],
  // isik huzmesi: mercekten ekrana. Her noktada filmin o noktadan gecen rengi
  beam: [`${V}
uniform mat4 M; uniform vec4 scr, prj; out vec3 q; const int I[36]=int[36](0,1,3,0,3,2, 4,6,7,4,7,5, 0,4,5,0,5,1, 2,3,7,2,7,6, 0,2,6,0,6,4, 1,5,7,1,7,3);
void main(){ int i=I[gl_VertexID]; vec3 s=vec3(float(i&1)*2.-1.,float((i>>1)&1)*2.-1.,float(i>>2)); vec3 a=vec3(prj.x+s.x*.05,prj.y,prj.z+s.y*.05), b=vec3(scr.x+s.x*scr.z,prj.w-.01,scr.y+s.y*scr.w); q=mix(a,b,s.z); gl_Position=M*vec4(q,1.); }`, `${V}
in vec3 q; out vec4 o; uniform sampler2D FT, NZ, DP; uniform vec3 eye; uniform vec4 scr, prj; uniform float k, time, fr, cols, N;
void main(){ vec3 d=normalize(q-eye), E=eye-prj.xyz; float t0=0., t1=1e4, D=prj.w-prj.y; vec2 a=prj.xz-scr.xy, GE=(a*E.y+E.xz*D)/scr.zw, GD=(a*d.y+d.xz*D)/scr.zw;
 vec2 pl[6]; pl[0]=vec2(GE.x-E.y,GD.x-d.y); pl[1]=vec2(-GE.x-E.y,-GD.x-d.y); pl[2]=vec2(GE.y-E.y,GD.y-d.y); pl[3]=vec2(-GE.y-E.y,-GD.y-d.y); pl[4]=vec2(.04-E.y,-d.y); pl[5]=vec2(E.y-D,d.y);
 for(int i=0;i<6;i++){ float f=pl[i].x, g=pl[i].y; if(abs(g)<1e-6){ if(f>0.) discard; } else if(g>0.) t1=min(t1,-f/g); else t0=max(t0,-f/g); } if(t1<=t0) discard;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+fr*vec2(5.588,3.37),vec2(.06711056,.00583715)))), dt=(t1-t0)/N; vec3 s=vec3(0.);
 for(int i=0;i<int(N);i++){ vec3 P=E+d*(t0+(float(i)+j)*dt); float w=max(P.y,.05); vec2 u=(a*w+P.xz*D)/(scr.zw*w); if(cols>0.&&w>texture(DP,vec2(u.x*.5+.5,.5)).r*D) continue; vec3 c=textureLod(FT,vec2(u.x*.5+.5,.5-u.y*.5),1.6).rgb; vec2 e=1.-abs(u); vec3 g=P+prj.xyz;
  float m=texture(NZ,g.xz*.060+vec2(g.y*.041-time*.011,time*.006)).r*.62+texture(NZ,g.yz*.17+vec2(time*.016,g.x*.12-time*.010)).r*.38; s+=c*smoothstep(0.,.10,e.x)*smoothstep(0.,.12,e.y)*smoothstep(.20,.80,m)*(D*D/(w*w+D*.35)); }
 o=vec4(s*dt*k,0.); }`],
  mote: [`${V}
uniform mat4 M; uniform vec4 scr, prj; uniform vec3 eye; uniform float time, px; uniform sampler2D FT; out vec3 c; float h(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){ float i=float(gl_VertexID), D=prj.w-prj.y; vec3 r=vec3(h(i),h(i+.37),h(i+.71)); vec2 u=r.xy*2.-1.+.10*vec2(sin(time*.17+i),cos(time*.13+i*1.7)); float w=D*(.04+.92*fract(r.z+time*.0035)); vec2 z=(scr.xy+u*scr.zw-prj.xz)*w/D; vec3 p=prj.xyz+vec3(z.x,w,z.y); float ds=length(p-eye), s=px*(1.2+2.8*h(i+.13))*3.2/max(ds,.6); vec2 e=1.-abs(u);
 c=textureLod(FT,vec2(u.x*.5+.5,.5-u.y*.5),2.5).rgb*smoothstep(0.,.15,min(e.x,e.y))*(D*D/(w*w+D*.35))*.05*(.3+.7*h(i+.9))*smoothstep(.3,1.2,ds)*(.55+.45*sin(time*(.8+h(i+.5))+i)); gl_Position=M*vec4(p,1.); gl_PointSize=clamp(s,1.,px*10.); c*=min(1.,s); }`, `${V}
in vec3 c; out vec4 o; uniform float a; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); o=vec4(c*a*exp(-d*3.2)*step(d,1.),0.); }`],
  // yumusak isik topu: mercek, sizan isik
  orb: [`${V}
uniform mat4 M; uniform vec3 at, rt, ut; uniform float sz; out vec2 k; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; k=q; gl_Position=M*vec4(at+(rt*q.x+ut*q.y)*sz,1.); }`, `${V}
in vec2 k; out vec4 o; uniform vec3 col; void main(){ float d=dot(k,k); if(d>1.) discard; o=vec4(col*(exp(-d*5.)*.55+.45*exp(-d*38.))*(1.-d),0.); }`],
  // harfler. k: tur (0 on, 1 pah, 2 yan), sira, golge
  type: [`${V}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aK; uniform mat4 M, X; uniform float deep, n0, sink; uniform vec4 an; out vec3 p, n, l; out float ao; flat out vec2 k; flat out float a; ${PC}
void main(){ vec3 q=aP; q.y=aP.y>.5?deep:aP.y; float u=aK.y/max(n0,1.); a=clamp((an.x*(1.+an.y)-u*an.y),0.,1.); float b=clamp((an.z*(1.+an.w)-u*an.w),0.,1.); q.z-=sink*(1.-(1.-pow(1.-a,3.))*(1.-b*b*(3.-2.*b))); a=clamp(a*2.2-.75,0.,1.)*(1.-b); vec4 w=X*vec4(q,1.); p=w.xyz; n=normalize(mat3(X)*aN); l=q; ao=aK.z; k=vec2(aK.x,aK.y); patches(); gl_Position=M*w; }`, `${V}
in vec3 p, n, l; in float ao; flat in vec2 k; flat in float a; flat in vec3 pc[6]; out vec4 o; uniform sampler2D NZ; uniform vec3 eye, sky, ink; uniform float clip, time, glow, dim; ${LAMP}
float h(float x){ return fract(sin(x*91.17)*4375.85); }
void main(){ if(p.z<clip) discard; vec3 N=normalize(n), Vv=normalize(eye-p); float f=a<=0.?0.:a>=1.?1.:a*(.35+.65*step(.42,fract(sin(floor(time*26.)+k.y*7.)*43.7))); // yanarken titrer
 vec3 E=screen(p,N,.10,pc)*1.6+sky*(.6+.4*N.z)+door(p,N)*.7+lampleak(p,N); vec3 al=vec3(.30,.29,.27)*(.8+.4*texture(NZ,l.xz*.7).r); vec3 c=al*E*ao; float s=k.x<.5?1.:k.x<1.5?.85:.34*mix(1.,.25,smoothstep(0.,1.,l.y*2.)); c+=ink*glow*f*s*(.94+.06*sin(time*2.1+k.y))*dim; o=vec4(c*exp(-length(eye-p)*.008),1.); }`],
  // cikis: film butun kareyi doldurmusken karanlik yerlerinden acilir, arkasindan avlu gelir
  over: [FULL, `${V}
in vec2 uv; out vec4 o; uniform sampler2D F; uniform vec4 crop, man, manc; uniform float gain, a, part; ${LIN}
void main(){ vec2 q=crop.xy+vec2(uv.x,1.-uv.y)*crop.zw, tq=clamp(q,vec2(.002),vec2(.998))*vec2(part,1.); vec3 p=lin(texture(F,tq).rgb), c=p; float g=gain*(1.-.22*length((q-.5)*vec2(1.2,1.))), l=pow(dot(p*g,vec3(.3,.55,.15)),.42); if(man.z>0.){ l=mix(.66,l,.25); vec2 u=(tq-man.xy)/man.zw; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) c=mix(p,lin(texture(F,manc.xy+u*manc.zw).rgb),texture(F,manc.xy+vec2(u.x+1.,u.y)*manc.zw).r); } /* goruntu karanliktan aydinliga cozulur; icinde sunucu varsa neredeyse duz erir, yoksa o koyu kaldigi icin once silinip golgeye donuyor */ float m=smoothstep(0.,.34,l*1.05+.02-a*1.40+.34); o=vec4(c*g*m,m); }`],
  far: [`${V}
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; gl_Position=vec4(p,1.,1.); }`, `${V}
out vec4 o; void main(){ o=vec4(0.,0.,0.,1.); }`],
  gate: [`${V}
uniform mat4 M; uniform vec2 wh; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=M*vec4((q.x-.5)*wh.x,0.,q.y*wh.y-.06,1.); }`, `${V}
out vec4 o; void main(){ o=vec4(0.,0.,0.,1.); }`]
};
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// salonlar. yer: film perdesinin ortasi, yon: 0 kuzey, 90 bati, -90 dogu
const DIR = { N: 0, W3: 90, W2: 90, E3: -90 };
const PLAN = {
  N: { w: 15, spring: 2.8, rho: .60, L: 26, bay: 3.1, rib: .55, d: .34, scr: [0, 4.95, 5.4, 3.04], hmax: 3.45, Ys: 24.6, prj: [1.42, 1.42, 1.42], seats: { y0: 10.8, rows: 8, x0: 1.95, n: 8 } },
  W3: { w: 13, spring: 2.6, rho: .60, L: 22, bay: 2.9, rib: .5, d: .30, scr: [0, 4.6, 2.36, 4.2], hmax: 4.2, Ys: 20.4, prj: [1.5, 1.6, 1.42], seats: null },
  W2: { w: 13, spring: 2.6, rho: .60, L: 22, bay: 2.9, rib: .5, d: .30, scr: [0, 4.15, 5.5, 2.32], hmax: 2.95, Ys: 19.6, prj: [1.3, 1.6, 1.42], seats: null },
  E3: { w: 11, spring: 2.5, rho: .61, L: 18, bay: 2.6, rib: .5, d: .30, scr: [0, 4.0, 4.9, 2.76], hmax: 3.2, Ys: 17.2, prj: [0, -4.5, 2.2], seats: null }
};

export async function salon(K) {
  const { gl, use, set, target, solid, empty, NZ, films, st, base, small, nrm, sub } = K; await K.compile(SHADERS);
  const [bin, J] = await Promise.all([K.buf(base + (K.pack || 'salon') + '.bin.gz'), fetch(base + (K.pack || 'salon') + '.json').then(r => r.json())]), DV = new DataView(bin), U8 = new Uint8Array(bin);
  // --- hazir orguler (projektor, makara, film, koltuk)
  const part = m => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, U8.subarray(m.at, m.at + m.v * 12), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 12, 6); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, U8.subarray(m.ai, m.ai + m.i * 2), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: m.i, lo: m.lo, ex: m.ex }; };
  const P = {}; for (const k in J.m) P[k] = part(J.m[k]);
  const crowd = (m, L) => { const a = part(J.m[m]); gl.bindVertexArray(a.a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L.flat()), gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(4, 1); gl.bindVertexArray(null); a.c = L.length; return a; };

  // --- salonun kendisi: sivri besik tonoz ve kaburgalar. Kose 9 sayi: yer, normal, [golge, tur, yay boyu]
  function shell(o) {
    const v = [], ix = [], hw = o.w / 2, ring = d => { const R = o.rho * o.w - d, cx = hw - o.rho * o.w, th = Math.acos(cl(-cx / R)), q = [[hw - d, -.5, 1, 0]]; q.push([hw - d, o.spring, 1, 0]); const n = 18; for (let i = 1; i <= n; i++) { const t = th * i / n; q.push([cx + R * Math.cos(t), o.spring + R * Math.sin(t), Math.cos(t), Math.sin(t)]); } let s = 0; q.forEach((p, i) => { if (i) s += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]); p.push(s); }); return q; };
    const A = ring(0), B = ring(o.d), n = A.length, quad = (a, b, c, d) => { const i = v.length / 9; v.push(...a, ...b, ...c, ...d); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const strip = (Q, y0, y1, a0, a1) => { for (const sd of [1, -1]) for (let i = 0; i < n - 1; i++) { const p = Q[i], q = Q[i + 1], f = (u, y, a) => [u[0] * sd, y, u[1], -u[2] * sd, 0, -u[3], a, 0, u[4]]; quad(f(p, y0, a0), f(p, y1, a1), f(q, y1, a1), f(q, y0, a0)); } };
    const face = (y, ny) => { for (const sd of [1, -1]) for (let i = 0; i < n - 1; i++) { const f = (u, a) => [u[0] * sd, y, u[1], 0, ny, 0, a, 1, u[4]]; quad(f(A[i], .5), f(B[i], .95), f(B[i + 1], .95), f(A[i + 1], .5)); } };
    let y = 0; while (y < o.L - .1) { const e = Math.min(o.L, y + o.bay - o.rib), a = Math.min(.5, (e - y) / 3); strip(A, y, y + a, .52, 1); strip(A, y + a, e - a, 1, 1); strip(A, e - a, e, 1, .52); if (e < o.L) { face(e, -1); strip(B, e, e + o.rib, 1, 1); face(e + o.rib, 1); } y = e + o.rib; }
    for (const sd of [1, -1]) for (let i = 0; i < n - 1; i++) { const f = (u, x) => [u[0] * sd * x, o.L, u[1], 0, -1, 0, .9, 1, u[4]]; quad(f(A[i], 1), f(A[i], 0), f(A[i + 1], 0), f(A[i + 1], 1)); }
    return solid(v, ix);
  }

  // --- yazi: J.harf / J.rakam harflerinden tek orgu. Birim: buyuk harf boyu; x okuma yonu, z yukari, on yuz -y'ye bakar
  const word = (s, set1 = 'harf', track = 0) => { const F = J[set1], v = [], ix = [], xs = []; let x = 0, i = 0, pre = ''; for (const ch of s) { const g = F.g[ch] || F.g[ch.toUpperCase()]; if (!g) { x += .3; pre = ''; continue; } x += (F.k[pre + ch] || 0); if (g.v) { const b = v.length / 9; for (let j = 0; j < g.v; j++) { const o = g.at + j * 12, q = c => g.lo[c] + DV.getUint16(o + c * 2, true) / 65535 * g.ex[c]; v.push(q(0) + x, q(1), q(2), DV.getInt8(o + 8) / 127, DV.getInt8(o + 9) / 127, DV.getInt8(o + 10) / 127, DV.getUint8(o + 6), i, DV.getUint8(o + 7) / 255); } for (let j = 0; j < g.i; j++) ix.push(b + DV.getUint16(g.ai + j * 2, true)); } xs.push(x + g.a / 2); x += g.a + track; pre = ch; if (ch !== ' ') i++; else xs.pop(); } const m = solid(v, ix); m.w = x - track; m.c = i; m.xs = xs; return m; };

  const KUC = { N: .92, E3: .82, W2: .85, W3: 1 }; // tek salon sayfasinda perde, koseleri tonozun altinda kalacak kadar kucuk
  const dim = k => { const o = PLAN[k], q = R.mixb >= 1 && films[k].b.vw ? films[k].b : films[k].a, [x, z, w, h] = o.scr, ia = R.as || (q.vw ? q.vw * (q.part || 1) / q.vh : w / h); if (Math.abs(ia / (w / h) - 1) < .03 && !R.as) return o.scr; const H = Math.min(o.hmax, Math.sqrt(w * h * (o.hmax > h ? 1.12 : 1) / ia)) * (R.as ? KUC[k] : 1); return [x, z - h + H, H * ia, H]; };
  const HALL = {}, SEAT = {}, WORD = {}, words = (k, f) => WORD[k] ||= f();
  const hall = k => { if (HALL[k]) return HALL[k]; const o = PLAN[k], s = o.seats; HALL[k] = shell(o); if (s) { const L = []; const n = small ? 6 : s.n, rows = small ? 8 : s.rows; let sd = 77; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let r = 0; r < rows; r++) for (const sg of [-1, 1]) for (let i = 0; i < n; i++) { const x = sg * (s.x0 + i * .584); L.push([x, s.y0 + r * 1.02 - x * x * .012, -x * .024 + (rn() - .5) * .02, rn()]); } SEAT[k] = crowd('koltuk', L); } return HALL[k]; };
  // yerel -> dunya
  const world = {}; for (const k in DIR) { const f = films[k], a = DIR[k] * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); world[k] = new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, f.o[0], f.o[1], 0, 1]); }
  const toW = (k, p) => { const m = world[k]; return [m[0] * p[0] + m[4] * p[1] + m[12], m[1] * p[0] + m[5] * p[1] + m[13], p[2]]; }, toL = (k, p) => { const m = world[k], x = p[0] - m[12], y = p[1] - m[13]; return [m[0] * x + m[1] * y, m[4] * x + m[5] * y, p[2]]; }, dirL = (k, d) => { const m = world[k]; return [m[0] * d[0] + m[1] * d[1], m[4] * d[0] + m[5] * d[1], d[2]]; };
  const FT = target(128, 128, { if: gl.RGBA16F, f: gl.RGBA, ty: gl.HALF_FLOAT, min: gl.LINEAR_MIPMAP_LINEAR });
  const ONE = K.tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([255, 255, 255, 255]));
  const turnX = (a, x, y, z) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, x, y, z, 1]); }, I4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  // R: o anki hâl. k salon, back ekranin geri cekilmesi (0 kemerde, 1 yerinde), mode 0 yok 1 kapidan gorunur 2 iceride
  const R = { k: null, mode: 0, back: 1, on: 1, wide: 0, flat: 1, lamp: 1, reel: 0, sky: [.010, .022, .032], beam: .0105, dust: 1, type: [], tl: [0, 8, 2, 0], ink: [1, .955, .87], over: 0, crop: null, mixb: 0, lift: 0, man: null, slat: null, eyeg: 1, clean: 0, hush: 0 };
  let U = null; // bu karede ortak degerler
  let MX = null; const frameOf = (f, m, pa, q = f.a) => { if (q === f.a && R.kes) return R.kes; const part = q.part || 1, a = K.crop(f, q), ia = q.vw * part / q.vh; let h = mix(a[3], 1, m), w = h * pa / ia; if (w > 1) { h /= w; w = 1; } const x = cl(mix(a[0] / part + a[2] / part / 2, .5, m) - w / 2, 0, 1 - w), y = cl(mix(a[1] + a[3] / 2, .5, m) - h / 2, 0, 1 - h); return [x * part, y, w * part, h]; };
  const source = (f, m, pa) => { const a = frameOf(f, m, pa), x = f.b.ready && f.b.vw ? R.mixb : 0; if (x <= 0) return [f.a.tex, a]; const b = frameOf(f, m, pa, f.b); if (x >= 1) return [f.b.tex, b]; MX ||= target(960, 720, { if: gl.RGBA8, ty: gl.UNSIGNED_BYTE }); gl.bindVertexArray(empty); K.to(MX); use('mixx', { F: f.a.tex, F2: f.b.tex, crop: a, crop2: b, mx: x }); gl.drawArrays(gl.TRIANGLES, 0, 3); return [MX.t, [0, 0, 1, 1]]; };
  function ready(t) { // kare basinda bir kez
    const k = R.k, o = PLAN[k], f = films[k], m = R.back, eye = toL(k, st.eye); hall(k); R.mode = eye[1] > -.06 ? 2 : 1;
    const g = dim(k), s = [mix(0, g[0], m), mix(f.h / 2, g[1], m), mix(f.w / 2, g[2], m), mix(f.h / 2, g[3], m)], ys = mix(.0, o.Ys, m), [ft, crop] = source(f, m, s[2] / s[3]), lamp = R.lamp * cl((ys - o.prj[1] - 1.2) / 3);
    U = { k, o, f, ft, s, ys, crop, lamp, eye, gain: R.on * st.film, prj: [...o.prj, ys] };
    gl.bindVertexArray(empty); K.to(FT); use('tiny', { F: ft, MK: R.mask || ONE, mk: R.mask ? 1 : 0, crop, gain: R.on }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, FT.t); gl.generateMipmap(gl.TEXTURE_2D);
    // katmanli film: kisi, perdeyle ayni hizadan baslar, sonra one cikar. Yeri bir referans gozden hesaplanir, kamera ilerledikce derinlik acilir
    U.man = null; if (f.a.man && f.a.manc && R.man) { const p = f.a.part, c = f.a.man, X = (c[0] + c[2] / 2 - crop[0]) / crop[2] * 2 - 1, Z = 1 - (c[1] + c[3] / 2 - crop[1]) / crop[3] * 2, w = c[2] / crop[2] * s[2], h = c[3] / crop[3] * s[3], x0 = s[0] + X * s[2], z0 = s[1] + Z * s[3], e = R.man.eye, y1 = o.Ys - R.man.d, q = (y1 - e[1]) / (o.Ys - e[1]), l = R.lift, x1 = e[0] + (x0 - e[0]) * q, z1 = e[2] + (z0 - e[2]) * q; U.man = { y: ys - .012 - R.man.d * l, at: [mix(x0, x1, l), mix(z0, z1, l), w * mix(1, q, l), h * mix(1, q, l)] }; }
    if (R.slat) { const a = R.slat, n = a.n; DPD ||= K.tex(16, 1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST, new Uint8Array(16).fill(255)); const D8 = new Uint8Array(16).fill(255); for (let i = 0; i < 16; i++) { const j = Math.min(n - 1, Math.floor((i + .5) / 16 * n)); D8[i] = Math.round(255 * cl((ys - a.off[j] * a.spread - o.prj[1]) / (ys - o.prj[1]))); } gl.bindTexture(gl.TEXTURE_2D, DPD); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 16, 1, gl.RED, gl.UNSIGNED_BYTE, D8); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
  }
  let DPD = null;
  const common = (M, clip, t, e) => ({ M, FT: FT.t, NZ, scr: U.s, prj: U.prj, eye: e, sky: R.sky, clip, time: t, leak: [U.o.prj[0], U.o.prj[1] - 1.05, U.o.prj[2] - .1, .10 * U.lamp], type: R.ink, tl: R.tl, eyeg: R.eyeg });
  // opak sahne. VP: dunya -> ekran (aynada da ayni)
  function solidScene(VP, refl, t) {
    const M = K.mul(VP, world[U.k]), e = refl ? [U.eye[0], U.eye[1], -2 * .03 - U.eye[2]] : U.eye, clip = refl ? -.34 : -9, C = common(M, clip, t, e);
    use('hall', { ...C, F: U.ft, crop: U.crop, wide: R.wide, clean: R.clean, low: refl ? 1 : 0, L: U.o.L }); let m = HALL[U.k]; gl.bindVertexArray(m.a); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0);
    if ((R.wide < 1 || R.back < 1) && !R.slat) { const w = R.wide; if (w > 0) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 - w); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } gl.bindVertexArray(empty); use('scr', { ...C, F: U.ft, crop: U.crop, gain: U.gain * (refl ? 1 : 1 - .985 * (R.sus ?? R.hush)), edge: sm(R.back * 3) * (R.kenar ?? 1), flat1: U.man ? 0 : 1, man: U.f.a.man || NIL4, manc: U.f.a.manc || NIL4 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (w > 0) gl.disable(gl.BLEND); }
    if (R.slat) { const a = R.slat; gl.bindVertexArray(empty); use('slat', { ...C, F: U.ft, crop: U.crop, gain: U.gain, off: a.f32, n: a.n, spread: a.spread, turn: a.turn, base: a.base }); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, a.n); }
    machine(C, t); if (SEAT[U.k]) { const s = SEAT[U.k]; use('obj', { ...C, X: I4, lo: s.lo, ex: s.ex, sc: [1, 1, 1], seat: 1, on: 0 }); gl.bindVertexArray(s.a); gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, s.c); }
    for (const w of R.type) if (w.m && w.an[0] > 0 && w.an[2] < 1 && w.y > e[1] - .4) { use('type', { ...C, X: w.X, clip: Math.max(refl ? -.05 : -9, w.clip ?? -9), deep: w.deep ?? .14, sink: w.sink ?? 1.5, n0: w.m.c, an: w.an, ink: w.ink || R.ink, glow: w.glow ?? 1, dim: w.dim ?? 1 }); gl.bindVertexArray(w.m.a); gl.drawElements(gl.TRIANGLES, w.m.n, w.m.t, 0); }
    gl.bindVertexArray(empty);
  }
  const NIL4 = [0, 0, 0, 0];
  function person(VP, refl) { if (!U.man || !U.f.a.manc) return; const M = K.mul(VP, world[U.k]); gl.bindVertexArray(empty); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use('man', { M, F: U.f.a.tex, at: U.man.at, y: U.man.y, manc: U.f.a.manc, gain: U.gain, clip: refl ? -.03 : -9, a: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.depthMask(true); }
  function machine(C, t) { if (R.back < .12 || U.o.prj[1] < 0) return; const [x, y] = U.o.prj, ox = x, oy = y - .615; gl.vertexAttrib4f(4, 0, 0, 0, 0); const D = (m, X, sc = [1, 1, 1]) => { use('obj', { ...C, X, lo: m.lo, ex: m.ex, sc, seat: 0, on: U.lamp }); gl.bindVertexArray(m.a); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
    D(P.projektor, turnX(0, ox, oy, 0)); const a = R.reel, q = cl(R.used ?? .35), r1 = Math.sqrt(mix(.30 ** 2, .10 ** 2, q)), r2 = Math.sqrt(mix(.10 ** 2, .30 ** 2, q)); D(P.makara, turnX(a / Math.max(.12, r1) * .2, ox - .035, oy + .34, 2.10)); D(P.makara, turnX(a / Math.max(.12, r2) * .2, ox - .035, oy - .44, 2.02)); D(P.film, turnX(0, ox - .035, oy + .34, 2.10), [1, r1, r1]); D(P.film, turnX(0, ox - .035, oy - .44, 2.02), [1, r2, r2]); }
  const rect = () => { const o = U.o, a = toW(U.k, [-o.w / 2, .0, 0]), b = toW(U.k, [o.w / 2, o.L, 0]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  function airs(VP, refl, t) { // saydamlar: huzme, toz, mercek
    if (U.lamp < .01 || R.beam <= 0) return; const M = K.mul(VP, world[U.k]), e = refl ? [U.eye[0], U.eye[1], -.06 - U.eye[2]] : U.eye; gl.bindVertexArray(empty); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const D = U.ys - U.prj[1], w = e[1] - U.prj[1], g = (i, z) => ((U.prj[i] - U.s[z]) * w + (e[i] - U.prj[i]) * D) / U.s[z + 2], inn = w > -.05 && Math.abs(g(0, 0)) < w + .05 * 0 + .22 * D / U.s[2] && Math.abs(g(2, 1)) < w + .22 * D / U.s[3];
    if (inn) gl.disable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace((inn ? 1 : 0) ^ (refl ? 1 : 0) ? gl.FRONT : gl.BACK);
    use('beam', { M, FT: FT.t, NZ, DP: R.slat ? DPD : ONE, cols: R.slat ? 1 : 0, scr: U.s, prj: U.prj, eye: e, k: R.beam * U.lamp, time: t, fr: K.frameNo() % 64, N: refl ? 7 : small ? 11 : 20 }); gl.drawArrays(gl.TRIANGLES, 0, 36); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
    if (!refl) { use('mote', { M, FT: FT.t, scr: U.s, prj: U.prj, eye: e, time: t, px: st.px, a: R.dust * U.lamp }); gl.drawArrays(gl.POINTS, 0, small ? 160 : 420); }
    use('orb', { M, rt: rl(st.cam.r), ut: refl ? [0, 0, 1] : rl(st.cam.u) }); const front = cl((e[1] - U.prj[1]) * 2 + .35, .16, 1), lens = [U.prj[0], U.prj[1] + .03, U.prj[2]]; set({ at: lens, sz: .62, col: [1.5 * front * U.lamp, 1.05 * front * U.lamp, .62 * front * U.lamp] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); set({ at: [U.prj[0], U.prj[1] - .92, U.prj[2] - .12], sz: .85, col: [.11 * U.lamp, .048 * U.lamp, .014 * U.lamp] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND); gl.depthMask(true);
  }
  const rl = d => dirL(U.k, d);
  const inside = { mirror(VP, t) { solidScene(VP, true, t); person(VP, true); airs(VP, true, t); }, draw(VP, t, rf) { solidScene(VP, false, t); K.water(VP, t, rect(), rf); person(VP, false); airs(VP, false, t); } };
  // kapidan gorunus: film perdesinin yerinde acilan bosluk (sablon tamponu)
  function portal(VP, refl, t, rf) {
    const M = K.mul(VP, world[U.k]); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.bindVertexArray(empty); use('gate', { M, wh: [U.f.w, U.f.h + .06] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.depthFunc(gl.ALWAYS); use('far'); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LEQUAL);
    solidScene(VP, refl, t); if (!refl) K.water(VP, t, rect(), rf); person(VP, refl); airs(VP, refl, t); gl.disable(gl.STENCIL_TEST);
  }
  function overlay() { if (R.over <= .001 || !R.k) return; const f = films[R.k], b = R.mixb >= 1 && f.b.ready; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(empty); use('over', { F: b ? f.b.tex : f.a.tex, crop: R.view || [0, 0, 1, 1], part: b ? 1 : f.a.part || 1, man: !b && f.a.man || NIL4, manc: !b && f.a.manc || NIL4, gain: st.film, a: 1 - R.over }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }

  // --- sahneleme: her salonun kamera yolu ve olaylari. r: 0 kemerin onu, 1 filmin icinden cikis
  const D = Math.PI / 180, ease = x => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); }, seg = (x, a, b) => ease((x - a) / (b - a)), bump = (x, a, b, c, d) => seg(x, a, b) * (1 - seg(x, c, d));
  const track = L => { const n = L.length, m = L.map((k, j) => { const a = L[Math.max(0, j - 1)], b = L[Math.min(n - 1, j + 1)]; return k.slice(1).map((_, i) => (b[i + 1] - a[i + 1]) / (b[0] - a[0]) * (j === 0 || j === n - 1 ? .25 : 1)); }); return x => { let j = 0; while (j < n - 2 && x > L[j + 1][0]) j++; const h = L[j + 1][0] - L[j][0], u = cl((x - L[j][0]) / h), v = u * u, w = v * u; return L[j].slice(1).map((a, i) => (2 * w - 3 * v + 1) * a + (w - 2 * v + u) * h * m[j][i] + (3 * v - 2 * w) * L[j + 1][i + 1] + (w - v) * h * m[j + 1][i]); }; };
  const wallL = (x, y, z, k) => new Float32Array([0, k, 0, 0, -k, 0, 0, 0, 0, 0, k, 0, x, y, z, 1]), wallR = (x, y, z, k) => new Float32Array([0, -k, 0, 0, k, 0, 0, 0, 0, 0, k, 0, x, y, z, 1]), flat = (x, y, z, k) => new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, x, y, z, 1]);
  const fv = (v, h, q) => { const f = 2 * Math.atan(Math.tan(h / 2 * D) / q.asp) / D; return q.asp < .85 ? f : Math.max(v, f); }, fill = (s, f, q) => { const t = Math.tan(f / 2 * D); return Math.min(s[3] / t, s[2] / (t * q.asp)); }; // perde kareyi tam doldursun
  // satiri ikiye boler: iki nokta varsa oradan, yoksa en dengeli bosluktan. Genis ekranda iki parca koridorun iki yanina, dik ekranda ust uste durur
  const halves = s => { const w = s.split(' '); if (w.length < 2) return [s]; let b = w.findIndex(x => x.endsWith(':')) + 1, bd = 1e9; if (!b || b === w.length) for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; b = i; } } return [w.slice(0, b).join(' '), w.slice(b).join(' ')]; };
  const get = (s, set1 = 'harf') => words(set1 + s, () => word(s, set1, set1 === 'harf' ? .015 : -.02));
  const line = (s, y, on, off, q, o = {}) => { if (!s || on <= 0 || off >= 1) return []; const P = (o.one ? [s] : halves(s)).map(x => get(x)), n = P.length, z = o.z ?? .30, cx = o.cx ?? 0, hw = o.hw ?? 6.7, gap = o.gap ?? .9, an = i => [cl(on * (1 + .55 * (n - 1)) - .55 * i), 2.4, off, 1.1];
    if (q.m || n < 2) { const c = Math.min(q.m ? o.capm ?? .62 : o.cap ?? .7, 2 * (q.m ? o.hwm ?? 2.5 : hw) / Math.max(...P.map(p => p.w))); return P.map((m, i) => { const k = n - 1 - i, z1 = o.fix ? z + k * 1.36 * c : (z + k * 1.36) * c; return { m, y, X: flat(cx - m.w * c / 2, y, z1, c), an: an(i), sink: o.fix ? 1.62 : 1.5 + z + k * 1.36, clip: o.fix ? z1 - .30 * c : undefined }; }); }
    const c = Math.min(o.cap ?? .7, o.fix ? (hw - gap) / Math.max(P[0].w, P[1].w) : (hw - gap) * 2 / (P[0].w + P[1].w)), dx = cx + (o.fix ? 0 : (P[0].w - P[1].w) * c / 2); return P.map((m, i) => ({ m, y, X: flat(dx + (i ? gap : -gap - m.w * c), y, o.fix ? z : z * c, c), an: an(i), sink: o.fix ? 1.62 : 1.5 + z, clip: o.fix ? z - .30 * c : undefined })); }; // perdenin yanindaki yazi sudan degil, kendi cizgisinin arkasindan kayarak cikar: rakamlarin onunden gecmez
  // harf sudan cikarken halkalar
  const was = {}; function splash(k) { for (const w of R.type) { if (w.clip !== undefined) continue; const id = k + w.m.w.toFixed(3) + w.X[12].toFixed(2), n = w.m.xs.length, a = w.an[0] * (1 + w.an[1]) - .22, c = cl(Math.ceil(a / w.an[1] * n), 0, n), l = was[id] ?? c; if (c !== l && Math.abs(c - l) < 9) for (let i = Math.min(c, l); i < Math.max(c, l); i++) { const p = toW(k, [w.X[12] + w.m.xs[i] * w.X[0], w.X[13], 0]); K.poke(p[0], p[1], .05, .010); } was[id] = c; } }
  const glowAt = (L, y, k = 1.2) => { let a = 0; for (const w of L) a = Math.max(a, w.an[0] * (1 - w.an[2])); return [0, y - .7, 1.0, k * a]; };
  const enterWay = (q, a, fm, y1) => [[0, ...a], [.10, a[0], y1, 1.14, 0, .8, mix(a[5], fm, .5), a[6] * .55, a[7] * .5]];
  const ACT = {
    // Ayin Mumu: kirmizi koltuklu sinema
    N: {
      way(q, a, s) { const Y = PLAN.N.Ys, W = q.wide, f = fv(46, 40, q), d = fill(s, f, q) * .965, fm = fv(60, 43, q); return [...enterWay(q, a, fm, -8.2), [.20, -.34 * W - .1, -2.6, 1.16, -2 * W, 2.4, fm, a[6] * .1, a[7] * .1], [.31, -.56 * W - .16, 2.0, 1.22, -4 * W, 3.0, fm, 0, 0], [.44, -.24, 7.0, 1.42, .6, 3.8, fm, 0, 0], [.60, -.05, 11.6, 2.25, .6, 3.4, mix(fm, f, .35), 0, 0], [.78, 0, mix(11.6, Y - d, .62), 3.5, 0, 2.2, mix(fm, f, .75), 0, 0], [.92, 0, Y - d - .7, s[1] - .3, 0, .6, f, 0, 0], [1, 0, Y - d, s[1], 0, 0, f, 0, 0]]; },
      play(r, q) { R.back = seg(r, .012, .30); R.beam = .0125 * (1 - seg(r, .84, .97)); R.dust = 1 - seg(r, .84, .97);
        const a = line(q.text[0], 9.6, seg(r, .09, .22), q.m ? seg(r, .32, .41) : seg(r, .36, .46), q, { cap: .72, capm: .50, hw: 5.2, hwm: 2.1, gap: .80, z: .22, cx: -.5 * q.wide }), b = line(q.text[1], 21.6, seg(r, .38, .52), q.m ? seg(r, .66, .76) : seg(r, .70, .80), q, { cap: .84, hw: 6.0, hwm: 2.7, capm: .66, one: !q.m, z: 1.15 });
        R.type = [...a, ...b]; R.tl = r < .42 ? glowAt(a, 9.6, 1.6) : glowAt(b, 21.6, 1.6); }
    },
    // Aydinlikevler: film uc katman. Arkada bina, ortada yil, onde sunucu. Kaydirdikca bina yukselir
    W3: {
      way(q, a, s) { const Y = PLAN.W3.Ys, W = q.wide, f = fv(46, 40, q), d = fill(s, f, q) * .965, fm = fv(58, 43, q), hi = mix(s[1], s[1] + s[3] - 1.60, W), f2 = fv(50, 42, q); return [...enterWay(q, a, fm, -6.6), [.19, -.30 * W, -2.4, 1.16, -1.5 * W, 2.6, fm, a[6] * .1, a[7] * .1], [.30, -.50 * W, 1.8, 1.24, -2.5 * W, 4.2, fm, 0, 0], [.44, -.12 * W, 5.4, 1.45, -.5 * W, 6.8, mix(fm, f2, .6), 0, 0], [.62, .10 * W, 7.9, 1.75, .3 * W, 8.6, f2, 0, 0], ...(W > .5 ? [[.73, 0, 10.9, 3.30, 0, 9.4, f2, 0, 0], [.80, 0, 13.0, 4.50, 0, 8.0, f2, 0, 0], [.87, 0, 13.7, 4.85, 0, 7.2, f2, 0, 0], [.94, 0, Math.min(16.0, Y - d - .9), 6.30, 0, 3.6, mix(f2, f, .6), 0, 0]] : [[.78, 0, 10.6, 2.6, 0, 7.4, f2, 0, 0], [.91, 0, Y - d - 1.3, s[1] - .5, 0, 1.4, f, 0, 0]]), [1, 0, Y - d, hi, 0, 0, f, 0, 0]]; },
      play(r, q) { R.back = seg(r, .012, .30); R.lift = seg(r, .10, .36) * (1 - seg(r, .58, q.m ? .80 : .73)); R.man = { d: 3.0, eye: [0, 6.6, 1.55] }; R.beam = .0070 * (1 - seg(r, .82, .95)); R.dust = 1 - seg(r, .82, .95);
        const a = line(q.text[0], 7.8, seg(r, .09, .21), seg(r, .29, .37), q, { cap: .56, capm: .42, hw: 3.9, hwm: 1.8, gap: .85, z: .22, cx: -.35 * q.wide }), b = q.m ? line(q.text[1], 17.5, seg(r, .40, .52), seg(r, .72, .80), q, { capm: .46, hwm: 1.80, fix: 1, z: 7.55 }) : line(q.text[1], 18.4, seg(r, .38, .50), seg(r, .66, .75), q, { cap: .40, hw: 5.5, gap: 2.8, fix: 1, z: 4.7 });
        // yillar: 20 solda, 26 > 27 > 28 sagda. Degisen rakam suya iner, yenisi yukselir
        const t = q.ft, c = q.m ? 1.22 : 2.55, g = q.m ? .62 : .98, y = PLAN.W3.Ys - 1.45, up = seg(r, .28, .40), dn = seg(r, .70, .80), dg = (ch, x, on, off) => { const m = get(ch, 'rakam'); return { m, y, X: flat(x, y, .05 * c, c), an: [on, 0, off, 0], sink: 1.25, deep: .20 }; }, w = get('2', 'rakam').w * c * .985, yr = [[-.1, 1.75], [1.75, 4.15], [4.15, 99]];
        const D = up <= 0 || dn >= 1 ? [] : [dg('2', -g - 2 * w, cl(up * 1.6), dn), dg('0', -g - w, cl(up * 1.6 - .2), dn), dg('2', g, cl(up * 1.6 - .4), dn), ...['6', '7', '8'].map((ch, i) => { const [p, e] = yr[i], on = i ? sm((t - p + .25) / .55) : cl(up * 1.6 - .6), off = Math.max(dn, i < 2 ? sm((t - e + .55) / .50) : 0); return on > 0 && off < 1 ? dg(ch, g + w, on, off) : null; }).filter(Boolean)];
        R.type = [...a, ...D, ...b]; R.tl = D.length ? [0, y - 1.6, 1.6, 2.6 * cl(up) * (1 - dn)] : glowAt(a, 7.8, 1.3); }
    },
    // Iletisim: yakinda. Goruntu suda duran dilimlere bolunur, sonunda tek filme toplanir
    W2: {
      way(q, a, s) { const Y = PLAN.W2.Ys, W = q.wide, f = fv(46, 40, q), d = fill(s, f, q) * .965, fm = fv(58, 43, q); return [...enterWay(q, a, fm, -6.6), [.19, -.30 * W, -2.4, 1.16, -1.5 * W, 2.4, fm, a[6] * .1, a[7] * .1], [.31, -1.0 * W - .1, 1.6, 1.24, -5 * W, 4.0, fm, 0, 0], [.46, -2.5 * W - .5, 5.2, 1.5, -11 * W - 1.5, 6.2, fm, 0, 0], [.62, -1.1 * W - .2, 7.9, 1.9, -5 * W, 5.6, mix(fm, f, .4), 0, 0], [.80, 0, mix(7.9, Y - d, .56), 2.8, 0, 3.4, mix(fm, f, .8), 0, 0], [.92, 0, Y - d - .6, s[1] - .25, 0, .5, f, 0, 0], [1, 0, Y - d, s[1], 0, 0, f, 0, 0]]; },
      play(r, q) { R.back = seg(r, .012, .29); const n = q.m ? 5 : 9, S = OFF[n], sp = seg(r, .20, .40) * (1 - seg(r, .50, .66)); R.slat = r > .17 && r < .84 ? { n, off: S.a, f32: S.f, spread: sp, turn: .62 * bump(r, .19, .30, .32, .46) + .16 * sp, base: mix(1.6, -.3, seg(r, .17, .24)) } : null; R.beam = .0120 * (1 - seg(r, .84, .97)); R.dust = 1 - seg(r, .84, .97);
        const a = line(q.text[0], 8.2, seg(r, .09, .22), q.m ? seg(r, .33, .41) : seg(r, .31, .40), q, { cap: .62, hw: 4.0, one: !q.m, capm: .48, hwm: 1.95, z: .24, cx: -.72 * q.wide }), b = line(q.text[1], 17.4, q.m ? seg(r, .50, .59) : seg(r, .56, .68), q.m ? seg(r, .75, .83) : seg(r, .79, .87), q, { cap: 1.0, capm: .56, hw: 3.6, hwm: 2.0, one: true, z: .30 }); R.type = [...a, ...b]; R.tl = r < .5 ? glowAt(a, 8.2, 1.4) : glowAt(b, 17.4, 1.8); }
    },
    // Gevher Nesibe: film perdeye sigmaz, butun odaya yayilir
    E3: {
      way(q, a, s) { const Y = PLAN.E3.Ys, W = q.wide, f = fv(46, 40, q), d = fill(s, f, q) * .965, fm = fv(62, 45, q); return [...enterWay(q, a, fm, -6.2), [.20, 0, -2.0, 1.2, 0, 3.0, fm, a[6] * .1, a[7] * .1], [.34, 0, 1.5, 1.35, 0, 5.4, fm, 0, 0], [.56, 0, 4.6, 1.6, 0, 6.2, fm, 0, 0], [.76, 0, mix(4.6, Y - d, .55), 2.3, 0, 4.4, mix(fm, f, .6), 0, 0], [.92, 0, Y - d - .7, s[1] - .3, 0, .7, f, 0, 0], [1, 0, Y - d, s[1], 0, 0, f, 0, 0]]; },
      play(r, q) { R.back = seg(r, .012, .30); R.wide = seg(r, .08, .30); R.mixb = q.b ? seg(r, .05, .20) : 0; R.lamp = 1 - R.wide; R.beam = 0; R.eyeg = .5; R.clean = seg(r, .62, .90);
        const c = q.m ? .98 : 1.66, g = q.m ? .03 : .72, y = q.m ? 9.8 : 9.0, on = seg(r, .20, .34), off = seg(r, .51, .62), [l, h] = [q.text[0]?.slice(0, 2), q.text[0]?.slice(2)], A = l && get(l, 'rakam'), B = h && get(h, 'rakam'); R.type = A && on > 0 ? [{ m: A, y, X: flat(-g - A.w * c, y, .05 * c, c), an: [on, .5, off, .4], sink: 1.25, deep: .2, glow: .80 }, { m: B, y, X: flat(g, y, .05 * c, c), an: [cl(on * 1.2 - .2), .5, off, .4], sink: 1.25, deep: .2, glow: .80 }] : []; R.tl = [0, y - 1.4, 1.4, 2.0 * on * (1 - off)]; }
    }
  };
  const OFF = {}; for (const [n, a] of [[9, [1.4, 5.6, 2.8, 7.6, .4, 6.4, 3.6, 8.2, 2.2]], [5, [2.0, 6.4, .6, 7.8, 3.8]]]) { const f = new Float32Array(16); f.set(a); OFF[n] = { a, f }; }
  const ways = {};
  function room(k, q) { // q: r, T, dt, asp, m (dik ekran), wide, stop {e,y,p,f,s}, text, ft, fl
    R.as = q.oda?.as || 0; if (!q.oda) { R.kes = null; R.kenar = R.sus = undefined; } const A = ACT[k], S = dim(k), key = k + q.asp.toFixed(3) + S.join() + q.stop.e.join(); if (ways.k !== key) { ways.k = key; const l = toL(k, q.stop.e); ways.f = track(A.way(q, [...l, q.stop.y - DIR[k], q.stop.p, q.stop.f, ...q.stop.s], S)); }
    const c = ways.f(q.r); R.k = k; R.on = q.on ?? 1; R.mode = q.r <= 0 ? 0 : c[1] > -.03 ? 2 : 1; R.over = 0; R.reel += q.dt * 2.6; R.used = q.fl ? q.ft / q.fl : .4; R.wide = 0; R.man = R.slat = null; R.lift = 0; R.lamp = 1; R.eyeg = 1; R.clean = 0; R.mixb = 0; R.type = []; R.tl = [0, 8, 2, 0]; A.play(q.r, q, S); if (!q.dry) splash(k);
    if (q.oda) { R.wide = 0; R.lamp = 1; R.mixb = q.oda.mix; R.kes = q.oda.kes; R.kenar = q.oda.kenar; R.sus = q.oda.sus; if (k === 'E3') { R.eyeg = 1; R.beam = 0; } } /* tek salon sayfasi: perdede once kapinin filmi, sonra asil film */
    R.hush = q.v || 0; if (R.hush > 0) { const v = R.hush; for (const w of R.type) w.an = [w.an[0], w.an[1], Math.max(w.an[2], v), w.an[3]]; if (R.lamp > .5) { R.beam = mix(R.beam, .0022, v); R.dust = Math.max(R.dust, v); } R.back = Math.max(R.back, v); R.clean = Math.max(R.clean, v); R.eyeg *= 1 + 1.4 * v; R.tl[3] *= 1 - v; if (R.wide) R.on *= 1 - .72 * v; }
    if (q.r > .7) R.view = view(k, c, q); return { e: toW(k, c), y: c[3] + DIR[k], p: c[4], f: c[5], s: [c[6], c[7]] };
  }
  const view = (k, c, q) => { const s = dim(k), hh = (PLAN[k].Ys - c[1]) * Math.tan(c[5] / 2 * D), hw = hh * q.asp; return [(c[0] - hw - s[0] + s[2]) / (2 * s[2]), 1 - (c[2] + hh - s[1] + s[3]) / (2 * s[3]), hw / s[2], hh / s[3]]; };
  // salondan cikinca film karenin tamaminda kalir, karanliklarindan acilir. t: 0..1
  function leave(k, q, t) { if (t >= 1) { R.over = 0; R.mode = 0; R.k = null; return; } if (ways.k == null || !ways.k.startsWith(k) || R.k !== k) room(k, { ...q, r: 1 }); const v = view(k, ways.f(1), q), z = 1 - .10 * t; R.k = k; R.mode = 0; R.view = [v[0] + v[2] * (1 - z) / 2, v[1] + v[3] * (1 - z) / 2, v[2] * z, v[3] * z]; R.over = 1 - t; }
  // salonda izlerken goz perdenin karsisina oturur: oynaticidaki goruntu tam perdenin ustune gelir. r: ekrandaki yeri [sol, ust, en, boy] (0..1)
  const seat = (k, q, r) => { const s = dim(k), o = PLAN[k], f = q.m ? 58 : 42, t0 = Math.tan(f / 2 * D), d0 = Math.max(s[3] / (r[3] * t0), s[2] / (r[2] * t0 * q.asp)), d = Math.min(o.Ys - .9, d0), t = t0 * d0 / d /* oda kisa kalirsa mercek acilir, perde yine tam yerine oturur */, z = o.seats ? 1.22 : 1.75; return { e: toW(k, [s[0], o.Ys - d, z]), y: DIR[k], p: 0, f: 2 * Math.atan(t) / D, s: [2 * r[0] + r[2] - 1, 1 - 2 * r[1] - r[3] - (s[1] - z) / (d * t)] }; };
  // bakilan yer perdenin (genis salonda butun odanin) icinde mi
  const aim = (k, d) => { if (R.wide > .5) return true; const e = toL(k, st.eye), v = dirL(k, d), s = dim(k); if (v[1] <= 1e-3) return false; const t = (PLAN[k].Ys - e[1]) / v[1]; return Math.abs(e[0] + v[0] * t - s[0]) < s[2] * 1.04 && Math.abs(e[2] + v[2] * t - s[1]) < s[3] * 1.04; };
  const off = () => { R.as = 0; R.kes = null; R.kenar = R.sus = undefined; R.k = null; R.mode = 0; R.over = 0; R.hush = 0; };
  // salonun parcalari onceden, birer birer kurulur (avlu.js bos karelerde cagirir): iceri girerken takilma olmaz
  const prep = (k, t, m) => [() => hall(k), ...(k === 'E3' ? [[t[0]?.slice(0, 2), 'rakam'], [t[0]?.slice(2), 'rakam']] : [...(k === 'W2' && !m ? [t[0]] : halves(t[0] || '')), ...(k === 'W2' || k === 'N' && !m ? [t[1]] : halves(t[1] || '')), ...(k === 'W3' ? [...'20678'].map(c => [c, 'rakam']) : [])]).map(x => Array.isArray(x) ? x : [x]).filter(x => x[0]).map(x => () => get(...x))];
  return { R, PLAN, rect, room, leave, prep, seat, aim, dim, off, ready, portal, inside, overlay, word, words, toW, toL, world, hall, J, DIR };
}
