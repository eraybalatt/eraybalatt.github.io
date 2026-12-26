// Avlu: ana sayfa. Kaydirma = tek kamera hareketi (dogal kaydirma, ele gecirme yok).
// Metinler ve baglantilar HTML'de; bu dosya calismasa da sayfa okunur. WebGL yoksa her durak icin hazir kare (stills) gorunur.
import { play, player } from './player.js';
import { sign } from './sign.js';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const D = Math.PI / 180, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); }, mix = (a, b, t) => a + (b - a) * t, mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), seg = (x, a, b) => sm((x - a) / (b - a));
const qs = new URLSearchParams(location.search), root = document.documentElement, base = new URL('.', import.meta.url).href;
const stage = $('#stage'), cv = $('#stage canvas'), stops = $$('.stop'), caps = stops.map(s => $('.cap', s)), LAST = stops.length - 1, YOURS = 4;
root.classList.add('js'); const calm = matchMedia('(prefers-reduced-motion: reduce)'), saver = navigator.connection?.saveData, tall = () => innerWidth / innerHeight < .85;

// --- kemerler ve duraklar
const LOOP = { N: { h: 'mum', a: 'moon2', y: 'moon-yap' }, W3: { a: 'a1752', y: 'a175-yap' }, W2: { a: 'iletisim2' }, E3: { a: 'gevher2' } }, KEYS = ['N', 'W3', 'W2', 'E3']; // h: ilk ekranda donen mum, y: ayni planlarin once 3D sonra film hali
const STOP = [ // k: duragin kemeri, on: oynayanlar, lit: isik [N, W3, W2, E3]
  { k: 'N', on: ['N', 'W3', 'E3'], lit: [1, .9, .7, .9] }, { k: 'N', on: ['N'], lit: [1, .45, .3, .4] }, { k: 'W3', on: ['W3', 'W2'], lit: [.6, 1, .3, .2] },
  { k: 'W2', on: ['W2', 'W3'], lit: [.6, .25, 1, .2] }, { k: 'E2', on: ['E3'], lit: [.3, .15, .15, .35] }, { k: 'E3', on: ['E3'], lit: [.22, .15, .1, 1] }];
const HERE = [1, .6, .6, .8]; // havalanirken kemerlerin isigi
// kamera yolu tek parcadir: [s, goz, yon (0 kuzey, 90 bati, -90 dogu), egim, dusey aci, en az yatay aci, mercek kaydirma]. Tam sayilar durak, aradakiler gecis; 6..7 havalanma, drone cekimi ve duvara inis
const WAY = [
  [0, [25.55, 8.45, 1.25], 0, 4, 62, 46, [0, 0]], [.55, [25.3, 12.6, .68], 0, 3.4, 60, 46, [.10, -.16]],
  [1, [25.5, 14.75, 1.1], 0, 0, 58, 46, [.20, -.37]], [1.5, [28.7, 17.7, .78], 47, 3, 57, 44, [.08, -.10]],
  [2, [26.3, 21.75, 1.05], 90, 0, 50, 34, [.40, -.22]], [2.5, [27.9, 19.1, .72], 95, 2, 53, 36, [.12, -.16]],
  [3, [26.6, 16.55, 1], 90, 0, 54, 37.5, [.27, -.25]], [3.5, [25.4, 12.9, .85], 4, 4, 60, 44, [0, -.05]],
  [4, [25.1, 17.8, 1.05], -90, 0, 50, 34, [.28, -.22]], [4.5, [23.4, 20.2, .72], -88, 2, 53, 36, [.12, -.16]],
  [5, [25.7, 22.3, 1.05], -90, 0, 52, 34, [.26, -.32]], [6, [22.4, 19.6, 3.4], -72, -6, 56, 40, [0, 0]]];
const WAY_M = [
  [0, [25.55, 8.7, 1.25], 0, 5, 0, 44, [0, 0]], [.55, [25.4, 11.4, .8], 0, 5, 0, 43, [0, 0]],
  [1, [25.5, 14.4, 1.1], 0, 0, 0, 41, [0, -.02]], [1.5, [28.2, 17.2, .9], 48, 3, 0, 40, [0, -.03]],
  [2, [26.4, 21.75, 1.1], 90, 0, 0, 35, [0, -.05]], [2.5, [27.8, 19.1, .8], 95, 1, 0, 37, [0, -.04]],
  [3, [26.4, 16.55, 1], 90, 0, 0, 32.5, [0, -.03]], [3.5, [25.4, 12.9, .9], 4, 4, 0, 42, [0, 0]],
  [4, [25, 17.8, 1.1], -90, 0, 0, 33, [0, -.03]], [4.5, [23.6, 20.2, .8], -88, 1, 0, 35, [0, -.03]],
  [5, [25, 22.35, 1.1], -90, 0, 0, 30, [0, -.04]], [6, [22.6, 19.6, 3.6], -72, -5, 0, 40, [0, 0]]];
