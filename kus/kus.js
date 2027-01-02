// D sayfasi: avlu yukaridan, dort havuz, dort film. Havuza basinca kamera suya dalar, o isin sinema salonu gelir. Kapaninca ayni avluya donulur.
// Resim su.js, oda oda.js; oynatici, odanin yazilari ve motoru A stiliyle ortak (/kapi/).
import { player, play, kapat, frozen, pauser, adresler } from '/kapi/player.js';
import { sozler } from '/kapi/soz.js';
import { odalar } from './oda.js';
import { kus, duz } from './su.js';
import './son.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, qs = new URLSearchParams(location.search);
const kutu = $('#kus'), kapilar = $$('.k'), film = kapilar.map(b => b.querySelector('video')), small = innerWidth < 700, az = matchMedia('(prefers-reduced-motion: reduce)').matches, tutumlu = !!navigator.connection?.saveData, sakin = () => frozen() || az, dik = matchMedia('(max-aspect-ratio:19/20)');
let C = null, acik = -1, gorunur = true, indi = false, O = null, su = null;
const oynat = () => { const g = gorunur && !sakin() && !tutumlu && !document.hidden; film.forEach((f, i) => g && (acik < 0 || i === acik) ? f.play().catch(() => { }) : f.pause()); }; // dalarken o havuzun filmi oynamayi surdurur
// genis levhada yatik, dik levhada dik kopya. Pencere donunce kopya da degisir
const afis = () => film.forEach(f => { f.poster = `/kus/f/${f.dataset.ad}${dik.matches ? '-t' : '-m'}.webp`; });
const indir = () => { indi = true; film.forEach(f => { f.src = `/kus/f/${f.dataset.ad}${dik.matches ? '-t' : '-m'}.mp4`; }); oynat(); };
afis(); dik.addEventListener('change', () => { afis(); if (indi) indir(); });
const ac = b => { su = b; if (!gorunur) scrollTo({ top: 0, behavior: 'instant' }); b.dataset.oda0 ??= b.dataset.oda; b.dataset.oda = b.dataset.odaTel && dik.matches ? b.dataset.odaTel : b.dataset.oda0; O.open(b); }; // No.3'un salonu dik ekranda baska
const S = sozler({ player, kapat, git: ac, kapilar, kapi: () => film[acik] });
if (small) kapilar.forEach(b => { if (b.dataset.filmTel) { b.dataset.film = b.dataset.filmTel; b.dataset.ratio = b.dataset.ratioTel; if (b.dataset.fromTel) b.dataset.from = b.dataset.fromTel; } }); // telefona dik ekrana uyan kopya
O = odalar({ box: $('#oda'), base: new URL('/kapi/', location.href).href, play: (b, a, k) => { S.kur(b); play(b, a, k); S.ac(b); }, still: () => sakin() || tutumlu, cephe: () => C, screen: S.perde, hata: S.hata,
  front(k, on) { acik = on ? kapilar.indexOf(su) : -1; root.classList.toggle('icerde', on); player.classList.remove('yok'); oynat(); } });
