// Avlunun sesi. Kapali baslar; yalniz dugmeye basilinca kurulur ve iner.
// import { sound } from './sound.js';  const S = sound(base);  dugme: S.active ? S.off() : S.on()
// Dosyalar (base + 'sound/*.m4a') filmlerin kendi sesi. Hava, ruzgar, damla, kuslar ve tas avlunun yankisi burada hesaplanir.
// Olcu: metre. x dogu, y kuzey, z yukari. yaw radyan: 0 kuzeye bakar, arti deger sola (batiya) doner.

const FILM = { // len: dongunun boyu (sn). Dosyada dongunun basinda ve sonunda PAD kadar tekrar var: AAC boslugu dikise hic denk gelmez.
  moon: { x: 25.5, y: 25, z: 3, len: 711112 / 44100, vol: .78 },
  a175: { x: 16.1, y: 21.8, z: 2, len: 388080 / 44100, vol: .8 },
  iletisim: { x: 16.1, y: 16.55, z: 2, len: 429975 / 44100, vol: 1.12 },
  gevher: { x: 35.6, y: 22.4, z: 2, len: 510825 / 44100, vol: .7 }
};
const PAD = .25, TAU = 2 * Math.PI, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = t => { t = cl(t); return t * t * (3 - 2 * t); };
const LEVEL = .84, FILMS = 1.6; // butun avlunun seviyesi

// --- hesaplanan sesler -------------------------------------------------------------------------------------------------------------
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const breath = () => new Promise(r => setTimeout(r, 0)); // uzun hesaplarin arasinda sayfaya nefes

// dongu icin kendine kapanan yavas egri: 0..1 arasinda, n nokta
function drift(rnd, n) { const k = Array.from({ length: n }, rnd); return u => { u = (u % 1 + 1) % 1 * n; const i = Math.floor(u), f = ease(u - i); return k[i] + (k[(i + 1) % n] - k[i]) * f; }; }

// gurultuden hava: f(t) -> [kalin, orta, ince] agirliklari ve orta bandin yeri. Sonu basina katlanir, dikis duyulmaz.
function air(ctx, secs, seed, f) {
  const r = ctx.sampleRate, n = Math.round(secs * r), x = Math.round(1.5 * r), out = ctx.createBuffer(2, n, r), one = hz => 1 - Math.exp(-TAU * hz / r);
  const both = dice(seed + 9), common = new Float32Array(n + x); for (let i = 0; i < n + x; i++) common[i] = both() * 2 - 1;
  for (let c = 0; c < 2; c++) {
    const rnd = dice(seed + c), d = new Float32Array(n + x); let a = 0, a2 = 0, h = 0, h2 = 0, lo = 0, bp = 0, w = [0, 0, 0, 300], g = 0;
    const k1 = one(95), k2 = one(26), k4 = one(2600), k5 = one(1500);
    for (let i = 0; i < n + x; i++) {
      if (!(i & 63)) { w = f((i / n) % 1, c); g = 2 * Math.sin(Math.PI * Math.min(w[3], r / 7) / r); }
      const own = rnd() * 2 - 1, s = own * .8 + common[i] * .6;
      a += k1 * (common[i] * .85 + own * .5 - a); a2 += k2 * (a - a2);           // uzak sehir, gece: cok kalin
      lo += g * bp; const hi = s - lo - 1.25 * bp; bp += g * hi;                 // avlunun kendi rengi: genis bir tepe
      h += k4 * (s - h); h2 += k5 * (h - h2);                                    // ince hava
      d[i] = (a - a2) * w[0] + bp * w[1] + (h - h2) * w[2];
    }
    const o = out.getChannelData(c); for (let i = 0; i < n; i++) o[i] = d[i]; for (let i = 0; i < x; i++) { const t = i / x * Math.PI / 2; o[i] = d[i] * Math.sin(t) + d[n + i] * Math.cos(t); }
  }
  return out;
}
// durgun su: havuzun kenarina arada bir degen, cok hafif su. Ayni dizi her seferinde.
function lap(b) { const r = b.sampleRate, n = b.length, g = dice(88); let at = .4; while (at < b.duration - .8) { const m = Math.round((.14 + g() * .3) * r), i0 = Math.round(at * r), f = 2 * Math.sin(Math.PI * (300 + g() * 520) / r), p = .3 + g() * .4, a = .010 + .022 * g() * g(); let lo = 0, bp = 0; for (let i = 0; i < m && i0 + i < n; i++) { lo += f * bp; bp += f * ((g() * 2 - 1) - lo - .32 * bp); const e = Math.sin(Math.PI * i / m), v = a * e * e * bp; b.getChannelData(0)[i0 + i] += v * (1 - p); b.getChannelData(1)[i0 + i] += v * p; } at += .25 + 1.9 * g() * g() + (g() < .3 ? 1.1 : 0); } return b; }
const nightAir = ctx => { const r = dice(41), A = [drift(r, 5), drift(r, 5)], B = [drift(r, 7), drift(r, 7)], C = [drift(r, 9), drift(r, 9)]; return lap(air(ctx, 13, 11, (u, c) => [.34 + .16 * A[c](u), .034 + .022 * B[c](u), .006 + .005 * C[c](u), 420 + 180 * B[c](u)])); };
const roofWind = ctx => { const r = dice(77), G = drift(r, 6), H = [drift(r, 9), drift(r, 9)], F = drift(r, 11); return air(ctx, 17, 23, (u, c) => { const g = .25 + .75 * (.7 * G(u) + .3 * H[c](u)) ** 1.4; return [.75 * g, .15 * g * g, .035 * g * g, 260 + 420 * F(u) * g]; }); };

