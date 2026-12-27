// Film sayfasi: drone bu filmin salonunun ustune inmis, film damin acikliginda oynuyor. Filme ya da "Izle"ye basinca kamera icine dalar, sinema salonu gelir; kapaninca ayni yere donulur.
// Resim su.js, oda oda.js. Bu sayfadaki oteki filmler (asagidaki dugmeler) sade oynaticida acilir. Kaydirmaya bagli hicbir sey yok.
import { player, play, kapat, frozen, pauser } from '/yeni/kapi/player.js';
import { sozler } from '/yeni/kapi/soz.js';
import { odalar } from './oda.js';
import { kus, duz } from './su.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, qs = new URLSearchParams(location.search);
const kutu = $('#kus'), k1 = $('#kus .k1'), f = k1.querySelector('video'), small = innerWidth < 700, az = matchMedia('(prefers-reduced-motion: reduce)').matches, tutumlu = !!navigator.connection?.saveData, sakin = () => frozen() || az, dik = matchMedia('(max-aspect-ratio:19/20)'), AD = { pc: 'ypc', tel: 'tel' };
let C = null, icerde = false, gorunur = true, indi = false, O = null;
const oynat = () => gorunur && !sakin() && !tutumlu && !document.hidden && !root.classList.contains('sade') ? f.play().catch(() => { }) : f.pause();
const yol = () => `/yeni/kus/f/${f.dataset.ad}${dik.matches ? '-m' : '-b'}`, afis = () => { f.poster = yol() + '.webp'; }, indir = () => { indi = true; f.src = yol() + '.mp4'; oynat(); };
afis(); dik.addEventListener('change', () => { afis(); if (indi) indir(); });
if (small && k1.dataset.filmTel) { k1.dataset.film = k1.dataset.filmTel; k1.dataset.ratio = k1.dataset.ratioTel; if (k1.dataset.fromTel) k1.dataset.from = k1.dataset.fromTel; }
const S = sozler({ player, kapat, git: b => O.open(b), kapilar: [k1], kapi: () => f }), oda0 = k1.dataset.oda, ac_ = () => { if (k1.dataset.odaTel) k1.dataset.oda = dik.matches ? k1.dataset.odaTel : oda0; O.open(k1); };
O = odalar({
  box: $('#oda'), base: new URL('/yeni/kapi/', location.href).href, sure: { git: [900, 700], don: [600, 450] }, play: (b, a, k) => { S.kur(b); play(b, a, k); S.ac(b); }, still: () => sakin() || tutumlu, cephe: () => C, screen: S.perde, hata: S.hata,
  front(k, on) { icerde = on; root.classList.toggle('icerde', on); player.classList.remove('yok'); oynat(); }
});
const kapa = player.close.bind(player); player.close = () => { if (!root.classList.contains('sade')) O.birak(); kapa(); }; player.addEventListener('cancel', () => { if (!root.classList.contains('sade')) O.birak(); });
const tuslu = e => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
for (const b of [k1, ...$$('#kus .izle')]) { b.addEventListener('click', e => { if (tuslu(e)) return; e.preventDefault(); ac_(); }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') O.boot(); }); b.addEventListener('pointerdown', () => O.boot(), { passive: true }); }
// dalis surerken ikinci dokunus ya da tus: dogrudan sona
let yut = false; addEventListener('pointerdown', () => { yut = O.atla(); }, true); addEventListener('click', e => { if (yut && player.open) { e.stopPropagation(); e.preventDefault(); } yut = false; }, true);
addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'Tab' && !e.repeat && O.atla()) { e.preventDefault(); e.stopPropagation(); } }, true);
// sayfanin asagisindaki filmler: salonsuz, sade oynatici
$$('[data-film],[data-yt]').filter(b => b !== k1 && !b.closest('#player,#kus')).forEach(b => b.addEventListener('click', e => {
  if (tuslu(e)) return; e.preventDefault(); player.classList.remove('salon'); player.classList.toggle('subs', b.dataset.subs != null); root.classList.add('sade');
  play(b, () => oynat(), () => { root.classList.remove('sade'); player.classList.add('salon'); player.classList.remove('subs'); oynat(); });
}));

const yedek = () => { root.classList.remove('gl'); root.classList.add('duz'); return duz({ kutu, kapilar: [k1], base: '/yeni/kus/web/', ad: AD }).then(c => { C = c; }, () => { }); };
const cizim_ = kutu.dataset.cizim != null && (() => { try { const k = 'cizim' + location.pathname, g = sessionStorage[k]; sessionStorage[k] = 1; return !g; } catch { return true; } })(); // cizimden tasa donus ziyaret basina bir kez
(async () => {
  try {
    if (qs.has('duz')) throw Error('duz');
    const yan = ['', ...(kutu.dataset.yan || '').split(',')].map(x => x && `/yeni/kus/f/${x}-t.webp`);
    C = await kus({ kutu, cv: $('#kus canvas'), kapilar: [k1], yan, kis: .20, ad: AD, base: '/yeni/kus/web/', cizim: cizim_, dur: frozen, bitti: yedek }); root.classList.add('gl');
  } catch (e) { window.CERR = String(e.message || e); await yedek(); }
  root.classList.add('hazir'); if (!tutumlu && !az) indir();
  if (!sakin() && !tutumlu) { const is = () => O.boot(); setTimeout(() => window.requestIdleCallback ? requestIdleCallback(is, { timeout: 2500 }) : is(), small && cizim_ ? 2800 : 1500); }
})();
f.addEventListener('playing', () => f.classList.add('canli'), { once: true }); document.addEventListener('visibilitychange', oynat);
new IntersectionObserver(e => { const x = e[0]; gorunur = x.isIntersecting; if (!icerde) { oynat(); C?.sus?.(!gorunur); } root.classList.toggle('asagi', !gorunur || x.intersectionRatio < .5 && scrollY > 40); }, { threshold: [0, .02, .5] }).observe(kutu);

