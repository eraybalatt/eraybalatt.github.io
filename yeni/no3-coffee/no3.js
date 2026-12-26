// No.3 Coffee. Ayni noktadan iki kare: F cekilen, O kurulan; p 0'dan 1'e gider. Oda kaydirmayla, agac ve harfler elle ya da kendiliginden.
// WebGL2 yoksa iki resim ust uste erir (--p). Hareket istenmiyorsa ya da betik yoksa CSS iki kareyi yan yana koyar.
import { frozen } from '/yeni/avlu/player.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, M = '/yeni/no3-coffee/m/', cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), small = innerWidth < 700;
const VS = `#version 300 es
in vec2 a;out vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
const HEAD = `#version 300 es
precision highp float;in vec2 u;out vec4 c;uniform sampler2D F,O,N,A,B,C;uniform vec4 V;uniform vec2 M;uniform float p,t;
float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
vec2 yer(){vec2 q=V.xy+u*V.zw,s=q;for(int i=0;i<3;i++)s=q-M*(texture(N,s).r-.35);return s;}
float kar(vec2 q,float n,float hiz){vec2 g=q*n;g.y-=t*hiz*n;g.x+=sin(t*.5+g.y*.35)*.3;vec2 i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=(vec2(h(i+7.1),h(i+3.7))-.5)*.62;float d=length((f-o)*vec2(1.,.86));return ss(.10+.07*r,.02,d)*step(.42,r)*(.45+.55*r);}
`;
const FS = {
  // cam: disarisi (sokak, kar, ayi) yalniz B maskesinde gorunur; masa, sandalye, cerceve hep gercek kare
  ayi: `void main(){vec2 q=yer();vec3 f=texture(F,q).rgb,o=texture(O,q).rgb;vec2 r=(q*vec2(1728.,2160.)-vec2(0.,560.))/vec2(960.,1216.);float ic=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.),g=texture(B,r).r*ic;