// tas avlu: yan duvarlar 6-14 m uzakta (ilk yansimalar 35-90 ms), sonra 2,2 sn sonen koyu kuyruk
function court(ctx) {
  const r = ctx.sampleRate, n = Math.round(2.45 * r), b = ctx.createBuffer(2, n, r), wall = [6.1, 6.4, 7.2, 8.3, 9.1, 10.4, 11.8, 12.6, 13.9], rnd = dice(1206);
  for (let c = 0; c < 2; c++) {
    const o = b.getChannelData(c), own = dice(1206 + 31 * (c + 1)), t0 = .032 * r; let a = 0, a2 = 0, m = 0;
    for (let i = Math.round(t0); i < n; i++) {
      const t = (i - t0) / r, k = 1 - Math.exp(-TAU * (320 + 4200 * Math.exp(-t * 3.4)) / r); // tiz once soner
      const v = (own() * 2 - 1) * Math.exp(-6.91 * t / 2.2) * ease(t / .07);
      a += k * (v - a); a2 += k * (a - a2); m += .006 * (a2 - m); o[i] = (a2 - m) * (1 + .9 * Math.exp(-t * 3)); // m: ugultu birikmesin
    }
    wall.forEach((d, j) => { const at = Math.round((2 * d + (rnd() - .5) * .5) / 343 * r), side = (j + c) % 2 ? 1 : .55, g = .16 * side * Math.exp(-d * .10) * (j % 3 === 1 ? -1 : 1), w = Math.round(r / (2600 - 110 * d)); for (let q = -w; q <= w; q++) o[at + q] += g * (.5 + .5 * Math.cos(Math.PI * q / w)) / w * 14; });
  }
  let e = 0; for (let c = 0; c < 2; c++) { const o = b.getChannelData(c); for (let i = 0; i < n; i++) e += o[i] * o[i]; } e = 1 / Math.sqrt(e / 2); for (let c = 0; c < 2; c++) { const o = b.getChannelData(c); for (let i = 0; i < n; i++) o[i] *= e; }
  return b;
}