const WALL = { z: [5.35, 1.32], m: [4.75, 1.95] }; // iletisim: kamera duvarin onunde yavasca zemine iner
const UP = { on: .34, off: .74 }; // havalanma bitip drone cekiminin aktigi aralik (son duragin payi)
const hd = (e, t) => Math.atan2(-(t[0] - e[0]), t[1] - e[1]) / D, pt = (e, t) => Math.atan2(t[2] - e[2], Math.hypot(t[0] - e[0], t[1] - e[1])) / D;
// duzgun egri: duraklarda neredeyse durur ama hic sert durmaz
const curve = (K, slow) => { const n = K.length, m = K.map((k, j) => { const a = K[Math.max(0, j - 1)], b = K[Math.min(n - 1, j + 1)], h = b[0] - a[0]; return k[1].map((_, i) => slow(k[0]) * (b[1][i] - a[1][i]) / h); }); return x => { let j = 0; while (j < n - 2 && x > K[j + 1][0]) j++; const h = K[j + 1][0] - K[j][0], u = cl((x - K[j][0]) / h), u2 = u * u, u3 = u2 * u; return K[j][1].map((a, i) => (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * m[j][i] + (3 * u2 - 2 * u3) * K[j + 1][1][i] + (u3 - u2) * h * m[j + 1][i]); }; };

// --- kaydirma konumu -> durak sayisi: 0..6 duraklar, 6..7 havalanma ve gun dogumu, 7..8 iletisim
let box = [], vh = innerHeight, foot = 1; const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none'; document.body.append(probe);
const measure = () => { vh = probe.offsetHeight || innerHeight; box = stops.map(s => [s.offsetTop, s.offsetHeight]); foot = root.scrollHeight - innerHeight; };
const HOLD = () => tall() ? .05 : .12, FLOW = .74; // duragin yeri (ekran boyu) ve duraklarda yavaslama payi
const go = u => u - FLOW / 6.28318 * Math.sin(6.28318 * u), goL = u => u - FLOW * u * (1 - u) * (1 - u); // hiz durakta dortte bire iner, hic sifirlanmaz
// son duragin kaydirma payi -> ucusun zamani. Kameranin savrulacagi yerlere (yukselis, filme donus) daha cok yol verilir; egri her yerde duzgun (Fritsch-Carlson)
const mono = K => { const n = K.length, d = K.slice(1).map((q, i) => (q[1] - K[i][1]) / (q[0] - K[i][0])), m = K.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : 3 * d[i - 1] * d[i] / (Math.min(d[i - 1], d[i]) * 2 + Math.max(d[i - 1], d[i]))); return x => { let i = 0; while (i < n - 2 && x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = cl((x - K[i][0]) / h), v = 1 - u; return K[i][1] * (1 + 2 * u) * v * v + K[i + 1][1] * u * u * (3 - 2 * u) + h * u * v * (m[i] * v - m[i + 1] * u); }; };
const WARP = mono([[0, 0], [.07, .06], [.135, .12], [.20, .19], [.265, .255], [.335, .305], [.39, .34], [.72, .74], [.80, .82], [.885, .90], [1, 1]]), back = (f, v) => { let a = 0, b = 1; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; f(m) < v ? a = m : b = m; } return a; };
const mark = i => i === 0 ? 0 : i < LAST ? box[i][0] + HOLD() * vh : box[LAST][0];
function read() { const y = scrollY, [T, H] = box[LAST]; if (y < T) { let i = 0; while (i < LAST - 1 && y >= mark(i + 1)) i++; const u = cl((y - mark(i)) / (mark(i + 1) - mark(i))); return i + (i === LAST - 1 ? goL : go)(u); } const e = T + H - vh; return y < e ? LAST + WARP(cl((y - T) / (H - vh))) : LAST + 1 + cl((y - e) / Math.max(1, foot - e)); }
const topOf = i => i < LAST ? mark(i) + (i ? 0 : 0) : box[LAST][0] + back(WARP, .55) * (box[LAST][1] - vh);
const yOf = s => { const i = Math.min(LAST, Math.floor(s)), v = s - i, [T, H] = box[LAST]; if (i < LAST) { const f = i === LAST - 1 ? goL : go; return mark(i) + back(f, v) * (mark(i + 1) - mark(i)); } const e = T + H - vh; return s < LAST + 1 ? T + back(WARP, v) * (H - vh) : e + Math.min(1, s - LAST - 1) * Math.max(0, foot - e); }; // read()'in tersi
let tgt = 0, cur = 0, now = -1, alive = false, glide = 0, wake = () => { };
let beat = 17; { const g = []; let a = 0; const f = t => { if (a) g.push(t - a); a = t; if (g.length < 14) requestAnimationFrame(f); else beat = g.sort((x, y) => x - y)[4]; }; requestAnimationFrame(f); } // ekranin kendi ritmi: 75 Hz ekran ya da pil tasarrufu (30) yavas cihaz sayilmasin
// telefon donunce ya da pencere daralinca ziyaretci ayni durakta kalir
let spot = null, spotT = 0, wide0 = innerWidth; const stay = () => { measure(); scrollTo({ top: yOf(spot), behavior: 'instant' }); cur = tgt = read(); captions(); wake(); };
addEventListener('resize', () => { if (innerWidth === wide0) return; wide0 = innerWidth; spot ??= cur; stay(); clearTimeout(spotT); spotT = setTimeout(() => { stay(); spot = null; }, 300); });
const cut = (y, then) => { root.classList.add('cut'); setTimeout(() => { scrollTo({ top: y, behavior: 'instant' }); cur = tgt = read(); captions(); wake(); setTimeout(() => { root.classList.remove('cut'); then && then(); }, 60); }, 260); }; // uzak hedefe kesme: kamera butun yolu ucmaz
const run = (y, ms = 1500) => { const y0 = scrollY, t0 = performance.now(), id = ++glide; const f = t => { if (id !== glide) return; const u = cl((t - t0) / ms); scrollTo({ top: y0 + (y - y0) * (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2), behavior: 'instant' }); if (u < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, () => { glide++; }, { passive: true, capture: true });
const travel = (y, far, then) => { if (!alive) { scrollTo({ top: y, behavior: 'auto' }); then && then(); } else if (far) cut(y, then); else { tall() ? scrollTo({ top: y, behavior: 'smooth' }) : run(y); then && then(); } };
const goTo = (i, then) => travel(topOf(i), Math.abs(i - cur) > 1.4, then);
function captions() {
  const p = cur - LAST;
  caps.forEach((c, i) => { if (!c) return; const d = Math.abs(cur - i), o = i === LAST ? cl((p - UP.on - .02) / .06) * (1 - cl((p - UP.off + .05) / .05)) : 1 - cl((d - .16) / .22); c.style.opacity = o; c.style.transform = i < LAST && o > 0 && o < 1 ? `translateY(${((i - cur) * (tall() ? 26 : 44)).toFixed(1)}px)` : ''; c.classList.toggle('off', o < .5); });
  const k = Math.round(Math.min(cur, LAST)); if (k !== now) { now = k; root.dataset.at = k; $$('.arches a').forEach(a => +a.dataset.stop === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  const w = p > .84; if (w !== root.classList.contains('dawn')) { root.classList.toggle('dawn', w); $('meta[name=theme-color]')?.setAttribute('content', w ? '#0e1c22' : '#0b0a08'); }
}
stops.forEach((s, i) => s.addEventListener('focusin', () => { if (Math.abs(cur - i) > .3 && !root.classList.contains('cut') && !root.classList.contains('playing')) goTo(i); })); // klavyeyle gelince o duraga gidilir
addEventListener('popstate', () => setTimeout(() => { measure(); if (alive && Math.abs(read() - cur) > 1.4) cur = tgt = read(); }, 30));

// --- sayfa ici baglantilar: hedef uzaksa kesme, yakinsa kamera yurur
document.addEventListener('click', ev => { const a = ev.target.closest('a[href^="#"]'); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.defaultPrevented) return; const id = a.getAttribute('href').slice(1), el = document.getElementById(id); if (!el) return; ev.preventDefault(); history.pushState(null, '', '#' + id);
  const i = stops.indexOf(el), land = () => { el.tabIndex = -1; el.focus({ preventScroll: true }); }; if (i >= 0) return goTo(i, land); const y = Math.min(foot, el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)); travel(y, cur < LAST + .8, land); });

// --- karanlik kemer: ziyaretci adini yazar, harfler tasta yanar; mektup gidince alev orada kalir.  ?for=AD ile ozel baglanti
const yours = stops[YOURS], nf = $('#nform'), nm = $('#nm'), company = $('#cform')?.elements.company;
const clean = s => (s || '').replace(/[^\p{L}\p{M}\p{N} .,&'’+\-・·]/gu, '').replace(/\s+/g, ' ').slice(0, 40);
const kept = clean(qs.get('for')).trim(), yh = $('h2', yours), yp = $('p.t', yours), said = [yh.textContent, yp.textContent]; if (kept && nm) nm.value = kept;
const named = () => { const s = clean(nm?.value), n = s.trim(); sign.write(n); yh.textContent = !n ? said[0] : n === kept ? yh.dataset.for.replace('{name}', n.length < 20 ? n.replace(/ /g, '\u00a0') : n) : yh.dataset.on; yp.textContent = n ? yp.dataset.on : said[1]; if (company && (!company.value || company.dataset.auto)) { company.value = s.trim(); company.dataset.auto = '1'; } };
nm?.addEventListener('input', named); company?.addEventListener('input', () => { delete company.dataset.auto; }); if (nm?.value) named();
nf?.addEventListener('submit', ev => { ev.preventDefault(); named(); $('a', nf)?.click(); });
document.addEventListener('avlu:lit', ev => { const h = yh; sign.write(clean(ev.detail || nm?.value).trim()); sign.burn(); yours.dataset.done = '1'; h.textContent = yours.dataset.lit; yp.textContent = yours.dataset.litText; if (nf) nf.hidden = true; goTo(YOURS, () => { h.tabIndex = -1; h.focus({ preventScroll: true }); }); });
let kb = 0; window.visualViewport?.addEventListener('resize', () => { kb = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop); if (kb < 90 || visualViewport.scale > 1.05) kb = 0; /* iki parmakla buyutme klavye degildir */ root.style.setProperty('--kb', kb.toFixed(0) + 'px'); }); // telefonda klavye acilinca yazi ve kemer yukari kayar

// --- yedek: kareler (hareket istemeyen, veri tasarrufu acik ya da WebGL'i olmayan cihaz)
function stills() {
  root.classList.add('no-gl'); const first = $('.still', stage), AT = s => s < LAST + .5 ? Math.round(Math.min(s, LAST)) : s < LAST + .82 ? LAST + 1 : LAST + 2;
  const im = Array.from({ length: LAST + 3 }, (_, i) => { const p = document.createElement('picture'); p.className = 'still'; p.innerHTML = `<source media="(max-aspect-ratio:85/100)" data-srcset="${base}stills/m${i}.webp"><img alt="" data-src="${base}stills/d${i}.webp">`; stage.insertBefore(p, cv); return p; });
  const load = x => { const g = $('img', x), s = $('source', x); if (g.dataset.src) { s.srcset = s.dataset.srcset; g.src = g.dataset.src; delete g.dataset.src; } return (g.decode ? g.decode() : Promise.resolve()).then(() => g.naturalWidth > 0, () => false); };
  const dark = on => { const x = im[YOURS], n = on ? YOURS + 'b' : YOURS, g = $('img', x), s = $('source', x); if (g.dataset.src) { s.dataset.srcset = `${base}stills/m${n}.webp`; g.dataset.src = `${base}stills/d${n}.webp`; } else { s.srcset = `${base}stills/m${n}.webp`; g.src = `${base}stills/d${n}.webp`; } }; nm?.addEventListener('input', () => dark(!!nm.value.trim())); document.addEventListener('avlu:lit', () => dark(true)); if (kept) dark(true);
  let at = -1; const f = () => { measure(); tgt = cur = read(); captions(); const k = AT(cur); if (k === at) return; at = k; load(im[k]).then(ok => { if (k !== at || !ok) return; im.forEach((x, i) => x.classList.toggle('show', i === k)); first.classList.remove('show'); }); [k - 1, k + 1].forEach(i => im[i] && load(im[i])); };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); window.READY = true;
}

// --- canli avlu
async function live() {
  const { court } = await import(base + 'court.js' + new URL(import.meta.url).search);
  const small = innerWidth < 700, C = await court(cv, { base, capture: qs.has('cap'), lmSize: 1024, small });
  const F = C.films, st = C.st, B = { ...st }; F.E2.on = 0;
  const vids = {}, im = u => new Promise((r, j) => { const i = new Image; i.decoding = 'async'; i.onload = () => r(i); i.onerror = () => j(Error(u)); i.src = u; });
  const pics = {}, pic = n => pics[n] ||= im(base + 'loops/' + n + '.webp').catch(e => { delete pics[n]; throw e; }), sfx = small ? '-s' : '';
  const clip = (u, loop = true) => { const v = document.createElement('video'); v.muted = v.playsInline = true; v.loop = loop; for (const [a, b] of [['muted', ''], ['playsinline', ''], ['aria-hidden', 'true']]) v.setAttribute(a, b); v.tabIndex = -1; v.preload = 'auto'; v.src = u; v.style.cssText = 'position:absolute;width:2px;height:2px;opacity:0;pointer-events:none'; stage.append(v); v.addEventListener('playing', () => { v.seen = true; }, { once: true }); return v; };
  // her kemerin resmi once gelir, filmi yaklasinca. Kuzey kemeri ilk ekranda yalniz yanan mumu dondurur (h), film duraga varinca bastan baslar (a)
  const poster = k => { const L = LOOP[k], q = F[k].a; if (!L || q.asked) return q.asked; return q.asked = pic(L.h || L.a).then(i => { q.img = i; if (!q.video?.seen) C.feed(q, i); }).catch(() => { q.asked = null; }); };
  const role = {}, video = (k, r = 'a') => { const n = LOOP[k][r]; if (vids[n]) return vids[n]; const v = vids[n] = clip(base + 'loops/' + n + sfx + '.mp4'); v.role = r; v.of = k; return v; };
  const show = (k, r) => { if (role[k] === r) return; const v = video(k, r); if (v.readyState < 2) return; const old = role[k] && vids[LOOP[k][role[k]]]; role[k] = r; F[k].a.video = v; F[k].a.last = -1; old && old !== v && old.pause(); };
  let want = new Set, moved = false, still = false, here = -1; // still: "hareketi durdur" dugmesi
  const start = v => { if (v.paused && !v.asked) { v.asked = true; v.play().catch(() => { }).finally(() => { v.asked = false; }); } };
  const conduct = () => { // yalniz gorunen filmler oynar; duraga varinca film ilk karesinden baslar
    const own = k => F[k].a.keep !== undefined, i = Math.round(Math.min(cur, LAST)), p = cur - LAST, off = Math.abs(cur - i), near = i < LAST ? STOP[cur > i ? i + 1 : i - 1]?.k : null;
    const list = player.open ? [vk].filter(k => k && !own(k)) /* izlenen filmi yalniz ziyaretci baslatir, durdurur */ : p > UP.on ? [] : i === LAST ? ['E3'] : !moved ? ['N'] : [...(small ? [] : STOP[i].on), STOP[i].k, ...(off > .1 && near ? [near] : [])], w = new Set(list.filter(k => LOOP[k]));
    for (const k of i === 0 ? tall() && !moved ? ['N', 'W3'] : KEYS : i < LAST ? [...STOP[i].on, STOP[i].k, STOP[i + 1]?.k] : ['N', 'E3']) if (LOOP[k]) poster(k);
    if (moved && !still) for (const j of [i, i + 1]) if (STOP[j] && LOOP[STOP[j].k]) video(STOP[j].k); // siradaki film onceden iner
    if (i !== here && off < .42 && i < LAST) { here = i; const k = STOP[i].k; if (i && LOOP[k] && !own(k)) { const v = video(k); try { v.currentTime = 0; } catch { } show(k, 'a'); } }
    for (const k of w) if (!still && !own(k)) { const r = k === 'N' && (here < 1 || (role.N !== 'a' && video('N').readyState < 2)) ? 'h' : 'a'; if (role[k] !== r) show(k, r); start(video(k, r)); if (k === 'N' && r === 'h' && role.N === 'a' && here < 1) show(k, 'h'); }
    for (const n in vids) { const v = vids[n], k = v.of; if (k && !v.paused && !own(k) && (still || !w.has(k) || role[k] !== v.role)) v.pause(); } want = w;
    for (const k in twin) { const v = twin[k], go = turn[k] && !still && !player.open && STOP[i]?.k === k; if (go) start(v); else if (!v.paused) v.pause(); }
  };
  await poster('N');

  // boyut ve kendini ayarlayan cozunurluk
  const most = Math.min(devicePixelRatio || 1, small ? 2 : 1.5), least = small ? 1 : .75; let dpr = +(qs.get('dpr') || most), fw = 0, fh = 0, line = null, road = null;
  const fit = force => { const w = innerWidth, h = stage.clientHeight || innerHeight; if (!force && w === fw && Math.abs(h - fh) < 1) return; fw = w; fh = h; C.size(Math.round(w * dpr), Math.round(h * dpr)); measure(); lay(); road && road(); };

  // kamera: butun yolculuk tek egri. Drone cekiminin kamerasi (S3) filmden cozuldu: 3D bina ile film ayni yerden gorunur
  let S3 = null; const wide = () => cl((fw / fh - .85) / .55), fv = (v, h) => { const f = 2 * Math.atan(Math.tan(h / 2 * D) / (fw / fh)) / D; return fw / fh < .85 ? f : Math.max(v, f); };
  const s3At = u => { const n = S3.n - 1, x = cl(u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = S3.k[i], b = S3.k[i + 1], q = a.map((v, j) => v + (b[j] - v) * f), asp = fw / fh, fa = S3.w / S3.h, tv = Math.tan(q[5] / 2 * D), ft = asp > fa ? tv * fa / asp : tv, sx = asp < fa ? (q[7] * 2 - 1) * (fa / asp - 1) : 0; return [q[0], q[1], q[2], q[3], q[4], 2 * Math.atan(ft) / D, cl(-sx, -Math.max(0, fa / asp - 1), Math.max(0, fa / asp - 1)), 0]; };
  const lay = () => { const m = fw / fh < .85, W = wide(), K = (m ? WAY_M : WAY).map(([s, e, y, p, v, h, q]) => [s, [...e, y, p, fv(v, h), q[0] * W, q[1]]]), z = (m ? WALL.m : WALL.z)[0];
    const a = S3 ? s3At(0) : [76.6, 59.8, 15.2, -216, -9, 60, 0, 0], b = S3 ? s3At(1) : [71.8, -16.8, 11, -317.5, -12, 60, 0, 0];
    const h = m ? 1.45 : 1, over = (z, y, q, f) => { z *= h; const d = z / Math.tan(-q * D); return [25.7 + Math.sin(y * D) * d, 17.4 - Math.cos(y * D) * d, z, y, q, f + (m ? 8 : 0), 0, 0]; }; // avlunun ortasina bakan goz: dosdogru yukselir, donerek binayi acar
    const w = fv(m ? 0 : 34, m ? 23 : 21);
    K.push([LAST + .06, [21.2, 18.5, 9.8, -88, -60, m ? 70 : 62, 0, 0]], [LAST + .12, over(22, -108, -76, 60)], [LAST + .19, over(38, -150, -78, 57)], [LAST + .255, over(38, -190, -50, 57)], [LAST + .305, [58, 61.5, 24, -208, -21, mix(m ? 65 : 57, a[5], .7), a[6] * .6, 0]], [LAST + UP.on, a], [LAST + UP.off, b], [LAST + .82, [55, -18.6, 7.9, -334, -6.5, mix(b[5], w, .35), b[6] * .5, 0]], [LAST + .90, [40.5, -12.4, 6, -351, -1.4, mix(b[5], w, .75), 0, 0]], [LAST + 1, [30.6, -6.4, z, -360, 0, w, 0, 0]]);
    line = curve(K, s => s > 0 && s < LAST && s % 1 === 0 ? .3 : s === LAST + 1 || s === LAST + UP.on || s === LAST + UP.off ? .35 : 1); };
  const pose = s => { const p = s - LAST, q = cl(p - 1); let a = p > UP.on && p < UP.off && S3 ? s3At((p - UP.on) / (UP.off - UP.on)) : line(Math.min(s, LAST + 1)); if (q) { const z = fw / fh < .85 ? WALL.m : WALL.z; a[2] = mix(z[0], z[1], q); a[0] += .5 * q; } return { e: a.slice(0, 3), y: a[3], p: a[4], f: a[5], s: [a[6], a[7]] }; };
  fit(); addEventListener('resize', () => { fit(); wake(); }); new ResizeObserver(measure).observe($('main')); document.fonts?.ready.then(measure);
  // film izlenirken: kamera o kemerin tam karsisina gecer, digerleri kisilir, kemerdeki kopya gizlenir (isigi kalir)
  let vk = null, vw = 0; const front = k => { const f = F[k], asp = fw / fh, d = k === 'N' ? 13.5 : 11.2, e = [f.o[0] + f.n[0] * d, f.o[1] + f.n[1] * d, 1.5], t = [f.o[0], f.o[1], k === 'N' ? 3.6 : 2.75]; return { e, y: hd(e, t), p: pt(e, t), f: Math.max(k === 'N' ? 50 : 38, 2 * Math.atan(Math.tan((k === 'N' ? 40 : 24) / 2 * D) / asp) / D) }; };

  let T = 0, last = performance.now(), drawn = 0, intro = qs.has('nointro') ? 9 : 0, mx = 0, my = 0, px = 0, py = 0, act = last, cnt = 0, sum = 0, drop = 3, hov = null, far = false, open = false, kbs = 0, vel = 0, creep = 0, roll = 0, yaw0 = null, day = 0;
  cur = tgt = read(); if (cur > .4) intro = 9; moved = cur > .05; window.N = 0; alive = true; wake = () => { act = performance.now(); };
  const bench = qs.has('bench'), frz = qs.has('frz') ? +qs.get('frz') : null, on = (a, d) => sm((intro - a) / d); let ask = null, miss = 0; const turn = {}, twin = {}, swap = {}, then = {};
  // binanin disi, ay isigi ve drone cekimi ilk ekrandan sonra gelir; gelmezse yeniden istenir
  const outside = () => ask ||= Promise.all([C.outside(), aerial()]).then(([ok]) => { open = ok; act = performance.now(); }, () => { miss++; setTimeout(() => { ask = null; }, 1200 * miss); });
  const aerial = async () => { if (S3) return; const j = await (await fetch(base + 'previs/drone.json')).json(); S3 = { ...j, img: await im(base + 'previs/drone.webp') }; C.feed(C.shot, S3.img); lay(); road && road(); };
  let S = null; const sb = $('#sound'); const hear = () => { if (S !== null || !sb) return; S = false; import(base + 'sound.js').then(m => { if (!alive) return; S = m.sound(base); sb.hidden = false; const set = on => { sb.setAttribute('aria-pressed', on); sb.classList.toggle('on', on); }; sb.addEventListener('click', () => { const on = !S.active; set(on); act = performance.now(); on ? S.on().catch(() => set(false)) : S.off(); }); }, () => { }); };

  // --- suyun ustundeki nesneler
  const T3 = C.things; T3.candles = [tall() ? [26.5, 13.6, 0] : [26.9, 12.7, 0], [24.6, 14.5, 2], [27.35, 15.4, 1], [24.3, 17.1, 0], [26.95, 18.7, 2], [24.8, 20.4, 1], [27.2, 21.4, 0]].map(([x, y, k], i) => ({ x, y, k, a: i * 2.1, up: 1, on: 0 })); T3.doors = { x: 18.42, y: 16.55, hw: 1.975, open: .02 };
  const MK = T3.model = { ...(tall() ? { x: 21.9, y: 21.12, k: .052 } : { x: 20.7, y: 20.12, k: .079 }), a: 1.0, up: 0, lit: 0, line: 0 }; let floor = 0, stock = null; // mimari maket
  st.props = true; st.motes = small ? 220 : 460; let flame = 1, ajar = .02;
  const SKY0 = [...st.propSky]; function objects(dt) {
    { const k = 1 + 1.5 * (1 - sm((Math.abs(cur - 3) - .35) / .4)); st.propSky = SKY0.map(v => v * k); } // kapali kapi da ay isiginda secilir
    const v = role.N === 'a' ? F.N.a.video : null, t = v ? v.currentTime : 0, up = cur > 5.3, lit = up || !v || turn.N || t < 1.62 || t > 8.02 || still ? 1 : 0; // filmdeki mum soner, sudakiler de; filmde yeniden yaninca onlar da
    flame = mix(flame, lit, 1 - Math.exp(-dt * (lit ? 3.2 : 9))); const out = cl((cur - 1.32) / .42) * (1 - cl((cur - 5.5) / .45)), dim = 1 - seg(cur - LAST, .16, .25), n = T3.candles.length; // yukselirken mumlar yeniden cikar: yukaridan bakinca avlu onlarin isigiyla durur
    T3.candles.forEach((c, i) => { const q = lit ? i / n : 1 - i / n, own = cl(flame * 1.7 - q * .7), fl = .86 + .14 * Math.sin(T * 7.3 + i * 2) * Math.sin(T * 3.1 + i); c.up = 1 - sm(cl(out * 1.5 - i * .07)); c.on = own * fl * (1 - out) * dim * cl((intro - .5 - i * .22) / .7); });
    // Aydinlikevler: filmde bina yukselirken maketi sudan kat kat cikar; film geceye donunce pencereleri tek tek yanar, film basa donerken suya iner
    if (cur > .4 && !stock) stock = C.model(base + 'previs/maket').catch(() => { stock = null; }); const mk = C.maket;
    if (mk) { const f = F.W3.a.video, ft = f && role.W3 === 'a' ? f.currentTime : 0, fl = f?.duration || 13.33, near = 1 - sm((Math.abs(cur - 2) - .30) / .36), S = mk.steps, n = S.length - 1, q = cl((ft - .45) / 4.6) * n, j = Math.min(n - 1, Math.floor(q)), h = still || !f || !f.seen || turn.W3 ? 1 : mix(S[j], S[j + 1], sm((q - j) * 1.3)) / S[n] * (1 - sm((ft - fl + .75) / .65)), u = h * near;
      if (j !== floor && near > .6 && q > 0 && q < n) for (const [a, b] of [[-.95, -.9], [.95, -.7], [.9, .8], [-.8, .9]]) C.drop(MK.x + a * MK.k * 10, MK.y + b * MK.k * 10, .07, .013); floor = j; MK.line = mix(MK.line, Math.abs(u - MK.up) > .004 ? 1.1 : 0, 1 - Math.exp(-dt * 5)); MK.up = mix(MK.up, u, 1 - Math.exp(-dt * 9)); if (MK.up < .003) MK.up = 0; { const want = (still || !f || !f.seen || turn.W3 ? 1 + .3 * Math.sin(T * .12) : 1.42 - .8 * cl(ft / fl)) - .12 * px + .2 * (cur - 2); MK.a = MK.up < .01 ? want : mix(MK.a, want, 1 - Math.exp(-dt * 2.2)); } /* doner tabla: iki yuzu de gorunur, kesit yuzleri hic donmez */ MK.lit = mix(MK.lit, still || turn.W3 ? .7 : cl((ft - 8.3) / 2.3) * (1 - cl((ft - fl + .8) / .5)), 1 - Math.exp(-dt * 4)); }
    // Iletisim filminin kapisi: kivilcimla aralanir, film biterken kapanir
    const w = F.W2.a.video, wt = w ? w.currentTime : 0, len = w?.duration || 9.75, close = Math.abs(cur - 3), go = close > .8 ? .03 : w && w.seen ? .03 + .97 * cl((wt - .15) / 1.9) * (1 - cl((wt - len + 1.1) / .9)) : .45; ajar = mix(ajar, still ? .6 : go, 1 - Math.exp(-dt * 2.2)); T3.doors.open = .035 + 1.27 * sm(ajar) + .012 * Math.sin(T * .8) * (still ? 0 : 1); F.W2.light = .06 + .94 * sm(ajar);
  }

  function light(p) {
    // gece -> drone cekimi (isik filmin kendisinden) -> duvarda gun dogumu
    const nig = seg(p, .02, .14), wal = seg(p, UP.off, .97); day = seg(p, UP.off - .02, UP.off + .12); const DAWN = { top: [.03, .075, .12], hor: [.13, .17, .19], glo: [.42, .22, .08] };
    st.top = mixv(B.top, DAWN.top, day); st.hor = mixv(B.hor, DAWN.hor, day); st.glo = mixv([0, 0, 0], DAWN.glo, day); st.skyLight = mixv(mixv(B.skyLight, [.017, .042, .060], nig), [.034, .080, .106], day); st.bounce = mixv([0, 0, 0], [.08, .04, .015], day); st.stars = 1 - .9 * day;
    st.out = open && p > .015; st.near = st.out ? mix(.6, .1, wal) : .05; st.far = st.out ? 2200 : 120; st.wet = 1 - cl(p / .08); st.fogK = .0042 * seg(p, .04, .16); st.haze = .26 * seg(p, .05, .14) * (1 - seg(p, .20, .31)); st.line = 1 - seg(p, .27, UP.on - .005); st.dry = p > .8; st.mist = B.mist * (1 - cl(p / .1)); st.props = p < .25;
    if (p > UP.off - .02) { st.sunAz = 112; st.sunEl = 13; st.sunC = [.92, .37, .105].map(v => v * mix(1, .60, seg(cur, LAST + 1.0, LAST + 1.10))); } else { st.sunAz = 236; st.sunEl = 38; st.sunC = [.034, .070, .100].map(v => v * (open ? 1.25 + 1.5 * nig : 0)); }
    // duvarda gunes kemer bicimine daralir, iletisim boyunca yavasca kayar
    st.gobK = seg(p, .82, .87); if (st.gobK) { const q = cl(cur - LAST - 1), m = fw / fh < .85, w = q ? st.eye : line(LAST + 1), f = q ? st.fov : line(LAST + 1)[5], hh = Math.max(3, -w[1]) * Math.tan(f / 2 * D), hw = hh * fw / fh, S0 = m ? 6.6 : 7.4, S = mix(150, S0, Math.pow(seg(p, .84, 1.0), .42)), cx = w[0] + hw * (m ? mix(.30, -.1, q) : mix(.16, -.22, q)) + .004 * S0, cz = Math.min(8.2, w[2] + hh * (m ? mix(.62, .2, q) : mix(.72, .55, q))) - .228 * S0; st.gob = [cx - .416 * S, cz - .40 * S, S, S]; } // isik once butun duvardadir, ortasindan kemere toplanir
    // drone cekimi: once resim binanin cizimine oturur, sonra kaydirdikca akar, sonunda duvara inerken tasa donusur
    if (S3) { const u = (p - UP.on) / (UP.off - UP.on), c = u <= 0 ? s3At(0) : s3At(u), inn = cl((p - .20) / (UP.on - .20)), out = seg(p, .80, .90); st.pj = [p >= UP.on && p <= UP.off ? 1 : p < UP.on ? .999 * sm(inn) : .999 * (1 - out), p > UP.on - .012 && p < UP.off + .012 ? .0001 : .14, p < UP.on ? 1 : 0, 0]; if (st.pj[0] > 0) { const n = S3.n - 1, x = cl(u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, q = S3.k[i].map((v, j) => v + (S3.k[i + 1][j] - v) * f); st.pjm = C.lens(q, S3.w / S3.h); st.pje = q.slice(0, 3); reel(u); } else st.pjm = null; const film = p > UP.on - .02 && p < UP.off + .02 ? 1 : 0, k = film ? cl(Math.min(p - UP.on + .02, UP.off + .02 - p) / .02) : 0; st.toe = mix(B.toe, .0006, k); st.vig = mix(B.vig, .16, k); st.grain = mix(B.grain, .02, k); }
  }
  // drone cekiminin videosu: kaydirma onu ileri geri sarar
  let dv = null; const reel = u => { if (still && !dv) return; if (!dv) { dv = clip(base + 'previs/drone' + sfx + '.mp4', false); dv.addEventListener('loadeddata', () => { C.shot.video = dv; act = performance.now(); }, { once: true }); dv.load(); } if (dv.readyState < 2 || dv.seeking) return; const t = cl(u) * (S3.n - 1) / S3.fps + .001; if (Math.abs(t - dv.currentTime) > .5 / S3.fps) { dv.currentTime = t; act = performance.now(); } };

  // --- cizim ve orulme: filmin isigi ulastigi yeri tasa cevirir, gerisi gri maket ve perspektif cizimi kalir (previs).
  // Duraklarda avlu bitmis, aralarda maket. Karanlik kemer ad yazilana kadar maketin icindedir
  const hub = k => { const f = F[k]; return [f.o[0], f.o[1], f.h * .38]; }, reach = x => x >= 1 ? 99 : -6 + x * 36, EAST = [35 + 400 * Math.sin(112 * D), 19 + 400 * Math.cos(112 * D), 3]; let grown = 0, pre = 0;
  const pv = $('.pv'), pvl = pv && $$('span', pv), num = new Intl.NumberFormat(root.lang || 'en', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); let pvs = '';
  function draft(p, dt, c, h) {
    const i = Math.min(LAST - 1, Math.floor(cur)), u = cur - i, n = Math.min(1, (yours.dataset.done ? 9 : clean(nm?.value).trim().length) / 7); grown += (n - grown) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(grown - n) > .004) act = performance.now();
    const yr = grown > .985 ? 99 : grown < .004 ? -9 : -1 + grown * 27, off = 1 - seg(u, .06, .42), on1 = seg(u, .58, .95); let a, b;
    if (p > 0) { a = [EAST, -9]; b = [EAST, p > UP.off ? 9e3 : -9]; }
    else if (i === 0) a = b = [hub('N'), Math.max(reach(off), reach(on1), 8.5)];
    else if (i === YOURS - 1) { a = u < .5 ? [hub('W2'), reach(off)] : [hub('E3'), -6 + 10.2 * on1]; b = [hub('E2'), u < .5 ? -9 : Math.min(yr, reach(on1))]; }
    else if (i === YOURS) { a = [hub('E3'), Math.max(4.2, reach(seg(u, .16, .92)))]; b = [hub('E2'), yr]; }
    else { a = [hub(STOP[i].k), reach(off)]; b = i === LAST - 1 ? [hub('E3'), -9] : [hub(STOP[i + 1].k), reach(on1)]; }
    // previs dugmesi: avlu makete doner
    const k = Math.round(cur) < LAST && STOP[Math.round(cur)].k, want = k && turn[k] && Math.abs(cur - Math.round(cur)) < .3 ? 1 : 0; if (Math.abs(pre - want) > .002) { pre += Math.sign(want - pre) * Math.min(Math.abs(want - pre), dt / 1.15); act = performance.now(); } if (pre > 0 && p === 0) { const r = -9 + 33 * (1 - sm(pre)); a[1] = Math.min(a[1], r); b[1] = Math.min(b[1], r); }
    // acilis: once mum, sonra kacis noktasindan disari dogru cizgiler, sonra taslar
    st.born = intro < 2.2 ? 2 + 34 * sm(intro / 1.7) : 999; if (intro < 6.4 && p === 0) { const r = -6 + 36 * Math.pow(cl((intro - .9) / 4.1), 1.2); if (i === 0) a = b = [hub('N'), Math.min(a[1], intro > 5 ? 99 : r)]; }
    st.clay = [...B.clay.slice(0, 3), p > 0 ? 1.25 : cl((intro - .8) / 2)]; st.px = dpr; st.rag = p > 0 ? 8 : 2.6; st.wave = [[...a[0], a[1]], [...b[0], b[1]]]; st.know = [seg(p, .05, .14) * (1 - seg(p, .24, UP.on)), seg(p, .02, .22) * 1.02];
    // kosedeki previs satiri: sahnenin gercek kamerasi (36 x 24 sensore gore odak, zeminden yukseklik)
    if (pv) { const o = player.open ? 0 : p > 0 ? 1 - seg(p, UP.on - .05, UP.on) : (1 - cl((Math.max(a[1], b[1]) - 9) / 12)) * cl(intro / .9); pv.style.opacity = o.toFixed(2); pv.classList.toggle('on', o > .02); if (o > 0) { const asp = fw / fh, t = Math.tan(c.f / 2 * D), s = Math.round(18 / (asp > 1 ? t * asp : t)) + ' mm|' + num.format(Math.max(.1, h)) + ' m'; if (s !== pvs) { pvs = s; s.split('|').forEach((x, j) => { pvl[j].textContent = x; }); } } }
  }

  function tick(t) {
    if (window.STOP) return; requestAnimationFrame(tick);
    const raw = t - last; if (document.hidden) { last = t; return; }
    tgt = window.FORCE ?? read(); const held = !open && cur > LAST + .0099 && tgt > cur; if (held && miss > 2) return lost(); /* dis sahne uc kez gelmedi: hazir kareler */ const busy = (!held && Math.abs(tgt - cur) > 1e-4) || t - act < 1600 || intro < 4 || sign.busy();
    if (window.FORCE == null && !busy && (still || cur > LAST + 1)) { last = t; return; } // duvarda ve durdurulmusken yalniz hareket olunca cizilir
    if (!bench && raw < (busy ? 11 : t - act < 8000 ? 31 : 64) && cur > LAST) return; const dt = Math.min(.05, raw / 1000); last = t; intro = frz ?? intro + dt; if (!still) T = frz != null ? 0 : T + dt;
    if (cur > LAST + .12 && !far) { far = true; cnt = sum = 0; } // disi daha agir bir sahne: hiz orada bir kez daha olculur
    if (cnt < 90 && intro > 4 && t - act < 1500) { cnt++; sum += raw; if (cnt === 90) { const a = sum / 90; if (a > Math.max(24, beat * 1.6) && dpr > least + .05) { dpr = Math.max(least, dpr * (a > Math.max(40, beat * 2.4) ? .62 : .8)); fit(true); cnt = sum = 0; } } }
    // kaydirmayi izleyen yay: ivmesi de yumusak, sarsinti yok
    const was = cur; if (window.FORCE != null || root.classList.contains('cut')) { cur = tgt; vel = 0; } else { const w = cur > LAST + 1 ? 15 : small ? 11 : 7.6, n = Math.max(1, Math.ceil(dt / .009)), h = dt / n; for (let k = 0; k < n; k++) { vel += (w * w * (tgt - cur) - 2 * w * vel) * h; cur += vel * h; } if (Math.abs(tgt - cur) < 1e-4 && Math.abs(vel) < 1e-3) { cur = tgt; vel = 0; } } cur = cl(cur, 0, LAST + 2); if (!open && cur > LAST + .01) { cur = LAST + .01; vel = 0; } /* disi gelmeden avludan cikilmaz */ if (Math.abs(cur - was) > 1e-4) act = t; if (cur > .03) moved = true;
    if (intro > 2.6 || cur > 1) { outside(); hear(); }
    const ks = 1 - Math.exp(-dt * 3); px += (mx - px) * ks; py += (my - py) * ks; kbs += (kb / fh - kbs) * (1 - Math.exp(-dt * 8));
    const p = Math.max(0, cur - LAST), c = window.POSE || pose(cur), rest = 1 - cl(Math.abs(cur - Math.round(cur)) / .12); creep = mix(creep, p === 0 && !still ? rest : 0, 1 - Math.exp(-dt * (rest > .5 ? .22 : 1.6))); // durakta kamera cok yavas yaklasmayi surdurur
    vw = cl(vw + (player.open ? dt : -dt) / .95); const V = sm(vw); if (V && vk) { const q = front(vk); c.e = mixv(c.e, q.e, V); c.y = mix(c.y, q.y, V); c.p = mix(c.p, q.p, V); c.f = mix(c.f, q.f, V); c.s = mixv(c.s, [0, 0], V); }
    // fare: goz yana kayar, bakis kemerde kalir; mumlar ve sutunlar arasinda gercek derinlik gorunur
    const sway = still ? 0 : 1 - cl(p * 9), pk = (p > .9 ? .3 : p > .02 ? .12 : 1) * (1 - V * .7), slide = px * .62 * pk, back = Math.atan2(slide, 10.5) / D, yaw = (c.y + back - px * 1.0 * pk + Math.sin(T * .23) * .3 * sway) * D, pit = (c.p + py * .9 * pk + Math.sin(T * .31) * .16 * sway) * D, e = [...c.e]; e[0] += Math.cos(yaw) * slide - Math.sin(yaw) * creep * .75; e[1] += Math.sin(yaw) * slide + Math.cos(yaw) * creep * .75; e[2] += (Math.sin(T * .4) * .014) * sway - py * .10 * pk;
    const dy = yaw0 == null ? 0 : (c.y - yaw0) / Math.max(dt, .004); yaw0 = c.y; roll = mix(roll, cl(-dy * .010, -2.4, 2.4) * (1 - cl((p - .2) * 20)) * (still ? 0 : 1), 1 - Math.exp(-dt * 2.6));
    st.eye = e; st.at = [e[0] - Math.sin(yaw) * Math.cos(pit), e[1] + Math.cos(yaw) * Math.cos(pit), e[2] + Math.sin(pit)]; st.fov = c.f; st.roll = (roll + (c.r || 0)) * D; st.shift = [c.s[0], c.s[1] + kbs * (p < .1 ? 1 : 0)]; light(p); draft(p, dt, c, e[2]); objects(Math.min(.25, raw / 1000));
    // isiklar: acilista once mum, sonra taslar, sonra oteki kemerler; her durakta sahne o filmin
    const i = Math.min(LAST - 1, Math.floor(cur)), u = sm(cur - i), a = STOP[i].lit, b = STOP[i + 1]?.lit || HERE, up = [1, on(2.6, 1.6), on(3.6, 1.6), on(3.1, 1.6)]; st.light = B.light * mix(.45, 1, on(.6, 3)); st.dust = B.dust * on(1.2, 3) * (1 - cl(p * 9));
    KEYS.forEach((k, j) => { let v = p > 0 ? mix(STOP[LAST - 1].lit[j], HERE[j], cl(p * 8)) : mix(a[j], b[j], u); if (j === 0 && i === 3 && p === 0) v = Math.max(v, Math.sin(Math.PI * cl(cur - i)) * .95); F[k].on = v * up[j] * (1 - seg(p, .17, .25)); F[k].hide = p > .25; });
    sign.hot(hov === 'E2'); const g = sign.level(cur, dt, YOURS); F.E2.hide = p > .25; if (g > 0 && sign.paint(T, dt)) C.feed(F.E2.a, sign.canvas); F.E2.on = g; F.E2.light = 5; F.E2.gain = 1.35;
    if (V && vk) for (const k in F) if (k !== vk) F[k].on *= 1 - .86 * V;
    for (const k in F) { const f = F[k]; f.hov = mix(f.hov || 0, hov === k ? 1 : 0, ks); if (k !== 'E2') f.gain = (1 + .14 * f.hov) * (k === vk ? 1 - .985 * V : 1); if (swap[k] != null) { f.mix = mix(f.mix, swap[k], 1 - Math.exp(-dt * 4.2)); if (Math.abs(f.mix - swap[k]) < .004) { f.mix = swap[k]; delete swap[k]; const g = then[k]; delete then[k]; g && g(); } else act = t; } }
    if (!still && p < .1 && (drop -= dt) < 0) { drop = 2.6 + Math.random() * 4; const q = C.touch(.15 + Math.random() * .7, .72 + Math.random() * .24, .16, .010); if (q && S) S.drop(q[0], q[1], .35 + Math.random() * .5); }
    if (S && S.active) { S.listener(e[0], e[1], e[2], yaw); S.film('moon', null, null, F.N.on * (1 - F.N.mix)); S.film('a175', null, null, F.W3.on * (1 - F.W3.mix)); S.film('iletisim', null, null, F.W2.on * F.W2.light); S.film('gevher', null, null, F.E3.on * (1 - F.E3.mix)); for (const [k, n] of [['N', 'moon'], ['W3', 'a175'], ['W2', 'iletisim'], ['E3', 'gevher']]) { const v = F[k].a.video; if (v && !v.paused && v.seen && !v.seeking) S.phase(n, v.currentTime, v.duration); } S.scene(p < .10 ? 'night' : p < UP.off ? 'above' : cur < LAST + 1.04 && !document.activeElement?.closest('#cform') ? 'dawn' : 'hush'); }
    captions(); if (++drawn % 12 === 1) conduct(); C.frame(T, still ? 0 : dt); window.N++;
    if (drawn === 2) root.classList.add('gl');
  }

  // --- el degince: su halkalari, filme basinca o kemere gidilir
  const AT = { N: 1, W3: 2, W2: 3, E2: YOURS, E3: 5 }, inCourt = () => cur < LAST + .15, hit = ev => !ev.target.closest('a,button,input,textarea,select,label,dialog,header,.paper');
  addEventListener('pointermove', ev => { if (!drawn || !alive) return; act = performance.now(); if (ev.pointerType === 'mouse') { mx = ev.clientX / innerWidth * 2 - 1; my = ev.clientY / innerHeight * 2 - 1; } if (!inCourt()) { hov = null; root.style.cursor = ''; return; } const x = ev.clientX / fw, y = ev.clientY / fh; C.touch(x, y, .03, .011); if (ev.pointerType === 'mouse') { hov = hit(ev) ? C.pick(x, y) : null; root.style.cursor = hov ? 'pointer' : ''; } }, { passive: true });
  addEventListener('pointerdown', ev => { if (!drawn || !alive) return; act = performance.now(); if (inCourt() && !player.open) { const q = C.touch(ev.clientX / fw, ev.clientY / fh, .12, .014); if (q && S && hit(ev)) S.drop(q[0], q[1], .8); } }, { passive: true });
  addEventListener('click', ev => { if (!drawn || !alive || !inCourt() || !hit(ev) || getSelection()?.toString()) return; const k = C.pick(ev.clientX / fw, ev.clientY / fh); if (!k) return; const i = Math.round(cur); if (k === 'E2' && i === YOURS) return nm && !nf.hidden && nm.focus({ preventScroll: true }); if (i && i < LAST && STOP[i].k === k) ($('[data-film],[data-yt]', stops[i]) || $('.row a.b', stops[i]))?.click(); else goTo(AT[k]); });
  addEventListener('keydown', ev => { act = performance.now(); if (nm && !nf.hidden && Math.abs(cur - YOURS) < .2 && ev.key.length === 1 && ev.key !== ' ' && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !ev.target.closest('input,textarea,select,button,a,dialog')) nm.focus({ preventScroll: true }); }); // karanlik kemerde dogrudan yazmaya baslanabilir

  // --- film <-> 3D: ayni planlarin once gri maket, sonra film hali (tek video) kemere iner
  $$('[data-swap]').forEach(b => { const k = b.dataset.swap, own = b.textContent, f = F[k], n = LOOP[k].y, sr = $('.sr[data-other]', b.closest('.stop')), says = sr && [sr.textContent, sr.dataset.other]; const get = () => twin[k] ||= Object.assign(clip(base + 'loops/' + n + sfx + '.mp4'), { of: null }); b.addEventListener('pointerenter', get); b.addEventListener('click', () => {
    turn[k] = !turn[k]; b.textContent = turn[k] ? b.dataset.back : own; if (sr) sr.textContent = says[turn[k] ? 1 : 0]; act = performance.now(); const v = get(); f.rev = 0; if (!turn[k]) { swap[k] = 0; return conduct(); }
    const go = () => { if (!turn[k]) return; try { v.currentTime = 0; } catch { } f.b.video = v; f.b.last = -1; C.feed(f.b, v); swap[k] = 1; act = performance.now(); conduct(); }; v.readyState > 1 ? go() : v.addEventListener('loadeddata', go, { once: true }); }); });

  // --- oynatici: film onde oynarken isigi avluya vurur
  $$('.stop [data-film],.stop [data-yt]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); const i = stops.indexOf(b.closest('.stop')); act = performance.now(); if (S) S.duck(1); if (!STOP[i]) return play(b, () => { }, () => { if (S) S.duck(0); act = performance.now(); }); const k = STOP[i].k, f = F[k]; if (Math.abs(i - cur) > .5) setTimeout(() => { if (player.open) { scrollTo({ top: topOf(i), behavior: 'instant' }); cur = tgt = read(); } }, 1000); play(b, v => { vk = k; hov = null; if (v) { f.a.keep = f.a.video ?? null; f.a.video = v; } }, () => { if (f.a.keep !== undefined) { f.a.video = f.a.keep ?? undefined; f.a.last = -1; delete f.a.keep; } if (S) S.duck(0); act = performance.now(); }); }));

  $('#cform')?.addEventListener('focusin', () => { act = performance.now(); }); // sahne bir kez daha calisir: kuslar susar
  // --- hareketi durdur
  const pb = $('#pause'); if (pb) { pb.hidden = false; const set = s => { still = s; pb.setAttribute('aria-label', s ? pb.dataset.play : pb.dataset.pause); pb.classList.toggle('on', s); act = performance.now(); conduct(); try { s ? localStorage.setItem('avlu-still', '1') : localStorage.removeItem('avlu-still'); } catch { } }; pb.addEventListener('click', () => set(!still)); try { if (localStorage.getItem('avlu-still')) set(true); } catch { } }

  addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) for (const n in vids) vids[n].pause(); else { act = last; conduct(); } });
  const lost = () => { if (window.STOP) return; window.STOP = true; alive = false; root.classList.remove('gl'); root.style.cursor = ''; for (const n in vids) vids[n].pause(); if (S && S.active) S.off(); [pb, sb, ...$$('[data-swap]')].forEach(b => { if (b) b.hidden = true; }); stills(); }; // 3D gitti: hazir kareler, sahte dugme kalmaz
  cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); lost(); });
  road = () => { if (!line) return; const f = [], n = 168, at = k => pose(k / n * LAST).e; for (let k = 0; k < n; k++) f.push(...at(k), ...at(k + 1), k / n, 16); // cizimde gorunen turuncu yol: ziyaretcinin az once gectigi kamera yolu, duraklarda kadraj piramidi
    for (let i = 0; i < LAST; i++) { const c = pose(i), y = c.y * D, q = c.p * D, d = [-Math.sin(y) * Math.cos(q), Math.cos(y) * Math.cos(q), Math.sin(q)], r = [Math.cos(y), Math.sin(y), 0], h = Math.tan(c.f / 2 * D) * 1.05, w = h * fw / fh, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c.e[0] + d[0] * 1.05 + r[0] * (w * (a + c.s[0])), c.e[1] + d[1] * 1.05 + r[1] * (w * (a + c.s[0])), c.e[2] + d[2] * 1.05 + h * (b + c.s[1])]); P.forEach((x, j) => f.push(...c.e, ...x, i / LAST, 16, ...x, ...P[(j + 1) % 4], i / LAST, 16)); }
    C.path(f); }; road();
  conduct(); requestAnimationFrame(tick); Object.assign(window, { C, GO: s => { measure(); scrollTo({ top: yOf(s), behavior: 'instant' }); window.FORCE = s; }, YOF: s => { measure(); return yOf(s); }, READY: true });
}

