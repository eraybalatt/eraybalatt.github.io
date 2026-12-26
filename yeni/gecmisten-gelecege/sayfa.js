// Gecmisten Gelecege: tek tuval. Film karanlikta durur, ziyaretcinin alevi nereye duserse orasi gorunur.
// Kaydirma haberi elden ele tasir: her gecis, isigin durdugu yerden yanan bir cephe. WebGL2 yoksa ya da hareket azaltilmissa sayfa duz haliyle kalir.
import { frozen, pauser } from '/yeni/avlu/player.js';

const root = document.documentElement, main = document.querySelector('.yol'), cam = main.querySelector('.cam'), cv = cam.querySelector('canvas');
const here = new URL('m/', import.meta.url).href, $$ = q => [...main.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* Sahneler. l: genis kirpim, s: telefon kirpimi. yer: resmin ekrandaki kaymasi (genislik orani). yol: bosta isigin gezdigi noktalar (resim uv).
   oz: sahnenin kendi isigi, koz: resmin icindeki ates ve lambalarin kendi parlamasi, r: isik havuzunun boyu. */
const SC = [
  { n: 'ates', oz: 1, koz: 0, r: 1, l: { yer: .07, yol: [[.475, .42]] }, s: { fx: .49, yol: [[.49, .42]] } },
  { n: 'kus', oz: 0, koz: 0, r: 1.02, kiz: 0, l: { yer: .02 }, s: {}, kus: 1 },
  { n: 'atli', oz: 0, koz: 0, r: 1.08, kiz: 0, l: { yer: .06, yol: [[.31, .42], [.45, .4], [.66, .4], [.44, .58], [.28, .5]] }, s: { fx: .52, yol: [[.56, .42], [.66, .5], [.42, .6], [.48, .36]] } },
  { n: 'han', oz: 0, koz: 0, r: .96, l: { yer: .08, yol: [[.42, .55], [.54, .4], [.46, .62], [.3, .62]] }, s: { fx: .5, h: .53, yol: [[.52, .55], [.66, .46], [.42, .66]] } },
  { n: 'matbaa', oz: 0, koz: .25, r: 1, l: { yer: .05, yol: [[.4, .42], [.5, .62], [.68, .36], [.36, .7]] }, s: { fx: .5, h: .6, yol: [[.42, .45], [.62, .36], [.36, .66]] } },
  { n: 'radyo', oz: 0, koz: 1.1, r: 1, l: { yer: .02, asa: .075, yol: [[.78, .2], [.62, .42], [.34, .4], [.72, .5]] }, s: { fx: .52, yol: [[.62, .22], [.36, .42], [.66, .56]] } },
  { n: 'kapi', oz: 1, koz: 0, r: .92, kapi: 1, l: { yer: 0, yol: [[.44, .5], [.42, .3], [.57, .42], [.56, .62]] }, s: { fx: .5, h: .7, yol: [[.36, .5], [.4, .28], [.64, .42]] } }];
// guvercinin yeri, 6 karede bir (genis kirpim uv'si)
const KUS = [[.265, .56], [.267, .48], [.283, .47], [.304, .48], [.37, .44], [.417, .44], [.478, .4], [.526, .35], [.56, .32], [.598, .27], [.598, .28], [.604, .27], [.583, .27], [.58, .27], [.6, .269], [.603, .266], [.615, .256], [.627, .245], [.637, .235], [.644, .228], [.65, .222], [.656, .217], [.662, .212], [.668, .208], [.675, .203]];
const TUTUS = 2.35, DONGU = 84 / 24, GUC = [1, 1, 1, 1, 1, 1, .2, .6]; // alevin tutustugu an, alev dongusunun basi, her durakta alevin gucu

const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;
uniform vec2 uS,uL,uO,uLb;uniform float uD,uT,uM,uP,uR,uFl,uMx,uHiz,uAc,uKoy,uAy;
uniform vec4 uRa,uRb,uX,uY,uF;uniform vec3 uZ;uniform vec4 uKa,uKb;uniform vec2 uKap;uniform vec4 uKr;uniform float uFa;uniform vec4 uKn;
uniform sampler2D tA,tB,tN,tH,tF,t1,t2;out vec4 o;
vec2 yu(vec2 p){vec2 i=floor(p),f=p-i;return(i+f*f*(3.-2.*f)+.5)/64.;}
float n(vec2 p){return texture(tN,yu(p)).r;}
float fbm(vec2 p){return n(p)*.52+texture(tN,yu(p*2.1+9.3)).g*.29+texture(tN,yu(p*4.3+23.7)).b*.19;}
vec3 lin(vec3 c){return c*c*(.35+.65*c);}
const vec3 W=vec3(1.18,.80,.47);
vec3 sahne(sampler2D t,vec4 r,vec4 k,vec2 p,vec2 kay,float isik,float dalga,float kp){
  vec2 u=(p+kay-r.xy)/r.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);
  float ke=smoothstep(0.,.09,u.x)*smoothstep(0.,.09,1.-u.x)*smoothstep(0.,.06+k.w,u.y)*smoothstep(0.,.14,1.-u.y);
  vec3 s=texture(t,u).rgb,c=lin(s);
  if(kp>.5){ // kapi: kendi isigi videoda, tasi ziyaretcinin alevi yalar
    float g=smoothstep(-.30,.30,(p.x-uL.x)/uS.y);vec3 a=lin(mix(texture(t2,u).rgb,texture(t1,u).rgb,g));
    float X=abs(u.x-.5)*uKr.x,Z=(.757-u.y)*uKr.y;float ic=smoothstep(.05,-.05,Z<2.6?X-1.2:length(vec2(X+.64,Z-2.6))-1.84);if(ic>0.&&u.x>uKn.z){float q=(uKn.w-u.x)*uKn.y;vec2 w=vec2(2.*uKn.z-uKn.w+q*1.137,u.y),z=vec2(uKn.w-q,u.y);a=mix(a,mix(lin(mix(texture(t2,z).rgb,texture(t1,z).rgb,g)),lin(mix(texture(t1,w).rgb,texture(t2,w).rgb,g)),uKn.x),ic);}
    float yy=clamp(u.y,uKr.z,uKr.w);float ds=length(vec2((u.x-uKap.x)*r.z,(u.y-yy)*r.w))/r.w;
    vec3 hale=vec3(.62,.86,1.)*(exp(-ds*26.)*.12+exp(-ds*7.)*.035)*uAc;
    return (c*1.25*(.15+.85*uAc)+a*(isik*1.5+dalga)*W+a*vec3(.5,.85,1.)*.004+hale)*ke;}
  float l=dot(s,vec3(.3,.55,.15));isik*=mix(.72,1.3,smoothstep(.04,.55,l));
  float koz=smoothstep(.42,.9,s.r)*smoothstep(.10,.34,s.r-s.b)*k.y;
  return (c*(isik*W*2.0+dalga*vec3(1.2,.72,.36)*1.7+vec3(.45,.86,1.)*uAy)+c*k.x*(uFl*1.12+isik*.7)+c*koz*uFl)*ke;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uS.y*uD-gl_FragCoord.y)/uD,q=p/uS.y;
  vec2 dl=p-uL;float d=length(dl*vec2(1.,1.06))/uR;
  float e=fbm(q*2.3+vec2(uT*.13,uT*.42))-.5,e2=n(q*6.5+vec2(-uT*.4,uT*1.6))-.5;
  d*=1.+e*.9+e2*.16;
  float havuz=(exp(-d*d*1.75)+.10*exp(-d*1.5))*uP*uFl;
  vec2 tx=abs(p-uX.xy)-uX.zw,ty=abs(p-uY.xy)-uY.zw;float kt=min(length(max(tx,0.))+min(max(tx.x,tx.y),0.),length(max(ty,0.))+min(max(ty.x,ty.y),0.));float orter=mix(1.,mix(.045,1.,smoothstep(2.,122.,kt)),uKoy);
  vec2 hp=vec2(gl_FragCoord.xy)/(uS*uD);float iz=texture(tH,hp).r;iz*=iz;
  vec2 bu=(p-uF.xy)/uF.z;float sicak=exp(-dot(bu,bu)*1.3);
  vec2 kay=(uL-uS*.5)*-.014+vec2(n(q*17.+vec2(0.,uT*5.))-.5,n(q*17.+vec2(31.5,uT*5.6))-.5)*sicak*5.*min(1.,uFa);
  float ma=havuz+iz*.30*uP;
  vec3 A=vec3(0.),B=vec3(0.),c;
  if(uMx<.5){ // sabit
    c=sahne(tA,uRa,uKa,p,kay,ma,0.,uKa.z);
  }else if(uMx<1.5){ // yanan cephe
    vec2 g=(p-uO)/uS.y;float dd=length(g);float nn=(fbm(q*2.6+3.1)-.5)*1.05+(fbm(q*13.+vec2(0.,uT*.1))-.5)*.15;
    float k=uM*(uHiz+.62)-.31-(dd+nn*smoothstep(.0,.35,dd+.1));
    float ic=smoothstep(-.004,.012,k),bas=smoothstep(0.,.05,uM)*smoothstep(1.,.93,uM);
    if(k<.02)A=sahne(tA,uRa,uKa,p,kay,ma,0.,uKa.z)*mix(.12,1.,smoothstep(0.,.13,-k));
    if(k>-.02)B=sahne(tB,uRb,uKb,p,kay,ma,(exp(-pow((k-.13)/.13,2.))*1.0+exp(-max(k,0.)*3.2)*.22)*bas,uKb.z);
    c=mix(A,B,ic);float kr=.16+1.2*smoothstep(.30,.75,n(q*21.+vec2(uT*.7,uT*1.9)));
    c+=(exp(-pow(k/.0075,2.))*vec3(3.1,1.35,.36)*kr+exp(-pow(k/.026,2.))*vec3(.85,.22,.035)*kr+exp(-abs(k)*9.)*vec3(.13,.036,.007))*bas;
  }else{ // isik kisilir, karanliktan yenisi cikar
    c=sahne(tA,uRa,uKa,p,kay,ma,0.,uKa.z)*(1.-smoothstep(.12,.55,uM))+sahne(tB,uRb,uKb,p,kay,ma,0.,uKb.z)*smoothstep(.55,1.,uM);
  }
  float cy=p.y+uZ.z,dg=mix(.16,1.,smoothstep(12.,58.,distance(p,uZ.xy)));c*=mix(1.,orter,.97)*mix(.30,1.,smoothstep(34.,128.,cy))*dg;orter*=mix(.03,1.,smoothstep(40.,120.,cy))*dg;
  // ziyaretcinin alevi: filmin kendi alevi
  if(uFa>.002){vec2 f=vec2(p.x-uF.x,uF.y-p.y)/uF.z;float y=f.y;
    if(y>-.05&&y<1.06){float x=f.x-uLb.x*y*y-(n(vec2(uT*9.,y*3.-uT*7.))-.5)*.10*y;float ux=x/(.40*mix(.42,1.08,smoothstep(0.,.36,y)))+.44;
      if(ux>.02&&ux<.98){float s=uF.w,i0=floor(s),k=mod(i0*7.+floor(i0/12.)*5.,12.);vec2 ta=vec2((k+ux)/12.,1.-y*.96-.035);
        vec3 a=textureLod(tF,ta,0.).rgb;float al=smoothstep(.16,.5,a.r);
        c=mix(c,c*.55,al*al*uFa*orter);c+=lin(a)*al*2.6*uFa*orter;}}
    float h=length((p-uF.xy)/uF.z*vec2(1.,.75)+vec2(0.,.34));c+=vec3(1.,.42,.11)*(exp(-h*h*5.5)*.13+exp(-h*2.4)*.05)*uFa*uFl*orter;}
  c*=1.-.30*smoothstep(.55,1.15,length((p/uS-.5)*vec2(1.05,1.)));
  c=c/(1.+max(c-.72,0.)*.55);c=sqrt(max(c,0.));c=mix(c,c*c*(3.-2.*c),.08);
  float gr=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
  c+=gr*(.012+.034*sqrt(dot(c,vec3(.3))+.0001));
  o=vec4(max(c,vec3(.0431,.0392,.0314)*.9+gr*.006),1.);}`;
// iz: isigin gectigi yer agir agir sogur
const HS = `#version 300 es
precision highp float;uniform sampler2D tP;uniform vec2 uS,uL,uE;uniform float uR,uG,uC;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uE,p=vec2(u.x,1.-u.y)*uS;vec2 t=1./uE;
 float a=texture(tP,u).r*.6+(texture(tP,u+vec2(t.x,0.)).r+texture(tP,u-vec2(t.x,0.)).r+texture(tP,u+vec2(0.,t.y)).r+texture(tP,u-vec2(0.,t.y)).r)*.1;
 float d=length(p-uL)/uR;o=vec4(max(a*uC-.0025,exp(-d*d*4.2)*uG),0.,0.,1.);}`;
// kor: hizi yonunde uzayan kucuk isiklar
const PV = `#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec2 b;uniform vec2 uS;uniform float uB;out vec2 v;out float h;
void main(){vec2 k=vec2(gl_VertexID==1||gl_VertexID>=3&&gl_VertexID!=3?1.:-1.,0.);int i=gl_VertexID;k=vec2(i==1||i==2||i==4?1.:-1.,i==2||i==4||i==5?1.:-1.);
 float s=b.x*uB,l=length(a.zw);vec2 y=l>1.?a.zw/l:vec2(0.,-1.),x=vec2(-y.y,y.x);vec2 p=a.xy+x*k.x*s+y*k.y*(s+min(l*.016,26.)*uB);
 v=k;h=b.y;gl_Position=vec4(p.x/uS.x*2.-1.,1.-p.y/uS.y*2.,0.,1.);}`;
const PF = `#version 300 es
precision highp float;in vec2 v;in float h;uniform float uG;out vec4 o;
void main(){float d=dot(v,v);if(d>1.)discard;float f=pow(1.-d,2.2);vec3 c=mix(vec3(.75,.13,.02),mix(vec3(1.,.5,.12),vec3(1.,.9,.66),smoothstep(.55,1.,h)),smoothstep(0.,.5,h));o=vec4(c*f*smoothstep(0.,.3,h)*uG,1.);}`;

let gl, still = frozen(), dur = false;
const geri = () => { dur = true; root.classList.remove('gl', 'el'); for (const s of SC) s.v?.pause(); };
function basla() {
  gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return geri();
  const prog = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const S = gl.createShader(t); gl.shaderSource(S, s); gl.compileShader(S); if (!gl.getShaderParameter(S, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(S)); gl.attachShader(P, S); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
    const U = {}; for (let i = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(P, i).name; U[n] = gl.getUniformLocation(P, n); } return { P, U }; };
  const G = prog(VS, FS), H = prog(VS, HS), K = prog(PV, PF); if (!G || !H || !K) return geri();
  const doku = (w, h, veri, tekrar) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, veri); const s = tekrar ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  const yukle = (t, k) => { gl.bindTexture(gl.TEXTURE_2D, t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, k); return true; } catch { return false; } };
  const siyah = new Uint8Array([0, 0, 0, 255]), bos = doku(1, 1, siyah);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, NB = 64, nb = new Uint8Array(NB * NB * 4); for (let i = 0; i < nb.length; i++) nb[i] = rnd() * 255;
  const gur = doku(NB, NB, nb, true), alevT = doku(1, 1, siyah), sol = doku(1, 1, siyah), sag = doku(1, 1, siyah);
  const coz = i => i.decode ? i.decode().catch(() => { }) : Promise.resolve();
  const resim = (ad, t, ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => coz(i).then(() => { yukle(t, i); ok?.(); }); i.src = here + ad + '.webp'; };
  resim('alev', alevT);

  // iz icin iki kucuk tampon
  const iz = [0, 1].map(() => ({ t: gl.createTexture(), f: gl.createFramebuffer() })); let izW = 0, izH = 0, izi = 0;
  const izKur = () => { izW = Math.max(48, Math.round(W / 12)); izH = Math.max(48, Math.round(Hh / 12)); for (const z of iz) { gl.deleteTexture(z.t); z.t = doku(izW, izH, null); gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z.t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); };

  // olcu
  let W = 1, Hh = 1, D = 1, kis = 1, dar = false; const bolum = $$('.dr'), darMi = matchMedia('(max-aspect-ratio:1/1)'); let ust = [], boy = [];
  const olc = () => { const w = cam.clientWidth, h = cam.clientHeight; if (!w || !h) return; const yeni = w !== W || h !== Hh; W = w; Hh = h; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.1e6 / (W * Hh))) * kis; const cw = Math.round(W * D), ch = Math.round(Hh * D); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    const y0 = scrollY; ust = bolum.map(b => b.getBoundingClientRect().top + y0); boy = bolum.map((b, i) => (ust[i + 1] ?? ust[i] + b.offsetHeight) - ust[i]); if (yeni || !izW) izKur(); yazan = null; if (dar !== darMi.matches) { dar = darMi.matches; for (const s of SC) birak(s); } };

  // sahne ortami: once duran kare, sonra video
  const birak = s => { s.v?.pause(); s.v?.removeAttribute('src'); s.v?.load(); s.v?.remove(); s.v = null; s.canli = s.hazir = s.istek = s.film = s.duran = s.acik = false; s.kare = null; s.son = -1; };
  const son = (s, ek) => here + s.n + (dar ? '-s' : '') + ek;
  function getir(s, film) {
    if (!s.t) { s.t = doku(1, 1, siyah); s.ar = 1.8; }
    if (!s.istek) { s.istek = true; const i = new Image(); i.decoding = 'async'; const dd = dar; i.onload = () => coz(i).then(() => { if (dd !== dar) return; s.ar = i.naturalWidth / i.naturalHeight; s.kare = i; if (!s.canli && !s.kapi && s.n !== 'ates') { yukle(s.t, i); s.hazir = true; } }); i.src = s.kapi ? here + 'kapi-son' + (dar ? '-s' : '') + '.webp' : son(s, '.webp'); if (s.kapi) { resim('sol' + (dar ? '-s' : ''), sol); resim('sag' + (dar ? '-s' : ''), sag, () => { s.tas = true; }); } }
    if (film && !still && !s.film) { s.film = true; const v = s.v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.loop = !s.kapi && !s.kus && s.n !== 'ates'; v.tabIndex = -1; v.src = son(s, '.mp4'); if (s.n === 'ates') v.addEventListener('ended', () => { v.currentTime = DONGU; if (!still) v.play().catch(() => { }); }); v.addEventListener('error', () => { s.bozuk = true; }); cam.append(v); }
  }
  const oynat = (s, evet) => { const v = s.v; if (!v) return; if (evet && !still) { if (v.paused && !v.ended && !s.sor) { s.sor = true; v.play().then(() => { s.sor = false; }, () => { s.sor = false; s.bozuk = true; }); } } else if (!v.paused) v.pause(); };
  const tazele = s => { const v = s.v; if (!v || v.readyState < 2 || v.seeking || (still && s.duran)) return; if (s.acik) { s.acik = false; v.currentTime = v.duration; return; } const t = v.currentTime; if (t === s.son && s.canli) return; if (yukle(s.t, v)) { s.duran = false; s.son = t; s.canli = true; s.hazir = true; s.ar = v.videoWidth / v.videoHeight; } };

  // durdurulunca her sahne bitmis halinde kalir: alev yanar, kus gorunur, kapi aralik durur. Devam edince kaldigi yerden
  const dursun = s => { if (s.duran || !s.kare) return; if (yukle(s.t, s.kare)) { s.duran = s.canli = s.hazir = true; s.ar = s.kare.naturalWidth / s.kare.naturalHeight; } };
  const durdur = v => { still = v; for (const s of SC) { if (v) { s.v?.pause(); if (s.v && ((s.n === 'ates' && s.v.currentTime < TUTUS + .5) || (s.kus && s.v.currentTime > 4.4))) dursun(s); } else if (s.duran) { s.son = -1; if (s.kapi && g > 5.5) s.acik = true; else { s.duran = false; if (s.n !== 'ates' || !s.v) s.canli = false; } } } };

  // resmin ekrandaki yeri
  const yer = s => { const k = dar ? s.s : s.l, ar = s.ar; if (dar) { let h = Hh * (k.h || .66), w = h * ar; if (w < W * 1.02) { w = W * 1.02; h = w / ar; } const x = clamp(W / 2 - (s.kus ? kusX : k.fx ?? .5) * w, W - w, 0); return [x, Math.max(Hh * (s.kapi ? .02 : .06), Hh * .39 - h / 2), w, h]; }
    let w = Math.max(W, Hh * ar) * (s.kapi ? 1 : 1.03), h = w / ar; return [(W - w) / 2 + k.yer * W, (Hh - h) / 2 + (k.asa || 0) * Hh, w, h]; };
  const kusYeri = t => { const x = clamp(t / 6) * (KUS.length - 1), i = Math.min(KUS.length - 2, x | 0), f = x - i; let a = mix(KUS[i][0], KUS[i + 1][0], f), b = mix(KUS[i][1], KUS[i + 1][1], f); return dar ? [(.335 + a * .6 - .40) / .40, b * .8 / .86] : [a, b]; };
  const kusT = () => { const s = SC[1]; return s.canli && s.v ? s.v.currentTime : 17 / 24; };
  const gezi = (s, t) => { if (s.kus) return kusYeri(kusT()); const Y = (dar ? s.s : s.l).yol, n = Y.length; if (n < 2) return Y[0]; const x = t / 3.4 % n, i = x | 0, f = smooth(.08, .92, x - i), a = Y[i], b = Y[(i + 1) % n]; return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; };

  // isik: ziyaretcinin eli, eli yoksa kendi yolu
  const L = { x: 0, y: 0, vx: 0, vy: 0 }, A = { x: 0, y: 0, vx: 0, vy: 0 }; let el = null, elT = -1e9, elY = 0, dokunus = false, odak = null, kuruldu = false;
  const imlec = e => { if (e.target.closest?.('.pz')) { el = null; return; } if (el && e.type === 'pointermove' && Math.abs(e.clientX - el[0]) + Math.abs(e.clientY - el[1]) < 1.5) return; el = [e.clientX, e.clientY]; elT = performance.now(); elY = scrollY; dokunus = e.pointerType !== 'mouse'; if (e.type === 'pointermove') odak = null; };
  addEventListener('pointermove', imlec, { passive: true }); addEventListener('pointerdown', imlec, { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) { el = [t.clientX, t.clientY]; elT = performance.now(); dokunus = true; } }, { passive: true });
  document.addEventListener('focusin', e => { odak = e.target.matches?.(':focus-visible') && main.contains(e.target) ? e.target : null; });
  const yay = (o, x, y, k, dt) => { const c = 2 * Math.sqrt(k) * .92, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { o.vx += ((x - o.x) * k - o.vx * c) * h; o.vy += ((y - o.y) * k - o.vy * c) * h; o.x += o.vx * h; o.y += o.vy * h; } };

  // kor
  const N = 170, kx = new Float32Array(N * 9), pb = new Float32Array(N * 6), buf = gl.createBuffer(), vao = gl.createVertexArray(), bosV = gl.createVertexArray(); let ki = 0;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, pb.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
  // x y vx vy omur yas boy tohum agirlik
  const kor = (x, y, vx, vy, omur, by, ag = 0) => { const i = ki * 9; ki = (ki + 1) % N; kx[i] = x; kx[i + 1] = y; kx[i + 2] = vx; kx[i + 3] = vy; kx[i + 4] = omur; kx[i + 5] = 0; kx[i + 6] = by; kx[i + 7] = Math.random() * 99; kx[i + 8] = ag; };
  const kivilcim = (x, y, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, h = Hh * (.12 + Math.random() ** 2 * .95); kor(x, y, Math.cos(a) * h * 1.15, Math.sin(a) * h * .8 - Hh * .16, .45 + Math.random() * 1.1, 1 + Math.random() * 1.3, 1); } };

  // sozler
  const soz = $$('.m'); let acik = soz.find(m => m.classList.contains('on')), yazan = null, kutu = [0, 0, 0, 0], kutu2 = null, koy = 0;
  const hangi = (g, p0) => { const i = Math.round(g), u = g - i; if (atla && i === 0) return null; if (Math.abs(u) > .3 && !(i === 7 && u < 0 && u > -.45)) return null; if (i === 0) return u > .12 ? null : p0 < .13 ? soz[0] : p0 > .19 ? soz[1] : acik === soz[0] || acik === soz[1] ? acik : soz[0]; return i === 7 ? soz[8] : soz[i + 1]; };
  const kutuOl = (m, yan) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const c = cam.getBoundingClientRect(), bak = m.matches('.soz') ? [m] : dar || m.matches('.ilk .m') ? [m] : [yan ? m.lastElementChild : m.firstElementChild]; for (const e of bak) { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); x0 = Math.min(x0, b.left); x1 = Math.max(x1, b.right); y0 = Math.min(y0, b.top); y1 = Math.max(y1, b.bottom); } return [(x0 + x1) / 2, (y0 + y1) / 2 - c.top, (x1 - x0) / 2, (y1 - y0) / 2]; };

  // dongu
  let g = null, sonG = 0, O = [0, 0, 1], oncekiY = scrollY, kaydi = -1e9, once = 0, zaman = 0, kare = 0, yavas = 0, ani = 0, ilkVar = false, guc = 0, dogus = performance.now(), gosterim = 0, tutustu = false, vur = 0, bekle = 0, son0 = 1, alt = 0, atla = 0, alevde = 0, dene = 0, dgm = null, kusX = .4;
  const ulas = () => { const y = scrollY; let i = 0; while (i < 7 && y >= ust[i + 1] - 1) i++; const p = clamp((y - ust[i]) / boy[i]); const a = i === 0 ? .52 : .40; return { i, p, t: i === 7 ? 0 : clamp((p - a) / (1 - a)) }; };
  const ciz = now => {
    if (dur) return; requestAnimationFrame(ciz); if (document.hidden) { once = now; return; }
    const dtg = Math.min(.1, (now - once) / 1000 || .016); once = now; const dt = Math.min(.05, dtg); if (!still) zaman += dt; kare++;
    // yavas makinede coz: once cozunurluk
    if (kare > 40) { yavas = mix(yavas, dtg, .04); if (yavas > .0235 && kis > .56 && now - ani > 2500) { ani = now; kis *= .82; yavas = .0166; olc(); } else if (kis < 1 && dene < 3 && yavas < .0175 && now - ani > 5000) { ani = now; dene++; kis = Math.min(1, kis / .82); olc(); } }
    const y = scrollY, dy = y - oncekiY; oncekiY = y; if (Math.abs(dy) > .5) kaydi = now;
    const u = ulas(); let hedef = u.i + u.t; if (now - kaydi > 650) hedef = Math.round(hedef);
    if (g === null) { g = hedef; } if (Math.abs(hedef - g) > 1.15) g = hedef - Math.sign(hedef - g) * .999;
    g += (hedef - g) * (1 - Math.exp(-dt * (now - kaydi > 650 ? 3.2 : 7))); if (Math.abs(hedef - g) < .0015) g = hedef;
    const ia = Math.min(7, Math.floor(g + 1e-6)), m = clamp(g - ia), ib = Math.min(7, ia + 1), sa = SC[Math.min(6, ia)], sb = SC[Math.min(6, ib)], simdi = Math.round(g), s0 = SC[Math.min(6, simdi)];
    getir(sa, true); if (m > 0 || (u.p > .06 && u.i === ia) || now - dogus > 6500) getir(sb, m > 0 || u.p > .06 || now - kaydi > 6500); if (g > 4.5) getir(SC[6], g > 4.9);
    // videolar
    for (const s of SC) if (s.v && !s.kapi) oynat(s, s === sa || (s === sb && m > 0)); const K6 = SC[6];
    if (K6.v) { if (g > 6.3) { if (!K6.v.ended) oynat(K6, true); } else if (g < 6.02 && K6.v.currentTime > 0 && K6.v.readyState > 1) { oynat(K6, false); K6.v.currentTime = 0; } }
    if (still || K6.bozuk) dursun(K6); else if (K6.duran && g < 5.5) K6.duran = K6.acik = false;
    // kus zirvede kaybolunca manzara bos kalir, alev bir an kisilir; o karanlikta klip basa doner
    const KV = SC[1].v; let sonHedef = 1; if (KV && !still) { if (sa !== SC[1] && sb !== SC[1]) { if (KV.currentTime > 0 && KV.readyState > 1) KV.currentTime = 0; bekle = 0; } else if (KV.ended) { bekle ||= now; if (now - bekle > 1500 && m < .02) { sonHedef = 0; if (son0 < .035) { KV.currentTime = 0; bekle = 0; } } } else if (son0 < .5 && KV.currentTime < .06) sonHedef = 0; }
    son0 += (sonHedef - son0) * (1 - Math.exp(-dt * (sonHedef ? 3.6 : 7)));
    tazele(sa); if (sb !== sa && (m > 0 || !sb.canli)) tazele(sb);
    const kt = K6.duran ? 1 : K6.v && K6.v.duration ? K6.v.currentTime / K6.v.duration : 0, kapiAc = smooth(.1, .95, kt);
    // ilk sahnenin videosu gelmezse duran kare
    const F = SC[0], vt = F.v?.currentTime ?? 0; if (sa === F && !F.canli && (F.bozuk || still || now - dogus > 3200)) dursun(F);
    if (!ilkVar && sa.hazir) { ilkVar = true; gosterim = now; }
    if (sa === F && !still && F.v && !F.v.paused) { const r = yer(F), kx0 = r[0] + r[2] * (dar ? .46 : .465), ky0 = r[1] + r[3] * .47; if (vur === 0 && vt > .27) { vur = 1; kivilcim(kx0, ky0, 26); } if (vur === 1 && vt > 1.96) { vur = 2; kivilcim(kx0, ky0, 40); } }
    if (F.duran || vt > TUTUS || g > .02 || simdi > 0) tutustu = true;

    // isik
    const ct = cam.getBoundingClientRect().top; if (dar) kusX += (kusYeri(kusT())[0] - kusX) * (1 - Math.exp(-dt * 3.2));
    const ra = yer(sa), rb = yer(sb), rs = s0 === sa ? ra : rb; const uv = gezi(s0, still ? 0 : zaman), gx = rs[0] + uv[0] * rs[2] + Math.sin(zaman * .7) * 9, gy = rs[1] + uv[1] * rs[3] + Math.sin(zaman * .93 + 1) * 7;
    const elde = el && (still && !dokunus && Math.abs(y - elY) < 40 || !still && now - elT < (dokunus ? 1500 : u.p < .001 && simdi === 0 ? 5200 : 2600)); let hx = clamp(gx, W * .07, W * .93), hy = clamp(gy, Hh * .15, Hh * .74), kk = 9;
    if (elde) { hx = el[0]; hy = el[1] - ct; kk = 120; } else if (odak && !odak.closest('.ilk') && odak.closest('.m.on')) { const b = odak.getBoundingClientRect(); hx = b.right + 34; hy = b.top + b.height / 2 - ct; kk = 20; }
    if (!kuruldu) { kuruldu = true; L.x = A.x = hx; L.y = A.y = hy; } if (!tutustu) { hx = gx; hy = gy; }
    yay(A, hx, hy, kk, dt); yay(L, A.x, A.y - 18, elde ? 70 : 40, dt); root.classList.toggle('el', !!elde && !dokunus && tutustu);
    const pw = mix(GUC[ia], GUC[ib], ia === 5 ? smooth(.1, .6, m) : m) * mix(.02, 1, son0); guc += ((tutustu ? 1 : 0) - guc) * (1 - Math.exp(-dt * 2.6));
    const ti = zaman, tit = still ? 1 : .93 + .07 * Math.sin(ti * 11.3 + Math.sin(ti * 5.1) * 2) * Math.sin(ti * 3.7) + .05 * Math.sin(ti * 23.1 + Math.sin(ti * 13.7)) - .10 * Math.max(0, Math.sin(ti * 1.31 + Math.sin(ti * .77) * 3) - .82) * 4;
    const R0 = Math.min(Hh, W * 1.12) * mix(sa.r, sb.r, m) * (dar ? .50 : .42) * mix(.62, 1, clamp(pw)) * (.97 + .03 * tit);
    if (m > 0 && sonG === 0) O = [L.x, L.y]; sonG = m; O[2] = Math.max(Math.hypot(O[0], O[1]), Math.hypot(W - O[0], O[1]), Math.hypot(O[0], Hh - O[1]), Math.hypot(W - O[0], Hh - O[1])) / Hh;

    // alev: ilk sahnede filmin alevinden ayrilinca gorunur
    const uz = simdi === 0 && sa === F ? smooth(60, 150, Math.hypot(A.x - gx, (A.y - gy) * .5)) : 1, fh = clamp(Hh * .21, 104, 200) * mix(.55, 1, clamp(pw * 1.05)), fa = guc * uz * (alevde += ((elde && tutustu ? 1 : 0) - alevde) * (1 - Math.exp(-dt * (elde ? 9 : 2.2))));
    // kor uret
    if (!still) { const cephe = ia !== 5 && ia !== 6 && m > .03 && m < .97; if (cephe) { const hz = Math.abs(hedef - g) + .02; for (let n = Math.random() < clamp(hz * 9, .12, 1) ? 2 : 0; n--;) { const a = Math.random() * 6.283, rr = (m * (O[2] + .62) - .31 + (Math.random() - .5) * .35) * Hh, x = O[0] + Math.cos(a) * rr, yy = O[1] + Math.sin(a) * rr; if (rr > 0 && x > -20 && x < W + 20 && yy > 0 && yy < Hh + 20) kor(x, yy, (Math.random() - .5) * 60, -30 - Math.random() * 90, 1.2 + Math.random() * 2.4, .9 + Math.random() * 1.3); } }
      if (guc > .6 && Math.random() < dt * (ia === 5 && m > 0 ? 16 : simdi === 6 ? 5 : 3.4)) { const f0 = simdi === 0 && uz < .5; kor(A.x + (Math.random() - .5) * 18, A.y - fh * (f0 ? 1.2 : .6), (Math.random() - .5) * 46 + A.vx * .12, -52 - Math.random() * 74, 1.6 + Math.random() * 3, .8 + Math.random() * 1.1); } }
    let say = 0; for (let i = 0; i < N; i++) { const j = i * 9; if (!(kx[j + 4] > 0)) continue; if (!still) kx[j + 5] += dt; const f = 1 - kx[j + 5] / kx[j + 4]; if (f <= 0) { kx[j + 4] = 0; continue; } if (!still) { const s = kx[j + 7], ag = kx[j + 8]; kx[j + 2] += (Math.sin(zaman * 1.9 + s + kx[j + 1] * .011) * 34 - kx[j + 2] * (ag ? 1.7 : .9)) * dt; kx[j + 3] += (ag ? Hh * .62 - kx[j + 3] * 1.5 : -14 - kx[j + 3] * .35) * dt; kx[j] += kx[j + 2] * dt; kx[j + 1] += kx[j + 3] * dt; } kx[j + 1] -= dy * (.10 + (kx[j + 7] % 1) * .22);
      const o = say++ * 6; pb[o] = kx[j]; pb[o + 1] = kx[j + 1]; pb[o + 2] = kx[j + 2]; pb[o + 3] = kx[j + 3]; pb[o + 4] = kx[j + 6]; pb[o + 5] = f * (.82 + .18 * Math.sin(zaman * 17 + kx[j + 7])); }

    // sozler
    if (atla && (g > .6 || now - Math.max(atla, kaydi) > 700)) atla = 0;
    const h = hangi(g, u.i === 0 ? u.p : 1); if (h !== acik) { acik?.classList.remove('on'); h?.classList.add('on'); acik = h; } if (acik && (acik !== yazan || acik === soz[8])) { yazan = acik; kutu = kutuOl(acik); kutu2 = acik === soz[8] && !dar ? kutuOl(acik, 1) : null; } koy += ((acik ? 1 : 0) - koy) * (1 - Math.exp(-dt * 5));
    const al = dar ? 0 : Math.max(0, Math.round(innerHeight - main.getBoundingClientRect().bottom)); if (al !== alt) { alt = al; root.style.setProperty('--alt', al + 'px'); }

    // iz
    if (say) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pb, 0, say * 6); }
    const eski = iz[izi], yeniI = iz[izi ^= 1]; gl.bindVertexArray(bosV); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, yeniI.f); gl.viewport(0, 0, izW, izH); gl.useProgram(H.P); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, eski.t); gl.uniform1i(H.U.tP, 0); gl.uniform2f(H.U.uS, W, Hh); gl.uniform2f(H.U.uE, izW, izH); gl.uniform2f(H.U.uL, L.x, L.y); gl.uniform1f(H.U.uR, R0); gl.uniform1f(H.U.uG, .85 * guc * clamp(pw)); gl.uniform1f(H.U.uC, Math.pow(.5, dt / .75)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const korCiz = (b, gg) => { if (!say) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(K.P); gl.bindVertexArray(vao); gl.uniform2f(K.U.uS, W, Hh); gl.uniform1f(K.U.uB, b); gl.uniform1f(K.U.uG, gg); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, say); gl.disable(gl.BLEND); gl.bindVertexArray(bosV); }; if (!still) korCiz(22, .02 * mix(sa.kiz ?? 1, sb.kiz ?? 1, m));

    // sahne
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(G.P); const U = G.U; [sa.t || bos, sb.t || bos, gur, yeniI.t, alevT, sol, sag].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); ['tA', 'tB', 'tN', 'tH', 'tF', 't1', 't2'].forEach((n, i) => gl.uniform1i(U[n], i)); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(U.uS, W, Hh); gl.uniform1f(U.uD, cv.height / Hh); gl.uniform1f(U.uT, zaman % 600); gl.uniform1f(U.uM, m); gl.uniform1f(U.uMx, m <= 0 || sa === sb ? 0 : ia === 5 ? 2 : 1); gl.uniform1f(U.uP, guc * pw); gl.uniform1f(U.uR, R0); gl.uniform1f(U.uFl, tit); gl.uniform1f(U.uHiz, O[2]); gl.uniform1f(U.uAc, kapiAc); gl.uniform1f(U.uKoy, koy); gl.uniform1f(U.uAy, .014);
    gl.uniform2f(U.uL, L.x, L.y); gl.uniform2f(U.uO, O[0], O[1]); gl.uniform2f(U.uLb, clamp(-A.vx * .00055, -.5, .5), 0); gl.uniform4fv(U.uRa, ra); gl.uniform4fv(U.uRb, rb); gl.uniform4fv(U.uX, kutu); gl.uniform4fv(U.uY, kutu2 || kutu); gl.uniform4f(U.uF, A.x, A.y + fh * .26, fh, zaman * 13);
    gl.uniform4f(U.uKa, sa.oz, sa.koz, sa.kapi || 0, dar ? .1 : (sa.l.asa || 0) * 1.7); gl.uniform4f(U.uKb, sb.oz, sb.koz, sb.kapi || 0, dar ? .1 : (sb.l.asa || 0) * 1.7); gl.uniform2f(U.uKap, .507, 0); gl.uniform4f(U.uKr, dar ? 5.618 : 10.6, 6.625, .13, .74); gl.uniform1f(U.uFa, fa); const kd = Math.min(1, kt * 45 / 43); gl.uniform4f(U.uKn, 1 - smooth(.2, .96, kt), 156 / (176 - 20 * kd * kd * (1.6 - .6 * kd)), dar ? .4898 : .5016, dar ? .699 : .6125); if (!dgm) dgm = document.querySelector('.pz'); const db = dgm?.getBoundingClientRect(); gl.uniform3f(U.uZ, db ? db.left + db.width / 2 : -999, db ? db.top + db.height / 2 - ct : -999, ct); gl.drawArrays(gl.TRIANGLES, 0, 3); korCiz(1, .95);
    if (ilkVar && now - gosterim > 60) window.READY = true;
  };
  new ResizeObserver(olc).observe(cam); addEventListener('resize', olc); addEventListener('load', olc); document.fonts?.ready.then(() => { yazan = null; olc(); }); olc();
  cv.addEventListener('webglcontextlost', geri); matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', e => { if (e.matches) geri(); });
  pauser(b => main.prepend(b), durdur);
  main.querySelector('.al')?.addEventListener('click', e => { e.preventDefault(); atla = performance.now(); acik?.classList.remove('on'); acik = null; scrollTo({ top: ust[1], behavior: 'smooth' }); });
  main.addEventListener('focusin', e => { const s = e.target.closest('.dr'); if (s && !e.target.closest('.m')?.classList.contains('on')) scrollTo({ top: s.offsetTop + (s.matches('.son') ? s.offsetHeight - innerHeight : 0) }); });
  requestAnimationFrame(ciz);
}
if (root.classList.contains('gl')) { try { basla(); } catch (e) { console.warn(e); geri(); } } else window.READY = true;
