// Yol: tek motor, iki sahne. .nxt siradaki filme yuruyen koridor (varinca son kemerdeki film oynar), .frz iki bolum arasinda uzaklasan revak.
// Metre: w yarim aciklik, S uzengi, c yay merkezinin kacikligi, T duvar kalinligi, E goz; D N Z0 END duvar araligi, sayisi, ilk ve son uzaklik.
const w = 1.2, S = 2.6, c = .64, T = .6, E = 1.1, D = 3.5, N = 6, Z0 = 5, END = 7.5;
const GR = [11, 10, 8], LI = [168, 158, 142], AM = [226, 160, 88], TQ = [46, 112, 118], two = [1, -1];
const cl = v => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ton = (col, k) => `rgba(${col},${k})`;
let g, raf = 0, last = 0;

// kemer cizgisi (o: disa kaydirma) ve parcalari; P(u, v) duvar noktasini ekrana tasir
const yay = o => { const q = w + c + o, t = Math.acos(c / q), l = 4 / 3 * Math.tan(t / 4) * q, s = Math.sin(t), k = c / q; return { x: w + o, b: S + l, u: l * s, v: S + q * s - l * k, y: S + q * s, s, k, q, t }; }, F = yay(0), M = yay(.26);
const yol = (...p) => p.map((a, i) => g[i ? 'lineTo' : 'moveTo'](...a));
const half = (P, a, d, e) => { yol(P(d * a.x, -e), P(d * a.x, S)); g.bezierCurveTo(...P(d * a.x, a.b), ...P(d * a.u, a.v), ...P(0, a.y)); if (e) g.lineTo(...P(-d * e * a.s, a.y + e * a.k)); };
const line = (P, a, e = 0) => two.map(d => half(P, a, d, e));
const hole = P => { half(P, F, 1, 0); g.bezierCurveTo(...P(-F.u, F.v), ...P(-w, F.b), ...P(-w, S)); g.lineTo(...P(-w, 0)); };
const rails = (A, B) => two.map(s => [0, S].map(v => yol(A(s * w, v), B(s * w, v))));
const pen = (style, lw = 1) => { g.strokeStyle = style; g.lineWidth = lw; g.stroke(); g.beginPath(); };
const wash = (col, k) => { g.fillStyle = ton(col, k); g.fill('evenodd'); g.beginPath(); };

// son kemerin tas derzleri, ayaktan kilide
const J = [0, .5, .86, 1.36, 1.7, 2.2, S].map(v => [w, v, M.x, v]);
for (let i = 1; i < 9; i++) { const t = F.t * i / 8, x = Math.cos(t), y = Math.sin(t); J.push(i < 8 ? [F.q * x - c, S + F.q * y, M.q * x - c, S + M.q * y] : [0, F.y, 0, M.y]); }

// resim ve sudaki yansimasi: boyut degisince bir kez hazirlanir; film oynarken ayni tuvallere yeni kare basilir (mx: filmin resmin ustune acilma payi)
function bake(o, k, mx = 0) {
  const W = Math.ceil(2 * w * k), H = Math.ceil(F.y * k), a = o.a ||= document.createElement('canvas'), b = o.sp ||= document.createElement('canvas'); let all = !mx || (o.n = (o.n || 0) + 1) % 3 == 1;
  if (a.width != W || a.height != H) { a.width = b.width = W; a.height = H; b.height = H * 1.7; all = true; }
  g = a.getContext('2d'); g.save(); g.beginPath(); hole((u, v) => [W / 2 + u * k, H - v * k]); g.clip(); g.imageSmoothingQuality = 'high';
  const put = (im, x, y) => { const q = Math.max(W / x, H / y); x *= q; y *= q; g.drawImage(im, (W - x) / 2, (H - y) / 2, x, y); };
  if (mx < 1) put(o.im, o.im.naturalWidth, o.im.naturalHeight); if (mx) { g.globalAlpha = mx; put(o.v, o.v.videoWidth, o.v.videoHeight); g.globalAlpha = 1; }
  const s = g.createRadialGradient(W / 2, H * .56, W * .2, W / 2, H * .56, H * .62); s.addColorStop(0, ton(GR, 0)); s.addColorStop(1, ton(GR, .6)); g.fillStyle = s; g.fillRect(0, 0, W, H); g.restore();
  g = b.getContext('2d'); g.globalAlpha = 1; g.clearRect(0, 0, W, all ? b.height : H); g.drawImage(a, 0, 0);
  if (all) for (let i = 0; i < H * .7; i += 2) { g.globalAlpha = .4 * (1 - i / H / .7) ** 1.4; g.drawImage(a, 0, H - i - 2, W, 2, Math.sin(i * .13) * Math.sin(i * .031) * i / H * W * .05, H + i, W, 2); }
}
const boy = (W, H) => Math.min(H * (W > H ? .58 : .53), W * 1.16) * END / F.y; // odak: varista kemer bu boyda

