// D stilinin odasi: kapi/oda.js'in kopyasi. Farki: havuz filmi 1.5 (genis) ya da .64 (dik), hem yandan hem ustten kesilir; dalis biraz daha uzun surer.
// Oda: havuzdan girilen tek salon. Tiklama tek harekettir ve film hic kaybolmaz:
//   cephe kapiya yaklasir -> ayni goruntu, ayni yerde odanin perdesinde -> kamera biraz geri cekilir, oda gorunur -> asil film ilk aydinlik karesinde duz kesmeyle baslar.
// Dugme: <a|button data-oda="N|W3|W2|E3" data-film|data-yt [data-from] ...><video muted loop playsinline poster></video></...>
// Bu dosya cepheyi tanimaz: cephe() ya da duz() nesnesinin git / kare / sus / uyan islevleri yeter (D stili ayni nesneyi verir).
const D = Math.PI / 180, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); }, seg = (x, a, b) => ease((x - a) / (b - a)), lin = (x, a, b) => cl((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
const DIRS = { N: 0, W3: 90, W2: 90, E3: -90 }, LIGHT = { E3: 'gevher-ic' }, ILK = { ...LIGHT }, YT = 'https://www.youtube-nocookie.com'; // YouTube karesi dokuya alinamaz: Gevher'in odasini kendi donen filmimiz aydinlatir
export const AR = { N: 1.5, W3: .5625, W2: 2.37, E3: 1.7778 }; // oynaticidaki filmin orani
const GOZ = { N: 2.6, W3: 1.25, W2: 1.4 }; // yerlesince oda isigi kac katina cikar
const REST = .87; // salonun kendi sahnesinde yazilarin bittigi, perdenin tam oldugu an (salon.js ACT.*.play)
// havuz filmlerinin gecis anlari (sn): dalarken ekranda iki plan ust uste ya da ani kesme olmasin diye film o araliga girmeden yavaslar, icindeyse hizla cikar
const KES = { 'flawless-m': [[1.99, 2.01], [3.99, 4.01], [5.99, 6.01]], 'no3-m': [[2.78, 2.80], [4.66, 4.68]], 'gevher-m': [[1.61, 1.63], [3.92, 4.42], [5.53, 5.55]], 'moon-m': [[1.70, 1.72], [3.95, 3.97], [5.37, 5.39], [7.07, 7.09]], 'a175-m': [[1.74, 1.76], [4.16, 4.18]], 'iletisim-m': [[2.20, 2.22], [4.82, 4.84], [5.70, 5.72], [6.74, 6.76], [8.45, 8.47]], 'iletisim-tr-m': [[2.20, 2.22], [4.82, 4.84], [5.70, 5.72], [6.74, 6.76], [8.45, 8.47]], 'kultepe-m': [[2.49, 2.51], [4.91, 4.93]], 'asikli-m': [[1.41, 1.43], [3.91, 3.93], [6.32, 6.34]] }; for (const k of Object.keys(KES)) KES[k.replace('-m', '-t')] = KES[k.replace('-m', '-b')] = KES[k]; // telefon kopyasi ayni kurgu
// zaman cizgisi, varisin payi olarak (1 = SURE.git)
const Z = { zum: .60, ac: [.47, .60], geri: [.50, 1], yaz: .82, film: .74 }, K = { ac: [.30, .54], geri: [0, .37] }, SURE_ = { git: [900, 700], don: [600, 450] }; // [genis, telefon] ms

// k salonunu, perde r = [sol, ust, en, boy] (kareye oran) dikdortgenine otursun diye kurar. v: 1 = seyir isigi (salon kisilir), oda: { as, kes, mix, sus, kenar } perdedeki goruntu
export function pose(C, SAL, k, r, { asp, T = 0, dt = 0, v = 0, ft = 0, fl = 0, dry = 0, oda = null, goz = 0 }) {
  const st = C.st, f = C.films[k], m = asp < .85, q = { r: REST, b: false, T, dt, asp, m, on: 1 + ((GOZ[k] || 1) - 1) * goz, wide: cl((asp - .85) / .55), text: [], v, ft, fl, dry, oda, stop: { e: [f.o[0] + f.n[0] * 7, f.o[1] + f.n[1] * 7, 1.1], y: DIRS[k], p: 0, f: 50, s: [0, 0] } };
  for (const n in C.films) C.films[n].on = n === k ? 1 : 0; f.mix = oda ? Math.max(.002, oda.mix) : 0;
  st.film = (C.film0 ??= st.film) / q.on; SAL.room(k, q); if (v > 0) SAL.R.beam = mix(SAL.R.beam, Math.min(SAL.R.beam, .0022), v); const c = SAL.seat(k, q, r), y = c.y * D;
  st.eye = c.e; st.at = [c.e[0] - Math.sin(y), c.e[1] + Math.cos(y), c.e[2]]; st.fov = c.f; st.roll = 0; st.shift = c.s;
}
// hazir karede perdenin yeri: hem cekerken hem yerlestirirken ayni hesap
export const SHOT = { d: [2200, 1000], m: [900, 2100] };
export const stillRect = (k, m) => { const [W, H] = SHOT[m ? 'm' : 'd'], a = m && k === 'W2' ? 4 / 3 : AR[k]; let h = m ? (k === 'W3' ? .66 : W / a / H) : .62, w = h * H * a / W; return [.5 - w / 2, .47 - h / 2, w, h]; };

export function odalar({ box, play, kapat, sure: SURE = SURE_, base = new URL('.', import.meta.url).href, ver = new URL(import.meta.url).search, cephe, front, screen, dolu = () => { }, still = () => false, hata = () => { } }) {
  // box: #oda (sabit, tam ekran: <img class=still>, <canvas class=perde>, <canvas class=motor>). cephe(): cephenin nesnesi. front(k, on): sayfa kendi islerini yapar. dolu(k): oda durdu, yazilar gelsin. hata(k): film gelmedi
  const cv = box.querySelector('.motor'), im = box.querySelector('img'), pc = box.querySelector('.perde'), px = pc.getContext('2d'), root = document.documentElement, qs = new URLSearchParams(location.search), small = innerWidth < 700, cap = qs.has('cap');
  const lazy = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData || qs.has('stills') || small && (navigator.deviceMemory || 4) < 3;
  let C = null, SAL = null, job = null, dead = lazy, k = null, i = 0, btn = null, door = null, dir = 0, t0 = 0, sure = 1, T = 0, last = 0, raf = 0, dpr = Math.min(devicePixelRatio || 1, 1.5), n = 0, sum = 0, lamp = null, hizli = false, B = null, L = null, acildi = 0, ustte = 0, hazir = false, yazili = false, yt = null, sira = null, bas = 0, r0 = null, o0 = 1, lt = 0, goz = 0, son1 = 0, bk = 0, hizK = 0, loop = 1.5, son = null, afis = null, m0 = 1, bosver = false;
  // filmin gecisini dalisin disinda tut: gecis cok yakinsa hemen 4 kat hizla gecilir (kamera daha kimildamadan), degilse varisa kadar biraz yavaslanir
  const tempo = kal => { if (!door || hizli || hizK === 1 || !(door.duration > 0)) return; const c = door.currentTime, d = door.duration, L = KES[door.dataset.ad + '-m'] || [], g = [...L, ...L.map(w => w.map(x => x + d))].find(w => w[1] > c), a = g ? g[0] - .05 - c : 9, r = a / Math.max(.01, kal); hizK = a < .05 || r < .4 ? 2 : 1; door.playbackRate = hizK === 2 ? 4 : Math.min(1, r); };
  const duzHiz = () => { hizK = 0; if (door && door.playbackRate !== 1) door.playbackRate = 1; };
  const now = () => performance.now(), asp = () => box.clientWidth / box.clientHeight;
  const kutu = e => { const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }, oran = r => [r.x / box.clientWidth, r.y / box.clientHeight, r.w / box.clientWidth, r.h / box.clientHeight]; // innerHeight degil: telefonda adres cubugu ikisini ayirir
  const ara = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
  const fit = () => C.size(Math.round(box.clientWidth * dpr), Math.round(box.clientHeight * dpr));
  const slot = (s, src) => { const q = C.films[k][s], v = src.tagName === 'VIDEO'; if (q.kim === src) return; Object.assign(q, { cuts: null, part: 0, man: null, manc: null, foc: [.5, .5], zoom: 1, video: v ? src : undefined, last: -1, kim: src }); if (!v || src.readyState > 1) C.feed(q, src); };
  const boot = () => job ||= dead ? Promise.resolve(false) : (async () => {
    const { court } = await import(base + 'court.js' + ver); C = await court(cv, { base, room: true, pack: 'oda', small, lmSize: 1, msaa: small ? 2 : 4, capture: cap });
    SAL = await C.salons(ver); C.st.px = dpr; cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); gone(); });
    if (!k) C.size(256, 144); for (const x in DIRS) { if (k && x !== k) continue; for (const f of SAL.prep(x, [], small)) f(); if (!k) { pose(C, SAL, x, [.2, .1, .6, .7], { asp: 16 / 9, dry: 1 }); C.frame(0, 0); SAL.off(); } await new Promise(r => setTimeout(r, 30)); } // ilk cizimin bedeli burada odenir
    if (!k) C.size(2, 2); return true;
  })().catch(e => { window.ERR = String(e.stack || e); console.warn('oda:', e.message); gone(); return false; });
  const gone = () => { dead = true; C = SAL = null; box.classList.remove('gl'); if (k && !raf) uyan(); }; // film sayfada oynamayi surdurur, altina hazir kare gelir
  const uyan = () => { if (!raf && k) { last = now(); raf = requestAnimationFrame(tick); } };
  const hedefB = () => { const e = screen(); if (e?.isConnected) { const r = kutu(e); if (r.w > 40) B = r; } B ||= { x: box.clientWidth * .2, y: box.clientHeight * .2, w: box.clientWidth * .6, h: box.clientWidth * .6 / AR[k] }; return B; };

  // hazir kare: perdesi r'nin altina gelecek kadar buyutulur ve kaydirilir. Goz karsidan baktigi icin matrix3d gerekmez
  function resim(r) { const m = asp() < .85, [W, H] = SHOT[m ? 'm' : 'd'], src = base + 'oda/' + (m ? 'm-' : 'd-') + k + '.webp'; if (im.getAttribute('src') !== src) { im.src = src; im.style.width = W + 'px'; im.style.height = H + 'px'; } const q = stillRect(k, m), s = Math.max(r.w / (q[2] * W), r.h / (q[3] * H)); im.style.transform = `translate(${r.x + r.w / 2 - (q[0] + q[2] / 2) * W * s}px,${r.y + r.h / 2 - (q[1] + q[3] / 2) * H * s}px) scale(${s})`; }
  // motor yoksa perdeyi duz bir tuval oynatir: ayni goruntu, ayni kesim, ayni yol
  function perde(r, kes, a) { const o = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(box.clientWidth * o), H = Math.round(box.clientHeight * o); if (pc.width !== W || pc.height !== H) { pc.width = W; pc.height = H; } px.clearRect(0, 0, W, H); const g = door?.readyState > 1 ? door : afis?.complete && afis.naturalWidth ? afis : null; if (g) { const w = g.videoWidth || g.naturalWidth, h = g.videoHeight || g.naturalHeight; px.drawImage(g, kes[0] * w, kes[1] * h, kes[2] * w, kes[3] * h, r.x * o, r.y * o, r.w * o, r.h * o); } if (son && a > 0) { px.globalAlpha = a; px.drawImage(son, r.x * o, r.y * o, r.w * o, r.h * o); px.globalAlpha = 1; } }

  // asil film gosterilebilir mi: karesi var, karanlik acilisi gecti
  const olcer = Object.assign(document.createElement('canvas'), { width: 16, height: 9 }), ox = olcer.getContext('2d', { willReadFrequently: true });
  function filmHazir(gecen) { let e = screen(); if (!e) return false; if (e.tagName === 'DIV') e = document.querySelector('#player video'); /* uclu perde: asil film */ if (e.tagName === 'IFRAME') return yt === 1 || yt != null && gecen > 4500; if (document.querySelector('#player.over')) return true; if (e.readyState < 2 || e.seeking) return false; if (e.currentTime < (+btn.dataset.from || 0) - .05) return false; if (e.paused && gecen < 2500) return false; if (gecen > 3500) return true;
    try { ox.drawImage(e, 0, 0, 16, 9); const p = ox.getImageData(0, 0, 16, 9).data; let s = 0, t = 0; for (let j = 0; j < p.length; j += 4) { const l = p[j] * .3 + p[j + 1] * .55 + p[j + 2] * .15; s += l; t = Math.max(t, l); } return s / 144 > 5 || t > 60; } catch { return true; } }
  addEventListener('message', ev => { if (ev.origin !== YT || dir < 1) return; const e = screen(); if (e?.tagName !== 'IFRAME' || ev.source !== e.contentWindow) return; let s; try { s = JSON.parse(ev.data).info?.playerState; } catch { } yt = s === 1 ? 1 : yt === 1 ? 1 : s ?? yt ?? -2; });

  function tick(t) {
    raf = 0; if (!k) return; raf = requestAnimationFrame(tick); const raw = t - last, u = cl((t - t0) / sure); if (document.hidden) { last = t; return; } const oturdu = dir > 0 && u >= 1, eridi = ustte && t - ustte > 420; if (oturdu && eridi && raw < 30) return; // oturunca saniyede 30 kare yeter
    const dt = Math.min(.05, raw / 1000); last = t; T += dt; const C_ = cephe(); if (dir > 0 || !B) hedefB();
    if (!hizli) L = kare(t) || L || B; else L = B;
    if (!ustte && (dir < 0 || t - t0 < sure + 500)) tempo((sure - (t - t0)) / 1000 + (dir > 0 ? .35 : 0)); else duzHiz();
    // perdenin yeri ve oranlari
    const s = dir > 0 ? (hizli ? 1 : seg(u, ...Z.geri)) : hizli ? 0 : seg(u, ...K.geri), r = dir > 0 ? ara(L, B, s) : ara(r0, L, s), as = r.w / r.h, kes = kesit(as);
    const op = dir > 0 ? (hizli ? u : lin(u, ...Z.ac)) : o0 * (1 - (hizli ? u : lin(u, ...K.ac))); if (dir > 0) { r0 = r; o0 = op; }
    // asil film
    if (dir > 0 && u >= (hizli ? .5 : Z.film)) { const g = t - bas; const yayin = screen()?.tagName !== 'VIDEO'; /* YouTube ya da uclu perde: film odanin perdesine degil, ustune gelir */ if (!acildi && (!yayin || u >= 1) && filmHazir(g)) { acildi = t; if (yayin || hizli) root.classList.add('yayinda'); } /* film once perdede baslar, duz kesmeyle; sayfadaki kendisi, perde yerine oturunca tam ustune gelir */ if (!acildi && screen()?.tagName === 'IFRAME' && yt == null && g > 8000 && !bosver) { bosver = true; hata(k); } }
    if (dir > 0 && LIGHT[k] && !lt && !hizli && u >= Z.film && lamp?.readyState > 1) lt = t;
    const bitti = dir > 0 && !!ustte && root.classList.contains('yayinda') && document.querySelector('#player.over') != null; son1 += ((bitti ? 1 : 0) - son1) * (hizli ? 1 : Math.min(1, dt * 3.2)); if (bitti !== !!bk) { bk = bitti ? 1 : 0; root.classList.toggle('bitis', !!bk && hazir && !dead && n >= 0); if (bk) door?.play().catch(() => { }); }
    goz += ((ustte && !bitti && dir > 0 ? 1 : 0) - goz) * Math.min(1, dt * (dir > 0 ? 1.6 : 9));
    const mx = dir > 0 ? (lt ? lin(t - lt, 0, 50) : acildi ? lin(t - acildi, 0, hizli ? 1 : 50) * (1 - son1) : 0) : m0 * (1 - lin(u, .10, .26)), sus = dir > 0 && ustte && !bitti && t - ustte > (screen()?.tagName !== 'VIDEO' ? 380 : 140) ? 1 : 0; if (dir > 0 && !ustte && acildi && (mx >= 1 && u >= 1 || root.classList.contains('yayinda'))) { ustte = t; root.classList.add('yayinda'); }
    if (dir > 0 && !yazili && u >= Z.yaz) { yazili = true; root.classList.add('oturdu'); dolu(k); }
    if (dir > 0 && u >= Z.ac[1] && !hizli) C_?.sus?.(true);
    const gl = hazir && C && !dead && !(oturdu && n < 0);
    if (gl && (op > 0 || u > .3)) { const v = screen()?.tagName === 'VIDEO' ? screen() : null; if (door?.readyState > 1) slot('a', door); else if (afis?.complete && afis.naturalWidth) slot('a', afis); const f = LIGHT[k] ? lamp : v; if (dir > 0 && (acildi || lt) && f?.readyState > 1) slot('b', f);
      fit(); pose(C, SAL, k, oran(r), { asp: asp(), T, dt, goz, v: dir > 0 ? s : 1 - s, ft: v?.currentTime || 0, fl: v?.duration || 0, oda: { as, kes, mix: C.films[k].b.kim ? mx : 0, sus, kenar: s === 0 ? 0 : dir > 0 ? s : 1 - s } }); C.frame(T, dt); if (!box.classList.contains('gl')) { box.classList.toggle('gec', op > .05 && !hizli); box.classList.add('gl'); } window.N_ = (window.N_ || 0) + 1; }
    if (!gl && !box.classList.contains('gl') || box.classList.contains('gec') && !acildi) { resim(r); if (dir > 0 && mx > 0 && !ustte) { const v = screen(); son = v?.tagName === 'VIDEO' && v.readyState > 1 ? v : null; } perde(r, kes, mx); }
    box.style.opacity = op;
    if (gl && oturdu && eridi && n >= 0 && n < 60) { sum += raw; if (++n === 60 && sum / 60 > 60) n = -1; else if (n === 60 && sum / 60 > 42 && dpr > .8) { dpr = .75; C.st.px = dpr; n = sum = 0; } } // cok yavas makine: son kare kalir, film sayfada oynamayi surdurur
    if (!gl && oturdu && eridi) { cancelAnimationFrame(raf); raf = 0; } // hazir kare hareketsiz: bos yere calisma
    if (dir < 0 && op <= 0) done();
  }
  const kare = t => { const r = cephe()?.kare?.(i, t) || door?.getBoundingClientRect(); if (!r) return null; const b = box.getBoundingClientRect(); return { x: r.x - b.left, y: r.y - b.top, w: r.w ?? r.width, h: r.h ?? r.height }; };
  function done() { root.classList.remove('donus'); duzHiz(); cancelAnimationFrame(raf); raf = 0; if (C && k) { for (const s of ['a', 'b']) { C.films[k][s].video = undefined; C.films[k][s].kim = null; } C.films[k].mix = 0; SAL?.off(); } k = null; dir = 0; B = L = son = r0 = null; box.classList.remove('gl', 'on', 'gec'); box.style.opacity = 0; if (C && !dead) C.size(2, 2); /* cizim tamponlari birakilir, orguler kalir */ lamp?.pause(); if (sira) { const b = sira; sira = null; open(b); } }

  // filmin 'as' oranli bir dikdortgende gorunen payi: tasan kenar ortadan kesilir (su.js pay() ile ayni)
  const kesit = as => { const cw = Math.min(1, as / loop), ch = Math.min(1, loop / as); return [(1 - cw) / 2, (1 - ch) / 2, cw, ch]; };
  // dalisin sonu: havuz pencereyi tasana kadar buyur, ortasi perdenin ortasina gelir
  const doruk = r => { const W = box.clientWidth, H = box.clientHeight, b = hedefB(), as = r.w / r.h, cy = b.y + b.h / 2, w = Math.max(1.12 * W, 2.06 * Math.max(cy, H - cy) * as); return yerles({ x: b.x + b.w / 2 - w / 2, w }); };
  // git() hedefi: genislik verilir, y havuzun kendi oranindan, perdenin ortasina gore
  const yerles = d => { const [a, b] = cephe()?.M?.havuz || [9.6, 7]; return { x: d.x, w: d.w, y: B.y + B.h / 2 - d.w * b / a / 2 }; };

  // tiklamanin icinde, beklemeden: play() sesli baslayabilsin diye once o cagrilir
  function open(b) {
    if (k && dir < 0) { sira = b; return; } if (k) done(); k = b.dataset.oda; LIGHT[k] = b.dataset.isik ?? ILK[k]; btn = b; door = b.querySelector('video'); i = +(b.dataset.sira ?? [...document.querySelectorAll('[data-oda]')].indexOf(b)); loop = cephe()?.M?.loop || (door?.videoWidth ? door.videoWidth / door.videoHeight : 1.5); dir = 1; n = sum = 0; acildi = ustte = lt = goz = son1 = bk = hizK = 0; root.classList.remove('bitis'); hazir = yazili = bosver = false; yt = null; son = null; B = null; hizli = still(); sure = hizli ? 200 : SURE.git[+small];
    afis = null; if (door?.poster) { afis = new Image; afis.src = door.poster; } root.classList.add('hall'); root.classList.remove('yayinda', 'oturdu'); box.classList.add('on'); box.classList.remove('gl', 'gec'); box.style.opacity = 0; front(k, true);
    tempo(sure / 1000 + .35); play(b, () => { }, close); hedefB(); const r = kare(); t0 = bas = now(); if (!hizli && r) cephe()?.git(i, true, sure * Z.zum, doruk(r));
    if (LIGHT[k] && !dead) { lamp ||= Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' }); const s = LIGHT[k][0] === '/' ? LIGHT[k] : '/avlu/loops/' + LIGHT[k] + (small ? '-s' : '') + '.mp4'; if (lamp.dataset.s !== s) { lamp.dataset.s = s; lamp.src = s; } lamp.currentTime = 0; lamp.play().catch(() => { }); }
    const kim = b; boot().then(ok => { if (ok && k && btn === kim) { hazir = true; if (dir > 0) { fit(); uyan(); } } }); uyan();
  }
  // ikinci dokunus: varis atlanir, her sey yerinde
  const atla = () => { if (dir < 1 || now() - t0 >= sure) return false; t0 = -1e9; cephe()?.git(i, true, 1); return true; };
  // film kapanmadan hemen once, ayni gorevin icinde: son karesi perdeye gecer, arada siyah kare olmaz
  function birak() { if (!k || dir < 0) return; const e = screen(), v = e?.tagName === 'VIDEO' && e.readyState > 1 && acildi && !bk ? e : null; m0 = v ? 1 : 0; if (v) { try { son = document.createElement('canvas'); const a = Math.min(1, 960 / v.videoWidth); son.width = v.videoWidth * a; son.height = v.videoHeight * a; son.getContext('2d').drawImage(v, 0, 0, son.width, son.height); } catch { son = null; m0 = 0; } }
    hedefB(); if (now() - t0 < sure) return; /* daha yoldayken kapandi: oda zaten kapinin filmini gosteriyor */ r0 = B; if (hazir && C && !dead) { if (LIGHT[k]) m0 = lt ? 1 : 0; if (door?.readyState > 1) slot('a', door); if (son && !LIGHT[k]) slot('b', son); fit(); pose(C, SAL, k, oran(B), { asp: asp(), T, dt: 0, goz, v: 1, oda: { as: B.w / B.h, kes: kesB(), mix: m0, sus: 0, kenar: 1 } }); C.frame(T, 0); } else { resim(B); perde(B, kesB(), m0); } }
  const kesB = () => kesit(B.w / B.h);
  let indi = 0;
  function close() { if (!k) return; root.classList.remove('hall', 'yayinda', 'oturdu'); root.classList.add('donus', 'iner'); clearTimeout(indi); indi = setTimeout(() => root.classList.remove('iner'), (hizli ? 0 : .8) * SURE.don[+small]); /* yazilar ve odak cizgisi kamera inince gelir. */ /* cephenin yazilari oda sonmeden gelmez */ dir = -1; hizK = 0; root.classList.remove('bitis'); sure = hizli ? 200 : SURE.don[+small]; t0 = now(); const C_ = cephe(), r = kare(); front(k, false); if (!hizli && r && o0 < 1) C_?.git(i, false, sure); else if (!hizli && r) { const w = Math.max(B.w, B.h * r.w / r.h); C_?.git(i, true, 1, yerles({ x: B.x + B.w / 2 - w / 2, w })); C_?.git(i, false, sure); } C_?.sus?.(false); uyan(); }
  addEventListener('resize', () => { if (k) { B = null; uyan(); } });
  const get = () => dead || ['court.js' + ver, 'salon.js' + ver, 'geo.json', 'oda.json', 'oda.bin.gz'].forEach(f => fetch(base + f, { priority: 'low' }).catch(() => { })); // yalniz onbellege
  return { open, boot, get, atla, birak, get C() { return C; }, get salon() { return SAL; }, get k() { return k; }, get dead() { return dead; }, get yolda() { return dir > 0 && now() - t0 < sure; },
    async shot(x, m, src) { await boot(); k = x; const [W, H] = SHOT[m ? 'm' : 'd']; slot('a', src); C.films[x].a.kim = null; C.size(W, H); const as = m && x === 'W2' ? 4 / 3 : AR[x]; pose(C, SAL, x, stillRect(x, m), { asp: W / H, dry: 1, v: 1, oda: { as, kes: [0, 0, 1, 1], mix: 0, sus: 0, kenar: 1 } }); C.frame(0, 0); const b = await new Promise(r => cv.toBlob(r, 'image/png')); k = null; return b; } }; // ?cap ile: hazir kareleri kendi ceker
}
