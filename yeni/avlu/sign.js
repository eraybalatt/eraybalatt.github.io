// Karanlik kemerdeki yazi: harfler tasin icinden mum isigiyla yanar. Bos kemerde yalniz bir imlec yanip soner.
// Tuval kemerin film perdesine verilir; avlunun taslari da bu isikla aydinlanir.
const W = 470, H = 720, c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false }); c.width = W; c.height = H;
let text = '', born = [], fire = false, fireT = 0, lv = 0, hot = false, dirty = true, clock = 0, lines = [], size = 80;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), FONT = s => `500 ${s}px Archivo, "Archivo Fallback", Arial, sans-serif`;
// Arapca, Ibranice, Hint yazilari, Tay, birlesen isaretler, resim harfler: harf harf cizilirse bozulur
const whole = s => /[\u0590-\u08ff\u0900-\u0eff\ufb1d-\ufdff\ufe70-\ufefc\u200d]|\p{M}|\p{Extended_Pictographic}/u.test(s), rtl = s => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(s);
document.fonts?.load?.('500 80px Archivo').then(() => { layout(); }, () => { });
function layout() { // bir satira sigmiyorsa iki, cok uzunsa uc satir; harfler kemerin genisligini hicbir zaman asmaz
  const fit = L => { g.font = FONT(96); return Math.max(12, Math.min(96, 2 * Math.floor(48 * 372 / Math.max(1, ...L.map(x => g.measureText(x).width))))); };
  const w = text.split(' ').filter(Boolean), n = w.length, bit = (a, b) => w.slice(a, b).join(' '); let best = [text], bs = fit(best);
  const pick = A => { let b, t = 0; for (const L of A) { const s = fit(L); if (s > t) { b = L; t = s; } } if (t > bs + 6 || (bs < 26 && t > bs)) { best = b; bs = t; } };
  if (n > 1 && bs < 74) pick(w.slice(1).map((_, i) => [bit(0, i + 1), bit(i + 1)])); if (n > 2 && bs < 44) pick(w.slice(1, -1).flatMap((_, i) => w.slice(i + 2).map((_, k) => [bit(0, i + 1), bit(i + 1, i + 2 + k), bit(i + 2 + k)])));
  lines = best; size = bs; dirty = true; }
// tek harfin yanisi: once titrer, sonra oturur
const glow = (age, k) => age < 0 ? 0 : age > .7 ? 1 : cl(age / .7) * (.45 + .55 * Math.abs(Math.sin(age * 38 + k * 1.7)));
function flame(x, y, t) { // kucuk alev: yalniz mesaj gittikten sonra
  const a = cl(fireT / 1.2), s = a * (1 + .05 * Math.sin(t * 9.1) + .035 * Math.sin(t * 17.3 + 1)), dx = 3.2 * Math.sin(t * 3.7) + 1.6 * Math.sin(t * 8.3 + 2); if (s <= 0) return; g.save(); g.translate(x, y);
  let r = g.createRadialGradient(0, -44, 2, 0, -44, 230 * s); r.addColorStop(0, `rgba(255,170,72,${.50 * a})`); r.addColorStop(.35, `rgba(214,104,30,${.20 * a})`); r.addColorStop(1, 'rgba(60,20,4,0)'); g.fillStyle = r; g.fillRect(-W, -H, 2 * W, 2 * H);
  g.scale(s, s); const tear = (w, h) => { g.beginPath(); g.moveTo(dx * h / 90, -h); g.bezierCurveTo(w * .5 + dx * .4, -h * .62, w, -h * .34, w * .78, -h * .12); g.bezierCurveTo(w * .5, h * .07, -w * .5, h * .07, -w * .78, -h * .12); g.bezierCurveTo(-w, -h * .34, -w * .5 + dx * .4, -h * .62, dx * h / 90, -h); g.fill(); };
  r = g.createLinearGradient(0, -96, 0, 6); r.addColorStop(0, '#ffb04a'); r.addColorStop(.5, '#ffd98c'); r.addColorStop(.86, '#fff3cf'); r.addColorStop(1, '#5b6fb0'); g.fillStyle = r; g.shadowColor = '#ff9a2e'; g.shadowBlur = 26; tear(17, 96); g.shadowBlur = 0; g.fillStyle = 'rgba(255,250,232,.9)'; tear(8, 52); g.restore(); }