function nxt(o, W, H, p) {
  const f = boy(W, H), wide = W > H, X = W / 2, Y = H * (wide ? .71 : .655) - E * f / END - cl(1 - p * o.r) * H * .2, C = (Z0 + (N - 1) * D - END) * (1 - (1 - p) ** 1.3);
  const at = (z, m = 1, n = 0, q = 1) => (u, v) => [X + (n + u * q) * f / z, Y - (v * q * m - E) * f / z];
  for (let i = N; i--;) {
    const z = Z0 + i * D - C, b = z + T, n = Math.max(.35, b - D), P = at(z), B = at(b), R = at(n), I = at(z, -1), son = i > N - 2, lit = 1 / (1 + ((N - 1 - i) * D / 2.6) ** 2), col = mix(LI, AM, lit * .8), k = cl(Math.max(.22, 1.18 - z * .055) + lit * .25), ink = (q, lw) => pen(ton(col, k * q), lw);
    if (z < .3) break;
    // duvar yalniz bir ondeki acikliktan gorunur
    g.save(); g.beginPath(); if (i && z > D) { const [x, y] = R(w, F.y), h = at(n, -1)(0, F.y)[1]; g.rect(2 * X - x, y, 2 * (x - X), h - y); g.clip(); g.beginPath(); }
    if (!son) {
      const Q = wide ? two.map(s => [z, z + .35].map(z => at(z, 1, s * 2.345, .53))) : [];
      Q.map(([a, b]) => { line(b, F); rails(a, b); yol(b(-w, 0), b(w, 0)); }); ink(.4);
      g.rect(0, 0, W, H); hole(B); hole(at(b, -1)); Q.map(([a]) => hole(a)); wash(GR, 1);
      Q.map(([a]) => line(a, F, .06)); ink(.62);
    } else if (o.sp) { const [x, y] = B(-w, F.y), n = 2 * (X - x); g.globalAlpha = cl(Math.max(.5, 1.5 - z / 24)); g.drawImage(o.sp, x, y, n, n * o.sp.height / o.sp.width); g.globalAlpha = 1; }
    // kemerin kalinligi: filmden gelen isigi yalniz o tutar
    hole(P); hole(B); if (!son) yol(P(w, 0), P(-w, 0), B(-w, 0), B(w, 0)); wash(AM, lit * .17 * cl(z / 2 - .7));
    if (son) J.slice(1).map((d, j) => { const q = cl(cl((p - .5) / .42) * J.length - j), e = J[j]; if (q) { two.map(s => yol(P(s * e[0], e[1]), P(s * e[2], e[3]), P(s * d[2], d[3]), P(s * d[0], d[1]))); wash(AM, q * [.12, .13, .19, .1, .16][j % 5]); two.map(s => yol(P(s * d[0], d[1]), P(s * d[2], d[3]))); ink(.5 * q); } });
    rails(P, R); yol(P(0, F.y), R(0, F.y)); pen(ton(TQ, .3 + .5 * k));
    line(I, F); line(I, M); ink(.2);
    two.map(s => yol(P(s * (w - .08), 0), P(s * 40, 0))); ink(.4);
    line(B, F); rails(P, B); yol(P(0, F.y), B(0, F.y)); line(P, M, .05); ink(.6);
    line(P, F, .1); ink(1, 1 + .4 * k); g.restore();
  }
}

function frz(o, W, H, p) {
  const X = W * .82, Y = H * .56, a = X / H / .14, zs = [], r = .44 + p * .14; if (o.rtl) g.transform(-1, 0, 0, 1, W, 0);
  const at = (z, d = a, m = 1) => (u, v) => { const s = X / (z + u); return [X - d * s, Y - (v * m - E) * s]; };
  const fade = (...st) => { const q = g.createLinearGradient(0, 0, W, 0); st.map(([s, col, k]) => q.addColorStop(s, ton(col, k))); return q; }, li = (k, e = r) => fade([0, LI, 0], [.12, LI, k], [.3, LI, k * .8], [e, LI, 0]);
  for (let z = a - p * 5 % 4 - 2; z < a * 3.6; z += 4) zs.push(z);
  const each = fn => zs.map(z => fn(at(z), z));
  g.beginPath(); each((P, z) => { const B = at(z, a + T); line(B, F); rails(P, B); }); pen(li(.44));
  g.rect(0, 0, W, H); each(hole); wash(GR, 1);
  each((P, z) => line(at(z, a, -1), F)); pen(li(.2, r - .05));
  // kilavuzlar kacis noktasina gider; duvarin alti ve ustu tastan kilavuza doner
  const A = at(0), ray = v => yol(A(a * .8, v), A(1e5, v)); ray(S); ray(F.y); pen(fade([0, TQ, 0], [.3, TQ, .3], [.56, TQ, .7], [.82, TQ, .7]));
  each(P => line(P, M)); pen(li(.42)); each(P => line(P, F)); pen(li(.84, r + .03), 1.1);
  ray(0); ray(5); pen(fade([0, LI, 0], [.12, LI, .5], [.34, mix(LI, TQ, .6), .5], [.52, TQ, .85], [.82, TQ, .85]));
  yol([X - 5, Y], [X + 5, Y]); yol([X, Y - 5], [X, Y + 5]); pen(ton(TQ, 1));
}

