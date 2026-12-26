// Proje sayfasi: kemerde once duran kare, sonra filmin sessiz dongusu; yansimasi suya ayni videodan cizilir. Izle dugmesi ortak oynaticiyi acar. Eski #s-... baglantilari ilgili adimi acar.
import { play, player, frozen, pauser } from './player.js';
const $ = q => document.querySelector(q), v = $('.arch .a video'), r = $('.arch .r'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData; let seen = false, still = frozen();
const go = () => { if (v?.src && seen && !still && !document.documentElement.classList.contains('playing')) v.play().catch(e => { if (e.name === 'NotAllowedError') addEventListener('touchend', go, { once: true }); }); }; // dusuk guc modunda film ilk dokunusla baslar
document.querySelectorAll('[data-film],[data-yt]').forEach(b => b.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); player.classList.toggle('subs', b.dataset.subs != null); play(b, () => v?.pause(), go); }));
const name = h => { try { return decodeURIComponent(h); } catch { return h; } }, open = () => { const d = location.hash.length > 1 && document.getElementById(name(location.hash.slice(1))), L = []; for (let s = d && d.closest('.step'); s; s = s.parentElement.closest('.step')) L.push(s); if (L.some(s => !s.open)) { L.forEach(s => { s.open = true; }); d.scrollIntoView(); } }; addEventListener('hashchange', open); open();
// telefonda kemer ve yazi ilk ekrana sigar (case.css). Yazi cok buyutulmusse sinir kalkar, metin alttaki bolume binmez
const arch = $('.arch'), cap = $('.arch .cap');
if (cap) new ResizeObserver(() => { arch.style.maxHeight = ''; if (cap.offsetTop + cap.offsetHeight > arch.clientHeight + 1) arch.style.maxHeight = 'none'; }).observe(cap);
if (v && !calm) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), w = c.width = 220, h = c.height = 188, [fx, fy] = getComputedStyle(v).objectPosition.split(' ').map(x => parseFloat(x) / 100); let last = 0;
  const draw = t => { requestAnimationFrame(draw); const W = v.videoWidth, H = v.videoHeight; if (!W || v.paused || t - last < 60) return; last = t; const k = Math.max(w / W, h / H); g.drawImage(v, (w - W * k) * fx, (h - H * k) * fy, W * k, H * k); };
  v.addEventListener('playing', () => { r.append(c); v.classList.add('up'); requestAnimationFrame(draw); }, { once: true });
  // hareketi durdur: sayfanin asagisindaki sessiz donguler de durur (elle baslatilan haric)
  const loops = () => [...document.querySelectorAll('video')].filter(x => x.loop && x.muted && !x.controls);
  document.addEventListener('play', ev => { if (still && loops().includes(ev.target)) ev.target.pause(); }, true);
  pauser(b => $('.arch').append(b), s => { still = s; if (s) loops().forEach(x => x.pause()); else { go(); loops().forEach(x => { const r = x.getBoundingClientRect(); if (x !== v && r.width && r.bottom > 0 && r.top < innerHeight) x.play().catch(() => { }); }); } });
  v.src = innerWidth < 700 ? v.dataset.loop.replace('.mp4', '-s.mp4') : v.dataset.loop;
  new IntersectionObserver(e => { seen = e[0].isIntersecting; seen ? go() : v.pause(); }).observe(v);
  // previsten filme: serit yaklasinca yuklenir, sutunlar birlikte baslar, ekrandan cikinca durur
  const z = $('.pvz .f3');
  if (z) {
    const V = [...z.querySelectorAll('video')].filter(x => x.parentElement.offsetWidth); let near = false, asked = false, late = false;
    const run = () => { if (near && !still && (late || V.every(x => x.readyState > 2))) V.forEach(x => x.play().catch(() => { })); };
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); asked = true; V.forEach(x => { x.addEventListener('canplay', run); x.addEventListener('playing', () => x.parentElement.classList.add('on'), { once: true }); x.preload = 'auto'; x.src = innerWidth < 700 && x.dataset.small || x.dataset.src; }); }, { rootMargin: '30%' }).observe(z);
    new IntersectionObserver(e => { near = e[0].isIntersecting; if (!near) return V.forEach(x => x.pause()); run(); if (!late) setTimeout(() => { late = asked; run(); }, 1600); }, { threshold: .12 }).observe(z);
  }
}