// film makinesi: saniyede 24 tirnak vurusu, aralarda perde, motorun ugultusu ve seridin hisirtisi. Iki saniyelik dongu, dikissiz.
function machine(ctx) {
  const r = ctx.sampleRate, n = 2 * r, b = ctx.createBuffer(1, n, r), o = b.getChannelData(0), g = dice(24); let l = 0, h = 0;
  for (let i = 0; i < n; i++) { const t = i / r; l += .42 * (g() * 2 - 1 - l); h += .12 * (l - h); o[i] = (l - h) * .035 * (.8 + .2 * Math.sin(TAU * 2 * t)) + .030 * Math.sin(TAU * 100 * t) + .016 * Math.sin(TAU * 200 * t + .7) + .007 * Math.sin(TAU * 300 * t + 2); }
  for (let j = 0; j < 96; j++) { const at = Math.round(j / 48 * r + (g() - .5) * .0012 * r), a = (j & 1 ? .34 : 1) * (.82 + .36 * g()), f = j & 1 ? 2600 : 1750; for (let i = 0; i < .022 * r; i++) { const t = i / r; o[(at + i + n) % n] += a * (.10 * Math.sin(TAU * f * t) * Math.exp(-t / .0022) + .085 * (g() * 2 - 1) * Math.exp(-t / .0016) + .11 * Math.sin(TAU * 235 * t) * Math.exp(-t / .007)); } }
  return b;
}

// damla: suya degen kisa tik, hemen ardindan suyun altinda kalan hava kabarcigi. Kabarcik kuculurken perdesi yukselir.
function drops(ctx) { // [ilk perde, ikinci kabarcigin gecikmesi (0: yok)] buyukten kucuge
  const r = ctx.sampleRate, rnd = dice(7), kinds = [[455, .036], [520, .029], [590, 0], [640, .041], [720, .024], [815, .033]], RISE = .524, k1 = 1 - Math.exp(-TAU * 5200 / r), k2 = 1 - Math.exp(-TAU * 700 / r);
  return kinds.map(([f0, second]) => {
    const n = Math.round(.30 * r), b = ctx.createBuffer(1, n, r), o = b.getChannelData(0), dec = .0134 * Math.pow(606 / f0, .8); let l = 0, q = 0;
    for (let i = 0; i < n; i++) { const t = i / r; l += k1 * ((rnd() * 2 - 1) - l); q += k2 * (l - q); o[i] = (l - q) * .133 * Math.exp(-t / .0016) * ease(t / .0004); }
    const bubble = (at, f, amp, d) => { let ph = 0; for (let i = Math.round(at * r); i < n; i++) { const t = i / r - at; ph += TAU * f * (1 + RISE * (1 - Math.exp(-t / .0231))) / r; o[i] += amp * Math.sin(ph) * Math.exp(-t / d) * ease(t / .0015); } };
    bubble(.009, f0, .6, dec); if (second) bubble(.009 + second, f0 * 1.22, .5, dec * .75);
    const f = Math.round(.03 * r); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; return b;
  });
}

