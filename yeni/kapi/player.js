// Film oynatici: ana sayfa, filmler ve proje sayfalari ortak kullanir.
// data-uc: uc film yan yana (soz.js kurar). <button data-film="/yol.mp4" | data-yt="YouTube kimligi" data-title data-made data-more data-more-text data-tall data-wide data-cc="altyazi adi" data-from="karanlik acilisi atla, sn">
// Geri tusu filmi kapatir. Film bitince: sonraki film ya da iletisim. Altyazi sayfanin dilinde acik gelir.
import { say } from '/yeni/avlu/bar.js';
const $ = q => document.querySelector(q), root = document.documentElement, here = '/yeni/avlu/', full = root.lang.slice(0, 2) || 'en', lang = full === 'tr' ? 'tr' : 'en', YT = 'https://www.youtube-nocookie.com';
export const player = $('#player');
// YouTube'dan oynayan film: baglanti dugmeye basildigi an acilir, daha once degil
let bagli = false; addEventListener('pointerdown', e => { if (bagli || !e.target.closest?.('[data-yt]')) return; bagli = true; const l = document.createElement('link'); l.rel = 'preconnect'; l.href = YT; document.head.append(l); }, { capture: true, passive: true });
let closing, back = false, end = null, src = null, born = 0, spot = [-99, -99], down = spot; addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY]; }, true);
const id = b => b.dataset.film || b.dataset.yt, list = () => [...document.querySelectorAll('[data-film],[data-yt]')].filter((b, i, a) => !b.closest('#player') && b.dataset.cift == null && a.findIndex(x => id(x) === id(b)) === i);
const wipe = () => { end?.remove(); end = null; player.classList.remove('over'); };
// hareketi durdur: ana sayfadaki dugmeyle ayni ayar, filmler ve proje sayfalarinda da
export const frozen = () => { try { return !!localStorage.getItem('avlu-still'); } catch { return false; } };
export function pauser(put, set) { const b = document.createElement('button'); let on = frozen(); b.type = 'button'; b.className = 'pz'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="p1" d="M9 6.5v11M15 6.5v11"/><path class="p2" d="M8.5 6l9 6-9 6z"/></svg>';
  const show = () => { b.setAttribute('aria-label', say[on ? 4 : 3]); b.classList.toggle('on', on); }; show(); put(b);
  b.addEventListener('click', () => { on = !on; show(); try { on ? localStorage.setItem('avlu-still', '1') : localStorage.removeItem('avlu-still'); } catch { } set(on); }); }
function broken() { // film gelmedi: bos kutu yerine tek cumle, yeniden dene, iletisim
  finish(); const p = document.createElement('p'), b = document.createElement('button'), from = src; p.textContent = say[0]; p.setAttribute('role', 'status'); b.className = 'b'; b.textContent = say[1]; b.addEventListener('click', () => { const v = $('#player video'), t = v.currentTime; wipe(); v.load(); if (t) v.currentTime = t; v.play().catch(() => { }); });
  if (end.firstChild?.tagName === 'BUTTON') end.firstChild.remove(); end.prepend(p, b); src = from; b.focus({ preventScroll: true }); }
function finish() { // film bitti: tek adim ileri
  wipe(); const d = player.dataset, L = list(), n = L[(L.findIndex(x => id(x) === id(src)) + 1) % L.length]; end = document.createElement('div'); end.className = 'end';
  if (src.dataset.sonrakiYol) { const b = document.createElement('a'); b.className = 'b'; b.href = src.dataset.sonrakiYol; b.textContent = (d.next || 'Next film') + ': ' + src.dataset.sonrakiAd; b.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return; ev.preventDefault(); after(() => { location.href = b.href; }); shut(); }); end.append(b); } // film sayfasi: siradaki filmin sayfasi
  else if (n && id(n) !== id(src)) { const b = document.createElement('button'); b.className = 'b'; b.textContent = (d.next || 'Next film') + ': ' + n.dataset.title; b.addEventListener('click', () => { after(() => n.click()); shut(); }); end.append(b); }
  if (d.contact) { const a = document.createElement('a'); a.className = 'b g'; a.href = d.contact; a.textContent = d.tell || ''; a.addEventListener('click', ev => { if (d.contact[0] !== '#') return; ev.preventDefault(); after(() => $('header a[href="' + d.contact + '"]')?.click()); shut(); }); end.append(a); }
  player.append(end); player.classList.add('over'); end.firstChild?.focus({ preventScroll: true }); }