export const sign = {
  canvas: c,
  write(s) { s = s.normalize('NFC'); if (s === text) return; const n = [...s], o = [...text]; let k = 0; while (k < n.length && n[k] === o[k]) k++; born = [...born.slice(0, k), ...n.slice(k).map((_, i) => clock + i * .055)]; text = s; layout(); },
  burn() { fire = true; fireT = 0; dirty = true; },
  hot(v) { hot = v; },
  busy: () => lv > .01 && (dirty || (born.length > 0 && clock - born[born.length - 1] < .8) || (fire && fireT < 1.4)),
  // yazi yoksa kemer yalniz yaklasinca imlecle canlanir; yazi varsa avluda hep yanar
  level(cur, dt, at) { const near = cl(1.25 - Math.abs(cur - at) * 1.6), want = fire || text ? 1 : near; lv += (want - lv) * (1 - Math.exp(-dt * 4)); if (lv < .004) lv = 0; return lv; },
  paint(T, dt) {
    clock += dt; if (fire) fireT += dt; const caret = !text && !fire, blink = caret ? (T % 1.25 < .72 ? 1 : 0) : 0, key = caret ? blink + (hot ? 2 : 0) : -1; const moving = fire || (born.length && clock - born[born.length - 1] < .8); if (!dirty && !moving && key === sign.key) return false; dirty = !!moving; sign.key = key;
    g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const y0 = 566;
    if (caret) { const a = blink * (hot ? 1 : .8); g.fillStyle = `rgba(255,184,96,${a})`; g.shadowColor = '#ff9a2e'; g.shadowBlur = 30 * a; g.fillRect(W / 2 - 3, y0 - 74, 6, 84); g.shadowBlur = 0; return true; }
    g.font = FONT(size); g.textBaseline = 'alphabetic'; const lh = size * 1.12; let n = 0, avg = 0; const tot = Math.max(1, [...text].length);
    lines.forEach((L, li) => { const w = g.measureText(L).width, y = y0 + (li - (lines.length - 1)) * lh + (lines.length > 1 ? lh * .5 : 0); let x = (W - w) / 2, pre = '';
      if (whole(L)) { const k = [...L].length, a = (.4 + .6 * glow(clock - (born[n + k - 1] ?? 0), n)) * (fire ? .92 + .08 * Math.sin(T * 7) : 1); avg += a * k; n += k + 1; g.direction = rtl(L) ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.fillStyle = `rgba(255,198,124,${a})`; g.shadowColor = `rgba(255,132,38,${a})`; g.shadowBlur = size * .34; g.fillText(L, W / 2, y); g.direction = 'ltr'; g.textAlign = 'start'; return; }
      for (const ch of L) { const a = glow(clock - (born[n] ?? 0), n) * (fire ? .92 + .08 * Math.sin(T * 7 + n) : 1); avg += a; g.fillStyle = `rgba(255,198,124,${a})`; g.shadowColor = `rgba(255,132,38,${a})`; g.shadowBlur = size * .34; g.fillText(ch, x + g.measureText(pre).width, y); pre += ch; n++; } n++; }); g.shadowBlur = 0; avg /= tot;
    if (avg > 0) { g.globalCompositeOperation = 'lighter'; const r = g.createRadialGradient(W / 2, y0 + 20, 10, W / 2, y0 + 20, 330); r.addColorStop(0, `rgba(158,66,16,${.34 * avg})`); r.addColorStop(1, 'rgba(30,10,2,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    if (fire) flame(W / 2, y0 - lh * lines.length - 26 + (text ? 0 : 60), T);
    return true;
  }
};