// safak: cok uzakta, tek tuk ilk kuslar. Uc tur ses, her biri kendi yerinden; hepsi yankinin icinden gelir.
function birds(ctx) {
  const r = ctx.sampleRate, secs = 23, n = secs * r, b = ctx.createBuffer(2, n, r), rnd = dice(3), L = b.getChannelData(0), R = b.getChannelData(1);
  const note = (at, f1, f2, d, amp, pan, bend = 0, trem = 0) => { let ph = 0; const i0 = Math.round(at * r), m = Math.round(d * r), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < m && i0 + i < n; i++) { const u = i / m, f = f1 + (f2 - f1) * u + bend * Math.sin(Math.PI * u) + 28 * Math.sin(i / r * 170); ph += TAU * f / r; const v = amp * Math.pow(Math.sin(Math.PI * u), 1.3) * (1 - trem * (.5 + .5 * Math.sin(i / r * TAU * 38))) * (Math.sin(ph) + .10 * Math.sin(2 * ph)); L[i0 + i] += v * gl; R[i0 + i] += v * gr; } };
  const black = (t, p, a) => { let f = 2100 + rnd() * 250; for (let i = 0, k = 4 + rnd() * 3; i < k; i++) { const d = .09 + rnd() * .16, g = 1750 + rnd() * 1050; note(t, f, g, d, a, p, (rnd() - .5) * 500); t += d + .02 + rnd() * .05; f = g; } for (let i = 0; i < 4; i++) { note(t, 3300 + rnd() * 1100, 2900 + rnd() * 1400, .04 + rnd() * .03, a * .4, p, 400); t += .055; } };   // karatavuk: yuvarlak islik, sonu cizirtili
  const tit = (t, p, a) => { for (let i = 0; i < 3 + (rnd() * 3 | 0); i++) { note(t, 4300, 4180, .11, a, p); note(t + .15, 3280, 3220, .13, a * .85, p); t += .33 + rnd() * .02; } };                                                                                                                       // bastankara: iki nota
  const red = (t, p, a) => { for (let i = 0; i < 9; i++) { note(t, 5200 - i * 230 + rnd() * 300, 3300 + rnd() * 500, .05 + rnd() * .03, a * (1 - i * .05), p, 300, .4); t += .075 + rnd() * .03; } };                                                                                                               // kizilgerdan benzeri dokulen dizi
  black(1.2, -.55, .5); tit(4.6, .7, .20); black(6.9, -.5, .42); red(9.8, .25, .16); black(12.1, -.58, .5); tit(15.0, .72, .22); black(17.1, .1, .22); red(19.4, -.2, .13); black(20.6, -.52, .4);
  return b;
}

// --- sahneler: film (avludaki filmler), hava, ruzgar, kus, damla, kapak (alcak geciren suzgec) -------------------------------------
const SCENE = {
  night: { film: 1, air: 1, wind: 0, birds: 0, drop: 1, lid: 19000, t: .9 },
  above: { film: .42, air: .5, wind: 1, birds: 0, drop: .25, lid: 620, t: 1.2 }, // kamera catilarin ustunde: avlu asagida, bogulmus
  dawn: { film: 0, air: .6, wind: .12, birds: 1, drop: .6, lid: 19000, t: 2.2 },  // muzik yok
  hush: { film: 0, air: 0, wind: 0, birds: 0, drop: 0, lid: 19000, t: 1.1 }  // form: ses dugmesi orada gorunmez, o yuzden sessizlik
};

