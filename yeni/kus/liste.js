// Butun filmler: solda isimler, sagda sifahanenin tek salonu. Ismin ustune gelince (ya da klavyeyle) salonun filmi degisir; basinca kamera icine dalar, film orada baslar.
// "Sizinki": bina cizime doner, perde bos durur. Telefonda her satirin kendi resmi var; salon ustte ilk filmi oynatir. Kaydirmaya bagli hicbir sey yok.
import { player, play, kapat, frozen, pauser, adresler } from '/yeni/kapi/player.js';
import { sozler } from '/yeni/kapi/soz.js';
import { odalar } from './oda.js';
import { kus, duz } from './su.js';
const $ = q => document.querySelector(q), root = document.documentElement, qs = new URLSearchParams(location.search), kutu = $('#kus'), k1 = $('#kus .k1'), f = k1.querySelector('video'), A = [...document.querySelectorAll('.liste li a')], filmli = A.filter(a => a.dataset.film || a.dataset.yt);
const small = innerWidth < 700, az = matchMedia('(prefers-reduced-motion: reduce)').matches, tutumlu = !!navigator.connection?.saveData, sakin = () => frozen() || az, dik = matchMedia('(max-aspect-ratio:19/20)'), AD = { pc: 'ypc', tel: 'tel' };
let C = null, O = null, su = null, icerde = false, gorunur = true, indi = false, no = 0;
const yol = ad => `/yeni/kus/f/${ad}${dik.matches ? '-m' : '-b'}`, durgun = a => a.dataset.durgun != null, bekle = ms => new Promise(r => setTimeout(r, ms));
const oynat = () => indi && gorunur && !sakin() && !tutumlu && !document.hidden && !durgun(su) ? f.play().catch(() => { }) : f.pause();
const afisler = new Map, afis = ad => { const y = yol(ad) + '.webp'; if (!afisler.has(y)) afisler.set(y, new Promise(r => { const i = new Image; i.onload = () => r(i); i.onerror = () => r(null); i.src = y; })); return afisler.get(y); };
const makara = a => { if (durgun(a)) { f.removeAttribute('src'); f.load(); } else if (indi) { f.src = yol(a.dataset.ad) + '.mp4'; oynat(); } };
// salonun filmini degistir. hemen: dalistan once, isik kisilmadan
async function sec(a, hemen) {
  if (a === su) return; const ilk = !su, n = ++no; su = a; A.forEach(x => { x.classList.toggle('on', x === a); }); k1.href = a.href; for (const x of ['oda', 'isik', 'from', 'yakinda']) if (a.dataset[x] != null) k1.dataset[x] = a.dataset[x]; else delete k1.dataset[x]; k1.dataset.odaAd = a.dataset.odaAd || ''; if (ilk) return;
  C?.cizgi?.(a.dataset.bos != null); const resim = afis(a.dataset.ad); f.dataset.ad = a.dataset.ad; f.poster = yol(a.dataset.ad) + '.webp'; f.classList.remove('canli'); // yeni film, eskisi soluklasirken yuklenir
  if (!hemen && C?.isikla) { C.tut?.(true); C.isikla(0, .03); makara(a); await bekle(90); if (n !== no) return; } else makara(a);
  const im = await resim; if (n !== no) return; C?.tut?.(false); if (!(f.readyState > 1 && !f.paused)) C?.tak?.(0, f, im); C?.isikla?.(0, 1);
}
sec(A[0]); f.poster = yol(A[0].dataset.ad) + '.webp'; f.dataset.ad = A[0].dataset.ad;
f.addEventListener('playing', () => f.classList.add('canli'));
dik.addEventListener('change', () => { f.poster = yol(su.dataset.ad) + '.webp'; if (indi) makara(su); });