// yalniz kaydirinca ve yalniz ekrana yakinken calisir; ziyaretci durunca yarim saniyede durur
const calm = matchMedia('(prefers-reduced-motion:reduce)'), all = [];
const paint = o => { g = o.g; g.setTransform(o.k, 0, 0, o.k, 0, 0); g.fillStyle = ton(GR, 1); g.fillRect(0, 0, o.W, o.H); o.f(o, o.W, o.H, o.p); };
// ziyaretci son kemere varinca siradaki film sessiz baslar, geri donunce durur. Hareketi durduran dugme case.js'te, sayfadaki butun sessiz donguleri tutar
const live = (o, q, t) => {
  const v = o.v; if (!v || calm.matches || navigator.connection?.saveData) return; const here = q > (o.on ? .6 : .93);
  if (here && !o.on) {
    if (!v.src) { v.src = innerWidth < 700 ? v.dataset.small : v.dataset.src; v.addEventListener('playing', () => { o.t0 = performance.now(); }, { once: true }); const hook = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(next) : setTimeout(next, 42), next = () => { o.kare = true; ask(); hook(); }; hook(); }
    v.play().catch(() => { });
  }
  if (!here && o.on) v.pause(); o.on = here;
  if (o.kare && o.t0 && o.sp && v.readyState > 1) { o.kare = false; bake(o, o.b, cl(Math.max(.02, (t - o.t0) / 700))); o.yeni = true; }
};
const ask = () => { if (all.some(o => o.near)) raf ||= requestAnimationFrame(tick); };
function tick(t) {
  const dt = Math.min(50, t - last); last = t; raf = 0;
  for (const o of all) if (o.near) {
    const r = o.el.getBoundingClientRect(), v = innerHeight, n = o.f == nxt, q = calm.matches ? n ? 1 : .5 : cl((v - r.top) / (r.height + (n ? 0 : v))), d = q - o.p;
    o.r = r.height / v; live(o, q, t); if (!d) { if (o.yeni) { o.yeni = false; paint(o); } continue; } o.yeni = false;
    if (Math.abs(d) < 3e-4 || calm.matches || o.p < 0) o.p = q; else { o.p += d * (1 - Math.exp(-dt / 80)); ask(); }
    paint(o);
  }
}
for (const el of document.querySelectorAll('.nxt,.frz')) {
  const cv = document.createElement('canvas'), box = el.querySelector('.nv') || el, im = el.querySelector('img'), o = { el, im, v: el.querySelector('video'), f: el.matches('.nxt') ? nxt : frz, g: cv.getContext('2d', { alpha: false }), rtl: getComputedStyle(el).direction == 'rtl', p: -1, r: 1 };
  const size = () => { const W = o.W = box.clientWidth, H = o.H = box.clientHeight, k = o.k = Math.min(devicePixelRatio, 2, Math.sqrt(8e6 / W / H)); if (!W || !H) return; cv.width = W * k; cv.height = H * k; if (im?.naturalWidth) bake(o, o.b = boy(W, H) * k / (END + T)); if (o.p < 0) ask(); else paint(o); };
  cv.setAttribute('aria-hidden', 'true'); box.prepend(cv); el.classList.add('on'); all.push(o);
  new ResizeObserver(size).observe(box); im?.addEventListener('load', size);
  new IntersectionObserver(e => { o.near = e[0].isIntersecting; if (!o.near && o.on) { o.v.pause(); o.on = false; } ask(); }, { rootMargin: '10% 0px' }).observe(el);
}
addEventListener('scroll', ask, { passive: true });
// siradaki filme gecis: tiklayinca sayfa kemerin icinden yurur, oteki film acilir (case.css, destekleyen tarayicida). Baska baglantilarda gecis atlanir
let gir = 0; document.querySelector('.nxt .nt')?.addEventListener('click', e => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) gir = performance.now(); });
addEventListener('pageswap', e => { const v = e.viewTransition; if (v && (!gir || performance.now() - gir > 9000)) { v.ready.catch(() => { }); v.finished.catch(() => { }); v.skipTransition(); } gir = 0; });