export function sound(base = './', opt = {}) { // opt.ctx: yalniz cevrimdisi olcum icin (OfflineAudioContext)
  base = String(base).replace(/\/?$/, '/');
  let ctx = null, G = null, active = false, building = null, resting = 0, ear = [25.5, 10.7, 1, 0], where = 'night', low = 0, spare = null;
  const films = {}; for (const k in FILM) films[k] = { ...FILM[k], gain: 0, node: null };
  const offline = !!opt.ctx, doc = typeof document === 'undefined' || offline ? null : document;

  // butun degisimler buradan: hedefe yumusak gider, onceki hareketi kesmez, tik cikarmaz
  const last = new Map, to = (p, v, tc) => { const o = last.get(p), now = ctx.currentTime; if (o && (Math.abs(o.v - v) <= Math.abs(v) * .004 + 1e-5 || now - o.t < .03 && !offline && (o.next = v, later(), true))) return; last.set(p, { v, t: now, tc }); p.setTargetAtTime(v, now, tc); };
  let tidy = 0; const later = () => { if (!tidy) tidy = setTimeout(() => { tidy = 0; if (G) { place(); mood(); } }, 45); }; // cok sik cagrilirsa sonuncusu mutlaka uygulanir

  function build() {
    const gain = (v, out) => { const g = ctx.createGain(); g.gain.value = v; out && g.connect(out); return g; }, low = (hz, out, q = .5) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = q; out && f.connect(out); return f; };
    const soft = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024, a = Math.abs(x), k = .42, top = .66; curve[i] = Math.sign(x) * (a < k ? a : k + (top - k) * Math.tanh((a - k) / (top - k))); } soft.curve = curve; soft.oversample = '2x'; soft.connect(ctx.destination); // emniyet: -3,6 dBFS ustune cikamaz, normalde hic degmez
    const sw = gain(0, soft), duck = gain(1, sw), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = .6; hp.connect(duck);
    const lid = low(19000, hp), room = ctx.createConvolver(); room.normalize = false; room.buffer = court(ctx); const back = gain(1, lid); room.connect(back);
    const film = gain(1, lid), wetFilm = gain(1, room), drop = gain(1, lid), wetDrop = gain(1, room), airG = gain(0, lid), windG = gain(0, hp), birdG = gain(0, hp), birdWet = gain(0, room), reel = gain(0, lid), reelWet = gain(.35, room); reel.connect(reelWet);
    return { sw, duck, lid, film, wetFilm, drop, wetDrop, airG, windG, birdG, birdWet, reel, gain, low, drops: drops(ctx) };
  }
  const loop = (buf, out, at = 0) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(out); s.start(0, at); return s; };
  function pan(out) { if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.connect(out); return { in: p, set: (v, tc) => to(p.pan, v, tc) }; } const m = ctx.createChannelMerger(2), i = ctx.createGain(), l = ctx.createGain(), r = ctx.createGain(); i.connect(l); i.connect(r); l.connect(m, 0, 0); r.connect(m, 0, 1); m.connect(out); return { in: i, set: (v, tc) => { to(l.gain, Math.cos((v + 1) * Math.PI / 4), tc); to(r.gain, Math.sin((v + 1) * Math.PI / 4), tc); } }; }

  async function load(k) { // film sesi: inemezse o kemer sessiz kalir, geri kalani calar
    const f = films[k]; if (f.node) return;
    try {
      const q = await fetch(base + 'sound/' + k + '.m4a'); if (!q.ok) return; const raw = await q.arrayBuffer(); const buf = await new Promise((y, n) => { const p = ctx.decodeAudioData(raw, y, n); p && p.catch(() => { }); });
      const far = G.low(400, null), p = pan(G.film), dry = G.gain(0, p.in), pw = pan(G.wetFilm), wet = G.gain(0, pw.in); const thin = ctx.createBiquadFilter(), thin2 = ctx.createBiquadFilter(); thin.type = thin2.type = 'highpass'; thin.frequency.value = 190; thin2.frequency.value = 150; thin.Q.value = thin2.Q.value = .6; thin.connect(thin2); thin2.connect(far); far.connect(dry); far.connect(wet); f.node = { buf, thin, far, dry, wet, pan: p, back: pw }; begin(f, f.at || 0); place(true);
    } catch (e) { }
  }

  // ses, kemerdeki goruntuyle ayni saniyede gider: kayma duyulacak kadar buyurse kisa bir gecisle yerine oturur
  function begin(f, at) { const n = f.node, now = ctx.currentTime, s = ctx.createBufferSource(), e = ctx.createGain(); s.buffer = n.buf; s.loop = true; s.loopStart = PAD; s.loopEnd = Math.min(PAD + f.len, n.buf.duration); e.gain.value = 0; e.gain.setTargetAtTime(1, now, .025); s.connect(e); e.connect(n.thin); s.start(0, PAD + at % f.len); if (n.src) { const o = n.src; o.e.gain.setTargetAtTime(0, now, .025); o.s.stop(now + .2); o.s.onended = () => { o.s.disconnect(); o.e.disconnect(); }; } n.src = { s, e, t0: now - at, was: now }; }

  // kulaktan bir noktaya: uzaklik, yon (sag arti) ve ne kadar karsimizda oldugu
  function toward(x, y, z) { const [ex, ey, ez, yaw] = ear, dx = x - ex, dy = y - ey, d = Math.hypot(dx, dy, z - ez), h = Math.max(.6, Math.hypot(dx, dy)), c = Math.cos(yaw), s = Math.sin(yaw); return { d, side: cl((dx * c + dy * s) / h, -1, 1), ahead: (-dx * s + dy * c) / h }; }
  function place(first) {
    const tc = first ? .35 : .14;
    for (const k in films) {
      const f = films[k], n = f.node; if (!n) continue; const q = toward(f.x, f.y, f.z), off = Math.acos(cl(q.ahead, -1, 1)) * 57.3;
      const face = .16 + .84 * (1 - ease((off - 9) / 34)), near = cl(Math.pow(11.5 / Math.max(3.5, q.d), 1.7), 0, 1.7), open = face * cl(near, 0, 1); // karsisina gecip yaklastikca acilir
      to(n.dry.gain, f.vol * f.gain * near * (.20 + .80 * face * face) * .52, tc); to(n.wet.gain, f.vol * f.gain * (.075 + .165 * open) * cl(16 / Math.max(8, q.d), .3, 1.2), tc);
      to(n.far.frequency, 330 * Math.pow(26, open * open * cl(f.gain * 1.4)) * (q.ahead < 0 ? .85 : 1), tc); n.pan.set(q.side * .85, tc); n.back.set(q.side * .5, tc); // yanki da geldigi duvardan biraz daha cok doner
    }
  }
  async function extra(name) { // ruzgar ve kuslar yalniz gerekince hesaplanir
    if (!G) return; if (name !== 'night' && !G.wind) { G.wind = true; await pause(); G && loop(roofWind(ctx), G.low(1500, G.windG)); }
    if (name === 'dawn' && !G.birds) { G.birds = true; await pause(); if (!G) return; const b = birds(ctx), f = G.low(5200, G.birdG); loop(b, f).connect(G.birdWet); }
  }
  const pause = () => offline ? Promise.resolve() : breath();
  function mood(first) {
    const s = SCENE[where], t = first ? .5 : s.t; to(G.film.gain, FILMS * s.film, t); to(G.wetFilm.gain, FILMS * s.film, t); to(G.lid.frequency, s.lid, t * .8); to(G.airG.gain, .30 * s.air, t); to(G.windG.gain, 1.0 * s.wind, t); to(G.birdG.gain, .016 * s.birds, t); to(G.birdWet.gain, .055 * s.birds, t); to(G.drop.gain, s.drop, t); to(G.wetDrop.gain, s.drop, t);
    to(G.duck.gain, (1 - low) * (1 - low), low > .5 ? .22 : .5);
  }

  // tarayici: sekme gizlenince susar, telefon gorusmesinden sonra geri gelir
  const fade = (v, tc) => { G && G.sw.gain.setTargetAtTime(v, ctx.currentTime, tc); };
  const rest = ms => { clearTimeout(resting); resting = setTimeout(() => { ctx && ctx.state === 'running' && ctx.suspend().catch(() => { }); }, ms); };
  const wake = () => { clearTimeout(resting); return ctx.state === 'running' ? Promise.resolve() : Promise.resolve(ctx.resume()).catch(() => { }); };
  const seen = () => { if (!active) return; if (doc.hidden) { fade(0, .05); rest(260); } else { wake(); fade(LEVEL, .35); } };
  const poke = () => { if (active && ctx && ctx.state !== 'running' && !doc.hidden) wake(); };
  const phone = v => { try { if (navigator.audioSession) navigator.audioSession.type = v; } catch (e) { } }; // iPhone: yandaki sessiz anahtari acikken de, dugmeye basan duyar

  const api = {
    get active() { return active; },
    on() { // iPhone: baglam tiklamanin icinde kurulur ve uyandirilir; once await yok
      if (active) return building || Promise.resolve(); active = true; clearTimeout(resting);
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!offline && !C) { active = false; return Promise.reject(Error('no Web Audio')); }
        ctx = opt.ctx || new C({ latencyHint: 'playback' });
      }
      if (!offline) { phone('playback'); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); if (doc && !spare) { spare = true; doc.addEventListener('visibilitychange', seen); ['pointerdown', 'keydown'].forEach(e => addEventListener(e, poke, { passive: true })); addEventListener('pagehide', () => { if (active) { fade(0, .03); rest(120); } }); addEventListener('pageshow', seen); } }
      const awake = offline ? Promise.resolve() : Promise.race([wake(), new Promise(r => setTimeout(r, 1500))]);
      building = (async () => {
        await awake; if (!offline && ctx.state !== 'running') { active = false; phone('auto'); throw Error('audio blocked'); }
        if (!G) { await pause(); G = build(); mood(true); await pause(); loop(nightAir(ctx), G.low(1900, G.airG)); extra(where); }
        if (active) fade(doc && doc.hidden ? 0 : LEVEL, .5); await Promise.all(Object.keys(films).map(load));
      })().finally(() => { building = null; }); return building;
    },
    off() { if (!active) return; active = false; if (!ctx) return; fade(0, .16); if (!offline) { rest(1000); phone('auto'); } },
    listener(x, y, z, yaw) { ear = [x, y, z, yaw]; if (G) place(); },
    film(key, x, y, gain) { const f = films[key]; if (!f) return; if (x != null) f.x = x; if (y != null) f.y = y; f.gain = cl(+gain || 0); if (G) place(); },
    phase(key, t, turn) { const f = films[key], n = f && f.node; if (!f || !(turn > 0)) return; f.at = t; if (!active || !n || !n.src || ctx.state !== 'running') return; const now = ctx.currentTime; let d = (now - n.src.t0 - t) % turn; d = d < 0 ? d + turn : d; d = Math.min(d, turn - d); if (d > .14 && now - n.src.was > .8) begin(f, t); },
    drop(x, y, strength = .5) { // yalniz gorulen halkalar icin cagrilir
      if (!active || !G || where === 'above' && strength < .2) return; const now = ctx.currentTime; if (now - (G.lastDrop || -1) < .07) return; G.lastDrop = now; const v = cl(strength), q = toward(x, y, 0), i = Math.min(5, Math.max(0, Math.round((1 - v) * 4 + Math.random() * 1.6 - .3)));
      const s = ctx.createBufferSource(); s.buffer = G.drops[i]; s.playbackRate.value = .93 + Math.random() * .14; const near = cl(4.5 / Math.max(2, q.d), .22, 1.3), a = (.25 + .75 * v) * near, far = G.low(1800 + 7000 * cl(near), null), p = ctx.createGain(); p.gain.value = .85 * a; const w = ctx.createGain(); w.gain.value = .30 * (.25 + .75 * v) * cl(near, .4, .8); s.connect(far); far.connect(p); far.connect(w); w.connect(G.wetDrop);
      let out = G.drop; if (ctx.createStereoPanner) { out = ctx.createStereoPanner(); out.pan.value = q.side * .8; out.connect(G.drop); } p.connect(out); s.start(now); s.onended = () => { [s, far, p, w].forEach(n => n.disconnect()); if (out !== G.drop) out.disconnect(); };
    },
    scene(name) { if (!SCENE[name] || name === where) return; where = name; if (G) { mood(); extra(name); } },
    room(v) { if (!G) return; v = cl(+v || 0); if (v > 0 && !G.runs) { G.runs = true; loop(machine(ctx), G.low(4600, G.reel)); } if (G.runs) to(G.reel.gain, .42 * v, .22); }, // salonda film makinesinin yakinligi
    cut(key, a, b) { // salonda kaydirmayla ilerleyen film: sesi de olaylariyla, parca parca calinir (saniye a..b)
      const f = films[key], n = f && f.node; if (!active || !G || !n || ctx.state !== 'running') return; const now = ctx.currentTime, d = b - a, s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(), v = f.vol * .56;
      s.buffer = n.buf; w.gain.value = .28; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + .008); g.gain.setValueAtTime(v, now + d * .6); g.gain.linearRampToValueAtTime(0, now + d); s.connect(g); g.connect(G.film); g.connect(w); w.connect(G.wetFilm); s.start(now, PAD + a, d + .02); s.onended = () => { [s, g, w].forEach(x => x.disconnect()); };
    },
    duck(amount) { low = cl(+amount || 0); if (G) mood(); }
  };
  return api;
}