// "Durdur": acilistaki filmle birlikte asagidaki sessiz donguleri de durdurur (elle baslatilan haric)
const donguler = () => $$('main video').filter(x => (x.loop || x.dataset.bas) && x.muted && !x.controls), dur = $('#dur');
document.addEventListener('play', e => { if (frozen() && donguler().includes(e.target)) e.target.pause(); }, true);
if (az) dur.hidden = true; else {
  let d = null; const yaz = () => { const on = frozen(); if (!dur.dataset.dur) return; let w = d.querySelector('span'); if (!w) { w = document.createElement('span'); d.append(w); } w.textContent = on ? dur.dataset.oynat : dur.dataset.dur; d.classList.add('ad'); d.setAttribute('aria-label', on ? dur.dataset.oynatDuy : dur.dataset.durDuy); };
  pauser(b => { d = b; dur.append(b); yaz(); }, on => { yaz(); oynat(); C?.uyan(); donguler().forEach(x => { if (on) return x.pause(); const r = x.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight) x.play().catch(() => { }); }); });
  const m = matchMedia('(min-aspect-ratio:19/20) and (min-width:900px)'), koy = () => m.matches ? $('.links').prepend(dur) : $(dik.matches ? '#kus .altta .git' : '#kus .soz .git').append(dur); koy(); m.addEventListener('change', koy); dik.addEventListener('change', koy);
}
// previsten filme: serit yaklasinca yuklenir, sutunlar birlikte baslar, ekrandan cikinca durur
const z = $('.pvz .f3');
if (z && !az && !tutumlu) {
  const V = [...z.querySelectorAll('video')].filter(x => x.parentElement.offsetWidth); let yakin = false, istendi = false, gec = false;
  const bas = () => { if (yakin && !frozen() && (gec || V.every(x => x.readyState > 2))) V.forEach(x => x.play().catch(() => { })); };
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); istendi = true; V.forEach(x => { x.addEventListener('canplay', bas); x.addEventListener('playing', () => x.parentElement.classList.add('on'), { once: true }); x.preload = 'auto'; x.src = small && x.dataset.small || x.dataset.src; }); }, { rootMargin: '30%' }).observe(z);
  new IntersectionObserver(e => { yakin = e[0].isIntersecting; if (!yakin) return V.forEach(x => x.pause()); bas(); if (!gec) setTimeout(() => { gec = istendi; bas(); }, 1600); }, { threshold: .12 }).observe(z);
}
// tam en bulanik film: ekrandayken doner; cekilen / kurulan: cizgi parmakla ya da ok tuslariyla kayar
const sv = $$('.serit video,.tul video');
if (sv.length && !az && !tutumlu) { const io = new IntersectionObserver(L => L.forEach(({ target: v, isIntersecting }) => { if (!isIntersecting) return v.pause(); if (!v.getAttribute('src')) { v.src = small ? v.dataset.small : v.dataset.src; if (v.dataset.bas) { v.loop = false; const b = +v.dataset.bas; v.currentTime = b; v.addEventListener('ended', () => { v.currentTime = b; if (!frozen()) v.play().catch(() => { }); }); } v.addEventListener('playing', () => v.parentElement.classList.add('on'), { once: true }); } if (!frozen()) v.play().catch(() => { }); }), { threshold: .3 }); sv.forEach(v => io.observe(v)); }
$$('.cift input').forEach(r => { const c = r.closest('.s'), kay = () => c.style.setProperty('--x', r.value + '%'); r.addEventListener('input', kay); kay(); });
// eski #s-... baglantilari ilgili adimi acar
const adi = h => { try { return decodeURIComponent(h); } catch { return h; } };
const ac = () => { const d = location.hash.length > 1 && document.getElementById(adi(location.hash.slice(1))), L = []; for (let s = d && d.closest('.step'); s; s = s.parentElement.closest('.step')) L.push(s); if (L.some(s => !s.open)) { L.forEach(s => { s.open = true; }); d.scrollIntoView(); } };
addEventListener('hashchange', ac); ac();
// siradaki filme gecis: kamera o salona iner (yeni sayfa bunu okur, bkz. ic.css .dal)
$('.nxt')?.addEventListener('click', e => { if (!tuslu(e)) try { sessionStorage.dal = '61% 46%'; } catch { } });
window.CEPHE = () => C; window.ODA = O;
