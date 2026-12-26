/* Citrine: taşın sayfadaki yolculuğu. Taşın dışı işin ham hâli (3D plan, boş arsa, karanlık), içi bitmiş film.
   Zaman birimi t: kaydırılan ekran boyu. Taş açılmazsa ya da hareket azaltılmışsa sayfa düz, resimli hâline döner. */
(() => {
  const kok = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const yerel = location.protocol === 'file:', yol = $('#tas').dataset.yol, az = matchMedia('(prefers-reduced-motion: reduce)').matches, fare = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sik = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), yum = u => (u = sik(u), u * u * (3 - 2 * u)), kar = (a, b, u) => a + (b - a) * u, kark = (a, b, u) => a.map((v, i) => kar(v, b[i], u));
  /* iz(t, [t0, v0], [t1, v1], ...): duraklar arasında yumuşak geçiş */
  const iz = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return kar(p[i - 1][1], p[i][1], yum((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]))); return p[p.length - 1][1]; };

  if (yerel) for (const a of $$('a[href^="/"]')) a.href = 'https://eraybalat.com' + a.getAttribute('href');
  else for (const a of $$('a[href$="/index.html"]')) a.href = a.getAttribute('href').slice(0, -10);        // canlıda adres temiz kalsın: /tr/citrine/

  /* ---- pencere: film izleme ---- */
  const pen = $('#pencere'), perde = $('.perde', pen);
  const kapat = () => { perde.replaceChildren(); kok.classList.remove('acik-pencere'); hareket(); };
  pen.addEventListener('close', kapat); pen.addEventListener('click', e => { if (e.target === pen) pen.close(); });
  for (const b of $$('button[data-yt],button[data-film]')) b.addEventListener('click', () => {
    $('h2', pen).textContent = b.dataset.ad; $('.pen-not', pen).textContent = b.dataset.not || ''; perde.className = 'perde';
    if (b.dataset.yt) {
      const k = document.createElement('div'); k.className = 'yt'; if (b.dataset.resim) k.style.backgroundImage = `url("${b.dataset.resim}")`;
      const i = document.createElement('div'), p = document.createElement('p'), d = document.createElement('button'), a = document.createElement('a'); p.textContent = pen.dataset.yt; d.className = 'dugme'; d.textContent = pen.dataset.oynat; a.href = 'https://www.youtube.com/watch?v=' + b.dataset.yt; a.target = '_blank'; a.rel = 'noopener'; a.textContent = pen.dataset.yeni; i.append(p, d, a); k.append(i); perde.append(k);
      d.addEventListener('click', () => { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = b.dataset.ad; f.referrerPolicy = 'strict-origin-when-cross-origin'; k.replaceChildren(f); f.focus(); });
    } else {
      perde.classList.add('dik'); perde.style.setProperty('--n', b.dataset.film.split(' ').length); for (const [i, s] of b.dataset.film.split(' ').entries()) { const v = document.createElement('video'); v.controls = v.playsInline = true; v.preload = 'metadata'; const kp = (b.dataset.kapak || '').split(' ')[i]; if (kp) v.poster = kp; v.src = (yerel && s[0] === '/' ? 'https://eraybalat.com' : '') + s; v.setAttribute('aria-label', b.dataset.ad + ' ' + (i + 1)); v.addEventListener('play', () => $$('video', perde).forEach(o => o !== v && o.pause())); perde.append(v); }
    }
    kok.classList.add('acik-pencere'); pen.showModal(); hareket();
  });

  /* pencerelerin kapak kareleri ilk kaydırmada önceden iner, yavaş internette pencere boş açılmasın */
  addEventListener('scroll', () => { for (const b of $$('[data-resim],[data-kapak]')) for (const s of (b.dataset.resim || b.dataset.kapak).split(' ')) { const i = new Image(); i.fetchPriority = 'low'; i.src = s; } }, { once: true, passive: true });

  /* ---- hareketi durdurma düğmesi: bütün döngüler tek yerden ---- */
  let dur = az; const dd = $('#dur');
  const hareket = () => { const d = dur || pen.open || document.hidden; for (const v of $$('video.dongu')) d || !v._gor ? v.pause() : v.play().catch(() => {}); if (sahne) sahne.durdur(d); };
  let sahne = null;
  const ddYaz = () => { dd.setAttribute('aria-pressed', dur); dd.setAttribute('aria-label', dur ? dd.dataset.oynat : dd.dataset.dur); };
  dd.addEventListener('click', () => { dur = !dur; ddYaz(); hareket(); }); ddYaz(); document.addEventListener('visibilitychange', () => hareket());
  const go = new IntersectionObserver(es => { for (const e of es) { e.target._gor = e.isIntersecting; if (e.isIntersecting && !e.target.src && !dur) e.target.src = e.target.dataset.src; } hareket(); }, { rootMargin: '30% 0px' });
  for (const v of $$('video.dongu')) { v.muted = true; go.observe(v); }

  /* ---- Gevher Nesibe: resmin üstünde gezen kesim ---- */
  for (const m of $$('.mercek')) {
    let hx = .64, hy = .5, x = hx, y = hy, el = 0, don = 0; const tas = $('.halka', m), sx = () => Math.min(.5, tas.offsetWidth / m.clientWidth * .47), sy = () => Math.min(.5, tas.offsetHeight / m.clientHeight * .45), koy = () => { const r = m.getBoundingClientRect(); m.style.setProperty('--x', (x * r.width).toFixed(1) + 'px'); m.style.setProperty('--y', (y * r.height).toFixed(1) + 'px'); };
    const adim = () => { x += (hx - x) * .16; y += (hy - y) * .16; koy(); don = Math.abs(hx - x) + Math.abs(hy - y) > 1e-3 ? requestAnimationFrame(adim) : 0; }, git = () => { if (!don) don = requestAnimationFrame(adim); };
    if (fare) m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); el = 1; hx = sik((e.clientX - r.left) / r.width, sx(), 1 - sx()); hy = sik((e.clientY - r.top) / r.height, sy(), 1 - sy()); git(); });
    if (!az) addEventListener('scroll', () => { if (el) return; const r = m.getBoundingClientRect(), u = sik(1 - (r.top + r.height) / (innerHeight + r.height)); hx = kar(Math.max(.24, sx()), Math.min(.76, 1 - sx()), yum((u - .2) / .6)); git(); }, { passive: true });
    new ResizeObserver(koy).observe(m);
  }

  /* ---- saat: New York 9'dayken stüdyoda kaç ---- */
  try { const f = z => +new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', hourCycle: 'h23' }).format(new Date()), s = 9 + (f('Europe/Istanbul') - f('America/New_York') + 24) % 24; $$('.saat9').forEach(e => { e.textContent = kok.lang === 'tr' ? s + ':00' : (s > 12 ? s - 12 : s) + ' p.m.'; }); } catch { /* yazıdaki genel hâli kalır */ }

  /* ---- sondaki alan: film adı mektuba da gider ---- */
  const alan = $('#ad'), mektup = $$('.mektup'), mek = () => { const a = alan.value.trim() || alan.placeholder; for (const m of mektup) m.href = 'mailto:' + m.dataset.kime + '?subject=' + encodeURIComponent(m.dataset.konu.replace('{}', a)) + '&body=' + encodeURIComponent(m.dataset.govde.replace('{}', a)); };
  alan.addEventListener('input', () => { mek(); if (sahne) sahne.sonYaz(alan.value.trim() || alan.placeholder); }); mek();

  /* ================= sahne ================= */
  const tuval = $('#tas'), duz = () => { kok.classList.remove('canli'); kok.classList.add('duz'); $('.dev').removeAttribute('style'); };
  if (az || !window.Tas) return duz();
  const BOLUM = 10.9, dikMi = () => innerWidth / tuval.clientHeight < 1;
  let dik = dikMi(), T;
  try { T = Tas.kur(tuval, dik ? { kesim: [1, 1.3, .36], sade: true } : {}); } catch (e) { console.warn(e); }
  if (!T) return duz();
  tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); duz(); });
  const dikIlk = dik, ek = dik ? '-m' : '', kutu = document.createElement('div'); kutu.className = 'klipler'; kutu.setAttribute('aria-hidden', 'true'); document.body.append(kutu);
  const hazirYerel = yerel ? new Promise((ok, no) => { const s = document.createElement('script'); s.src = yol + 'yerel' + ek + '.js'; s.onload = () => ok(window.YEREL); s.onerror = no; document.head.append(s); }) : null;
  const adres = async (tur, ad) => yerel ? (await hazirYerel)[ad + '.' + tur] : yol + (tur === 'mp4' ? 'video/' : 'img/') + ad + ek + '.' + tur;

  /* klipler: önce ilk kare, sonra film. Katmanlar aynı videoda üst üste durur, hep eş gider */
  const klip = ad => {
    const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.defaultMuted = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.tabIndex = -1; kutu.append(v);
    const k = { v, var: false, yeni: false, bas: false, ist: false };
    k.yukle = async () => { if (k.bas) return; k.bas = true; const im = new Image(); im.onload = () => { if (!k.film) { T.doku(ad, im); k.var = kirli = true; } }; im.src = await adres('webp', ad); v.src = await adres('mp4', ad); if (k.ist) k.oynat(); };
    const kare = () => { k.yeni = true; v.requestVideoFrameCallback(kare); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(kare);
    k.oynat = () => { k.ist = true; if (v.src && v.paused) v.play().catch(() => {}); }; k.birak = () => { k.ist = false; if (!v.paused) v.pause(); };
    let son = -1; k.guncel = () => { if (v.readyState < 2) return false; if (!v.requestVideoFrameCallback && v.currentTime !== son) { son = v.currentTime; k.yeni = true; } if (!k.yeni) return false; k.yeni = false; T.doku(ad, v); k.film = k.var = true; return true; };
    return k;
  };
  let kirli = true, durdu = false; const K = { moon: klip('moon'), ayd: klip('ayd'), flaw: klip('flaw') };
  const KAT = dik ? { kil: ['moon', [0, 1496 / 2632, 1, 1136 / 2632], 640 / 1136], film: ['moon', [0, 360 / 2632, 1, 1136 / 2632], 640 / 1136], yan: ['moon', [0, 0, 1, 360 / 2632], 16 / 9], arsa: ['ayd', [0, 2 / 3, 1, 1 / 3], 580 / 900], uc: ['ayd', [0, 1 / 3, 1, 1 / 3], 580 / 900], bit: ['ayd', [0, 0, 1, 1 / 3], 580 / 900], flaw: ['flaw', [0, .01, 1, .985], 648 / 898] }
    : { kil: ['moon', [0, .5, 1, .5], 16 / 9], film: ['moon', [0, 0, 1, .5], 16 / 9], arsa: ['ayd', [0, .5, 1, .5], 16 / 9], uc: ['ayd', [0, 0, .3625, .5], 16 / 9], bit: ['ayd', [.3625, 0, .3625, .5], 16 / 9], flaw: ['flaw', [0, .01, 1, .985], 16 / 9] };
  const DIL = [.33731, .36234];          // binanın drone karesindeki dilimi: sol kenar, genişlik

  const son = $('.son');
  /* ---- dev yazı ---- */
  const kt = document.createElement('canvas'), kx = kt.getContext('2d'), HARF = -.028; let kelK = [0, 0, 1, 1], kelSon = [0, 0, 1, 1], yazili = '';
  const boyu = (s, fs) => kx.measureText(s).width / 100 * fs + HARF * fs * (s.length - 1);
  function yaz(metin, k) {        // k: sol, ust, en, boy (px, ekran), dip (harf kuyruğunun inebileceği yer), en çok satır
    kx.font = '600 100px "Host Grotesk"'; const w = metin.split(/\s+/).filter(Boolean); let iyi = null;
    const tepe = L => Math.max(.7, kx.measureText(L[0]).actualBoundingBoxAscent / 100), inis = L => Math.max(0, kx.measureText(L[L.length - 1]).actualBoundingBoxDescent / 100), dene = L => { const g = tepe(L) + .04 + (L.length - 1) * .86, fs = Math.min(k.en / Math.max(...L.map(l => boyu(l, 1))), k.boy / g, (k.dip - k.ust) / (g + inis(L))); if (!iyi || fs > iyi.fs * (L.length > iyi.L.length ? 1.12 : 1)) iyi = { fs, L }; };
    const bol = (i, L) => { if (i === w.length) return dene(L); const s = L.slice(); s[s.length - 1] += ' ' + w[i]; bol(i + 1, s); if (L.length < (k.satir || 1)) bol(i + 1, [...L, w[i]]); }; bol(1, [w[0] || ' ']);
    const o = Math.min(2, devicePixelRatio || 1), { fs, L } = iyi, lh = .86 * fs, te = tepe(L) + .06, W = Math.max(...L.map(l => boyu(l, fs))) + fs * .1, H = lh * (L.length - 1) + fs * (te + .3); const q = Math.min(o, 4000 / W, 4000 / H);
    kt.width = Math.ceil(W * q); kt.height = Math.ceil(H * q); kx.setTransform(q, 0, 0, q, 0, 0); kx.font = `600 ${fs}px "Host Grotesk"`; kx.fillStyle = '#000'; kx.textBaseline = 'alphabetic';
    L.forEach((l, j) => { for (let i = 0; i < l.length; i++) kx.fillText(l[i], fs * .05 + kx.measureText(l.slice(0, i + 1)).width - kx.measureText(l[i]).width + HARF * fs * i, fs * te + j * lh); });
    T.doku('yazi', kt); yazili = metin; kirli = true;
    const vh = E.h / 2, sol = k.sol - fs * .05 - fs * .055, ust = k.ust - fs * .06; return Object.assign([(sol + W / 2) / vh - E.as, 1 - (ust + H / 2) / vh, W / 2 / vh, H / 2 / vh], { alt: ust + fs * te + lh * (L.length - 1), fs });
  }

  /* ---- ölçü ---- */
  const E = { w: 1, h: 1, as: 1.6 }; let giris = [.2, .7]; const cumle = $('.cumle'); let olcek = 1, ST = 3.4, A, basAd = $('.dev').textContent, x0 = .5, dar = 1;
  function olc() {
    E.w = tuval.clientWidth; E.h = tuval.clientHeight; E.as = E.w / E.h; const o = Math.min(devicePixelRatio || 1, dik ? 2 : 1.75) * olcek, w = Math.round(E.w * o), h = Math.round(E.h * o); if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; }
    const as = E.as, t = T.kes.tabla; ST = Math.max(as / t[0], 1 / t[1], (as + 1) * Math.SQRT1_2 / T.kes.kose) / .4333 * 1.03; A = { x: 0, y: 0, w: as, h: 1 }; if (dik) { const p = hazne.offsetHeight / E.h; A = { x: 0, y: 1 - p, w: as, h: p }; } dar = sik((as - 1.3) / .3); x0 = as * kar(.4, .3125, dar); yazi(); kirli = true;
    if (dik) { const a = kelK.alt, b = cumle.getBoundingClientRect().top + scrollY - 14; giris = [1 - (a + b) / E.h, Math.min(as * .93 / 1.3, (b - a) / E.h / 1.12) / .4333]; }
  }
  const hazne = $('#pay'); let sonAd = alan.placeholder, hangi = ''; const soru = $('.son-ic'), soruUst = () => E.h - (son.offsetHeight - soru.offsetTop);
  function yazi() {
    const y = hangi === 'son' ? soruUst() : cumle.getBoundingClientRect().top + scrollY, k = DEV(y);        // DEV: sayfanın içindeki ölçü hesabı, ilk boyamayla aynı
    if (hangi === 'son') kelSon = yaz(sonAd, { ...k, boy: Math.min(k.boy, E.h * (dik ? .3 : .4)), satir: dik ? 4 : 3 }); else kelK = yaz(basAd, k);
  }

  /* ---- imleç ---- */
  const im = { x: .3, y: -.1, hx: 0, hy: 0, var: false, vx: 0, vy: 0, sx: 0, sy: 0 };
  if (fare) addEventListener('pointermove', e => { im.hx = (e.clientX / E.h * 2 - E.as); im.hy = 1 - e.clientY / E.h * 2; im.var = true; }, { passive: true });

  const kapla = (o, a = A) => { const h = Math.max(a.h, a.w / o); return [a.x, a.y, h * o, h]; };
  const dilim = k => dik ? k : [k[0] + (2 * DIL[0] - 1 + DIL[1]) * k[2], k[1], DIL[1] * k[2], k[3]];
  const B = Tas.renk, ACIK = [B('#dfe3e3'), B('#f1f3f3')], KOYU = [B('#050506'), B('#141416')], MUR = B('#121212');

  /* telefonda film normalde yazının üstündeki alanda durur (0); dönüşlerde bütün ekranı kaplar (1), böylece taşın içinde kesik görünmez. Yazı, altındaki zeminle birlikte iner ve kalkar */
  const acik = t => dik ? iz(t, [1.9, 0], [2.2, 1], [2.48, 1], [2.7, 0], [3.14, 0], [3.33, 1], [3.95, 1], [4.2, 0], [5.92, 0], [6.2, 1], [6.48, 1], [6.7, 0], [7.12, 0], [7.3, 1], [9.18, 1], [9.4, 0]) : 0;

  /* ---- t anındaki sahne ---- */
  function hal(t, dt) {
    const as = E.as, l = Math.log, LT = l(ST), d = { yaziR: MUR, duvar: 1.9, koy: 1, parla: 1, dolu: false, yazi: 0, kelK, disW: 0, icW: 1, kaz: 1, lup: 1 };
    const ac = acik(t), ser = o => ac ? kark(kapla(o), kapla(o, { x: 0, y: 0, w: as, h: 1 }), ac) : kapla(o);
    const say = (o, x, y, w) => { const g = T.kes.tabla, p = Math.exp(LS) * .4333 * 1.06, C = Math.abs(Math.cos(rz * Math.PI / 180)), N = Math.abs(Math.sin(rz * Math.PI / 180)), ta = (g[0] * C + g[1] * N) * p, tb = (g[0] * N + g[1] * C) * p; const h = Math.max(tb, ta / o); return kark(ser(o), [x, y, h * o * 1.1, h * 1.1], w); };
    let x, y, LS, rx, ry, rz, iv = 0, tk;
    if (!dik) {
      const bx = kapla(16 / 9)[2] * (2 * DIL[0] - 1 + DIL[1]), by = -.13;
      x = iz(t, [0, x0], [.35, x0], [1, as * .1], [1.75, as * .1], [2.5, 0], [3.35, 0], [4.2, bx], [5.95, bx], [6.6, 0], [7.35, 0], [8.2, 0]); y = iz(t, [0, -.25], [.95, .02], [2.5, 0], [3.35, 0], [4.2, by], [5.95, by], [6.6, 0]);
      const s0 = kar(1.08, 1.32, dar), s1 = kar(1.3, 1.5, dar); LS = iz(t, [0, l(s0)], [.95, l(s1)], [1.8, l(s1)], [2.55, LT], [3.3, LT], [3.85, l(1.75)], [4.2, l(1.6)], [5.0, l(1.6)], [5.3, l(1.45)], [5.65, l(1.6)], [5.85, l(1.6)], [6.55, LT], [7.25, LT], [7.8, l(1.55)], [8.5, l(1.5)], [9.2, LT]);
      rx = iz(t, [0, -16], [.95, -12], [1.8, -12], [2.4, 0], [3.35, 0], [3.85, -20], [4.25, -5], [5.85, -5], [6.4, 0], [7.3, 0], [7.85, 20], [8.25, 13], [8.5, 13], [9.05, 0]);
      ry = iz(t, [0, -22], [.95, 16], [1.8, 16], [2.4, 0], [3.42, 0], [4.3, 354], [4.85, 354], [5.6, 714], [5.85, 714], [6.4, 720], [7.36, 720], [8.25, 1096], [8.5, 1096], [9.05, 1080]);
      rz = iz(t, [0, 9], [.95, -6], [1.8, -6], [2.4, 0], [3.35, 0], [3.8, 14], [4.2, 0], [7.3, 0], [7.75, -16], [8.15, -8], [8.5, -8], [9.05, 0]);
      iv = iz(t, [.55, 0], [1.0, 1], [1.8, 1], [2.3, 0], [4.05, 0], [4.35, .34], [5.8, .34], [6.2, 0], [8.05, 0], [8.25, .4], [8.5, .4], [8.8, 0]);
    } else {
      const ay = A.y;
      x = iz(t, [0, 0], [.95, -as * .28], [1.8, as * .26], [2.4, 0]); y = iz(t, [0, giris[0]], [.26, giris[0] + .42], [.95, ay + .1], [1.8, ay - .08], [2.5, 0], [3.35, 0], [4.2, ay - .06], [5.95, ay - .06], [6.6, 0], [7.35, 0], [8.2, ay], [8.5, ay], [9.2, 0]);
      const s1 = Math.min(as * .76, A.h * .62) / .4333, s2 = Math.min(as * .92, A.h * .7) / .4333;
      LS = iz(t, [0, l(giris[1])], [.95, l(s1)], [1.8, l(s1)], [2.55, LT], [3.3, LT], [3.85, l(s2 * 1.1)], [4.2, l(s2)], [5.0, l(s2)], [5.3, l(s2 * .88)], [5.65, l(s2)], [5.85, l(s2)], [6.55, LT], [7.25, LT], [8.1, l(s1)], [8.5, l(s1)], [9.2, LT]);
      rx = iz(t, [0, -26], [.42, -4], [.95, -10], [1.8, -8], [2.4, 0], [3.35, 0], [3.8, -20], [4.2, -5], [5.85, -5], [6.4, 0], [7.3, 0], [7.75, 20], [8.15, 13], [8.5, 13], [9.05, 0]);
      ry = iz(t, [0, 7], [.95, 16], [1.8, -14], [2.4, 0], [3.42, 0], [4.3, 354], [4.85, 354], [5.6, 714], [5.85, 714], [6.4, 720], [7.36, 720], [8.25, 1096], [8.5, 1096], [9.05, 1080]);
      rz = iz(t, [0, 81], [.95, -8], [1.8, 5], [2.4, 0], [3.35, 0], [3.8, 10], [4.2, 0], [7.3, 0], [7.75, -12], [8.15, -6], [8.5, -6], [9.05, 0]);
    }
    /* taş hangi filmi gösteriyor: yüzü arkaya döndüğü anda değişir */
    const yuz = Math.cos(ry * Math.PI / 180), ic = ry < 180 ? 'film' : ry < 540 ? 'uc' : ry < 900 ? 'bit' : 'flaw', koyu = t >= 7.3, dis = t < 3.35 ? 'kil' : koyu ? null : 'arsa';
    d.icW = ry > 30 && ry < 1070 ? sik((yuz + .12) / .5) : 1; d.kir = iz(t, [0, .03], [1.8, .02], [2.4, 0], [3.35, 0], [3.7, .03], [5.85, .02], [6.45, 0], [7.25, 0], [7.6, .03], [8.5, .02], [9.1, 0]);
    d.berrak = iz(t, [0, .5], [.95, .6], [1.8, .6], [2.45, 1], [3.32, 1], [3.7, .62], [5.85, .66], [6.5, 1], [7.25, 1], [7.6, .55], [8.5, .6], [9.1, 1]); d.kaz = iz(t, [0, 1.4], [.95, 1.2], [1.8, 1.12], [2.4, 1], [7.4, 1], [8, 1.2], [8.5, 1.15], [9.1, 1]);
    d.z1 = koyu ? KOYU[0] : ACIK[0]; d.z2 = koyu ? KOYU[1] : ACIK[1]; d.golge = koyu ? .5 : iz(t, [0, .34], [.95, .3], [3.4, .3]); d.guc = koyu ? .55 : iz(t, [0, .6], [.95, .42], [3.34, .42], [3.35, .5]);
    d.ek = koyu ? 1 : dis === 'arsa' ? 2 : 0; d.bul = koyu ? 3 : dis === 'arsa' ? 1.6 : 1; d.sic = iz(t, [2.4, 0], [3.5, .045], [6.2, .045], [7.4, 0]); d.hale = koyu ? iz(t, [7.35, 0], [7.8, .24], [8.4, .13], [9, 0]) : 0; d.koy = iz(t, [2.4, 1], [3.5, 1.35], [6.2, 1.35], [7.4, 1]); d.yan = iz(t, [2.4, 1], [3.4, .45], [7.2, .45], [7.4, 1]);
    if (ry > 30 && ry < 1070) d.lup = kar(.12, 1, d.icW);
    /* imleç: açılışta yalnız eğim, mercek anlarında peşinden gider */
    if (im.var) { const sx = sik(im.hx, -as * .82, as * .82), sy = sik(im.hy, -.72, .8), e = 1 - Math.exp(-dt * 7), ox = im.x, oy = im.y; im.x += (sx - im.x) * e; im.y += (sy - im.y) * e; const g = 1 - Math.exp(-dt * 9); im.vx += ((im.x - ox) / Math.max(dt, .004) - im.vx) * g; im.vy += ((im.y - oy) / Math.max(dt, .004) - im.vy) * g;
      const eg = iz(t, [0, 1], [.7, .3], [2.2, 0]); ry += im.x / as * 9 * eg + sik(im.vx * 9, -20, 20) * iv; rx -= im.y * 6 * eg + sik(im.vy * 9, -18, 18) * iv; rz -= sik(im.vx * 2.4, -7, 7) * iv; x += (im.x - x) * iv; y += (im.y - y) * iv; }
    /* açılış: taş aşağıdan dönerek yükselir (telefonda yazıya değmeden sağdan yuvarlanır), önce boştur, sonra içinde film yanar */
    if (gir < 2.4) { const g = 1 - Math.pow(1 - sik(gir / 1.7), 4); ry -= (1 - g) * 82; rx += (1 - g) * 16; LS += Math.log(kar(.86, 1, g)); if (dik) { x += (1 - g) * as * 2.4; rz -= (1 - g) * 70; } else y -= (1 - g) * 2; const f = yum((gir - .75) / 1.1); d.lup = kar(d.lup * f, d.lup, yum(t * 3)); d.guc *= kar(.15, 1, yum((gir - .3) / 1.3)); }
    d.yer = [x, y]; d.s = Math.exp(LS); d.R = Tas.don(rx, ry, rz); tk = [x, y, LS, rx, ry, rz, d.icW, d.lup, d.guc, d.berrak];
    /* resimlerin ekrandaki yeri */
    const ka = KAT[dik && ic === 'film' && Math.abs(rz) > 42 ? 'yan' : ic], c = ser(ka[2]); d.ic = { t: ka[0], u: ka[1], k: c, s: 0 }; d.dis = { t: '', u: [0, 0, 1, 1], k: [0, 0, 1, 1] };
    if (dis) { const q = KAT[dis]; d.dis = { t: q[0], u: q[1], k: ser(q[2]) }; d.disW = dis === 'kil' ? yum((t - .3) / .5) : 1; }
    if (ic === 'film') d.ic.k = say(ka[2], x, y, t < 2 ? 1 - yum((t - .25) / .7) : yum((t - 3.34) / .4));
    else if (ic === 'uc') { d.ic.k = dilim(c); d.ic.s = dik ? 0 : 1; }
    else if (ic === 'bit') { d.ic.s = dik ? 0 : 1; if (koyu) { const g = say(ka[2], x, y, yum((t - 7.3) / .45)), q = KAT.arsa; d.ic.k = dilim(g); d.dis = { t: q[0], u: q[1], k: g, k2: g }; d.disW = 0; d.disW2 = d.icW; } else d.ic.k = dilim(c); }
    else d.ic.k = say(ka[2], x, y, 1 - yum((t - 8.5) / .6));
    d.alan = dik && t > .3 && ac < 1 ? [kar(A.y - A.h, -1.01, ac), .002] : null;
    /* dev yazı kaydırdıkça erir */
    if (ham < .4) { d.yazi = 1 - yum((ham - .02) / (dik ? .16 : .3)); d.kelK = [kelK[0], kelK[1] + ham * 2, kelK[2], kelK[3]]; }
    d.dolu = d.s > ST * .985 && Math.abs(Math.sin(ry * Math.PI / 180)) < .01 && Math.abs(rx) < .3 && Math.abs(x) + Math.abs(y) < .01; d.im = tk; return d;
  }
  /* sayfanın sonu: taş boş, film adı onun içinden kırılarak görünür */
  let sonT = null;
  function halSon(u, dt) {
    const as = E.as; let x = as * kar(.45, .42, dar), y = kar(-.75, -.27, yum(u)), rx = kar(24, -17, yum(u)), ry = kar(60, -20, yum(u)), rz = kar(-20, 10, yum(u)), s = kar(1.02, 1.24, dar);
    if (dik) {        /* adla sorunun arası genişse taş oraya oturur, darsa düğmenin yanındaki boşluğa iner: yazılan ad ve soru hep okunur */
      const b = soruUst() - 10, bos = b - kelSon.alt, yan = bos < 170, dg = mektup[0], boy = yan ? 97 : Math.min(bos + Math.min(bos * .22, kelSon.fs * .34), E.h * .38, E.w * .75), oy = yan ? E.h - son.offsetHeight + dg.offsetTop + dg.offsetHeight / 2 - 4 : b - boy / 2, ox = yan ? E.w - hazne.offsetWidth - boy * .7 : E.w * .5 + E.h * .015;
      const h = [ox / E.h * 2 - as, 1 - oy / E.h * 2, boy / E.h / .525], e = sonT ? 1 - Math.exp(-dt * 5) : 1; sonT = sonT ? kark(sonT, h, e) : h; x = sonT[0]; y = sonT[1] - .55 * (1 - yum(u)); s = sonT[2]; rz = kar(130, 98, yum(u));
    }
    if (im.var) { const e = 1 - Math.exp(-dt * 6); im.x += (sik(im.hx, -as, as) - im.x) * e; im.y += (sik(im.hy, -1, 1) - im.y) * e; ry += im.x / as * 26; rx -= im.y * 16; x += im.x * .05; y += im.y * .05; }
    return { yaziR: MUR, duvar: 1.9, koy: 1, parla: 1, yazi: 1, kelK: [kelSon[0], kelSon[1] - 2 * (1 - u), kelSon[2], kelSon[3]], disW: 0, icW: 0, lup: 0, kir: 0, berrak: 0, z1: ACIK[0], z2: ACIK[1], golge: .34, guc: .7, yer: [x, y], s, R: Tas.don(rx, ry, rz), ic: { t: '', u: [0, 0, 1, 1], k: [0, 0, 1, 1] }, dis: { t: '', u: [0, 0, 1, 1], k: [0, 0, 1, 1] }, im: [x, y, rx, ry, rz, u] };
  }

  /* ---- döngü ---- */
  const sayfa = $('.sayfa'), kat = $$('[data-t]').map(e => ({ e, t: dik && { moon: [2.5, 3.34], ayd: [6.5, 7.32], flaw: [9.2, 11.6] }[e.id] || e.dataset.t.split(' ').map(Number), o: -1, in: 0 })), ust = $('.ust'), acilis = $('.acilis');
  let ts = null, ham = 0, eskiY = scrollY, gir = az ? 9 : 0, once = 0, imza = '', bitti = false, sayac = 0, top = 0, artis = 0, koyuUst = null, acilisO = 1;
  const yer = () => scrollY / E.h;
  const kareAt = z => {
    requestAnimationFrame(kareAt); const dt = Math.min(.1, (z - once) / 1000 || .016); once = z; if (kok.classList.contains('duz')) return;
    if (tuval.clientWidth !== E.w || tuval.clientHeight !== E.h) olc();
    ham = yer(); const sr = sayfa.getBoundingClientRect(), sonda = sr.bottom < E.h * 1.02, kapali = sr.top <= -E.w * .05 && !sonda; if (gir < 3 && !document.hidden) gir += dt;
    const hed = Math.min(ham, BOLUM); if (ts === null || Math.abs(hed - ts) > 2.2) ts = hed; else { ts += (hed - ts) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(hed - ts) < 2e-4) ts = hed; }
    /* üstteki yazılar */
    const iner = dik ? acik(ts) * (A.y - A.h + 1.01) / 2 * E.h : 0;
    for (const k of kat) { const o = sonda ? 0 : Math.min(yum((ts - k.t[0]) / .16), yum((k.t[1] - ts) / .16)); if (Math.abs(o - k.o) > .002 || (o !== k.o && (o === 0 || o === 1)) || (o && iner !== k.in)) { k.o = o; k.in = iner; k.e.style.opacity = o; k.e.style.transform = o === 1 && !iner ? '' : `translateY(${(iner || (1 - o) * (ts < k.t[0] + .2 ? 28 : -18)).toFixed(1)}px)`; k.e.classList.toggle('kapali', o < .5); } }
    const ku = sr.top < 36 ? false : ts > 2.21 && ts < 3.55 || ts > (dik ? 7.56 : 7.48); if (ku !== koyuUst) { koyuUst = ku; ust.classList.toggle('ters', ku); } ust.classList.toggle('adli', ham > .5); const ao = 1 - yum((ham - (dik ? .13 : .22)) / (dik ? .22 : .3)); if (ao !== acilisO) { acilisO = ao; acilis.style.opacity = ao; acilis.classList.toggle('kapali', ao < .4); }
    const by = sr.top < 40 && sr.bottom > 40, dy = scrollY - eskiY; eskiY = scrollY; ust.classList.toggle('dolgu', by); if (!by || dy < -3) ust.classList.remove('sakli'); else if (dy > 1) ust.classList.add('sakli');
    /* klipler: yaklaşınca yükle, görününce oynat */
    const g = !kapali && !durdu; if (ts > -1) K.moon.yukle(); if (ts > .7) K.ayd.yukle(); if (ts > 3.2) K.flaw.yukle();
    for (const [ad, a, b] of [['moon', -1, 4.1], ['ayd', 3.3, 8], ['flaw', 7.6, 99]]) { const k = K[ad]; if (!k.bas) continue; g && !sonda && ts >= a && ts <= b && (ad !== 'moon' || gir > 1.5 || ts > .3) ? k.oynat() : k.birak(); }
    if (kapali) return;
    const h = sonda ? 'son' : 'bas'; if (h !== hangi) { hangi = h; yazi(); }
    const d = sonda ? halSon(sik(1 - (son.getBoundingClientRect().top) / E.h, 0, 1), dt) : hal(ts, dt);
    for (const ad of new Set([d.ic.t, d.dis.t])) if (ad && K[ad] && K[ad].guncel()) kirli = true;
    const iz_ = d.im.map(v => v.toFixed(4)).join() + '|' + d.kelK[1].toFixed(4) + d.ic.k.map(v => v.toFixed(3)); if (!kirli && iz_ === imza) return; imza = iz_; kirli = false;
    T.ciz(d); if (!bitti) { bitti = true; kok.classList.add('hazir'); }
    /* kareler yetişmiyorsa çözünürlüğü bir basamak indir, rahatlayınca geri al */
    if (gir > 2.6) { sayac++; top += dt; if (sayac === 40) { const o = top / sayac; if (o > .026 && olcek > .6) { olcek *= .82; olc(); } else if (o < .0178 && olcek < 1 && artis < 3) { artis++; olcek = Math.min(1, olcek / .82); olc(); } sayac = top = 0; } }
  };
  sahne = { durdur: d => { durdu = d; }, sonYaz: a => { sonAd = a; if (hangi === 'son') { yazi(); kirli = true; } }, hal: () => ({ ts, ham, olcek, dik, hangi }), T, K, git: t => { scrollTo({ top: t * E.h, behavior: 'instant' }); ts = t; kirli = true; } }; window.CITRINE = sahne;

  /* sayfa içi bağlantılar: yakınsa kaydır, uzaksa atla */
  const git = p => { const uzak = Math.abs(p - scrollY) > E.h * 3.4; if (uzak) { tuval.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }); } scrollTo({ top: p, behavior: uzak ? 'instant' : 'smooth' }); };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1), h = id && document.getElementById(id); if (!h) return; e.preventDefault(); git(h.dataset.t ? (h.dataset.t.split(' ').map(Number).reduce((x, y) => x + y) / 2) * E.h : id === 'ust' ? 0 : id === 'contact' ? document.documentElement.scrollHeight : h.getBoundingClientRect().top + scrollY - (id === 'work' ? 0 : 40)); if (!h.dataset.t) { h.tabIndex = -1; h.focus({ preventScroll: true }); } });
  for (const k of kat) k.e.addEventListener('focusin', () => { if (k.o < .5) git((k.t[0] + k.t[1]) / 2 * E.h); });
  addEventListener('resize', () => { if (dikMi() !== dikIlk) location.reload(); });
  addEventListener('touchstart', () => { for (const k of Object.values(K)) if (k.ist && k.v.paused) k.oynat(); }, { passive: true });
  (document.fonts ? Promise.race([document.fonts.load('600 100px "Host Grotesk"', basAd + alan.placeholder), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => { hangi = 'bas'; olc(); K.moon.yukle(); requestAnimationFrame(kareAt); });
})();
