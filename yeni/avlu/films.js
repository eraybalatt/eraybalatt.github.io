// Butun filmler: satirin uzerine gelince (telefonda kaydirinca) kemerde o film oynar, isigi tasa vurur, suda yansir. Satira ya da kemere basinca film acilir.
import { play, player, frozen, pauser } from './player.js';
import { sign } from './sign.js';
const $ = q => document.querySelector(q), here = new URL('.', import.meta.url).href, g = $('.glass'), st = $('.stone'), go = $('.go'), A = [...document.querySelectorAll('.films li a')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData, small = innerWidth < 700, made = new Map; let now = null, still = calm || frozen();
const make = a => { // iki kat: kemerdeki goruntu ve sudaki yansimasi
  let m = made.get(a); if (m) return m; const w = a.dataset.w, k = ['a', 'r'].map(c => { const d = document.createElement('div'); d.className = c; if (a.dataset.f) d.style.setProperty('--f', a.dataset.f); if (w) { const i = new Image; i.alt = ''; i.decoding = 'async'; i.src = here + (a.dataset.loop != null ? 'loops/' : 'list/') + w + '.webp'; d.append(i); } g.append(d); return d; }); made.set(a, m = { k }); return m; };
const mirror = (m, src, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = src.className; m.k[1].append(c); const x = c.getContext('2d'); return () => x.drawImage(src, 0, 0, w, h); };
function run(a) { // donguyu baslat; yansima ayni kareyi cizer
  const m = make(a); if (!a.dataset.w) { if (!m.on) { m.on = true; sign.write(''); sign.burn(); sign.canvas.className = 'sg'; m.k[0].append(sign.canvas); m.draw = mirror(m, sign.canvas, 235, 360); } return; }
  if (still || a.dataset.loop == null || player.open) return;
  if (!m.v) { const v = m.v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.tabIndex = -1; v.src = here + 'loops/' + a.dataset.w + (small ? '-s' : '') + '.mp4'; v.addEventListener('playing', () => { if (!m.draw) { m.draw = mirror(m, v, 300, Math.round(300 * v.videoHeight / v.videoWidth)); m.draw(); } v.classList.add('up'); }, { once: true }); m.k[0].append(v); }
  m.v.play().catch(() => { });
}
const show = a => { if (a === now) return; const old = now; now = a; A.forEach(x => x.classList.toggle('on', x === a)); const m = make(a); m.k[0].offsetWidth; made.forEach(v => v.k.forEach(d => d.classList.toggle('on', v === m))); st.style.setProperty('--c', a.dataset.c); go.hidden = !a.dataset.w; run(a); if (old) setTimeout(() => { if (now !== old) made.get(old)?.v?.pause(); }, 750); };
const open = a => { show(a); made.forEach(m => m.v?.pause()); play(a, null, () => run(now)); };
A.forEach(a => { a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && show(a)); a.addEventListener('focus', () => a.matches(':focus-visible') && show(a)); a.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || !(a.dataset.film || a.dataset.yt)) return; ev.preventDefault(); open(a); }); });
go.addEventListener('click', () => now?.click());
let last = 0, T = 0; const tick = t => { requestAnimationFrame(tick); if (t - last < 32) return; const dt = Math.min(.05, (t - last) / 1000); last = t; T += dt; const m = made.get(now); if (!m || document.hidden || player.open) return; if (now.dataset.w) { if (m.v && !m.v.paused) m.draw?.(); } else if (m.on) { sign.level(4, dt, 4); if (sign.paint(still ? 0 : T, dt)) m.draw(); } }; requestAnimationFrame(tick);
document.addEventListener('visibilitychange', () => { if (document.hidden) made.forEach(m => m.v?.pause()); else run(now); });
const narrow = matchMedia('(max-width:760px),(max-aspect-ratio:1/1)'), pick = () => { if (!narrow.matches) return; const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4, y = $('.win').getBoundingClientRect().bottom + 70; let b = A[0], d = 1e9; for (const a of A) { const r = a.getBoundingClientRect(), k = Math.abs((r.top + r.bottom) / 2 - y); if (k < d) { d = k; b = a; } } show(end && scrollY > 40 ? A[A.length - 1] : b); };
addEventListener('scroll', pick, { passive: true }); show(A[0]); pick(); setTimeout(() => A.forEach(make), 1200);
if (!calm) pauser(b => $('.win').after(b), s => { still = s; if (s) made.forEach(m => m.v?.pause()); else run(now); });