const git = a => { sec(a, true); if (a.dataset.odaTel) k1.dataset.oda = dik.matches ? a.dataset.odaTel : a.dataset.oda; O.open(k1); };
const adresten = adresler(h => h && filmli.find(a => a.dataset.adres === h), git), S = sozler({ player, kapat, git, kapilar: filmli, kapi: () => f });
O = odalar({
  box: $('#oda'), base: new URL('/yeni/kapi/', location.href).href, sure: { git: [900, 700], don: [600, 450] }, play: (b, x, k) => { S.kur(su); play(su, x, k); S.ac(su); }, still: () => sakin() || tutumlu || !gorunur, cephe: () => C, screen: S.perde, hata: S.hata,
  front(k, on) { icerde = on; root.classList.toggle('icerde', on); player.classList.remove('yok'); oynat(); }
});
const kapa = player.close.bind(player); player.close = () => { O.birak(); kapa(); }; player.addEventListener('cancel', () => O.birak());
const tuslu = e => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
let t = 0; // isimlerin ustunden hizla gecen fare makarayi degistirmesin
A.forEach(a => {
  a.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || dik.matches) return; clearTimeout(t); t = setTimeout(() => sec(a), 40); }); a.addEventListener('pointerleave', () => clearTimeout(t));
  a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !dik.matches) sec(a); });
  a.addEventListener('click', e => { if (tuslu(e)) return; clearTimeout(t); if (filmli.includes(a)) { e.preventDefault(); git(a); } else if (a.dataset.bos == null) try { sessionStorage.dal = '70% 50%'; } catch { } });
  a.addEventListener('pointerdown', () => { if (filmli.includes(a)) O.boot(); }, { passive: true });
});
k1.addEventListener('click', e => { if (tuslu(e)) return; e.preventDefault(); su.click(); }); k1.addEventListener('pointerdown', () => O.boot(), { passive: true });
// dalis surerken ikinci dokunus ya da tus: dogrudan sona
let yut = false; addEventListener('pointerdown', () => { yut = O.atla(); }, true); addEventListener('click', e => { if (yut && player.open) { e.stopPropagation(); e.preventDefault(); } yut = false; }, true);
addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'Tab' && !e.repeat && O.atla()) { e.preventDefault(); e.stopPropagation(); } }, true);

const yedek = () => { root.classList.remove('gl'); root.classList.add('duz'); return duz({ kutu, kapilar: [k1], base: '/yeni/kus/web/', ad: AD }).then(c => { C = c; }, () => { }); };
(async () => {
  try {
    if (qs.has('duz')) throw Error('duz');
    C = await kus({ kutu, cv: $('#kus canvas'), kapilar: [k1], yan: ['', 'gevher', 'a175', 'iletisim'].map(x => x && `/yeni/kus/f/${x}-t.webp`), kis: .20, ad: AD, base: '/yeni/kus/web/', cizim: false, dur: frozen, bitti: yedek }); root.classList.add('gl');
  } catch (e) { window.CERR = String(e.message || e); await yedek(); }
  root.classList.add('hazir'); if (!tutumlu && !az) { indi = true; makara(su); } adresten();
  if (!dik.matches && !tutumlu) setTimeout(() => A.forEach(a => afis(a.dataset.ad)), 1200);
  if (!sakin() && !tutumlu) { const is = () => O.boot(); setTimeout(() => window.requestIdleCallback ? requestIdleCallback(is, { timeout: 2500 }) : is(), 1500); }
})();
document.addEventListener('visibilitychange', oynat);
new IntersectionObserver(e => { gorunur = e[0].intersectionRatio > .4; if (!icerde) { oynat(); C?.sus?.(!e[0].isIntersecting); } root.classList.toggle('asagi', dik.matches && !gorunur); }, { threshold: [0, .02, .4, .6] }).observe(kutu);

const dur = $('#dur');
if (az) dur.hidden = true; else {
  let d = null; const yaz = () => { const on = frozen(); if (!dur.dataset.dur) return; let w = d.querySelector('span'); if (!w) { w = document.createElement('span'); d.append(w); } w.textContent = on ? dur.dataset.oynat : dur.dataset.dur; d.classList.add('ad'); d.setAttribute('aria-label', on ? dur.dataset.oynatDuy : dur.dataset.durDuy); };
  pauser(b => { d = b; dur.append(b); yaz(); }, () => { yaz(); oynat(); C?.uyan(); });
  const m = matchMedia('(min-aspect-ratio:19/20) and (min-width:900px)'), koy = () => m.matches ? $('.links').prepend(dur) : kutu.after(dur); koy(); m.addEventListener('change', koy);
}
window.CEPHE = () => C; window.ODA = O; window.SEC = i => sec(A[i]);
