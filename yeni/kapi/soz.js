// Odanin yazilari: oynaticinin icine bir kez kurulur, her filmde <template id="sz-ODA"> icinden dolar. A ve D ayni dosyayi kullanir.
// Sablonlari uret.py yazar (sozler_html): #sz = ust satir (salonun adi, Kapat, dugme), #sz-N ... = baslik, cumle, bilgiler, baglantilar.
// Uclu perde (.uc): salonda uc film yan yana durur. Birlesik dongu 16:9 perdeyi doldurur, asil <video> secilen sutunun (--s) ustune oturur; adlar (.ucad) altinda gercek dugmedir.
// Son kart (.kart): fragmanin sonunda, karanlikta filmin adi ve "Cok yakinda".
import { yanina, bitince } from '/yeni/kapi/player.js';
const $ = (q, e = document) => e.querySelector(q), root = document.documentElement;
export function sozler({ player, kapat, git, kapilar, kapi }) {
  const pb = $('.pb', player); pb.replaceChildren($('#sz').content.cloneNode(true)); const x = $('.x', pb), kat = document.createElement('div'); kat.className = 'alt-soz'; player.append(kat); player.classList.add('salon');
  const yaz = $('.dugme', pb), sade = e => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey; let su = null;
  yaz.addEventListener('click', e => { if (sade(e)) return; e.preventDefault(); kapat(() => $('header a[href="' + yaz.getAttribute('href') + '"]')?.click(), true); });
  const sonraki = b => kapilar[(kapilar.indexOf(b) + 1) % kapilar.length];
  // telefonda yatik film kucuk kalir: ayni satirda "Tam ekran"
  const tam = $('#sz').dataset.tam, dar = matchMedia('(max-width:699px) and (max-aspect-ratio:19/20)'), ekran = () => $('iframe', player) || $('video', player), olur = b => b.dataset.yt ? document.fullscreenEnabled : document.fullscreenEnabled || 'webkitEnterFullscreen' in $('video', player);
  kat.addEventListener('click', e => { if (e.target.closest('.tam')) { const v = ekran(); (v.requestFullscreen ? v.requestFullscreen() : v.webkitEnterFullscreen?.())?.catch?.(() => { }); return; } if (e.target.closest('.sonraki')) { const n = sonraki(su); kapat(() => git(n)); return; } const a = e.target.closest('a'); if (a && !sade(e)) { e.preventDefault(); kapat(() => { location.href = a.href; }); } });
  // ---- uc film yan yana
  let uc = null; const film = $('video', player), yer = matchMedia('(max-aspect-ratio:19/20)');
  function uclu() {
    [...player.children].forEach(e => e.matches('.uc,.ucad,.kart') && e.remove()); /* yalniz eskiler: yenisi henuz .alt-soz'un icinde */ uc = null; bitince(null); player.style.removeProperty('--s'); player.classList.remove('ucyak');
    const e = $('.uc', kat), kart = $('.kart', kat); if (kart) { film.after(kart); kart.bak = () => kart.classList.toggle('var', film.currentTime >= +kart.dataset.t); film.addEventListener('timeupdate', kart.bak); } if (!e) return;
    const ad = $('.ucad', kat), B = ad ? [...ad.children] : [], Y = [...e.querySelectorAll('.yp')], d = $('video', e), k = kapi?.(); film.after(e); if (ad) e.after(ad); player.classList.toggle('ucyak', !ad);
    // birlesik dongu kapidaki filmle ayni dosya, ayni an: perde yerine otururken goruntu atlamaz
    if (k) { d.poster = k.poster; if (k.getAttribute('src') && !k.paused) { d.src = k.src; d.play().catch(() => { }); const t = setInterval(() => { if (!e.isConnected || root.classList.contains('yayinda')) return clearInterval(t); d.playbackRate = k.playbackRate; if (d.readyState > 1 && k.readyState > 1 && !d.seeking && Math.abs(d.currentTime - k.currentTime) > .07) d.currentTime = k.currentTime + .03; }, 140); } }
    if (!ad) return; const gez = new Set([1]);
    uc = { s: 1, sec(i, odak) { if (!B[i] || i === uc.s) return false; uc.s = i; gez.add(i); player.style.setProperty('--s', i); B.forEach((x, j) => j === i ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); Y.forEach((x, j) => x.classList.toggle('on', j === i)); yanina(B[i].dataset); if (odak) film.focus({ preventScroll: true }); return true; } };
    B.forEach((x, i) => x.addEventListener('click', () => uc.sec(i, true) || film.play().catch(() => { }))); Y.forEach((x, i) => x.addEventListener('click', () => uc.sec(i, true)));
    bitince(() => { const n = [1, 0, 2].find(i => !gez.has(i)); return n != null && uc.sec(n); });
  }
  player.addEventListener('close', () => { const d = $('.uc video', player); if (d) { d.pause(); d.removeAttribute('src'); d.load(); } const c = $('.kart', player); if (c) { film.removeEventListener('timeupdate', c.bak); c.remove(); } });
  let x0 = null; player.addEventListener('touchstart', e => { const t = e.touches[0], r = film.getBoundingClientRect(); x0 = uc && yer.matches && e.touches.length === 1 && !(e.target === film && t.clientY > r.bottom - 64) ? [t.clientX, t.clientY] : null; }, { passive: true });
  player.addEventListener('touchend', e => { if (!x0) return; const t = e.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1]; x0 = null; if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) uc?.sec(uc.s + (dx < 0 ? 1 : -1)); }, { passive: true });
  return {
    perde: () => $('iframe', player) || !yer.matches && $('.uc', player) || film, // odanin perdesine oturan sey
    kur(b) { su = b; kat.replaceChildren($('#sz-' + (b.dataset.sz || b.dataset.oda)).content.cloneNode(true)); $('.pt', pb).textContent = b.dataset.odaAd; player.setAttribute('aria-label', b.dataset.odaAd + ': ' + $('h2', kat).textContent); const s = $('.sonraki', kat); s?.setAttribute('aria-label', s.textContent + ': ' + sonraki(b).dataset.title); uclu(); if (tam && dar.matches && b.dataset.tall == null && b.dataset.uc == null && b.dataset.loop == null && olur(b)) { const t = document.createElement('button'); t.type = 'button'; t.className = 'tam'; t.textContent = tam; s?.after(t); } },
    ac(b) { $('.pt', pb).textContent = b.dataset.odaAd; x.focus({ preventScroll: true }); }, // play() buraya filmin adini yazar; ad asagida, baslikta
    hata() { const p = $('.film-yok', kat); if (p) { p.hidden = false; player.classList.add('yok'); } } };
}