vec3 x=f;if(g>.002){float k=ss(.03,.36,p),e=ss(.20,.84,p);e=1.-pow(1.-e,1.7);vec2 z=r*vec2(.79,1.);x=mix(f,texture(C,r).rgb,k);x+=vec3(.80,.86,.92)*(kar(z,9.,.055)*.5+kar(z+3.3,15.,.04)*.32)*k;
float w=(1.-e)*.13;vec2 d=r-vec2(.62,1.25);d.x*=.79;d=mat2(cos(w),-sin(w),sin(w),cos(w))*d;d.x/=.79;d+=vec2(.62,1.25)-vec2(-.05,.98)*(1.-e);
if(d.y>0.&&d.y<1.&&d.x<1.){vec4 b=texture(A,vec2(max(d.x,0.),d.y));x=x*(1.-b.a)+b.rgb*(.80+.20*e);}
x=mix(x,o,ss(.88,.99,p));x+=vec3(.84,.88,.92)*kar(z+8.1,10.5,.075)*.42*k;}
c=vec4(mix(f,x,g),1.);}`,
  // isik agacin cevresinden yukari cikar, sincap en sonda
  agac: `void main(){vec2 q=yer();vec3 f=texture(F,q).rgb,o=texture(O,q).rgb,T=texture(A,q).rgb;float s=p*1.07,a=ss(T.r,T.r+.05,s);vec3 x=mix(f,o,a);
float b=(s-T.r)/.022;x+=vec3(1.,.72,.36)*T.g*exp(-b*b)*.9*ss(.0,.04,p)*ss(1.,.95,p);float n=fract(t*.075)*1.3-.1,m=(T.r-n)/.035;x+=vec3(1.,.70,.34)*T.g*exp(-m*m)*.38*ss(.96,1.,p);c=vec4(x,1.);}`,
  // once kar tane tane tutar, sonra penguenler gelir
  harf: `void main(){vec2 q=yer();vec3 f=texture(F,q).rgb,o=texture(O,q).rgb,T=texture(A,q).rgb;float s=p*1.03,n=h(floor(q*vec2(900.,1125.)))*.6+h(floor(q*vec2(300.,375.))+9.)*.4,a=ss(0.,.07,s-(.03+T.r*.86+n*.15)),w=ss(T.g,T.g+.035,s)*T.b;
vec3 y=mix(o,texture(B,q).rgb,T.b),x=mix(mix(f,y,a),o,w);float k=ss(.02,.12,p)*ss(.98,.72,p);x+=vec3(.9,.93,.96)*(kar(q*vec2(.8,1.),13.,.10)*.6+kar(q*vec2(.8,1.)+5.,21.,.07)*.4)*k;c=vec4(mix(x,o,ss(.985,1.,p)),1.);}`,
  // su: yagmur halkalari; yalniz su birikintisi cizilir, gerisi resmin kendisi
  yagmur: `void main(){vec2 q=V.xy+u*V.zw;float m=texture(A,q).r;if(m<.004){c=vec4(0.);return;}vec2 z=vec2(q.x*.8,(q.y-.62)*2.3);float y=.55+1.1*ss(.63,.98,q.y);vec2 g=vec2(0.);
for(int i=0;i<7;i++){float j=float(i),T=t*.36+j*.143,n=floor(T),l=fract(T);vec2 o=vec2(h(vec2(n,j))*.8,h(vec2(j+4.,n+2.))*.86);float yo=.5+1.1*o.y;vec2 d=(z-o)/yo;float r=length(d),R=l*.24,k=(r-R)/.013;g+=d/max(r,.001)*sin(k*1.6)*exp(-k*k*.22)*(1.-l)*(1.-l)*ss(0.,.05,l);}
g+=.16*vec2(sin(z.y*46./y+t*.9)+.6*sin(z.y*23.+z.x*17.-t*.6),.5*sin(z.x*30.+t*.7));vec3 x=texture(O,q+g*vec2(.0030,.0042)*y).rgb;x*=1.+.10*g.y;c=vec4(clamp(x,0.,1.),1.)*m;}`
};
const img = (src, e) => { const i = e || new Image(); if (!e) i.src = src; i.loading = 'eager'; return i.decode().then(() => i); };
// bir tuval, bir program, en cok alti doku
async function gl(cv, kind, tex) {
  const g = cv.getContext('webgl2', { alpha: kind === 'yagmur', antialias: false, powerPreference: 'low-power' }); if (!g) throw 0;
  const pr = g.createProgram(); for (const [ty, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, HEAD + FS[kind]]]) { const o = g.createShader(ty); g.shaderSource(o, s); g.compileShader(o); g.attachShader(pr, o); }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr) || 'gl'); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const [i, [n, pic]] of Object.entries(tex).entries()) { const im = await pic; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); const mip = n === 'F' || n === 'O'; if (mip) g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.uniform1i(g.getUniformLocation(pr, n), i); await new Promise(r => setTimeout(r)); }
  const U = Object.fromEntries(['V', 'M', 'p', 't'].map(n => [n, g.getUniformLocation(pr, n)]));
  return (v, m, p, t) => { g.viewport(0, 0, cv.width, cv.height); g.uniform4f(U.V, ...v); g.uniform2f(U.M, ...m); g.uniform1f(U.p, p); g.uniform1f(U.t, t); g.drawArrays(g.TRIANGLES, 0, 3); };
}
if (!calm) {
  let still = frozen(), raf = 0, last = 0, clock = 0; const L = [], mouse = [0, 0]; let px = null, py = 0, moved = -1e4; // farenin son yeri ve son kaydirma ani: sayfa kayarken duran fare hareket sayilmaz
  const tick = now => { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!still) clock += dt; let go = false; for (const o of L) if (o.on) go = o.step(dt) || go; if (go) raf = requestAnimationFrame(tick); };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener('click', ev => { if (ev.target.closest?.('.pz')) setTimeout(() => { still = frozen(); wake(); }); });
  addEventListener('scroll', () => { moved = performance.now(); wake(); }, { passive: true }); addEventListener('resize', () => { L.forEach(o => o.size()); wake(); });
  addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; px = ev.clientX; py = ev.clientY; mouse[0] = ev.clientX / innerWidth - .5; mouse[1] = ev.clientY / innerHeight - .5; wake(); }, { passive: true });
  const watch = (el, f, m) => new IntersectionObserver(e => f(e[e.length - 1].isIntersecting), { rootMargin: m }).observe(el);

  document.querySelectorAll('.n3 .cift').forEach(el => {
    const k = el.dataset.k, box = el.querySelector('.s'), cv = document.createElement('canvas'), inp = el.querySelector('input'), oda = k === 'ayi', words = [...el.querySelectorAll('.an span')], pics = [...box.querySelectorAll('img')];
    let draw = null, to = 0, p = 0, m = [0, 0], shown = -1, touched = false, auto = 0, built = false, chosen = null, live = true, dirty = true; cv.setAttribute('aria-hidden', 'true'); box.append(cv);
    const o = { on: false,
      size() { const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, oda ? 1.5 : 2, Math.sqrt(2.6e6 / Math.max(1, r.width * r.height))); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); dirty = true; },
      step(dt) {
        const r = el.getBoundingClientRect(), H = innerHeight; let s = 0;
        if (oda) { s = cl(-r.top / Math.max(1, r.height - H)); to = cl((s - .08) / .76); }
        else if (auto && !touched) { to = cl(to + dt / 3.4); if (to === 1) { auto = 0; built = true; } }
        const was = p; p += (to - p) * (1 - Math.exp(-dt * (oda ? 9 : touched ? 10 : 14))); if (Math.abs(to - p) < .0006) p = to;
        const c = cl((r.top + r.height / 2) / H - .5, -1, 1), x = [mouse[0] * .034, mouse[1] * .02 + (oda ? 0 : c * .034)], mv = 1 - Math.exp(-dt * 5); m = m.map((v, i) => v + (x[i] - v) * mv); const drift = Math.hypot(x[0] - m[0], x[1] - m[1]) > .0002;
        if (shown !== p) { shown = p; el.style.setProperty('--p', p.toFixed(3)); inp.value = Math.round(to * 100); inp.setAttribute('aria-valuetext', words[p > .5 ? 1 : 0].textContent); }
        if (draw) { const ar = cv.width / cv.height, z = oda ? 1.05 : 1.045; let w = ar > .8 ? 1 : ar / .8, h = ar > .8 ? .8 / ar : 1; w /= z; h /= z;
          const fx = oda ? .335 : .5, fy = oda ? (h > .8 ? .5 : .365 + (h < .45 ? .06 : .11) * s) : .5; draw([cl(fx - w / 2, .012, .988 - w), cl(fy - h / 2, .012, .988 - h), w, h], m, p, clock); }
        const moving = p !== to || p !== was || drift || (auto && !touched), alive = live && !still && draw && (k === 'harf' ? p > .02 && p < .98 : p > .02); dirty = false; return moving || alive; } };
    L.push(o); o.size();
    const set = v => { touched = built = true; auto = 0; chosen = cl(v); if (oda) { const r = el.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (.08 + .76 * v) * (r.height - innerHeight), behavior: 'instant' }); } else to = chosen; wake(); };
    inp.addEventListener('input', () => set(inp.value / 100)); inp.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (d) { ev.preventDefault(); inp.value = Math.round(to * 100) + d * 5; set(inp.value / 100); if (!oda) inp.value = Math.round(to * 100); } }); words.forEach((w, i) => w.addEventListener('click', ev => { ev.preventDefault(); set(i); }));
    // elle silmek: farede uzerinden gecmek, dokunmada yana cekmek
    let from = null; box.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse' && !oda) return; from = [ev.clientX, p]; });
    addEventListener('pointermove', ev => { if (from && Math.abs(ev.clientX - from[0]) > 6) set(cl(from[1] + (ev.clientX - from[0]) / box.clientWidth * 1.25)); }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { from = null; });
    // fare: ilk kurulus bitmeden ve sayfa kayarken karismaz; resimden cikinca kisinin son secimine, secim yoksa kurulana doner
    if (!oda) { box.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || !built || (ev.clientX === px && ev.clientY === py) || performance.now() - moved < 150) return; const r = box.getBoundingClientRect(); touched = true; to = cl((ev.clientX - r.left - r.width * .1) / (r.width * .8)); wake(); }); box.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse' && built) { to = chosen ?? 1; wake(); } });
      new IntersectionObserver((e, ob) => { if (!e[0].isIntersecting) return; ob.disconnect(); if (built) return; if (still) { to = 1; built = true; wake(); } else setTimeout(() => { if (!built) auto = 1; wake(); }, 900); }, { threshold: .62 }).observe(box); }
    watch(box, v => { o.on = v; if (v) wake(); }, '0px');
    let asked = false; watch(box, v => { if (!v || asked) return; asked = true; const e = small ? '-s' : '', T = { F: img(0, pics[0]), O: img(0, pics[1]), N: img(M + k + '-n.webp') };
      if (oda) Object.assign(T, { A: img(M + `ayi-b${e}.webp`), B: img(M + `ayi-g${e}.webp`), C: img(M + 'ayi-p.webp') }); else T.A = img(M + k + '-t.webp'); if (k === 'harf') T.B = img(M + 'harf-s.webp');
      Promise.all(Object.values(T)).then(() => gl(cv, k, T)).then(d => { draw = d; o.size(); o.step(.016); el.classList.add('gl'); wake(); }).catch(() => cv.remove()); cv.addEventListener('webglcontextlost', () => { draw = null; el.classList.remove('gl'); }); }, '70%');
  });

  // yagmur: tuval yalniz resmin alt kismini kaplar
  const rb = document.querySelector('.n3 .rain .c');
  if (rb) { const im = rb.querySelector('img'), cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); let draw = null, asked = false;
    const o = { on: false, size() { const w = rb.clientWidth, h = rb.clientHeight * .4, d = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.8e6 / Math.max(1, w * h))); cv.width = Math.round(w * d); cv.height = Math.round(h * d); }, step() { if (draw) draw([0, .6, 1, .4], [0, 0], 1, clock); return !!draw && !still; } }; L.push(o);
    watch(rb, v => { if (!v || asked) return; asked = true; const T = { O: img(0, im), A: img(M + 'yagmur-t.webp') }; o.size(); Promise.all(Object.values(T)).then(() => gl(cv, 'yagmur', T)).then(d => { draw = d; rb.append(cv); o.size(); wake(); }).catch(() => { }); }, '60%');
    watch(rb, v => { o.on = v; if (v) wake(); }, '0px 0px -10% 0px'); }
}