const shut = () => player.close(); let wait = []; const after = f => wait.push(f), settle = () => { if (!player.open) history.scrollRestoration = 'auto'; const w = wait; wait = []; w.forEach(f => f()); }; // film kapanip gecmis yerine oturunca
export const kapat = (f, kal) => { if (kal && src?.dataset.adres && player.open) back = false; if (f) after(f); shut(); }; // kal: filmin adresi gecmiste kalir
let bul = null, ackapa = null; const donus = () => { const b = !player.open && bul?.(location.hash.slice(1)); if (!b) return; if (history.state?.film) back = true; else history.replaceState(null, '', location.pathname + location.search); ackapa(b); };
export const adresler = (f, g) => { bul = f; ackapa = g; addEventListener('pageshow', e => { if (e.persisted && history.state?.film) donus(); }); return donus; };
// filmi ana <video>'ya koyar: baslangic ani, afis, altyazi. Uclu perdede film degisirken de bu calisir
const yukle = (v, d) => {
  v.src = d.film; if (d.from) { v.currentTime = +d.from; v.addEventListener('playing', () => { if (v.currentTime < d.from - .1) v.currentTime = +d.from; }, { once: true }); } if (d.poster) v.poster = d.poster; else v.removeAttribute('poster'); if (d.cc) for (const [l, n] of [['en', 'English'], ['tr', 'Türkçe']]) { const t = document.createElement('track'); t.kind = 'captions'; t.srclang = l; t.label = n; t.src = here + 'cc/' + d.cc + '.' + l + '.vtt'; if (l === lang && (!d.ccOn || d.ccOn === lang)) t.default = true; v.append(t); }
    if (d.cc) v.addEventListener('loadedmetadata', () => { for (const t of v.textTracks) t.mode = t.language === lang && (!d.ccOn || d.ccOn === lang) ? 'showing' : 'disabled'; }, { once: true }); /* Safari varsayilan altyaziyi kendisi acmiyor */
};
export const yanina = d => { const v = $('#player video'); v.querySelectorAll('track').forEach(t => t.remove()); wipe(); yukle(v, d); v.play().catch(() => { }); };
let ara = null; export const bitince = f => { ara = f; }; // film bitince once buraya sorulur: uclu perdede sira yandaki filmde
export function play(b, open, close) {
  const v = $('#player video'), m = $('#player .pm span'), a = $('#player .pm a'), d = b.dataset; src = b; wipe();
  $('#player .pt').textContent = d.title || ''; m.textContent = d.made || ''; a.hidden = !d.more; if (d.more) { a.href = d.more; a.textContent = d.moreText; }
  player.classList.toggle('tall', d.tall != null); player.classList.toggle('wide', d.wide != null); player.classList.toggle('uclu', d.uc != null); $('#player iframe')?.remove(); $('#player .cl')?.remove(); v.querySelectorAll('track').forEach(t => t.remove()); v.hidden = !!d.yt;
  v.loop = v.muted = d.loop != null; v.controls = d.loop == null; v.style.aspectRatio = d.ratio || ''; player.classList.toggle('yakin', d.loop != null); // yakinda: sessiz, donen kisa bakis
  if (d.yt) { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + d.yt + '?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=' + location.origin + '&hl=' + full + (d.nocc != null ? '' : '&cc_load_policy=1&cc_lang_pref=' + full); f.title = d.title || ''; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; v.after(f); f.addEventListener('load', () => { const say = () => f.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', YT); say(); setTimeout(say, 800); setTimeout(say, 2500); }); }
  else yukle(v, d);
  if (d.lines) { const p = document.createElement('p'), t = document.createElement('track'); p.className = 'cl'; p.setAttribute('aria-hidden', 'true'); v.after(p); t.kind = 'metadata'; t.srclang = full; t.src = here + 'cc/' + d.lines + '.' + full + '.vtt'; v.append(t); t.track.mode = 'hidden'; t.track.addEventListener('cuechange', () => { p.textContent = [...(t.track.activeCues || [])].map(c => c.text).join(' '); }); }
  root.classList.add('playing'); born = performance.now(); spot = down; player.classList.add('fresh'); setTimeout(() => player.classList.remove('fresh'), 600); /* cift tiklamanin ikincisi filmi kapatmasin, durdurmasin */ b.focus({ preventScroll: true }); /* kapaninca odak izlenen filmin dugmesine doner */ player.showModal(); if (!back) { history.scrollRestoration = 'manual'; history.pushState({ film: 1 }, '', d.adres ? '#' + d.adres : ''); back = true; }
  open && open(d.yt ? null : v); closing = close; if (!d.yt) v.play().catch(e => { if (e.name === 'NotAllowedError' && player.open && !v.muted) { v.muted = true; v.play().catch(() => { }); } }); /* adresle gelende tarayici sese izin vermez: film sessiz baslar, ses dugmesi filmin ustunde */
}
if (player) {
  player.addEventListener('close', () => { const v = $('#player video'); wipe(); v.pause(); $('#player iframe')?.remove(); $('#player .cl')?.remove(); root.classList.remove('playing'); closing && closing(); closing = null; v.removeAttribute('src'); v.querySelectorAll('track').forEach(t => t.remove()); v.load(); if (back && history.state?.film) { back = false; let ok = false; const go = () => { if (ok) return; ok = true; settle(); }; addEventListener('popstate', () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 30))), { once: true }); setTimeout(go, 700); history.back(); } else { back = false; setTimeout(settle, 120); } });
  // filmin altindaki baglanti: once film kapanir, sonra gidilir; Geri tusu ayni duraga doner
  $('#player .pm a')?.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return; ev.preventDefault(); const to = ev.currentTarget.href; after(() => { location.href = to; }); shut(); });
  player.addEventListener('click', ev => { const x = ev.target.closest('.x'); if (!x && ev.target !== player) return; if (performance.now() - born < 600 && (!x || !ev.detail || Math.hypot(ev.clientX - spot[0], ev.clientY - spot[1]) < 14)) return; shut(); }); // ilk yarim saniyede yalniz Kapat dugmesi calisir; ayni noktaya dusen ikinci tik ya da basili tutulan Enter sayilmaz
  addEventListener('popstate', () => { if (player.open) { back = false; shut(); } else if (history.state?.film) requestAnimationFrame(() => requestAnimationFrame(donus)); });
  addEventListener('message', ev => { const f = $('#player iframe'); if (!f || ev.origin !== YT || ev.source !== f.contentWindow) return; let s; try { s = JSON.parse(ev.data).info?.playerState; } catch { } if (s === 0 && !end) finish(); else if (s === 1 && end) wipe(); }); // YouTube filmi de kendi sonuna gelince
  $('#player video').addEventListener('error', () => { if (player.open && $('#player video').getAttribute('src')) broken(); });
  $('#player video').addEventListener('ended', () => { if (!ara?.()) finish(); }); $('#player video').addEventListener('play', wipe);
}