// --- sag/sol ok tuslari ve yana kaydirma: bir sonraki kemer
const step = d => { const i = Math.round(Math.min(read(), LAST)) + d; if (i >= 0 && i <= LAST) goTo(i); };
addEventListener('keydown', ev => { if (ev.altKey || ev.ctrlKey || ev.metaKey || player.open || ev.target.closest('input,textarea,select,video')) return; const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (d && read() < LAST + .5) { ev.preventDefault(); step(d); } });
let sw = null;
addEventListener('touchstart', ev => { const q = ev.touches[0]; sw = ev.touches.length === 1 && !player.open && read() < LAST + .5 && !ev.target.closest('input') ? [q.clientX, q.clientY, performance.now()] : null; }, { passive: true });
addEventListener('touchend', ev => { if (!sw) return; const q = ev.changedTouches[0], x = q.clientX - sw[0], y = q.clientY - sw[1]; if (Math.abs(x) > 48 && Math.abs(x) > 1.8 * Math.abs(y) && performance.now() - sw[2] < 700) step(x < 0 ? 1 : -1); sw = null; }, { passive: true });

// 3D gelene kadar da yazi dogru durakta dursun (baska sayfadan #contact ile gelen formu gorur)
const early = () => { if (alive || root.classList.contains('no-gl')) return; measure(); cur = tgt = read(); captions(); }; early(); addEventListener('scroll', early, { passive: true }); addEventListener('load', early);
const plain = () => { stills(); $$('[data-swap]').forEach(b => { b.hidden = true; }); $$('.stop [data-film],.stop [data-yt]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); play(b); })); };
if (calm.matches || saver || qs.has('stills')) plain(); else live().catch(e => { window.ERR = String(e.stack || e); console.warn('avlu:', e.message); alive = false; plain(); });