const adresten = adresler(h => h && kapilar.find(b => b.dataset.adres === h), b => { scrollTo({ top: 0, behavior: 'instant' }); ac(b); });
const sade = () => root.classList.contains('sade'); // dikey filmler salonsuz acilir
// film kapanmadan hemen once son karesi odanin perdesine gecer
const kapa = player.close.bind(player); player.close = () => { if (!sade()) O.birak(); kapa(); }; player.addEventListener('cancel', () => { if (!sade()) O.birak(); });
kapilar.forEach(b => { b.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); ac(b); }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') O.boot(); }); b.addEventListener('pointerdown', () => O.boot(), { passive: true }); });
// dalis surerken ikinci dokunus ya da tus: dogrudan sona. O dokunus baska bir ise yaramaz
let yut = false; addEventListener('pointerdown', () => { yut = O.atla(); }, true); addEventListener('click', e => { if (yut && player.open) { e.stopPropagation(); e.preventDefault(); } yut = false; }, true);
addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'Tab' && !e.repeat && O.atla()) { e.preventDefault(); e.stopPropagation(); } }, true);
// ekran karti yoksa: ayni acilis CSS'le. Tas resim cizimin ustune gelir, halka gibi avludan acilir
const halka = () => { const a = $('#kus .arka'); if ($('#kus .tas')) return; const t = a.cloneNode(true), i = t.querySelector('img'), son = root.classList.contains('hazir'); t.className = 'arka tas' + (son ? ' ani' : ''); t.querySelectorAll('source').forEach(s => { s.srcset = s.srcset.replace('cizim-', 'duz-'); }); i.removeAttribute('fetchpriority'); i.src = i.getAttribute('src').replace('cizim-', 'duz-'); a.after(t); (i.decode ? i.decode() : Promise.resolve()).catch(() => { }).then(() => requestAnimationFrame(() => t.classList.add('ac'))); };
const yedek = () => { root.classList.remove('gl'); root.classList.add('duz'); halka(); return duz({ kutu, kapilar, base: '/kus/web/' }).then(c => { C = c; }, () => { }); };
const gordu = (() => { try { const g = sessionStorage.avlu; sessionStorage.avlu = 1; return !!g; } catch { return false; } })(); // cizimden tasa donus ilk geliste; geri donen dogrudan binayi gorur
(async () => {
  try { if (qs.has('duz')) throw Error('duz'); C = await kus({ kutu, cv: $('#kus canvas'), kapilar, base: '/kus/web/', cizim: !gordu, kucuk: matchMedia('(max-width:1599px) and (max-resolution:1.49dppx)'), dur: frozen, bitti: yedek }); root.classList.add('gl'); }
  catch (e) { window.CERR = String(e.message || e); await yedek(); }
  root.classList.add('hazir'); if (!tutumlu && !az) indir(); adresten(); // filmler resim durduktan sonra iner
  if (!qs.has('odasiz') && !sakin() && !tutumlu) { const is = () => O.boot(); setTimeout(() => window.requestIdleCallback ? requestIdleCallback(is, { timeout: 2500 }) : is(), small ? 2800 : 1800); } // telefonda halka bittikten sonra
})();
film.forEach(f => f.addEventListener('playing', () => f.classList.add('canli'), { once: true })); document.addEventListener('visibilitychange', oynat);
const canli = () => root.classList.toggle('dursuz', !gorunur && !$('.hal.gor,.dk.gor')); // hicbir sey kimildamiyorsa "Durdur" da yok
new IntersectionObserver(e => { gorunur = e[0].isIntersecting; if (acik < 0) { oynat(); C?.sus?.(!gorunur); } canli(); }, { threshold: .12 }).observe(kutu);
// sayfa kayinca ust cubuk dolu zemin alir; form ekrandayken ustteki dugme cekilir; alt salonlarda iki hali ayiran cizgi yalniz ekrandayken gider gelir
const esik = document.createElement('i'); esik.className = 'esik'; kutu.append(esik); new IntersectionObserver(e => root.classList.toggle('asagi', !e[0].isIntersecting)).observe(esik);
const gz = new IntersectionObserver(l => { l.forEach(x => x.target.classList.toggle('gor', x.isIntersecting)); canli(); }, { rootMargin: '60px 0px' }); $$('.hal').forEach(h => gz.observe(h));
// "Durdur": menude bir soz, telefonda basligin yaninda
const dur = $('#dur');
if (az) dur.hidden = true; else {
  let dugme = null; const yaz = () => { const on = frozen(); if (dur.dataset.dur) { let w = dugme.querySelector('span'); if (!w) dugme.append(w = document.createElement('span')); w.textContent = on ? dur.dataset.oynat : dur.dataset.dur; } dugme.setAttribute('aria-label', on ? dur.dataset.oynatDuy : dur.dataset.durDuy); };
  pauser(b => { dugme = b; dur.append(b); yaz(); }, () => { yaz(); oynat(); C?.uyan(); root.classList.toggle('durgun', frozen()); gc(gece?.gor); dikler.forEach(dk); }); root.classList.toggle('durgun', frozen());
  const m = matchMedia('(min-aspect-ratio:19/20) and (min-width:900px)'), koy = () => m.matches ? $('.links').prepend(dur) : kutu.append(dur); koy(); m.addEventListener('change', koy);
}
// "Projenizi anlatin": sizinki henuz cizim. Fare dugmenin ustunde durunca bina cizime doner, cekilince yeniden kurulur
const yaz = $('.bar .b'); let yt = 0;
if (yaz && matchMedia('(hover:hover)').matches) { const cz = on => { clearTimeout(yt); yt = setTimeout(() => { if (!on || acik < 0 && scrollY < 60 && !sakin()) C?.cizgi?.(on); }, on ? 170 : 60); }; yaz.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') cz(true); }); yaz.addEventListener('pointerleave', () => cz(false)); }
// ilk salonun ucuncu sutunu: ekrandayken oynar, "Durdur" onu da durdurur
const gece = $('.gece'), gc = v => { if (!gece || az || tutumlu) return; if (!v || frozen() || acik >= 0) return gece.pause(); gece.src ||= gece.dataset.src; gece.play().catch(() => { }); };
if (gece) { gece.addEventListener('playing', () => gece.classList.add('canli'), { once: true }); new IntersectionObserver(e => { gece.gor = e[0].isIntersecting; gc(gece.gor); }, { rootMargin: '60px 0px' }).observe(gece); }
// alttaki salona basinca kamera icine gider (yeni sayfa bunu okur, bkz. kus.css .dal). Sayfanin ortasina giden baglantida duz gecis kalir
$$('.hal h3 a').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.hash) return; const r = a.closest('.hal').querySelector('.cer').getBoundingClientRect(); try { sessionStorage.dal = `${((r.x + r.width / 2) / innerWidth * 100).toFixed(0)}% ${((r.y + r.height / 2) / innerHeight * 100).toFixed(0)}%`; } catch { } }));
// dikey filmler: ekrandakiler sessiz doner; basinca asil film sesiyle, sade oynaticida
const dikler = $$('.dk'), dk = b => { const v = b.querySelector('video'); if (!b.classList.contains('gor') || az || tutumlu || frozen() || player.open) return v.pause(); v.src ||= v.dataset.src; v.play().catch(() => { }); };
const dz = new IntersectionObserver(l => { l.forEach(x => { x.target.classList.toggle('gor', x.isIntersecting); dk(x.target); }); canli(); }, { rootMargin: '40px 0px', threshold: .15 }); dikler.forEach(b => dz.observe(b));
dikler.forEach(b => b.addEventListener('click', () => { player.classList.remove('salon'); root.classList.add('sade'); play(b, () => { oynat(); dikler.forEach(dk); }, () => { root.classList.remove('sade'); player.classList.add('salon'); oynat(); dikler.forEach(dk); }); }));
window.CEPHE = () => C; window.ODA = O;
